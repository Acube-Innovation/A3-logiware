# Copyright (c) 2026, Acube and contributors

import frappe
from frappe import _


def execute(filters=None):
	filters = filters or {}
	columns = [
		{"fieldname": "order_date", "label": _("Date"), "fieldtype": "Date", "width": 100},
		{"fieldname": "vehicle", "label": _("Vehicle"), "fieldtype": "Link", "options": "Vehicle", "width": 110},
		{"fieldname": "driver_name", "label": _("Driver"), "fieldtype": "Data", "width": 220},
		{"fieldname": "trips", "label": _("Trips"), "fieldtype": "Int", "width": 70},
		{"fieldname": "km", "label": _("KM"), "fieldtype": "Float", "width": 80},
		{"fieldname": "revenue", "label": _("Revenue"), "fieldtype": "Currency", "width": 120},
		{"fieldname": "profit", "label": _("Net Profit"), "fieldtype": "Currency", "width": 120},
	]
	f = {"docstatus": 1}
	if filters.get("from_date") and filters.get("to_date"):
		f["order_date"] = ["between", [filters["from_date"], filters["to_date"]]]
	for key in ("vehicle", "driver"):
		if filters.get(key):
			f[key] = filters[key]
	data = frappe.get_all(
		"Material Supply Order", filters=f, group_by="order_date, vehicle, driver_name",
		order_by="order_date desc, vehicle",
		fields=["order_date", "vehicle", "driver_name", "count(name) as trips", "sum(distance_km) as km",
			"sum(sale_amount) as revenue", "sum(net_profit) as profit"],
	)
	return columns, data
