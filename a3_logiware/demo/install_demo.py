"""A3 Logiware demo data from the client's "Data" sheet (copied to client_data.json).

bench --site <site> execute a3_logiware.demo.install_demo.run      # safe to run twice
"""

import json
import os
import random
import re

import frappe
from frappe.utils import add_days, add_months, get_first_day, get_last_day, getdate, nowdate

from a3_logiware.setup import COMPANY, setup_company

DATA = json.load(open(os.path.join(os.path.dirname(__file__), "client_data.json")))
MSO = "Material Supply Order"
KHUMRA, HAZARAT, DUMP = "Khumra", "Hazarat", "Jeddah Municipal Dumpyard - Briman"
# the sheet's own example order
EX = {"supplier": "Awad Wasal (Sand Loading)", "customer": "Al-Kifah Co. (Falasteen Br.)", "vehicle": "4772 ZTB",
	"driver": "MUHAMMAD SALEEM DOST MUHAMMAD"}


def run(orders=True):
	rnd = random.Random(2026)
	setup_company()
	frappe.db.commit()
	masters(rnd)
	frappe.db.commit()
	if orders and not frappe.db.count(MSO):
		demo_orders(rnd)
		frappe.db.commit()
	users()
	frappe.db.commit()
	print("\nA3 Logiware demo ready on", frappe.local.site)
	print("  App:      http://%s:8010/logiware" % frappe.local.site)
	print("  Manager:  manager@logiware.localhost / demo@123")
	print("  Operator: ops@logiware.localhost / demo@123")
	print("  Orders:   %d" % frappe.db.count(MSO))


# ---------------- masters ----------------
def ensure(doctype, name, values, name_field=None):
	if frappe.db.exists(doctype, name):
		return frappe.get_doc(doctype, name)
	d = frappe.get_doc({"doctype": doctype, **({name_field: name} if name_field else {}), **values})
	d.insert(ignore_permissions=True)
	return d


def site(name, lat, lng, **flags):
	if frappe.db.exists("Location", name):
		frappe.db.set_value("Location", name, flags)
		return
	ensure("Location", name, {"latitude": lat, "longitude": lng, **flags}, "location_name")


def masters(rnd):
	frappe.db.set_single_value("Logiware Settings", {"company": COMPANY, "cost_per_km": 0.37, "driver_cost_per_trip": 82.5,
		"vehicle_depreciation_per_trip": 13, "road_factor": 1.3, "count_return_leg": 0})
	site(KHUMRA, 21.37, 39.22, is_company_yard=1, party_type="Company", party=COMPANY)
	site(HAZARAT, 21.45, 39.27, is_company_yard=1, party_type="Company", party=COMPANY)
	frappe.db.set_single_value("Logiware Settings", "default_start_yard", KHUMRA)
	site(DUMP, 21.62, 39.24, is_dumpyard=1)

	for name in DATA["items"]:
		uom = "Trip" if name.endswith("Trip") else "Metric Ton"
		ensure("Item", name, {"item_name": name, "item_group": "Services", "stock_uom": uom, "is_stock_item": 0,
			"is_sales_item": 1, "is_purchase_item": 1, "include_item_in_manufacturing": 0}, "item_code")
	trip_items = [i for i in DATA["items"] if i.endswith("Trip")]
	mt_items = [i for i in DATA["items"] if not i.endswith("Trip")]

	for s in DATA["suppliers"]:
		ensure("Supplier", s["name"], {"supplier_group": "Local", "supplier_type": "Company"}, "supplier_name")
		site(s["site"], round(rnd.uniform(21.30, 21.70), 5), round(rnd.uniform(39.10, 39.30), 5), party_type="Supplier", party=s["name"])
		for item in trip_items:
			price("Standard Buying", item, rnd.randrange(120, 181, 5), supplier=s["name"])
	for c in DATA["customers"]:
		ensure("Customer", c["name"], {"customer_group": "Commercial", "territory": "All Territories", "customer_type": "Company"}, "customer_name")
		site(c["site"], round(rnd.uniform(21.30, 21.70), 5), round(rnd.uniform(39.10, 39.30), 5), party_type="Customer", party=c["name"])
		for item in mt_items:
			price("Standard Selling", item, rnd.randrange(18, 26), customer=c["name"])
		for item in trip_items:
			price("Standard Selling", item, rnd.randrange(350, 601, 10), customer=c["name"])
	# the sheet example's exact rates
	price("Standard Buying", "Sand - Trip", 150, supplier=EX["supplier"], force=True)
	price("Standard Selling", "Sand - Metric Ton", 20, customer=EX["customer"], force=True)

	fleet()
	routes()
	contracts()


