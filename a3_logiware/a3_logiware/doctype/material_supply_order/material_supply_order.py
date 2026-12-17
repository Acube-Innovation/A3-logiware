# Copyright (c) 2026, Acube and contributors
# For license information, please see license.txt

import json
from math import asin, cos, radians, sin, sqrt

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import flt, getdate, now_datetime, nowdate

TRIP_STATUSES = ["Assigned", "Acknowledged", "In Transit", "Delivered"]


class MaterialSupplyOrder(Document):
	def validate(self):
		self.apply_route_or_contract()
		self.fill_rates()
		self.validate_points()
		if not flt(self.distance_km):
			self.distance_km = compute_distance(self)
		self.calculate_costs()
		self.set_status()

	def before_update_after_submit(self):
		self.calculate_costs()
		self.set_status()

	def on_submit(self):
		self.make_sales_order()
		self.make_purchase_order()
		self.set_status()
		self.db_update()

	def on_cancel(self):
		for dt, field in (("Sales Invoice", "sales_invoice"), ("Purchase Invoice", "purchase_invoice")):
			if self.get(field) and frappe.db.get_value(dt, self.get(field), "docstatus") == 1:
				frappe.throw(_("Cancel {0} {1} first").format(dt, self.get(field)))
		for dt, field in (("Sales Order", "sales_order"), ("Purchase Order", "purchase_order")):
			name = self.get(field)
			if name and frappe.db.get_value(dt, name, "docstatus") == 1:
				d = frappe.get_doc(dt, name)
				d.flags.ignore_permissions = True
				d.cancel()
		self.db_set("status", "Cancelled")

	# ----- defaults -----
	def apply_route_or_contract(self):
		"""Predefined route / project contract fill the points, items and rates (only empty fields)."""
		src = None
		if self.provision == "Predefined Route" and self.supply_route:
			src = frappe.get_cached_doc("Supply Route", self.supply_route)
			if src.customer and not self.delivery_party:
				self.delivery_party_type, self.delivery_party = "Customer", src.customer
		elif self.provision == "Project Booking" and self.rate_contract:
			src = frappe.get_cached_doc("Supply Contract", self.rate_contract)
			self.delivery_party_type, self.delivery_party = "Customer", src.customer
			self.sale_rate = src.rate  # contract rate always wins
		if not src:
			return
		if src.supplier and not self.pickup_party:
			self.pickup_party_type, self.pickup_party = "Supplier", src.supplier
		for f in ("pickup_site", "delivery_site", "pickup_item", "delivery_item", "buy_rate", "sale_rate", "distance_km"):
			if src.get(f) and not self.get(f):
				self.set(f, src.get(f))

	def fill_rates(self):
		if not flt(self.sale_rate) and self.sales_customer():
			self.sale_rate = get_item_rate(self.delivery_item, "selling", self.sales_customer())
		if not flt(self.buy_rate) and self.pickup_party_type == "Supplier":
			self.buy_rate = get_item_rate(self.pickup_item, "buying", self.pickup_party)

	def sales_customer(self):
		"""Who the Sales Order goes to: the delivery customer, else the pickup customer (removal service)."""
		if self.delivery_party_type == "Customer":
			return self.delivery_party
		if self.pickup_party_type == "Customer":
			return self.pickup_party

	# ----- validation -----
	def validate_points(self):
		if flt(self.pickup_qty) <= 0 or flt(self.delivery_qty) <= 0:
			frappe.throw(_("Pickup and delivery quantities must be greater than 0"))
		for f in ("start_yard", "return_yard"):
			if not frappe.db.get_value("Location", self.get(f), "is_company_yard"):
				frappe.throw(_("{0} must be a company yard").format(self.meta.get_label(f)))
		if self.delivery_party_type == "Dumpyard":
			if not frappe.db.get_value("Location", self.delivery_site, "is_dumpyard"):
				frappe.throw(_("Delivery site {0} is not a dumpyard").format(self.delivery_site))
			self.delivery_party = None
		self.check_site_party(self.pickup_site, self.pickup_party_type, self.pickup_party)
		if self.delivery_party_type == "Customer":
			self.check_site_party(self.delivery_site, "Customer", self.delivery_party)
		if not self.driver:
			frappe.throw(_("Vehicle {0} has no driver").format(self.vehicle))
		if self.delivery_party_type == "Dumpyard" and self.pickup_party_type == "Company":
			frappe.throw(_("Nothing to bill: a company-yard load to the dumpyard has no customer or supplier"))

	def check_site_party(self, site, party_type, party):
		loc = frappe.db.get_value("Location", site, ["party_type", "party", "is_company_yard"], as_dict=True)
		if not loc:
			frappe.throw(_("Site {0} not found").format(site))
		if party_type == "Company":
			if not loc.is_company_yard:
				frappe.throw(_("{0} is not a company yard").format(site))
		elif loc.party and (loc.party_type != party_type or loc.party != party):
			frappe.throw(_("Site {0} belongs to {1}, not {2}").format(site, loc.party, party))

	# ----- costing -----
	def calculate_costs(self):
		s = frappe.get_cached_doc("Logiware Settings")
		qty = flt(self.actual_delivery_qty) or flt(self.delivery_qty)
		has_sale = bool(self.sales_customer()) or self.provision == "Project Booking"
		self.sale_amount = flt(qty * flt(self.sale_rate), 2) if has_sale else 0
		if self.provision == "Project Booking" and self.rate_contract:
			if frappe.db.get_value("Supply Contract", self.rate_contract, "billing_basis") == "Per Trip":
				self.sale_amount = flt(self.sale_rate, 2)
		self.purchase_amount = flt(flt(self.pickup_qty) * flt(self.buy_rate), 2) if self.pickup_party_type == "Supplier" else 0
		self.mileage_cost = flt(flt(self.distance_km) * flt(s.cost_per_km), 2)
		self.driver_cost = flt(s.driver_cost_per_trip, 2)
		self.depreciation_cost = flt(s.vehicle_depreciation_per_trip, 2)
		self.net_profit = flt(
			self.sale_amount - self.purchase_amount - self.mileage_cost - self.driver_cost - self.depreciation_cost, 2
		)

	def set_status(self):
		if self.docstatus == 0:
			self.status = "Draft"
		elif self.docstatus == 2:
			self.status = "Cancelled"
		elif self.sales_invoice:
			self.status = "Invoiced"
		elif self.trip_status == "Delivered":
			self.status = "Delivered"
		elif self.trip_status == "In Transit":
			self.status = "In Transit"
		else:
			self.status = "To Deliver"

	# ----- documents -----
	def make_sales_order(self):
		customer = self.sales_customer()
		# project loads are billed by the contract at period end, not one by one
		if not customer or self.provision == "Project Booking":
			return
		so = frappe.new_doc("Sales Order")
		so.update({
			"customer": customer, "company": self.company, "transaction_date": self.order_date,
			"delivery_date": self.order_date, "po_no": self.delivery_ref, "order_type": "Sales",
		})
		so.append("items", {
			"item_code": self.delivery_item, "qty": self.delivery_qty, "rate": self.sale_rate,
			"delivery_date": self.order_date,
		})
		insert_and_submit(so)
		self.sales_order = so.name

	def make_purchase_order(self):
		if self.pickup_party_type != "Supplier":
			return
		po = frappe.new_doc("Purchase Order")
		po.update({
			"supplier": self.pickup_party, "company": self.company, "transaction_date": self.order_date,
			"schedule_date": self.order_date, "order_confirmation_no": self.pickup_ref,
		})
		po.append("items", {
			"item_code": self.pickup_item, "qty": self.pickup_qty, "rate": self.buy_rate,
			"schedule_date": self.order_date,
		})
		insert_and_submit(po)
		self.purchase_order = po.name

	# ----- actions (desk buttons and the Logiware app) -----
	@frappe.whitelist()
	def set_trip_status(self, trip_status):
		if self.docstatus != 1 or trip_status not in TRIP_STATUSES[:-1]:
			frappe.throw(_("Use Record Delivery to deliver a submitted order"))
		self.trip_status = trip_status
		self.save()

	@frappe.whitelist()
	def record_delivery(self, actual_qty, delivery_ref=None):
		actual_qty = flt(actual_qty)
		if self.docstatus != 1 or actual_qty <= 0:
			frappe.throw(_("Submit the order and enter a delivered quantity greater than 0"))
		if self.sales_invoice:
			frappe.throw(_("Already invoiced"))
		if self.sales_order and actual_qty != flt(frappe.db.get_value("Sales Order Item", {"parent": self.sales_order}, "qty")):
			from erpnext.controllers.accounts_controller import update_child_qty_rate

			row = frappe.db.get_value("Sales Order Item", {"parent": self.sales_order}, ["name", "item_code", "rate"], as_dict=True)
			update_child_qty_rate("Sales Order", json.dumps([{
				"docname": row.name, "item_code": row.item_code, "qty": actual_qty, "rate": row.rate,
				"conversion_factor": 1, "uom": self.delivery_uom, "delivery_date": str(self.order_date),
			}]), self.sales_order)
		if delivery_ref and self.sales_order:
			frappe.db.set_value("Sales Order", self.sales_order, "po_no", delivery_ref)
		self.actual_delivery_qty = actual_qty
		self.delivery_ref = delivery_ref or self.delivery_ref
		self.trip_status = "Delivered"
		self.delivered_on = now_datetime()
		self.save()

	@frappe.whitelist()
	def make_invoices(self):
		"""Sales Invoice from the SO and Purchase Invoice from the PO, submitted, linked back."""
		if self.docstatus != 1:
			frappe.throw(_("Submit the order first"))
		if self.sales_order and not self.sales_invoice:
			from erpnext.selling.doctype.sales_order.sales_order import make_sales_invoice

			si = make_sales_invoice(self.sales_order)
			si.posting_date = max(getdate(nowdate()), getdate(self.order_date))
			insert_and_submit(si, missing=False)
			self.sales_invoice = si.name
		if self.purchase_order and not self.purchase_invoice:
			from erpnext.buying.doctype.purchase_order.purchase_order import make_purchase_invoice

			pi = make_purchase_invoice(self.purchase_order)
			pi.bill_no = self.pickup_ref
			insert_and_submit(pi, missing=False)
			self.purchase_invoice = pi.name
		self.save()


