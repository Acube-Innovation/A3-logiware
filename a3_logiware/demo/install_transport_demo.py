"""Transport demo data for A3 Logiware: vehicle types, tariff, places, companies, crew and bookings at every stage.

bench --site <site> execute a3_logiware.demo.install_transport_demo.run      # safe to run twice
Run after a3_logiware.demo.install_demo.run (company, customers and the tipper fleet).
"""

import random

import frappe
from frappe.utils import add_days, add_to_date, nowdate

from a3_logiware import transport as api
from a3_logiware.demo.install_demo import ensure, site
from a3_logiware.setup import COMPANY

SERVICES = [("Loading Labour", 150), ("Unloading Labour", 150), ("Waiting Time (hour)", 60), ("Packing Material", 90), ("Crane Lift", 450)]
CARGO = ["Palletised Goods", "Cartons", "Machinery", "Furniture", "Steel Bars", "Building Materials", "Electrical Panels"]
TYPES = [("Pickup 1 Ton", 0), ("3 Ton Truck", 0), ("7 Ton Truck", 0), ("10 Ton Truck", 0), ("Tipper Truck", 1),
	("Flatbed Trailer", 1), ("Curtain Side Trailer", 1), ("Lowbed Trailer", 1)]
PLACES = [("Jeddah Islamic Port", 21.4733, 39.1654), ("KAIA Cargo Village", 21.6612, 39.1505), ("Al Khumrah Industrial", 21.3782, 39.2371),
	("Jeddah 2nd Industrial City", 21.4235, 39.2765), ("Makkah Al Awali", 21.3579, 39.8823), ("Rabigh Logistics Park", 22.8001, 39.0347),
	("KAEC Industrial Valley", 22.4366, 39.1330), ("Taif Industrial Area", 21.2381, 40.4467)]
# (from, to, {vehicle type: price}) one way; the reverse lane costs the same
LANES = [
	("Jeddah Islamic Port", "Al Khumrah Industrial", {"3 Ton Truck": 450, "7 Ton Truck": 650, "10 Ton Truck": 800, "Flatbed Trailer": 1100, "Curtain Side Trailer": 1150}),
	("Jeddah Islamic Port", "Jeddah 2nd Industrial City", {"3 Ton Truck": 500, "7 Ton Truck": 700, "10 Ton Truck": 850, "Flatbed Trailer": 1200, "Curtain Side Trailer": 1250, "Lowbed Trailer": 1900}),
	("Jeddah Islamic Port", "Makkah Al Awali", {"3 Ton Truck": 900, "7 Ton Truck": 1250, "Flatbed Trailer": 1900}),
	("Jeddah Islamic Port", "Rabigh Logistics Park", {"7 Ton Truck": 1800, "Flatbed Trailer": 2600, "Lowbed Trailer": 3800}),
	("KAIA Cargo Village", "Jeddah 2nd Industrial City", {"Pickup 1 Ton": 250, "3 Ton Truck": 400, "7 Ton Truck": 600}),
	("KAIA Cargo Village", "Taif Industrial Area", {"3 Ton Truck": 1300, "7 Ton Truck": 1700}),
	("Al Khumrah Industrial", "KAEC Industrial Valley", {"10 Ton Truck": 1600, "Flatbed Trailer": 2100}),
	("Jeddah 2nd Industrial City", "Makkah Al Awali", {"Pickup 1 Ton": 450, "3 Ton Truck": 750, "7 Ton Truck": 1000}),
]
FLEET = [("1201 TRA", "Flatbed Trailer", "Mercedes Actros", "AHMED YOUSUF"), ("1202 TRA", "Flatbed Trailer", "Volvo FH", "SAJID HUSSAIN"),
	("1203 TRA", "Curtain Side Trailer", "MAN TGS", "RAFIQ ULLAH"), ("1204 TRA", "Curtain Side Trailer", "Scania R450", "IMRAN KHAN"),
	("1205 TRA", "Lowbed Trailer", "Mercedes Actros", "NASIR MAHMOOD"), ("2301 TRB", "10 Ton Truck", "Isuzu FVZ", "WASEEM AKRAM"),
	("2302 TRB", "7 Ton Truck", "Isuzu FTR", "JUNAID ALI"), ("2303 TRB", "7 Ton Truck", "Hino 500", "BILAL AHMED"),
	("3401 TRC", "3 Ton Truck", "Isuzu NPR", "FAHAD SALEH"), ("3402 TRC", "3 Ton Truck", "Mitsubishi Canter", "OMAR FAROOQ"),
	("4501 TRD", "Pickup 1 Ton", "Toyota Hilux", "YASIR ARAFAT"), ("4502 TRD", "Pickup 1 Ton", "Nissan Navara", "KAMRAN SHAH")]