def price(price_list, item, rate, customer=None, supplier=None, force=False):
	filters = {"price_list": price_list, "item_code": item, "customer": customer, "supplier": supplier}
	name = frappe.db.get_value("Item Price", {k: v for k, v in filters.items() if v})
	if name:
		if force:
			frappe.db.set_value("Item Price", name, "price_list_rate", rate)
		return
	frappe.get_doc({"doctype": "Item Price", **{k: v for k, v in filters.items() if v}, "price_list_rate": rate}).insert(ignore_permissions=True)


def plate(text):
	"""'4772 ZTB م ط ب' -> '4772 ZTB' (Latin part for the record name; the full text stays on plate_full)."""
	return re.sub(r"[^\x00-\x7F]+", "", text).strip()


def fleet():
	for row in DATA["fleet"]:
		lp = plate(row["plate"])
		emp = frappe.db.get_value("Employee", {"employee_name": row["driver"], "company": COMPANY})
		if not emp:
			emp = frappe.get_doc({"doctype": "Employee", "first_name": row["driver"], "gender": "Male", "company": COMPANY,
				"date_of_birth": "1985-01-01", "date_of_joining": "2024-01-01", "status": "Active", "designation": None}).insert(ignore_permissions=True).name
		if not frappe.db.exists("Vehicle", lp):
			# a plate listed twice keeps its first driver as the vehicle default; the others list it as theirs
			frappe.get_doc({"doctype": "Vehicle", "license_plate": lp, "plate_full": row["plate"], "make": "Tipper",
				"model": "Tipper Truck", "last_odometer": 0, "fuel_type": "Diesel", "uom": "Litre", "employee": emp}).insert(ignore_permissions=True)
		frappe.db.set_value("Employee", emp, "default_vehicle", lp)


ROUTES = [
	("Wasal → Al Kifa Falasteen", EX["supplier"], "Wasal Site", EX["customer"], "Al Kifa Falasteen Site", "Sand - Trip", "Sand - Metric Ton", 72, 20, 150),
	("Abu Sultan → Conmix Khumra", "Abu Sultan (SAND LOADING)", "Abu Sultan Site", "Conmix for Ready Mix Concrete Co.(Khumra)", "Conmix Khumra Site", "Sand - Trip", "Sand - Metric Ton", 38, 21, 140),
	("Al-Rawafid → Premco JCD Sand", "Al-Rawafid Co. (Ubaidullah) Sand Loading", "Al-Rawafid - Site", "Premco ReadyMix (JCD ) - Sand", "Premco JCD Sand Site", "Sand - Trip", "Sand - Metric Ton", 55, 22, 160),
	("Fawaz Faiz → Unibeton Hamdania", "Fawaz Faiz (Sand Loading)", "Fawaz Faiz Site", "Unibeton Readymix Co. (Hamdania)", "Unibeton Hamdania Site", "Aggregate - 3/4 - Trip", "Aggregate - 3/4 - MT", 47, 24, 170),
	("Abu Hani → Premco JCD Agg", "Hamid Salman (ABU HANI) Sand Loading", "Abu Hani Site", "Premco ReadyMix ( JCD ) - Agg", "Premco JCD Agg Site", "Aggregate - 3/8 - Trip", "Aggregate - 3/8 - MT", 61, 23, 165),
	("Falcom → Conmix Hamdania", "Falcom - شركة الرواف للمقاولات شركة شخص واحد", "Falcom Site", "Conmix for Ready Mix Concrete Co.(Hamdania)", "Conmix hamdania Site", "Stone - Trip", "Stone - MT", 66, 25, 175),
]


def routes():
	for name, sup, ps, cust, ds, pi, di, km, sell, buy in ROUTES:
		if not frappe.db.exists("Supply Route", {"route_name": name}):
			frappe.get_doc({"doctype": "Supply Route", "route_name": name, "customer": cust, "supplier": sup, "pickup_site": ps,
				"delivery_site": ds, "pickup_item": pi, "delivery_item": di, "distance_km": km, "sale_rate": sell, "buy_rate": buy}).insert(ignore_permissions=True)


