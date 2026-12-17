# Copyright (c) 2026, Acube and contributors

import frappe
from frappe import _

AMOUNTS = ["sale_amount", "purchase_amount", "mileage_cost", "driver_cost", "depreciation_cost", "net_profit"]


def execute(filters=None):
	columns = [
		{"fieldname": "name", "label": _("Order"), "fieldtype": "Link", "options": "Material Supply Order", "width": 140},
		{"fieldname": "order_date", "label": _("Date"), "fieldtype": "Date", "width": 95},
		{"fieldname": "provision", "label": _("Provision"), "fieldtype": "Data", "width": 120},
		{"fieldname": "status", "label": _("Status"), "fieldtype": "Data", "width": 90},
		{"fieldname": "pickup_party", "label": _("Pickup"), "fieldtype": "Data", "width": 170},
		{"fieldname": "delivery", "label": _("Delivery"), "fieldtype": "Data", "width": 170},
		{"fieldname": "delivery_item", "label": _("Item"), "fieldtype": "Link", "options": "Item", "width": 140},
		{"fieldname": "qty", "label": _("Qty"), "fieldtype": "Float", "width": 70},
		{"fieldname": "vehicle", "label": _("Vehicle"), "fieldtype": "Link", "options": "Vehicle", "width": 100},
		{"fieldname": "driver_name", "label": _("Driver"), "fieldtype": "Data", "width": 160},
		{"fieldname": "distance_km", "label": _("KM"), "fieldtype": "Float", "width": 60},
	] + [
		{"fieldname": f, "label": _(l), "fieldtype": "Currency", "width": 105}
		for f, l in zip(AMOUNTS, ["SO Amount", "PO Amount", "Mileage", "Driver", "Depreciation", "Net Profit"])
	]
	return columns, get_data(filters or {})


def get_data(filters):
	f = {"docstatus": ["<", 2]}
	if filters.get("from_date") and filters.get("to_date"):
		f["order_date"] = ["between", [filters["from_date"], filters["to_date"]]]
	for key in ("provision", "vehicle", "driver", "status"):
		if filters.get(key):
			f[key] = filters[key]
	if filters.get("customer"):
		f["delivery_party"] = filters["customer"]
	if filters.get("supplier"):
		f["pickup_party"] = filters["supplier"]
		f["pickup_party_type"] = "Supplier"
	rows = frappe.get_all(
		"Material Supply Order", filters=f, order_by="order_date desc, name desc",
		fields=["name", "order_date", "provision", "status", "pickup_party", "delivery_party", "delivery_site",
			"delivery_item", "delivery_qty", "actual_delivery_qty", "vehicle", "driver_name", "distance_km", *AMOUNTS],
	)
	for r in rows:
		r.delivery = r.delivery_party or r.delivery_site
		r.qty = r.actual_delivery_qty or r.delivery_qty
	return rows