HELPERS = ["ABDUL REHMAN", "GUL KHAN", "SHER ALI", "MUSA KHAN", "TARIQ AZIZ", "ZUBAIR AHMED"]
COMPANIES = [("Jeddah Islamic Port Terminal 2", "Jeddah Islamic Port", "Gate 9, South Container Terminal", [("Hassan Al Ghamdi", "0551112233")]),
	("Saudi Logistics Hub", "KAIA Cargo Village", "Cargo Village, Building 4", [("Rami Saeed", "0554445566")]),
	("Al Awali Construction Store", "Makkah Al Awali", "Al Awali district, warehouse 12", [("Majed Harbi", "0557778899")])]


def run():
	rnd = random.Random(7)
	masters()
	frappe.db.commit()
	if not frappe.db.count("Transport Booking"):
		bookings(rnd)
		frappe.db.commit()
	print("Transport demo ready:", frappe.db.count("Transport Booking"), "bookings,", frappe.db.count("Transport Trip"), "trips")


def masters():
	for grp in ("Additional Services", "Cargo", "Transport Services"):
		ensure("Item Group", grp, {"parent_item_group": "All Item Groups"}, "item_group_name")
	ensure("Item", "Transportation Charges", {"item_name": "Transportation Charges", "item_group": "Transport Services", "stock_uom": "Nos",
		"is_stock_item": 0, "is_sales_item": 1, "include_item_in_manufacturing": 0}, "item_code")
	for name, rate in SERVICES:
		ensure("Item", name, {"item_name": name, "item_group": "Additional Services", "stock_uom": "Nos", "is_stock_item": 0, "is_sales_item": 1,
			"include_item_in_manufacturing": 0}, "item_code")
	for name in CARGO:
		ensure("Item", name, {"item_name": name, "item_group": "Cargo", "stock_uom": "Nos", "is_stock_item": 0, "is_sales_item": 0,
			"include_item_in_manufacturing": 0}, "item_code")
	frappe.db.set_single_value("Logiware Settings", {"transport_item": "Transportation Charges", "service_item_group": "Additional Services",
		"cargo_item_group": "Cargo", "assignment_buffer_hours": 2, "map_latitude": 21.5, "map_longitude": 39.2})
	for name, heavy in TYPES:
		ensure("Transport Vehicle Type", name, {"is_heavy": heavy}, "type_name")
	for p in ("Pallet", "Box", "Carton", "Crate", "Drum", "Loose"):
		ensure("Cargo Packaging", p, {}, "packaging")
	for name, lat, lng in PLACES:
		site(name, lat, lng)
	if not frappe.db.exists("Transport Tariff", "Standard Tariff"):
		lanes = []
		for a, b, prices in LANES:
			for vt, amount in prices.items():
				lanes += [{"from_location": a, "to_location": b, "vehicle_type": vt, "amount": amount},
					{"from_location": b, "to_location": a, "vehicle_type": vt, "amount": amount}]
		frappe.get_doc({"doctype": "Transport Tariff", "tariff_name": "Standard Tariff", "is_standard": 1, "lanes": lanes,
			"services": [{"service_item": s, "rate": r} for s, r in SERVICES]}).insert(ignore_permissions=True)
	if not frappe.db.exists("Transport Tariff", "Unibeton Dabhan Rates"):
		frappe.get_doc({"doctype": "Transport Tariff", "tariff_name": "Unibeton Dabhan Rates", "customer": "Unibeton ReadyMix Co. (Dabhan)",
			"lanes": [{"from_location": "Jeddah Islamic Port", "to_location": "Jeddah 2nd Industrial City", "vehicle_type": "Flatbed Trailer", "amount": 1050}],
			"services": [{"service_item": "Crane Lift", "rate": 400}]}).insert(ignore_permissions=True)
	for name, loc, addr, people in COMPANIES:
		ensure("Transport Company", name, {"location": loc, "address": addr, "phone": people[0][1],
			"contacts": [{"contact_name": n, "phone": ph} for n, ph in people]}, "company_name")
	# tippers keep doing material supply; their drivers are crew too
	frappe.db.sql("update `tabVehicle` set transport_type='Tipper Truck' where ifnull(transport_type,'')='' and make='Tipper'")
	frappe.db.sql("update `tabEmployee` set crew_role='Driver' where ifnull(default_vehicle,'')!='' and ifnull(crew_role,'')=''")
	for plate, vt, model, driver in FLEET:
		emp = frappe.db.get_value("Employee", {"employee_name": driver, "company": COMPANY}) or frappe.get_doc({"doctype": "Employee", "first_name": driver,
			"gender": "Male", "company": COMPANY, "date_of_birth": "1988-01-01", "date_of_joining": "2024-01-01", "status": "Active",
			"crew_role": "Driver", "cell_number": "05" + plate[:4] + "1122"}).insert(ignore_permissions=True).name
		if not frappe.db.exists("Vehicle", plate):
			v = frappe.get_doc({"doctype": "Vehicle", "license_plate": plate, "plate_full": plate, "make": model.split()[0], "model": model,
				"transport_type": vt, "last_odometer": 0, "fuel_type": "Diesel", "uom": "Litre", "employee": emp})
			v.flags.ignore_mandatory = True  # other apps installed side by side may add their own required Vehicle fields
			v.insert(ignore_permissions=True)
		frappe.db.set_value("Employee", emp, {"default_vehicle": plate, "crew_role": "Driver"})
	frappe.db.set_value("Vehicle", "4502 TRD", "fleet_status", "Under Maintenance")
	for h in HELPERS:
		if not frappe.db.exists("Employee", {"employee_name": h}):
			frappe.get_doc({"doctype": "Employee", "first_name": h, "gender": "Male", "company": COMPANY, "date_of_birth": "1990-01-01",
				"date_of_joining": "2024-06-01", "status": "Active", "crew_role": "Helper"}).insert(ignore_permissions=True)
	for cust, person, mobile in (("Unibeton ReadyMix Co. (Dabhan)", "Khalid Otaibi", "0501234567"), ("Al-Kifah Co. (Falasteen Br.)", "Sami Zahrani", "0507654321"),
			("Premco ReadyMix (Tower)-Sand", "Faisal Qahtani", "0509988776"), ("Conmix for Ready Mix Concrete Co.(Khumra)", "Nawaf Shehri", "0503344556")):
		if not frappe.db.exists("Contact", {"first_name": person}):
			api.create_contact(cust, person, mobile)


