"""JSON API behind the A3 Logiware front end (/logiware). Every call runs as the logged-in user."""

import json

import frappe
from frappe import _
from frappe.utils import add_days, flt, get_first_day, nowdate

MSO = "Material Supply Order"
ORDER_LIST_FIELDS = [
	"name", "order_date", "provision", "status", "trip_status", "pickup_party", "pickup_site", "delivery_party",
	"delivery_site", "delivery_item", "delivery_qty", "actual_delivery_qty", "delivery_uom", "vehicle", "driver_name",
	"sale_amount", "net_profit", "docstatus",
]


def _parse(v):
	return json.loads(v) if isinstance(v, str) else (v or {})


@frappe.whitelist()
def boot():
	"""Masters the order screen needs, in one round trip."""
	user = frappe.session.user
	roles = frappe.get_roles(user)
	settings = frappe.get_cached_doc("Logiware Settings")
	return {
		"user": {"name": user, "full_name": frappe.utils.get_fullname(user), "image": frappe.db.get_value("User", user, "user_image"),
			"is_manager": "Material Supply Manager" in roles or "System Manager" in roles,
			"can_invoice": bool({"Material Supply Manager", "Accounts User", "System Manager"} & set(roles))},
		"company": settings.company,
		"currency": frappe.db.get_value("Company", settings.company, "default_currency") if settings.company else "SAR",
		"settings": {k: settings.get(k) for k in ("default_start_yard", "cost_per_km", "driver_cost_per_trip", "vehicle_depreciation_per_trip", "count_return_leg")},
		"sites": frappe.get_list("Location", fields=["name", "is_company_yard", "is_dumpyard", "party_type", "party", "latitude", "longitude"],
			filters={"is_group": 0}, limit_page_length=0, order_by="name"),
		"customers": frappe.get_list("Customer", pluck="name", filters={"disabled": 0}, limit_page_length=0, order_by="name"),
		"suppliers": frappe.get_list("Supplier", pluck="name", filters={"disabled": 0}, limit_page_length=0, order_by="name"),
		"items": frappe.get_list("Item", fields=["name", "stock_uom"], filters={"disabled": 0, "is_sales_item": 1}, limit_page_length=0, order_by="name"),
		"vehicles": frappe.get_list("Vehicle", fields=["name", "employee", "plate_full"], limit_page_length=0, order_by="name"),
		"drivers": frappe.get_list("Employee", fields=["name", "employee_name", "default_vehicle"], filters={"status": "Active"}, limit_page_length=0, order_by="employee_name"),
		"routes": frappe.get_list("Supply Route", fields=["name", "route_name", "customer", "supplier", "pickup_site", "delivery_site", "distance_km", "sale_rate", "buy_rate", "pickup_item", "delivery_item"],
			filters={"disabled": 0}, limit_page_length=0, order_by="route_name"),
		"contracts": frappe.get_list("Supply Contract", fields=["name", "customer", "job_no", "billing_basis", "rate", "from_date", "to_date", "pickup_site", "delivery_site", "supplier", "delivery_item"],
			filters={"status": "Active"}, limit_page_length=0),
	}


@frappe.whitelist()
def dashboard():
	today = nowdate()
	month_start = get_first_day(today)
	submitted = {"docstatus": 1}

	def total(field, filters):
		return flt(frappe.get_list(MSO, filters=filters, fields=[f"sum({field}) as v"])[0].v)

	month = {**submitted, "order_date": [">=", month_start]}
	since = add_days(today, -13)
	daily = frappe.get_list(MSO, filters={**submitted, "order_date": [">=", since]}, group_by="order_date",
		fields=["order_date", "count(name) as trips", "sum(sale_amount) as revenue", "sum(net_profit) as profit"], order_by="order_date")
	by_day = {str(d.order_date): d for d in daily}
	series = []
	for i in range(14):
		day = str(add_days(since, i))
		d = by_day.get(day) or {}
		series.append({"date": day, "trips": d.get("trips") or 0, "revenue": flt(d.get("revenue")), "profit": flt(d.get("profit"))})
	return {
		"kpi": {
			"orders_month": frappe.db.count(MSO, month),
			"revenue_month": total("sale_amount", month),
			"profit_month": total("net_profit", month),
			"mt_month": sum(flt(r.actual_delivery_qty) or flt(r.delivery_qty) for r in frappe.get_list(
				MSO, filters={**month, "delivery_uom": "Metric Ton"}, fields=["delivery_qty", "actual_delivery_qty"], limit_page_length=0)),
			"trips_today": frappe.db.count(MSO, {**submitted, "order_date": today}),
			"open_trips": frappe.db.count(MSO, {**submitted, "trip_status": ["!=", "Delivered"]}),
			"drafts": frappe.db.count(MSO, {"docstatus": 0}),
		},
		"status": frappe.get_list(MSO, filters={"docstatus": ["<", 2]}, group_by="status", fields=["status", "count(name) as n"]),
		"provision": frappe.get_list(MSO, filters=month, group_by="provision", fields=["provision", "count(name) as n", "sum(net_profit) as profit"]),
		"series": series,
		"top_customers": frappe.get_list(MSO, filters={**month, "delivery_party": ["is", "set"]}, group_by="delivery_party",
			fields=["delivery_party as customer", "count(name) as trips", "sum(sale_amount) as revenue", "sum(net_profit) as profit"],
			order_by="revenue desc", limit_page_length=5),
		"recent": frappe.get_list(MSO, fields=ORDER_LIST_FIELDS, order_by="creation desc", limit_page_length=8),
	}