def contracts():
	today = getdate(nowdate())
	last = add_months(today, -1)
	rows = [
		("JOB-PRM-TWR", "Premco ReadyMix (Tower)-Sand", "Per MT", get_first_day(today), get_last_day(today), "Saud Awad Al Nafai (Sand Loading)",
			"Saud Awad site", "Premco Tower Sand Site", "Sand - Trip", "Sand - Metric Ton", 22, 145, 58),
		("JOB-UNB-DBH", "Unibeton ReadyMix Co. (Dabhan)", "Per Trip", get_first_day(last), get_last_day(last), "Al-Hanof Musleh Al-Otaibi (Sand Loading)",
			"Al-otaibi - Site", "Unibeton Dabhan Site", "Subbase - Trip", "Subbase - Trip", 520, 150, 49),
	]
	for job, cust, basis, f, t, sup, ps, ds, pi, di, rate, buy, km in rows:
		if not frappe.db.exists("Supply Contract", {"job_no": job}):
			frappe.get_doc({"doctype": "Supply Contract", "job_no": job, "customer": cust, "billing_basis": basis, "from_date": f, "to_date": t,
				"supplier": sup, "pickup_site": ps, "delivery_site": ds, "pickup_item": pi, "delivery_item": di, "rate": rate,
				"buy_rate": buy, "distance_km": km, "status": "Active"}).insert(ignore_permissions=True)


# ---------------- orders ----------------
def new_order(**kw):
	d = frappe.get_doc({"doctype": MSO, "company": COMPANY, "start_yard": KHUMRA, "return_yard": KHUMRA, **kw})
	if not d.get("driver"):
		d.driver = frappe.db.get_value("Vehicle", d.vehicle, "employee")
	d.insert(ignore_permissions=True)
	return d


def progress(d, stage, actual=None):
	"""stage: draft | submitted | ack | transit | delivered | invoiced"""
	if stage == "draft":
		return d
	d.submit()
	if stage == "ack":
		d.set_trip_status("Acknowledged")
	if stage == "transit":
		d.set_trip_status("In Transit")
	if stage in ("delivered", "invoiced"):
		d.record_delivery(actual or d.delivery_qty, d.delivery_ref)
	if stage == "invoiced":
		d.make_invoices()
	return d


