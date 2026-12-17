# Copyright (c) 2026, Acube and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import add_days, add_months, flt, get_first_day, get_last_day, getdate, nowdate


class SupplyContract(Document):
	def validate(self):
		if getdate(self.to_date) < getdate(self.from_date):
			frappe.throw(_("To Date cannot be before From Date"))
		if flt(self.rate) <= 0:
			frappe.throw(_("Rate must be more than 0"))
		if self.pickup_site == self.delivery_site:
			frappe.throw(_("Pickup and delivery site are the same place"))

	def period_loads(self, start, end):
		return frappe.get_all(
			"Material Supply Order",
			filters={"rate_contract": self.name, "docstatus": 1, "trip_status": "Delivered", "order_date": ["between", [start, end]]},
			fields=["name", "delivery_qty", "actual_delivery_qty"],
		)

	def period_bookings(self, start, end):
		"""Delivered transport bookings made under this contract: each vehicle line is a trip, cargo weight gives the tons."""
		out = []
		for name in frappe.get_all("Transport Booking", filters={"supply_contract": self.name, "status": "Delivered", "booking_date": ["between", [start, end]]}, pluck="name"):
			trips = frappe.db.count("Transport Booking Vehicle", {"parent": name, "parenttype": "Transport Booking"})
			kg = sum(flt(w) for w in frappe.get_all("Transport Booking Cargo", filters={"parent": name, "parenttype": "Transport Booking"}, pluck="weight_kg"))
			out.append(frappe._dict(name=name, trips=trips, qty=kg / 1000))
		return out

	@frappe.whitelist()
	def bill_period(self, period_start, period_end):
		"""One Sales Invoice for every delivered load of the period: trips x rate, or actual MT x rate."""
		start, end = getdate(period_start), getdate(period_end)
		if any(getdate(p.period_start) == start for p in self.periods):
			frappe.throw(_("Period starting {0} is already billed").format(start))
		loads = self.period_loads(start, end)
		bookings = self.period_bookings(start, end)
		trips = len(loads) + sum(b.trips for b in bookings)
		qty = sum(flt(l.actual_delivery_qty) or flt(l.delivery_qty) for l in loads) + sum(b.qty for b in bookings)
		bill_qty = trips if self.billing_basis == "Per Trip" else qty
		invoice = None
		if bill_qty:
			from a3_logiware.a3_logiware.doctype.material_supply_order.material_supply_order import insert_and_submit

			si = frappe.new_doc("Sales Invoice")
			si.update({"customer": self.customer, "company": company(), "posting_date": min(end, getdate(nowdate())),
				"set_posting_time": 1, "po_no": self.job_no, "remarks": f"{self.name} {start} to {end}"})
			si.append("items", {"item_code": self.delivery_item, "qty": bill_qty, "rate": self.rate,
				"description": f"{self.delivery_item} - {self.billing_basis} {start} to {end} ({trips} trips)"})
			insert_and_submit(si)
			invoice = si.name
			for l in loads:
				frappe.db.set_value("Material Supply Order", l.name, {"sales_invoice": invoice, "status": "Invoiced"})
			for b in bookings:
				frappe.db.set_value("Transport Booking", b.name, {"sales_invoice": invoice, "status": "Invoiced"})
		self.append("periods", {"period_start": start, "period_end": end, "trips": trips, "qty": qty,
			"amount": flt(bill_qty * flt(self.rate), 2), "sales_invoice": invoice})
		self.save(ignore_permissions=True)
		return invoice


def company():
	return frappe.db.get_single_value("Logiware Settings", "company") or frappe.defaults.get_global_default("company")


def month_end_rollover():
	"""Daily: bill every finished calendar month of an active contract that has no period row yet."""
	today = getdate(nowdate())
	for name in frappe.get_all("Supply Contract", filters={"status": "Active"}, pluck="name"):
		c = frappe.get_doc("Supply Contract", name)
		start = get_first_day(c.from_date)
		while start <= getdate(c.to_date):
			end = min(get_last_day(start), getdate(c.to_date))
			if end >= today:
				break
			if not any(getdate(p.period_start) == max(start, getdate(c.from_date)) for p in c.periods):
				c.bill_period(max(start, getdate(c.from_date)), end)
			start = add_months(start, 1)
		if getdate(c.to_date) < today:
			c.db_set("status", "Closed")
