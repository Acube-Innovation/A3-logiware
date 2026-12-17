"""Transport Booking: one customer job, one row per vehicle (pickup -> drop), priced from the transport tariff.

A draft Sales Order follows the booking's billable lines; it is submitted and invoiced from Completed Jobs.
"""

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import cint, flt, getdate

ACTIVE_TRIP = ("Assigned", "Acknowledged", "In-Transit", "On Hold")
STARTED_TRIP = ("In-Transit", "Delivered", "Closed")
LOCKED = ("Delivered", "Invoiced", "Cancelled")


class TransportBooking(Document):
	def validate(self):
		if not self.company:
			self.company = frappe.db.get_single_value("Logiware Settings", "company")
		if self.valid_upto and getdate(self.valid_upto) < getdate(self.booking_date):
			frappe.throw(_("Valid Upto cannot be before the booking date"))
		if self.job_owner and frappe.db.exists("Contact", self.job_owner):
			linked = frappe.db.exists("Dynamic Link", {"parenttype": "Contact", "parent": self.job_owner, "link_doctype": "Customer", "link_name": self.customer})
			if not linked:
				frappe.throw(_("Job owner {0} is not a contact of {1}").format(self.job_owner, self.customer))
		for c in self.cargo:
			if cint(c.count) <= 0:
				frappe.throw(_("Cargo line {0}: count must be more than 0").format(c.idx))
			c.volume_cbm = flt(c.length_cm) * flt(c.width_cm) * flt(c.height_cm) * cint(c.count) / 1_000_000
		self.check_material_request()
		self.check_booking_type()
		self.price_lines()
		self.set_totals()

	def check_booking_type(self):
		"""A route only pre-fills the lanes; a project contract also fixes the price and bills the loads monthly."""
		self.booking_type = self.booking_type or "New Booking"
		if self.booking_type != "Predefined Route":
			self.supply_route = None
		if self.booking_type != "Project Booking":
			self.supply_contract = None
		if self.booking_type == "Predefined Route":
			if not self.supply_route:
				frappe.throw(_("Pick the predefined route"))
			r = frappe.db.get_value("Supply Route", self.supply_route, ["disabled", "customer"], as_dict=True)
			if not r or r.disabled:
				frappe.throw(_("Route {0} is not available").format(self.supply_route))
			if r.customer and r.customer != self.customer:
				frappe.throw(_("Route {0} is for {1}, not {2}").format(self.supply_route, r.customer, self.customer))
		elif self.booking_type == "Project Booking":
			c = self.contract()
			if not c:
				frappe.throw(_("Pick the project contract"))
			if c.status != "Active":
				frappe.throw(_("Contract {0} is {1}").format(c.name, c.status))
			if c.customer != self.customer:
				frappe.throw(_("Contract {0} is for {1}, not {2}").format(c.name, c.customer, self.customer))
			if not (getdate(c.from_date) <= getdate(self.booking_date) <= getdate(c.to_date)):
				frappe.throw(_("Booking date is outside contract {0} ({1} to {2})").format(c.name, c.from_date, c.to_date))
			if self.services:
				frappe.throw(_("Extra services can't be billed through contract {0}; remove them or make a normal booking").format(c.name))
			if c.billing_basis == "Per MT" and self.vehicles and self.cargo_tons() <= 0:  # asked once trucks are priced
				frappe.throw(_("Contract {0} bills per MT: enter the cargo weight").format(c.name))

	def contract(self):
		return frappe.get_cached_doc("Supply Contract", self.supply_contract) if self.booking_type == "Project Booking" and self.supply_contract else None

	def cargo_tons(self):
		return sum(flt(c.weight_kg) for c in self.cargo) / 1000

	def check_material_request(self):
		if not self.material_request:
			return
		mr = frappe.db.get_value("Customer Material Request", self.material_request, ["customer", "status", "transport_booking"], as_dict=True)
		if not mr:
			frappe.throw(_("Material request {0} not found").format(self.material_request))
		if mr.customer != self.customer:
			frappe.throw(_("Material request {0} is for {1}, not {2}").format(self.material_request, mr.customer, self.customer))
		if (mr.transport_booking and mr.transport_booking != self.name) or mr.status == "Cancelled":
			frappe.throw(_("Material request {0} is already {1}").format(self.material_request, mr.transport_booking or mr.status))

	def price_lines(self):
		"""Fill empty prices from the tariff (customer's own first, then standard); a price typed in is kept."""
		from a3_logiware.transport import lane_rate, service_rate

		c = self.contract()
		for v in self.vehicles:
			if v.pickup == v.drop:
				frappe.throw(_("Vehicle line {0}: pickup and drop are the same place").format(v.idx))
			if c:  # contract rate always wins: per trip, or the booking's tons shared over its trucks
				v.cost = flt(c.rate) if c.billing_basis == "Per Trip" else flt(flt(c.rate) * self.cargo_tons() / len(self.vehicles), 2)
				continue
			if not flt(v.cost):
				v.cost = lane_rate(self.customer, v.pickup, v.drop, v.vehicle_type)
			if flt(v.cost) < 0:
				frappe.throw(_("Vehicle line {0}: cost cannot be negative").format(v.idx))
		for s in self.services:
			if not 1 <= cint(s.vehicle_row) <= len(self.vehicles):
				frappe.throw(_("Service line {0}: vehicle line {1} does not exist").format(s.idx, s.vehicle_row))
			if flt(s.qty) <= 0:
				frappe.throw(_("Service line {0}: quantity must be more than 0").format(s.idx))
			if not flt(s.rate):
				s.rate = service_rate(self.customer, s.service_item)
			s.amount = flt(s.qty) * flt(s.rate)

	def set_totals(self):
		from a3_logiware.transport import tax_rate

		self.net_total = sum(flt(line["amount"]) for line in self.billing_lines())
		self.tax_total = flt(self.net_total * tax_rate(self.company) / 100, 2)
		self.grand_total = self.net_total + self.tax_total

	def billing_lines(self):
		"""One line per priced vehicle row, then one per service: what the Sales Order and invoice carry."""
		if self.booking_type == "Project Booking":
			return []  # billed by the contract's period invoice, not on its own
		item = frappe.db.get_single_value("Logiware Settings", "transport_item")
		lines = []
		for v in self.vehicles:
			if flt(v.cost):
				desc = f"{v.vehicle_type}: {v.pickup} → {v.drop}" + (f" ({v.vehicle})" if v.vehicle else "") + (f"\n{v.remark}" if v.remark else "")
				lines.append({"item_code": item, "description": desc, "qty": 1, "rate": flt(v.cost), "amount": flt(v.cost), "vehicle_row": v.idx})
		for s in self.services:
			if flt(s.amount):
				desc = f"{s.service_item} at {s.side.lower()} of line {s.vehicle_row}" + (f" ({s.crew})" if s.crew else "")
				lines.append({"item_code": s.service_item, "description": desc, "qty": flt(s.qty), "rate": flt(s.rate), "amount": flt(s.amount), "vehicle_row": s.vehicle_row})
		return lines

	def on_update(self):
		before = self.get_doc_before_save()
		if before and before.material_request and before.material_request != self.material_request:
			release_request(before.material_request)
		if self.material_request:
			frappe.db.set_value("Customer Material Request", self.material_request, {"status": "Booked", "transport_booking": self.name})
		self.sync_sales_order()

	def sync_sales_order(self):
		"""Keep one draft Sales Order in step with the billable lines. A submitted order is never touched."""
		if self.status in ("Cancelled", "Invoiced"):
			return
		so_name = self.sales_order or frappe.db.get_value("Sales Order", {"transport_booking": self.name, "docstatus": ["<", 2]})
		so = frappe.get_doc("Sales Order", so_name) if so_name else None
		if so and so.docstatus == 1:
			return
		lines = self.billing_lines()
		if not lines:
			self.db_set("sales_order", None)
			if so:
				frappe.delete_doc("Sales Order", so.name, ignore_permissions=True)
			return
		if any(not x["item_code"] for x in lines):
			frappe.throw(_("Set the Transport Charge Item in Logiware Settings before pricing bookings"))
		so = so or frappe.new_doc("Sales Order")
		so.update({"customer": self.customer, "company": self.company, "transaction_date": self.booking_date,
			"delivery_date": max(getdate(self.booking_date), getdate(self.valid_upto or self.booking_date)),
			"transport_booking": self.name, "po_no": self.job_number, "order_type": "Sales",
			"cost_center": self.cost_center, "project": self.project})
		so.set("items", [])
		for x in lines:
			so.append("items", {"item_code": x["item_code"], "description": x["description"], "qty": x["qty"], "rate": x["rate"],
				"delivery_date": so.delivery_date, "cost_center": self.cost_center, "project": self.project})
		so.flags.ignore_permissions = True
		so.set_missing_values()
		if not so.taxes:
			so.set_taxes()
		so.calculate_taxes_and_totals()
		so.save()
		if self.sales_order != so.name:
			self.db_set("sales_order", so.name)

	def sync_status(self):
		"""Booking status follows its trips; Invoiced and Cancelled are final."""
		if self.status in ("Invoiced", "Cancelled"):
			return
		states = [r.trip_status for r in self.vehicles if r.trip and r.trip_status not in ("Cancelled", None, "")]
		if not states:
			status = "New"
		elif len(states) == len(self.vehicles) and all(s in ("Delivered", "Closed") for s in states):
			status = "Delivered"
		elif any(s in ("In-Transit", "Delivered", "Closed") for s in states):
			status = "In-Transit"
		else:
			status = "Vehicle Assigned"
		if status != self.status:
			self.db_set("status", status)

	def trips(self):
		return frappe.get_all("Transport Trip", filters={"booking": self.name}, pluck="name")

	def cancel_booking(self):
		if self.status == "Invoiced" or (self.sales_invoice and frappe.db.get_value("Sales Invoice", self.sales_invoice, "docstatus") == 1):
			frappe.throw(_("{0} is already invoiced; cancel the invoice first").format(self.name))
		for t in self.trips():
			trip = frappe.get_doc("Transport Trip", t)
			if trip.status in STARTED_TRIP:
				frappe.throw(_("Trip {0} has already started. Finish it first.").format(t))
			if trip.status in ACTIVE_TRIP:
				trip.status = "Cancelled"
				trip.save(ignore_permissions=True)
		so_name = self.sales_order
		self.db_set({"status": "Cancelled", "sales_order": None})
		release_request(self.material_request)
		if so_name:
			so = frappe.get_doc("Sales Order", so_name)
			if so.docstatus == 1:
				so.flags.ignore_permissions = True
				so.cancel()
			elif so.docstatus == 0:
				frappe.delete_doc("Sales Order", so.name, ignore_permissions=True)

	def on_trash(self):
		"""Delete only what never left the yard: no started trip, no submitted order, no invoice."""
		for t in frappe.get_all("Transport Trip", filters={"booking": self.name}, fields=["name", "status"]):
			if t.status in STARTED_TRIP:
				frappe.throw(_("Cannot delete {0}: trip {1} has already started").format(self.name, t.name))
		if self.sales_invoice or frappe.db.exists("Sales Order", {"transport_booking": self.name, "docstatus": 1}):
			frappe.throw(_("Cannot delete {0}: it has a submitted order or invoice. Cancel the booking instead.").format(self.name))
		self.db_set("sales_order", None)
		release_request(self.material_request)
		for t in frappe.get_all("Transport Trip", filters={"booking": self.name}, pluck="name"):
			frappe.delete_doc("Transport Trip", t, ignore_permissions=True, force=True)
		for so in frappe.get_all("Sales Order", filters={"transport_booking": self.name, "docstatus": 0}, pluck="name"):
			frappe.delete_doc("Sales Order", so, ignore_permissions=True)
		for so in frappe.get_all("Sales Order", filters={"transport_booking": self.name, "docstatus": 2}, pluck="name"):
			frappe.db.set_value("Sales Order", so, "transport_booking", None)


def release_request(name):
	"""A material request whose booking went away can be booked again."""
	if name and frappe.db.exists("Customer Material Request", name):
		frappe.db.set_value("Customer Material Request", name, {"status": "Open", "transport_booking": None})