def demo_orders(rnd):
	today = getdate(nowdate())
	vehicles = frappe.get_all("Vehicle", pluck="name", order_by="name")
	sup_sites = {s["name"]: s["site"] for s in DATA["suppliers"]}
	cust_sites = {c["name"]: c["site"] for c in DATA["customers"]}
	sand_trip_items = ["Sand - Trip", "Subbase - Trip", "Aggregate - 3/4 - Trip", "Aggregate - 3/8 - Trip", "Stone - Trip"]
	mt_for = {"Sand - Trip": "Sand - Metric Ton", "Subbase - Trip": "Subbase - Metric Ton", "Aggregate - 3/4 - Trip": "Aggregate - 3/4 - MT",
		"Aggregate - 3/8 - Trip": "Aggregate - 3/8 - MT", "Stone - Trip": "Stone - MT"}

	def stage_for(day):
		age = (today - day).days
		if age > 12:
			return rnd.choice(["invoiced", "invoiced", "delivered"])
		if age > 3:
			return rnd.choice(["invoiced", "delivered", "delivered", "transit"])
		return rnd.choice(["draft", "submitted", "ack", "transit", "delivered"])

	def ref():
		return "%s-%d" % (rnd.choice(["KIF", "CNX", "PRM", "UNB", "WB"]), rnd.randrange(1000, 9999))

	# 1. the exact sheet example (net profit 201.86)
	ex = new_order(order_date="2026-12-08" if getdate("2026-12-08") <= today else today, provision="Drop & Ship",
		pickup_party_type="Supplier", pickup_party=EX["supplier"], pickup_site="Wasal Site", pickup_item="Sand - Trip", pickup_qty=1,
		pickup_ref="2015", delivery_party_type="Customer", delivery_party=EX["customer"], delivery_site="Al Kifa Falasteen Site",
		delivery_item="Sand - Metric Ton", delivery_qty=23.7, delivery_ref="KIF-35-2303", vehicle=EX["vehicle"],
		driver=frappe.db.get_value("Employee", {"employee_name": EX["driver"]}), sale_rate=20, buy_rate=150, distance_km=72)
	progress(ex, "invoiced", 23.7)
	assert abs(frappe.db.get_value(MSO, ex.name, "net_profit") - 201.86) < 0.001, "sheet example must give 201.86"

	# 2. 19 more drop & ship, supplier -> customer
	for _ in range(19):
		day = add_days(today, -rnd.randrange(0, 30))
		sup = rnd.choice(list(sup_sites))
		cust = rnd.choice(list(cust_sites))
		pi = rnd.choice(sand_trip_items)
		planned = round(rnd.uniform(18, 28), 1)
		d = new_order(order_date=day, provision="Drop & Ship", pickup_party_type="Supplier", pickup_party=sup, pickup_site=sup_sites[sup],
			pickup_item=pi, pickup_qty=1, pickup_ref=str(rnd.randrange(2000, 2999)), delivery_party_type="Customer", delivery_party=cust,
			delivery_site=cust_sites[cust], delivery_item=mt_for[pi], delivery_qty=planned, delivery_ref=ref(), vehicle=rnd.choice(vehicles))
		progress(d, stage_for(day), round(planned + rnd.uniform(-1.5, 1.5), 2))

	# 3. 8 sales-order-only: company yard -> customer, customer -> dumpyard (Soil - Trip)
	for i in range(8):
		day = add_days(today, -rnd.randrange(0, 30))
		cust = rnd.choice(list(cust_sites))
		if i % 2:
			d = new_order(order_date=day, provision="Drop & Ship", pickup_party_type="Customer", pickup_party=cust, pickup_site=cust_sites[cust],
				pickup_item="Soil - Trip", pickup_qty=1, pickup_ref=str(rnd.randrange(2000, 2999)), delivery_party_type="Dumpyard",
				delivery_site=DUMP, delivery_item="Soil - Trip", delivery_qty=1, vehicle=rnd.choice(vehicles))
		else:
			planned = round(rnd.uniform(18, 26), 1)
			d = new_order(order_date=day, provision="Drop & Ship", pickup_party_type="Company", pickup_party=COMPANY,
				pickup_site=rnd.choice([KHUMRA, HAZARAT]), pickup_item="Sand - Trip", pickup_qty=1, delivery_party_type="Customer",
				delivery_party=cust, delivery_site=cust_sites[cust], delivery_item="Sand - Metric Ton", delivery_qty=planned,
				delivery_ref=ref(), vehicle=rnd.choice(vehicles))
		progress(d, stage_for(day))

	# 4. 7 predefined route
	route_names = frappe.get_all("Supply Route", pluck="name")
	for _ in range(7):
		day = add_days(today, -rnd.randrange(0, 30))
		d = new_order(order_date=day, provision="Predefined Route", supply_route=rnd.choice(route_names), pickup_qty=1,
			pickup_ref=str(rnd.randrange(2000, 2999)), delivery_qty=round(rnd.uniform(20, 27), 1), delivery_ref=ref(), vehicle=rnd.choice(vehicles))
		progress(d, stage_for(day))

	# 5. project loads: last month's per-trip contract (delivered, then billed) + this month's per-MT contract
	for c in frappe.get_all("Supply Contract", fields=["name", "billing_basis", "from_date", "to_date"]):
		span = (getdate(c.to_date) - getdate(c.from_date)).days
		loads = 3 if c.billing_basis == "Per Trip" else 2
		for _ in range(loads):
			day = add_days(c.from_date, rnd.randrange(0, max(1, min(span, (today - getdate(c.from_date)).days) + 1)))
			qty = 1 if c.billing_basis == "Per Trip" else round(rnd.uniform(22, 27), 1)
			d = new_order(order_date=day, provision="Project Booking", rate_contract=c.name, pickup_qty=1, delivery_qty=qty,
				pickup_ref=str(rnd.randrange(2000, 2999)), vehicle=rnd.choice(vehicles))
			progress(d, "delivered", qty)
		if getdate(c.to_date) < today:
			frappe.get_doc("Supply Contract", c.name).bill_period(c.from_date, c.to_date)
			frappe.db.set_value("Supply Contract", c.name, "status", "Closed")


def users():
	for email, first, role in (("ops@logiware.localhost", "Operations", "Material Supply User"),
			("manager@logiware.localhost", "Manager", "Material Supply Manager")):
		if not frappe.db.exists("User", email):
			u = frappe.get_doc({"doctype": "User", "email": email, "first_name": first, "last_name": "AL BARQ",
				"send_welcome_email": 0, "user_type": "System User", "new_password": "demo@123"})
			u.append_roles(role, *(["Material Supply User", "Accounts User", "Sales User", "Purchase User"] if role.endswith("Manager") else []))
			u.insert(ignore_permissions=True)
		frappe.defaults.set_user_default("company", COMPANY, email)
