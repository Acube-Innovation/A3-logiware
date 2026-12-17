"""Transport Trip: one vehicle running one booking line, pickup leg then drop leg.

Status moves Assigned -> Acknowledged -> In-Transit -> Delivered -> Closed (side states On Hold, Cancelled),
from the Logiware screens or a driver app calling the same whitelisted actions.
"""

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import flt, now_datetime, time_diff_in_hours

ACTIVE = ("Assigned", "Acknowledged", "In-Transit", "On Hold")


class TransportTrip(Document):
	def validate(self):
		veh = frappe.db.get_value("Vehicle", self.vehicle, ["employee", "transport_type", "fleet_status"], as_dict=True)
		if not veh:
			frappe.throw(_("Vehicle {0} not found").format(self.vehicle))
		self.driver = self.driver or veh.employee
		if not self.driver:
			frappe.throw(_("Vehicle {0} has no driver. Pick a driver or set one on the vehicle.").format(self.vehicle))
		self.driver_name = frappe.db.get_value("Employee", self.driver, "employee_name")
		self.vehicle_type = self.vehicle_type or veh.transport_type
		if self.is_new() and veh.fleet_status and veh.fleet_status != "Available":
			frappe.throw(_("Vehicle {0} is {1}").format(self.vehicle, veh.fleet_status))
		if self.status in ACTIVE:
			self.check_double_booking()
		if not self.legs:
			for kind, loc in (("Pickup", self.from_location), ("Drop", self.to_location)):
				lat, lng = frappe.db.get_value("Location", loc, ["latitude", "longitude"]) or (0, 0)
				self.append("legs", {"leg_type": kind, "location": loc, "latitude": lat, "longitude": lng, "status": "Pending"})

	def check_double_booking(self):
		"""A vehicle or driver runs one live job at a time, transport trip or material-supply load."""
		for field, value, label in (("vehicle", self.vehicle, _("Vehicle")), ("driver", self.driver, _("Driver"))):
			clash = frappe.db.get_value("Transport Trip", {field: value, "status": ["in", ACTIVE], "name": ["!=", self.name or ""]}, ["name", "booking"], as_dict=True)
			if clash:
				frappe.throw(_("{0} {1} is already on trip {2} ({3})").format(label, value, clash.name, clash.booking))
			mso = frappe.db.get_value("Material Supply Order", {field: value, "docstatus": 1, "trip_status": ["!=", "Delivered"]})
			if mso:
				frappe.throw(_("{0} {1} is on material supply order {2}").format(label, value, mso))

	def on_update(self):
		self.push_to_booking()

	def on_trash(self):
		if self.status in ("In-Transit", "Delivered", "Closed"):
			frappe.throw(_("Trip {0} has started and cannot be deleted").format(self.name))
		row = frappe.db.get_value("Transport Booking Vehicle", {"trip": self.name}, "name")
		if row:
			frappe.db.set_value("Transport Booking Vehicle", row, {"trip": None, "trip_status": None, "vehicle": None, "driver": None, "driver_name": None, "helpers": None})
			frappe.get_doc("Transport Booking", self.booking).sync_status()

	def push_to_booking(self):
		if not self.booking_row:
			return
		frappe.db.set_value("Transport Booking Vehicle", self.booking_row, {
			"vehicle": self.vehicle, "driver": self.driver, "driver_name": self.driver_name, "helpers": self.helpers,
			"trip": self.name, "trip_status": self.status,
		})
		frappe.get_doc("Transport Booking", self.booking).sync_status()

	# ---- actions (Logiware screens and driver app) ----
	def act(self, action, leg=None, latitude=None, longitude=None, recipient_name=None, recipient_phone=None):
		now = now_datetime()
		allowed = {
			"acknowledge": ("Assigned",), "start": ("Assigned", "Acknowledged"), "arrive": ("In-Transit",), "complete_leg": ("In-Transit",),
			"deliver": ("Assigned", "Acknowledged", "In-Transit"), "close": ("Delivered",), "hold": ("Assigned", "Acknowledged"),
			"resume": ("On Hold",), "cancel": ("Assigned", "Acknowledged", "On Hold"),
		}
		if action not in allowed:
			frappe.throw(_("Unknown trip action {0}").format(action))
		if self.status not in allowed[action]:
			frappe.throw(_("Trip {0} is {1}; it cannot {2}").format(self.name, self.status, action.replace("_", " ")))
		if latitude and longitude:
			self.last_latitude, self.last_longitude, self.last_position_on = flt(latitude), flt(longitude), now

		if action == "acknowledge":
			self.status, self.acknowledged_on = "Acknowledged", now
		elif action == "start":
			self.status, self.start_time = "In-Transit", self.start_time or now
			self.acknowledged_on = self.acknowledged_on or now
			first = next((x for x in self.legs if x.status == "Pending"), None)
			if first:
				first.status, first.started_on = "In-Transit", now
		elif action in ("arrive", "complete_leg"):
			x = self.current_leg(leg)
			if action == "arrive":
				x.status, x.arrived_on = "Arrived", now
			else:
				x.status, x.completed_on = "Completed", now
				x.arrived_on = x.arrived_on or now
				x.recipient_name, x.recipient_phone = recipient_name or x.recipient_name, recipient_phone or x.recipient_phone
				nxt = next((y for y in self.legs if y.status == "Pending"), None)
				if nxt:
					nxt.status, nxt.started_on = "In-Transit", now
				else:
					self.finish(now)
		elif action == "deliver":
			self.start_time = self.start_time or now
			for x in self.legs:
				if x.status != "Completed":
					x.status, x.completed_on = "Completed", now
					x.started_on, x.arrived_on = x.started_on or now, x.arrived_on or now
			if recipient_name and self.legs:
				self.legs[-1].recipient_name, self.legs[-1].recipient_phone = recipient_name, recipient_phone
			self.finish(now)
		elif action == "close":
			self.status = "Closed"
		elif action == "hold":
			self.status = "On Hold"
		elif action == "resume":
			self.status = "Assigned"
		elif action == "cancel":
			self.status = "Cancelled"
		self.save(ignore_permissions=True)
		return self

	def current_leg(self, idx=None):
		if idx:
			x = next((y for y in self.legs if y.idx == int(idx)), None)
		else:
			x = next((y for y in self.legs if y.status in ("In-Transit", "Arrived")), None) or next((y for y in self.legs if y.status == "Pending"), None)
		if not x or x.status == "Completed":
			frappe.throw(_("No open leg on trip {0}").format(self.name))
		return x

	def finish(self, now):
		self.status, self.end_time = "Delivered", now
		self.duration_hours = flt(time_diff_in_hours(now, self.start_time), 2) if self.start_time else 0
