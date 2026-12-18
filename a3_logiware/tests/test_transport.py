# Kept outside the doctype folders so bench does not build ERPNext test records into the demo site.
import frappe
from frappe.tests.utils import FrappeTestCase
from frappe.utils import flt, nowdate

from a3_logiware import transport as api
from a3_logiware.demo import install_transport_demo as demo
from a3_logiware.setup import COMPANY, setup_company, setup_defaults

CUST, OTHER = "Unibeton ReadyMix Co. (Dabhan)", "Al-Kifah Co. (Falasteen Br.)"
PORT, IND2, KHUMRAH = "Jeddah Islamic Port", "Jeddah 2nd Industrial City", "Al Khumrah Industrial"


class TestTransport(FrappeTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()
		setup_company()
		demo.masters()

	def booking(self, customer=CUST, legs=((("Flatbed Trailer"), PORT, IND2),), services=()):
		return api.save_booking({"company": COMPANY, "customer": customer, "booking_date": nowdate(),
			"vehicles": [{"vehicle_type": vt, "pickup": a, "drop": z} for vt, a, z in legs],
			"services": [{"vehicle_row": 1, "side": "Pickup", "service_item": s, "qty": q} for s, q in services]})

	def free_vehicle(self, b, row, exclude=()):
		ranked = api.vehicles_for_assignment(b.name, row.name)["vehicles"]
		return next(v for v in ranked if v.available and v.name not in exclude)

	def test_tariff_customer_first_then_standard_and_vat(self):
		own = self.booking(services=[("Crane Lift", 1)])
		self.assertEqual(own.vehicles[0].cost, 1050)  # customer's own lane
		self.assertEqual(own.services[0].rate, 400)  # customer's own service rate
		std = self.booking(customer=OTHER, services=[("Crane Lift", 1)])
		self.assertEqual(std.vehicles[0].cost, 1200)  # standard lane
		self.assertEqual(std.services[0].rate, 450)
		self.assertEqual((std.net_total, std.tax_total, std.grand_total), (1650, 247.5, 1897.5))

	def test_typed_price_wins_and_draft_sales_order_follows(self):
		b = self.booking(customer=OTHER)
		doc = dict(b)
		doc["vehicles"] = [dict(b.vehicles[0], cost=999)]
		b = api.save_booking(doc)
		self.assertEqual(b.net_total, 999)
		so = frappe.get_doc("Sales Order", b.sales_order)
		self.assertEqual((so.docstatus, so.net_total, so.transport_booking), (0, 999, b.name))

	def test_assign_lifecycle_moves_booking_status(self):
		b = self.booking(legs=(("Flatbed Trailer", PORT, IND2), ("Curtain Side Trailer", PORT, IND2)))
		r1, r2 = b.vehicles
		v1 = self.free_vehicle(b, r1)
		b = api.assign_vehicle(b.name, r1.name, v1.name)
		self.assertEqual(b.status, "Vehicle Assigned")
		trip = b.trips[0]
		self.assertEqual([x.leg_type for x in trip.legs], ["Pickup", "Drop"])
		b = api.trip_action(trip.name, "start")
		self.assertEqual(b.status, "In-Transit")
		b = api.trip_action(trip.name, "deliver", {"recipient_name": "Store"})
		self.assertEqual(b.status, "In-Transit")  # line 2 still open
		v2 = self.free_vehicle(b, r2)
		b = api.assign_vehicle(b.name, r2.name, v2.name)
		t2 = next(t for t in b.trips if t.booking_row == r2.name)
		api.trip_action(t2.name, "start")
		api.trip_action(t2.name, "complete_leg")
		b = api.trip_action(t2.name, "complete_leg", {"recipient_name": "Gate"})
		self.assertEqual(b.status, "Delivered")
		self.assertTrue(all(t.status == "Delivered" for t in b.trips))

	def test_vehicle_and_driver_cannot_be_double_booked(self):
		a = self.booking()
		b = self.booking(customer=OTHER, legs=(("Flatbed Trailer", PORT, KHUMRAH),))
		v = self.free_vehicle(a, a.vehicles[0])
		api.assign_vehicle(a.name, a.vehicles[0].name, v.name)
		self.assertRaisesRegex(frappe.ValidationError, "already on trip", api.assign_vehicle, b.name, b.vehicles[0].name, v.name)
		other = self.free_vehicle(b, b.vehicles[0], exclude=(v.name,))
		self.assertRaisesRegex(frappe.ValidationError, "already on trip", api.assign_vehicle, b.name, b.vehicles[0].name, other.name, driver=v.employee)
		# ranking no longer offers the busy one as free
		ranked = {x.name: x for x in api.vehicles_for_assignment(b.name, b.vehicles[0].name)["vehicles"]}
		self.assertFalse(ranked[v.name].available)

	def test_group_invoice_one_customer_only(self):
		done = []
		for cust in (OTHER, OTHER, CUST):
			b = self.booking(customer=cust)
			v = self.free_vehicle(b, b.vehicles[0])
			b = api.assign_vehicle(b.name, b.vehicles[0].name, v.name)
			done.append(api.trip_action(b.trips[0].name, "deliver"))
		self.assertRaisesRegex(frappe.ValidationError, "one customer", api.invoice_lines, [done[0].name, done[2].name])
		names = [done[0].name, done[1].name]
		lines = api.invoice_lines(names)["lines"]
		lines.append({"booking": names[0], "item_code": "Waiting Time (hour)", "description": "2 h waiting", "qty": 2, "rate": 60})
		r = api.make_invoice(names, lines)
		si = frappe.get_doc("Sales Invoice", r["sales_invoice"])
		self.assertEqual(si.docstatus, 1)
		self.assertEqual(flt(si.net_total), 1200 * 2 + 120)
		self.assertEqual(len({i.sales_order for i in si.items}), 2)
		for n in names:
			self.assertEqual(frappe.db.get_value("Transport Booking", n, "status"), "Invoiced")
		self.assertRaises(frappe.ValidationError, api.invoice_lines, names)  # already invoiced

	def test_delete_and_cancel_rules(self):
		b = self.booking(customer=OTHER)
		so = b.sales_order
		api.booking_action(b.name, "delete")
		self.assertFalse(frappe.db.exists("Transport Booking", b.name))
		self.assertFalse(frappe.db.exists("Sales Order", so))
		b = self.booking(customer=OTHER)
		v = self.free_vehicle(b, b.vehicles[0])
		b = api.assign_vehicle(b.name, b.vehicles[0].name, v.name)
		api.trip_action(b.trips[0].name, "start")
		self.assertRaisesRegex(frappe.ValidationError, "started", api.booking_action, b.name, "delete")
		self.assertRaisesRegex(frappe.ValidationError, "started", api.booking_action, b.name, "cancel")
		c = self.booking(customer=OTHER)
		c = api.booking_action(c.name, "cancel")
		self.assertEqual((c.status, c.sales_order), ("Cancelled", None))

	def test_validations(self):
		self.assertRaisesRegex(frappe.ValidationError, "same place", self.booking, legs=(("Flatbed Trailer", PORT, PORT),))
		self.assertRaisesRegex(frappe.ValidationError, "does not exist", api.save_booking, {"company": COMPANY, "customer": OTHER, "booking_date": nowdate(),
			"vehicles": [{"vehicle_type": "Flatbed Trailer", "pickup": PORT, "drop": IND2}], "services": [{"vehicle_row": 3, "service_item": "Crane Lift", "qty": 1}]})
		self.assertRaisesRegex(frappe.ValidationError, "already exists", api.create_location, PORT, 21.4, 39.1)
		self.assertRaisesRegex(frappe.ValidationError, "valid GPS", api.create_location, "Nowhere test", 0, 0)

	def test_material_request_feeds_one_booking(self):
		item = frappe.get_all("Item", filters={"item_group": "Cargo"}, pluck="name", limit=2)
		req = lambda items, customer=CUST: api.save_material_request({"customer": customer, "items": items})
		self.assertRaises(frappe.ValidationError, req, [{"item": item[0], "qty": 0}])
		self.assertRaises(frappe.ValidationError, req, [{"item": item[0], "qty": 1}, {"item": item[0], "qty": 2}])
		mr = req([{"item": item[0], "qty": 5, "weight_kg": 2000}, {"item": item[1], "qty": 1, "weight_kg": 500}])
		self.assertEqual((mr.status, mr.total_weight), ("Open", 2500))
		self.assertIn(mr.name, [m.name for m in api.material_requests(CUST)])

		book = lambda customer=CUST: api.save_booking({"company": COMPANY, "customer": customer, "booking_date": nowdate(), "material_request": mr.name,
			"cargo": [{"item": r["item"], "count": r["qty"]} for r in mr["items"]], "vehicles": [{"vehicle_type": "Flatbed Trailer", "pickup": PORT, "drop": IND2}]})
		self.assertRaises(frappe.ValidationError, book, OTHER)  # request is for another customer
		b = book()
		mr = api.material_request(mr.name)
		self.assertEqual((mr.status, mr.transport_booking), ("Booked", b.name))
		self.assertRaises(frappe.ValidationError, book)  # already booked
		self.assertRaises(frappe.ValidationError, api.save_material_request, dict(mr, remarks="x"))  # booked: locked
		self.assertRaises(frappe.ValidationError, api.cancel_material_request, mr.name)

		api.booking_action(b.name, "delete")
		mr = api.material_request(mr.name)
		self.assertEqual((mr.status, mr.transport_booking), ("Open", None))
		self.assertEqual(api.cancel_material_request(mr.name).status, "Cancelled")

	def test_setup_fills_only_blank_settings(self):
		stored = lambda f: frappe.db.get_single_value("Logiware Settings", f, cache=False)
		frappe.db.delete("Singles", {"doctype": "Logiware Settings"})  # a new site: never saved
		frappe.clear_document_cache("Logiware Settings")
		setup_defaults()
		self.assertEqual([stored(f) for f in ("company", "cargo_item_group", "service_item_group", "transport_item", "cost_per_km", "driver_cost_per_trip")],
			[COMPANY, "Cargo", "Additional Services", "Transportation Charges", 0.37, 82.5])
		self.assertTrue(api.create_cargo_item("Setup Test Material")["name"])
		frappe.db.set_single_value("Logiware Settings", {"cargo_item_group": None, "service_item_group": "Services", "cost_per_km": 0})
		setup_defaults()
		self.assertEqual([stored(f) for f in ("cargo_item_group", "service_item_group", "cost_per_km")], ["Cargo", "Services", 0])

	def test_add_cargo_material(self):
		it = api.create_cargo_item("  Precast   Slabs ")
		self.assertEqual((it["item_name"], frappe.db.get_value("Item", it["name"], "item_group")), ("Precast Slabs", frappe.db.get_single_value("Logiware Settings", "cargo_item_group")))
		self.assertIn(it["name"], [x.name for x in api.tboot()["cargo_items"]])
		self.assertRaises(frappe.ValidationError, api.create_cargo_item, "precast slabs")  # already there, any case
		self.assertRaises(frappe.ValidationError, api.create_cargo_item, "   ")

	def test_project_booking_billed_with_contract(self):
		from frappe.utils import get_first_day, get_last_day

		from a3_logiware import api as supply

		item = frappe.db.get_single_value("Logiware Settings", "transport_item")
		sc = supply.save_contract({"customer": CUST, "from_date": get_first_day(nowdate()), "to_date": get_last_day(nowdate()), "billing_basis": "Per Trip",
			"rate": 500, "pickup_site": PORT, "delivery_site": IND2, "delivery_item": item})
		book = lambda **kw: api.save_booking({"company": COMPANY, "customer": CUST, "booking_date": nowdate(), "booking_type": "Project Booking", "supply_contract": sc,
			"vehicles": [{"vehicle_type": "Flatbed Trailer", "pickup": PORT, "drop": IND2, "cost": 1}] * 2, **kw})
		self.assertRaises(frappe.ValidationError, book, customer=OTHER)
		self.assertRaises(frappe.ValidationError, book, services=[{"vehicle_row": 1, "side": "Pickup", "service_item": "Crane Lift", "qty": 1}])
		self.assertRaises(frappe.ValidationError, book, supply_contract=None)
		b = book()
		self.assertEqual([v.cost for v in b.vehicles], [500, 500])  # contract rate beats a typed price
		self.assertFalse(b.sales_order)  # billed with the contract, not on its own
		for row in b.vehicles:
			b = api.assign_vehicle(b.name, row.name, self.free_vehicle(b, row).name)
		for t in b.trips:
			b = api.trip_action(t.name, "deliver", {"recipient_name": "Site"})
		self.assertEqual(b.status, "Delivered")
		self.assertNotIn(b.name, [r.name for r in api.completed_jobs()])
		self.assertRaises(frappe.ValidationError, api.invoice_lines, [b.name])

		si = supply.bill_contract_period(sc, get_first_day(nowdate()), get_last_day(nowdate()))
		self.assertEqual(frappe.db.get_value("Transport Booking", b.name, ["status", "sales_invoice"]), ("Invoiced", si))
		self.assertEqual(frappe.db.get_value("Sales Invoice", si, "net_total"), 1000)  # 2 trips x 500

	def test_route_booking_checks_customer(self):
		r = frappe.get_doc({"doctype": "Supply Route", "route_name": "Port to Ind2 test", "customer": CUST, "pickup_site": PORT, "delivery_site": IND2}).insert()
		book = lambda customer: api.save_booking({"company": COMPANY, "customer": customer, "booking_date": nowdate(),
			"booking_type": "Predefined Route", "supply_route": r.name, "vehicles": [{"vehicle_type": "Flatbed Trailer", "pickup": PORT, "drop": IND2}]})
		self.assertRaises(frappe.ValidationError, book, OTHER)
		b = book(CUST)
		self.assertEqual((b.supply_route, b.vehicles[0].cost), (r.name, 1050))  # priced from the customer's rate card
