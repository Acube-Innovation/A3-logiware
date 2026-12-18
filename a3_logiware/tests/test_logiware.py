# Kept outside the doctype folders so bench does not build ERPNext test records into the demo site.
import frappe
from frappe.tests.utils import FrappeTestCase
from frappe.utils import flt, get_first_day, get_last_day, nowdate

from a3_logiware.a3_logiware.doctype.material_supply_order.material_supply_order import preview, road_km
from a3_logiware.demo.install_demo import DUMP, EX, KHUMRA, masters, new_order, progress
from a3_logiware.setup import COMPANY, setup_company

MSO = "Material Supply Order"


class TestLogiware(FrappeTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		import random

		setup_company()
		masters(random.Random(1))
		cls.vehicle = frappe.db.get_value("Vehicle", EX["vehicle"])
		cls.driver = frappe.db.get_value("Employee", {"employee_name": EX["driver"]})

	def sheet_order(self, **kw):
		values = dict(order_date=nowdate(), provision="Drop & Ship", pickup_party_type="Supplier", pickup_party=EX["supplier"],
			pickup_site="Wasal Site", pickup_item="Sand - Trip", pickup_qty=1, pickup_ref="2015", delivery_party_type="Customer",
			delivery_party=EX["customer"], delivery_site="Al Kifa Falasteen Site", delivery_item="Sand - Metric Ton",
			delivery_qty=23.7, delivery_ref="KIF-35-2303", vehicle=self.vehicle, driver=self.driver, distance_km=72)
		values.update(kw)
		return new_order(**values)

	def test_sheet_example_profit(self):
		d = self.sheet_order()
		# rates come from the party Item Prices
		self.assertEqual((flt(d.sale_rate), flt(d.buy_rate)), (20, 150))
		self.assertEqual((d.sale_amount, d.purchase_amount, d.mileage_cost, d.driver_cost, d.depreciation_cost),
			(474, 150, 26.64, 82.5, 13))
		self.assertEqual(d.net_profit, 201.86)

	def test_supplier_pickup_creates_po_and_so(self):
		d = progress(self.sheet_order(), "submitted")
		self.assertTrue(d.sales_order and d.purchase_order)
		self.assertEqual(frappe.db.get_value("Sales Order", d.sales_order, "po_no"), "KIF-35-2303")
		self.assertEqual(frappe.db.get_value("Purchase Order", d.purchase_order, "order_confirmation_no"), "2015")
		# delivery at a different weighbridge weight updates the SO and the profit
		d.record_delivery(25, "WB-1")
		self.assertEqual(flt(frappe.db.get_value("Sales Order Item", {"parent": d.sales_order}, "qty")), 25)
		self.assertEqual(d.sale_amount, 500)
		self.assertEqual(d.status, "Delivered")
		d.make_invoices()
		self.assertTrue(d.sales_invoice and d.purchase_invoice)
		self.assertEqual(d.status, "Invoiced")

	def test_customer_to_dumpyard_is_so_only(self):
		site = frappe.db.get_value("Location", {"party": EX["customer"]})
		d = progress(new_order(order_date=nowdate(), provision="Drop & Ship", pickup_party_type="Customer", pickup_party=EX["customer"],
			pickup_site=site, pickup_item="Soil - Trip", pickup_qty=1, delivery_party_type="Dumpyard", delivery_site=DUMP,
			delivery_item="Soil - Trip", delivery_qty=1, vehicle=self.vehicle, driver=self.driver), "submitted")
		self.assertTrue(d.sales_order)
		self.assertFalse(d.purchase_order)
		self.assertEqual(frappe.db.get_value("Sales Order", d.sales_order, "customer"), EX["customer"])

	def test_cancel_cancels_so_and_po(self):
		d = progress(self.sheet_order(), "submitted")
		d.cancel()
		self.assertEqual(frappe.db.get_value("Sales Order", d.sales_order, "docstatus"), 2)
		self.assertEqual(frappe.db.get_value("Purchase Order", d.purchase_order, "docstatus"), 2)

	def test_predefined_route_fills_fields(self):
		route = frappe.get_doc("Supply Route", {"route_name": "Abu Sultan → Conmix Khumra"})
		d = new_order(order_date=nowdate(), provision="Predefined Route", supply_route=route.name, pickup_qty=1, delivery_qty=20,
			vehicle=self.vehicle, driver=self.driver)
		self.assertEqual((d.pickup_party, d.pickup_site, d.delivery_party, d.delivery_site), (route.supplier, route.pickup_site, route.customer, route.delivery_site))
		self.assertEqual((flt(d.distance_km), flt(d.sale_rate), flt(d.buy_rate)), (flt(route.distance_km), flt(route.sale_rate), flt(route.buy_rate)))

	def test_per_mt_contract_bills_actual_mt(self):
		c = frappe.get_doc({"doctype": "Supply Contract", "customer": EX["customer"], "billing_basis": "Per MT", "rate": 21,
			"from_date": get_first_day(nowdate()), "to_date": get_last_day(nowdate()), "pickup_site": "Wasal Site", "supplier": EX["supplier"],
			"delivery_site": "Al Kifa Falasteen Site", "pickup_item": "Sand - Trip", "delivery_item": "Sand - Metric Ton", "buy_rate": 150}).insert()
		for actual in (10, 12.5):
			d = progress(new_order(order_date=nowdate(), provision="Project Booking", rate_contract=c.name, pickup_qty=1, delivery_qty=20,
				vehicle=self.vehicle, driver=self.driver), "delivered", actual)
			self.assertFalse(d.sales_order)  # billed on the contract, not per load
			self.assertTrue(d.purchase_order)
		si = c.bill_period(c.from_date, c.to_date)
		self.assertEqual(flt(frappe.db.get_value("Sales Invoice", si, "net_total")), 22.5 * 21)
		c.reload()
		self.assertEqual((c.periods[0].trips, flt(c.periods[0].qty)), (2, 22.5))
		self.assertRaises(frappe.ValidationError, c.bill_period, c.from_date, c.to_date)

	def test_validations(self):
		other_site = frappe.db.get_value("Location", {"party_type": "Supplier", "party": ["!=", EX["supplier"]]})
		self.assertRaises(frappe.ValidationError, self.sheet_order, pickup_site=other_site)
		self.assertRaises(frappe.ValidationError, self.sheet_order, delivery_qty=0)
		self.assertRaises(frappe.ValidationError, self.sheet_order, start_yard="Wasal Site")  # a supplier's site
		self.assertRaises(frappe.ValidationError, self.sheet_order, return_yard=DUMP)

	def test_gps_distance_when_no_route(self):
		d = self.sheet_order(distance_km=0)
		self.assertGreater(d.distance_km, 0)

	def test_start_anywhere_and_return_only_when_picked(self):
		for start in (KHUMRA, DUMP, "Conmix Khumra Site"):
			d = self.sheet_order(distance_km=0, start_yard=start)
			self.assertFalse(d.return_yard)
			self.assertEqual(d.distance_km, road_km([start, "Wasal Site", "Al Kifa Falasteen Site"]))
		back = self.sheet_order(distance_km=0, return_yard=KHUMRA)
		self.assertEqual(back.distance_km, road_km([KHUMRA, "Wasal Site", "Al Kifa Falasteen Site", KHUMRA]))
		self.assertEqual(back.mileage_cost, flt(back.distance_km * 0.37, 2))

	def test_route_km_with_return_and_other_start(self):
		route = frappe.get_doc("Supply Route", {"route_name": "Abu Sultan → Conmix Khumra"})
		order = lambda **kw: new_order(order_date=nowdate(), provision="Predefined Route", supply_route=route.name, pickup_qty=1, delivery_qty=20,
			vehicle=self.vehicle, driver=self.driver, **kw).distance_km
		self.assertEqual(order(return_yard=KHUMRA), flt(route.distance_km + road_km([route.delivery_site, KHUMRA]), 1))
		self.assertEqual(order(start_yard=DUMP), road_km([DUMP, route.pickup_site, route.delivery_site]))

	def test_next_trip_is_offered_the_last_drop(self):
		d = progress(self.sheet_order(), "submitted")
		nxt = {"doctype": MSO, "vehicle": self.vehicle, "order_date": nowdate()}
		self.assertEqual(preview(nxt)["last_drop"]["name"], d.name)
		self.assertIsNone(preview({**nxt, "order_date": "2020-01-01"})["last_drop"])