def bookings(rnd):
	"""Bookings over the last two weeks, moved through the real API so trips, orders and invoices are genuine."""
	jobs = [
		# (days ago, customer, [(vehicle type, pickup, drop)], services, stage)
		(13, "Al-Kifah Co. (Falasteen Br.)", [("Flatbed Trailer", "Jeddah Islamic Port", "Al Khumrah Industrial")], [("Crane Lift", 1)], "invoiced"),
		(12, "Unibeton ReadyMix Co. (Dabhan)", [("Flatbed Trailer", "Jeddah Islamic Port", "Jeddah 2nd Industrial City"), ("Curtain Side Trailer", "Jeddah Islamic Port", "Jeddah 2nd Industrial City")], [("Crane Lift", 1)], "invoiced"),
		(10, "Premco ReadyMix (Tower)-Sand", [("7 Ton Truck", "KAIA Cargo Village", "Taif Industrial Area")], [("Loading Labour", 2)], "delivered"),
		(8, "Conmix for Ready Mix Concrete Co.(Khumra)", [("10 Ton Truck", "Al Khumrah Industrial", "KAEC Industrial Valley")], [("Waiting Time (hour)", 3)], "delivered"),
		(6, "Al-Kifah Co. (Falasteen Br.)", [("3 Ton Truck", "Jeddah 2nd Industrial City", "Makkah Al Awali")], [], "delivered"),
		(4, "Unibeton ReadyMix Co. (Dabhan)", [("Lowbed Trailer", "Jeddah Islamic Port", "Rabigh Logistics Park")], [("Crane Lift", 2)], "transit"),
		(2, "Premco ReadyMix (Tower)-Sand", [("7 Ton Truck", "Jeddah Islamic Port", "Makkah Al Awali")], [("Unloading Labour", 1)], "transit"),
		(1, "Conmix for Ready Mix Concrete Co.(Khumra)", [("Curtain Side Trailer", "Jeddah Islamic Port", "Al Khumrah Industrial")], [], "assigned"),
		(0, "Al-Kifah Co. (Falasteen Br.)", [("3 Ton Truck", "KAIA Cargo Village", "Jeddah 2nd Industrial City"), ("Pickup 1 Ton", "KAIA Cargo Village", "Jeddah 2nd Industrial City")], [("Loading Labour", 1)], "new"),
		(0, "Unibeton ReadyMix Co. (Dabhan)", [("Flatbed Trailer", "Jeddah Islamic Port", "Jeddah 2nd Industrial City")], [], "new"),
		(0, "Premco ReadyMix (Tower)-Sand", [("10 Ton Truck", "Jeddah Islamic Port", "Al Khumrah Industrial")], [("Packing Material", 4)], "new"),
		(3, "Conmix for Ready Mix Concrete Co.(Khumra)", [("7 Ton Truck", "Jeddah 2nd Industrial City", "Makkah Al Awali")], [], "cancelled"),
	]
	helpers = frappe.get_all("Employee", filters={"crew_role": "Helper"}, pluck="employee_name")
	for days, cust, legs, services, stage in jobs:
		day = add_days(nowdate(), -days)
		owner = frappe.db.get_value("Dynamic Link", {"parenttype": "Contact", "link_doctype": "Customer", "link_name": cust}, "parent")
		b = api.save_booking({
			"company": COMPANY, "customer": cust, "job_owner": owner, "job_number": f"JOB-{rnd.randint(1000, 9999)}", "booking_channel": rnd.choice(["Call", "Email", "Mobile App"]),
			"booking_date": day, "valid_upto": add_days(day, 7),
			"cargo": [{"item": rnd.choice(CARGO), "packaging": rnd.choice(["Pallet", "Crate", "Loose"]), "count": rnd.randint(2, 20), "weight_kg": rnd.randint(800, 18000),
				"length_cm": 120, "width_cm": 100, "height_cm": 110}],
			"vehicles": [{"vehicle_type": vt, "pickup": a, "drop": z, "pickup_company": next((c[0] for c in COMPANIES if c[1] == a), None),
				"drop_company": next((c[0] for c in COMPANIES if c[1] == z), None), "remark": f"{a} → {z}"} for vt, a, z in legs],
			"services": [{"vehicle_row": 1, "side": "Pickup", "service_item": s, "qty": q} for s, q in services],
		})
		if stage == "cancelled":
			api.booking_action(b.name, "cancel")
			continue
		if stage == "new":
			continue
		for row in b.vehicles:
			ranked = api.vehicles_for_assignment(b.name, row.name)["vehicles"]
			pick = next(v for v in ranked if v.available and v.transport_type == row.vehicle_type) if any(
				v.available and v.transport_type == row.vehicle_type for v in ranked) else next(v for v in ranked if v.available)
			start = add_to_date(f"{day} 07:00:00", hours=rnd.randint(0, 4))
			api.assign_vehicle(b.name, row.name, pick.name, helpers=", ".join(rnd.sample(helpers, rnd.randint(0, 2))),
				scheduled_on=start, eta=add_to_date(start, minutes=45))
		trips = frappe.get_all("Transport Trip", filters={"booking": b.name}, pluck="name")
		for t in trips:
			if stage in ("transit", "delivered", "invoiced"):
				api.trip_action(t, "acknowledge")
				api.trip_action(t, "start")
			if stage in ("delivered", "invoiced"):
				api.trip_action(t, "complete_leg", {"latitude": 21.47, "longitude": 39.17})
				api.trip_action(t, "complete_leg", {"recipient_name": "Store keeper", "recipient_phone": "0550000000"})
			# a trip that ran days ago should carry that day, not today
			if stage != "assigned":
				doc = frappe.get_doc("Transport Trip", t)
				if days and doc.start_time:
					frappe.db.set_value("Transport Trip", t, {"start_time": add_to_date(f"{day} 08:00:00"), "acknowledged_on": add_to_date(f"{day} 07:30:00"),
						"end_time": add_to_date(f"{day} 13:00:00") if doc.end_time else None, "duration_hours": 5 if doc.end_time else 0})
		if stage == "invoiced":
			lines = api.invoice_lines([b.name])["lines"]
			api.make_invoice([b.name], lines, "Demo invoice")