@frappe.whitelist()
def orders(status=None, provision=None, search=None, limit=100):
	filters = {}
	if status:
		filters["status"] = status
	if provision:
		filters["provision"] = provision
	or_filters = None
	if search:
		like = ["like", f"%{search}%"]
		or_filters = {f: like for f in ("name", "pickup_party", "delivery_party", "delivery_site", "vehicle", "driver_name", "delivery_ref", "pickup_ref")}
	return frappe.get_list(MSO, fields=ORDER_LIST_FIELDS, filters=filters, or_filters=or_filters,
		order_by="order_date desc, name desc", limit_page_length=min(int(limit), 500))


@frappe.whitelist()
def order(name):
	doc = frappe.get_doc(MSO, name)
	doc.check_permission("read")
	return doc.as_dict()


@frappe.whitelist()
def save_order(doc, submit=0):
	"""Create or update a draft order; optionally submit it (creates the SO / PO)."""
	data = _parse(doc)
	data["doctype"] = MSO
	if data.get("name") and frappe.db.exists(MSO, data["name"]):
		d = frappe.get_doc(MSO, data["name"])
		if d.docstatus != 0:
			frappe.throw(_("Only draft orders can be edited"))
		d.update({k: v for k, v in data.items() if k not in ("name", "docstatus", "status", "owner", "creation", "modified")})
		d.save()
	else:
		data.pop("name", None)
		d = frappe.get_doc(data).insert()
	if int(submit):
		d.submit()
	return d.as_dict()


@frappe.whitelist()
def order_action(name, action, args=None):
	args = _parse(args)
	doc = frappe.get_doc(MSO, name)
	if action == "submit":
		doc.submit()
	elif action == "cancel":
		doc.cancel()
	elif action == "set_trip_status":
		doc.check_permission("write")
		doc.set_trip_status(args.get("trip_status"))
	elif action == "record_delivery":
		doc.check_permission("write")
		doc.record_delivery(args.get("actual_qty"), args.get("delivery_ref"))
	elif action == "make_invoices":
		# billing is a manager / accounts job; operators book and deliver
		frappe.only_for(["Material Supply Manager", "Accounts User", "System Manager"])
		doc.make_invoices()
	elif action == "delete":
		frappe.delete_doc(MSO, name)
		return {}
	else:
		frappe.throw(_("Unknown action {0}").format(action))
	return frappe.get_doc(MSO, name).as_dict()


@frappe.whitelist()
def preview(doc):
	from a3_logiware.a3_logiware.doctype.material_supply_order.material_supply_order import preview as _preview

	return _preview(doc)


@frappe.whitelist()
def contracts():
	out = frappe.get_list("Supply Contract", fields=["*"], order_by="from_date desc", limit_page_length=0)
	for c in out:
		c.periods = frappe.get_all("Supply Contract Period", filters={"parent": c.name}, fields=["*"], order_by="period_start")
		c.loads = frappe.db.count(MSO, {"rate_contract": c.name, "docstatus": 1})
		c.bookings = frappe.db.count("Transport Booking", {"supply_contract": c.name, "status": ["!=", "Cancelled"]})
	return out


CONTRACT_FIELDS = ("customer", "job_no", "from_date", "to_date", "billing_basis", "rate", "pickup_site", "supplier", "pickup_item", "buy_rate",
	"delivery_site", "delivery_item", "distance_km")


@frappe.whitelist()
def save_contract(doc):
	"""New project contract from the Contracts screen; Supply Contract permissions decide who may create it."""
	data = _parse(doc)
	c = frappe.get_doc({"doctype": "Supply Contract", "status": "Active", **{k: data.get(k) or None for k in CONTRACT_FIELDS}})
	c.insert()
	return c.name


@frappe.whitelist()
def bill_contract_period(name, period_start, period_end):
	doc = frappe.get_doc("Supply Contract", name)
	doc.check_permission("write")
	return doc.bill_period(period_start, period_end)


@frappe.whitelist()
def profit_report(filters=None):
	from a3_logiware.a3_logiware.report.material_supply_profit.material_supply_profit import execute

	columns, data = execute(frappe._dict(_parse(filters)))
	return {"columns": columns, "data": data}