def insert_and_submit(doc, missing=True):
	doc.flags.ignore_permissions = True
	if missing:
		doc.set_missing_values()
		doc.set_taxes()  # the company's default VAT template
	doc.calculate_taxes_and_totals()
	doc.insert()
	doc.submit()


def get_item_rate(item_code, kind, party=None):
	"""Party-specific Item Price first, then the plain price-list rate."""
	if not item_code:
		return 0
	party_field = "customer" if kind == "selling" else "supplier"
	for filters in ({party_field: party}, {party_field: ("is", "not set")}):
		if filters[party_field] is None:
			continue
		rate = frappe.db.get_value("Item Price", {"item_code": item_code, kind: 1, **filters}, "price_list_rate")
		if rate:
			return rate
	return 0


def haversine_km(a, b):
	lat1, lon1, lat2, lon2 = map(radians, (a[0], a[1], b[0], b[1]))
	h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
	return 2 * 6371 * asin(sqrt(h))


def compute_distance(doc):
	"""Start -> pickup -> delivery (-> return yard when the setting is on), in road km."""
	s = frappe.get_cached_doc("Logiware Settings")
	sites = [doc.start_yard, doc.pickup_site, doc.delivery_site]
	if s.count_return_leg:
		sites.append(doc.return_yard)
	points = []
	for site in sites:
		lat, lng = frappe.db.get_value("Location", site, ["latitude", "longitude"]) or (0, 0)
		if not (lat and lng):
			return 0
		points.append((lat, lng))
	# shortcut: straight line x road factor; swap in a routing API (OSRM / Google Directions) here for real road km
	return flt(sum(haversine_km(points[i], points[i + 1]) for i in range(len(points) - 1)) * flt(s.road_factor or 1.3), 1)


@frappe.whitelist()
def preview(doc):
	"""Defaults, rates, distance and profit for an unsaved order (the order screen's live costing)."""
	d = frappe.get_doc(json.loads(doc) if isinstance(doc, str) else doc)
	d.apply_route_or_contract()
	d.fill_rates()
	if not flt(d.distance_km) and d.start_yard and d.pickup_site and d.delivery_site:
		d.distance_km = compute_distance(d)
	if d.vehicle and not d.driver:
		d.driver = frappe.db.get_value("Vehicle", d.vehicle, "employee")
	d.calculate_costs()
	return d.as_dict()
