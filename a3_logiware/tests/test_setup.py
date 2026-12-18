# A live site has no demo data: these tests strip it and use the app with one role only.
import random

import frappe
from frappe.tests.utils import FrappeTestCase
from frappe.utils import nowdate

from a3_logiware import api as supply
from a3_logiware import transport as api
from a3_logiware.demo import install_demo, install_transport_demo
from a3_logiware.patches.prepare_live_site import execute
from a3_logiware.setup import COMPANY, MANAGER, PACKAGING, VEHICLE_TYPES, setup_company, setup_defaults

VAT = "Sales Taxes and Charges Template"


class TestGoLive(FrappeTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		setup_company()
		install_demo.masters(random.Random(1))
		install_transport_demo.masters()
		for dt in ("Custom DocPerm", "Transport Vehicle Type", "Cargo Packaging", VAT, "Sales Taxes and Charges", "Purchase Taxes and Charges Template"):
			frappe.db.delete(dt)
		frappe.db.delete("Singles", {"doctype": "Logiware Settings"})
		frappe.clear_cache()
		cls.addClassCleanup(frappe.clear_cache)  # runs before the rollback too, so no stripped permission stays cached
		for name, role in (("admin", "System Manager"), ("boss", MANAGER), ("staff", "Material Supply User")):
			frappe.get_doc({"doctype": "User", "email": f"{name}@golive.test", "first_name": name, "send_welcome_email": 0, "roles": [{"role": role}]}).insert()
		execute()
		execute()  # safe to run twice

	def tearDown(self):
		frappe.set_user("Administrator")

	def stored(self, *fields):
		return [frappe.db.get_single_value("Logiware Settings", f, cache=False) for f in fields]

	def test_settings_and_starter_lists(self):
		self.assertEqual(self.stored("company", "cargo_item_group", "service_item_group", "transport_item", "cost_per_km", "driver_cost_per_trip"),
			[COMPANY, "Cargo", "Additional Services", "Transportation Charges", 0.37, 82.5])
		self.assertEqual((frappe.db.count("Transport Vehicle Type"), frappe.db.count("Cargo Packaging")), (len(VEHICLE_TYPES), len(PACKAGING)))
		self.assertEqual((api.tax_rate(COMPANY), frappe.db.count(VAT)), (15, 1))

	def test_gps_keeps_six_decimals(self):
		for f in ("latitude", "longitude"):
			self.assertEqual(frappe.get_meta("Location").get_field(f).precision, "6")

	def test_own_settings_are_kept(self):
		frappe.db.set_single_value("Logiware Settings", {"cargo_item_group": None, "service_item_group": "Services", "cost_per_km": 0})
		setup_defaults()
		self.assertEqual(self.stored("cargo_item_group", "service_item_group", "cost_per_km"), ["Cargo", "Services", 0])
		frappe.db.set_single_value("Logiware Settings", {"service_item_group": "Additional Services", "cost_per_km": 0.37})

	def test_every_role_opens_the_screens(self):
		for user in ("admin", "boss", "staff"):
			frappe.set_user(f"{user}@golive.test")
			for screen in (supply.boot, supply.dashboard, supply.orders, supply.contracts, supply.profit_report, api.tboot, api.dashboard,
					api.bookings, api.customers, api.fleet_status, api.completed_jobs, api.trip_report, api.material_requests):
				with self.subTest(user=user, screen=f"{screen.__module__}.{screen.__name__}"):
					screen()

	def test_manager_enters_data_and_invoices(self):
		frappe.set_user("boss@golive.test")
		cust = frappe.get_doc({"doctype": "Customer", "customer_name": "Go Live Customer", "customer_group": "Commercial", "territory": "All Territories"}).insert().name
		frappe.get_doc({"doctype": "Supplier", "supplier_name": "Go Live Supplier", "supplier_group": "Services"}).insert()
		frappe.get_doc({"doctype": "Vehicle", "license_plate": "9999 GLV", "make": "Isuzu", "model": "NPR", "last_odometer": 1, "fuel_type": "Diesel", "uom": "Litre"}).insert()
		a, z = api.create_location("Go Live A", 21.4, 39.1)["name"], api.create_location("Go Live B", 21.5, 39.2)["name"]
		item = api.create_cargo_item("Go Live Sand")["name"]
		mr = api.save_material_request({"customer": cust, "items": [{"item": item, "qty": 1}]})
		b = api.save_booking({"customer": cust, "booking_date": nowdate(), "material_request": mr.name, "cargo": [{"item": item, "count": 1}],
			"vehicles": [{"vehicle_type": "Tipper Truck", "pickup": a, "drop": z, "cost": 200}]})
		self.assertEqual(b.grand_total, 230)
		v = next(v for v in api.vehicles_for_assignment(b.name, b.vehicles[0].name)["vehicles"] if v.available)
		b = api.assign_vehicle(b.name, b.vehicles[0].name, v.name)
		api.trip_action(b.trips[0].name, "deliver")
		api.make_invoice([b.name], api.invoice_lines([b.name])["lines"])
		self.assertEqual(api.booking(b.name).status, "Invoiced")

	def test_staff_order_then_manager_invoice(self):
		ex = install_demo.EX
		vehicle, driver = frappe.db.get_value("Vehicle", ex["vehicle"]), frappe.db.get_value("Employee", {"employee_name": ex["driver"]})
		frappe.set_user("staff@golive.test")
		name = supply.save_order(dict(order_date=nowdate(), provision="Drop & Ship", start_yard=install_demo.KHUMRA, return_yard=install_demo.KHUMRA, pickup_party_type="Supplier", pickup_party=ex["supplier"],
			pickup_site="Wasal Site", pickup_item="Sand - Trip", pickup_qty=1, delivery_party_type="Customer", delivery_party=ex["customer"],
			delivery_site="Al Kifa Falasteen Site", delivery_item="Sand - Metric Ton", delivery_qty=20, vehicle=vehicle, driver=driver, distance_km=72), submit=1)
		name = name if isinstance(name, str) else name["name"]
		frappe.set_user("boss@golive.test")
		doc = frappe.get_doc("Material Supply Order", name)
		doc.record_delivery(21, "WB-GL")
		doc.make_invoices()
		self.assertTrue(doc.sales_invoice and doc.purchase_invoice)
		self.assertEqual(doc.status, "Invoiced")

	def test_staff_cannot_change_master_data(self):
		frappe.set_user("staff@golive.test")
		for dt in ("Customer", "Supplier", "Item", "Vehicle"):
			self.assertFalse(frappe.has_permission(dt, "create"), dt)
