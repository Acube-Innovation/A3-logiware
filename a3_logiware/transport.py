"""JSON API behind the Logiware transport screens (/logiware). Every call runs as the logged-in user."""

import json

import frappe
from frappe import _
from frappe.utils import add_days, cint, flt, get_datetime, getdate, now_datetime, nowdate

from a3_logiware.a3_logiware.doctype.material_supply_order.material_supply_order import haversine_km

TB, TRIP = "Transport Booking", "Transport Trip"
ACTIVE = ("Assigned", "Acknowledged", "In-Transit", "On Hold")
BOOKING_LIST_FIELDS = ["name", "customer", "customer_name", "job_owner_name", "job_number", "booking_date", "status",
	"net_total", "grand_total", "sales_order", "sales_invoice", "owner", "booking_channel", "booking_type", "supply_contract", "supply_route"]


def _parse(v):
	return json.loads(v) if isinstance(v, str) else (v or {})


def settings():
	return frappe.get_cached_doc("Logiware Settings")


# ---------------- pricing ----------------
def _tariffs(customer):
	"""The customer's own tariff first, then the standard one."""
	out = []
	if customer:
		out += frappe.get_all("Transport Tariff", filters={"customer": customer, "disabled": 0, "is_standard": 0}, pluck="name")
	out += frappe.get_all("Transport Tariff", filters={"is_standard": 1, "disabled": 0}, pluck="name")
	return out


def lane_rate(customer, pickup, drop, vehicle_type):
	for t in _tariffs(customer):
		amount = frappe.db.get_value("Transport Tariff Lane", {"parent": t, "from_location": pickup, "to_location": drop, "vehicle_type": vehicle_type}, "amount")
		if amount:
			return flt(amount)
	return 0


def service_rate(customer, item):
	for t in _tariffs(customer):
		rate = frappe.db.get_value("Transport Tariff Service", {"parent": t, "service_item": item}, "rate")
		if rate:
			return flt(rate)
	return flt(frappe.db.get_value("Item Price", {"item_code": item, "selling": 1}, "price_list_rate"))


def tax_rate(company):
	tpl = frappe.db.get_value("Sales Taxes and Charges Template", {"company": company, "is_default": 1, "disabled": 0})
	if not tpl:
		return 0
	return sum(flt(r.rate) for r in frappe.get_all("Sales Taxes and Charges", filters={"parent": tpl, "parenttype": "Sales Taxes and Charges Template", "charge_type": "On Net Total"}, fields=["rate"]))


# ---------------- masters ----------------
@frappe.whitelist()
def tboot():
	"""Transport masters for the booking, map and assign screens, in one round trip."""
	s = settings()
	tariffs = {}
	for t in frappe.get_all("Transport Tariff", filters={"disabled": 0}, fields=["name", "is_standard", "customer"]):
		key = "__standard__" if t.is_standard else t.customer
		tariffs[key] = {
			"name": t.name,
			"lanes": frappe.get_all("Transport Tariff Lane", filters={"parent": t.name}, fields=["from_location", "to_location", "vehicle_type", "amount"]),
			"services": {r.service_item: r.rate for r in frappe.get_all("Transport Tariff Service", filters={"parent": t.name}, fields=["service_item", "rate"])},
		}
	item_filters = {"disabled": 0, "is_stock_item": 1}
	if s.cargo_item_group:
		item_filters = {"disabled": 0, "item_group": s.cargo_item_group}
	companies = frappe.get_list("Transport Company", fields=["name", "phone", "email", "location", "address"], limit_page_length=0, order_by="name")
	contacts = frappe.get_all("Transport Company Contact", filters={"parenttype": "Transport Company", "active": 1}, fields=["parent", "contact_name", "phone", "email"])
	for c in companies:
		c.contacts = [x for x in contacts if x.parent == c.name]
	return {
		"vehicle_types": frappe.get_list("Transport Vehicle Type", fields=["name", "is_heavy"], limit_page_length=0, order_by="name"),
		"packaging": frappe.get_list("Cargo Packaging", pluck="name", limit_page_length=0, order_by="name"),
		"cargo_items": frappe.get_list("Item", fields=["name", "item_name"], filters=item_filters, limit_page_length=500, order_by="item_name"),
		"services": frappe.get_list("Item", fields=["name", "item_name"], filters={"disabled": 0, "item_group": s.service_item_group}, limit_page_length=0, order_by="item_name") if s.service_item_group else [],
		"companies": companies,
		"tariffs": tariffs,
		"tax_rate": tax_rate(s.company),
		"map": {"lat": flt(s.map_latitude) or 21.4858, "lng": flt(s.map_longitude) or 39.1925},
		"crew": frappe.get_list("Employee", fields=["name", "employee_name", "crew_role", "cell_number"], filters={"status": "Active", "crew_role": ["is", "set"]}, limit_page_length=0, order_by="employee_name"),
		"transport_item": s.transport_item,
	}


@frappe.whitelist()
def customer_contacts(customer):
	frappe.has_permission("Customer", "read", customer, throw=True)
	names = frappe.get_all("Dynamic Link", filters={"parenttype": "Contact", "link_doctype": "Customer", "link_name": customer}, pluck="parent")
	return frappe.get_all("Contact", filters={"name": ["in", names or [""]]}, fields=["name", "full_name", "mobile_no", "phone", "email_id"], order_by="full_name")


@frappe.whitelist()
def create_contact(customer, full_name, mobile_no=None, email_id=None):
	if not (full_name or "").strip():
		frappe.throw(_("Name is required"))
	c = frappe.get_doc({"doctype": "Contact", "first_name": full_name.strip(), "links": [{"link_doctype": "Customer", "link_name": customer}]})
	if mobile_no:
		c.append("phone_nos", {"phone": mobile_no, "is_primary_mobile_no": 1})
	if email_id:
		c.append("email_ids", {"email_id": email_id, "is_primary": 1})
	c.insert()
	return {"name": c.name, "full_name": c.full_name, "mobile_no": c.mobile_no, "email_id": c.email_id}


@frappe.whitelist()
def create_location(location_name, latitude, longitude, customer=None):
	"""A point picked on the map becomes a Location (with GPS), owned by the customer when given."""
	name = (location_name or "").strip()
	if not name:
		frappe.throw(_("Give the place a name"))
	if frappe.db.exists("Location", name):
		frappe.throw(_("A place called {0} already exists; pick it from the list or use another name").format(name))
	lat, lng = flt(latitude), flt(longitude)
	if not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0):
		frappe.throw(_("That point has no valid GPS position"))
	doc = frappe.get_doc({"doctype": "Location", "location_name": name, "latitude": lat, "longitude": lng,
		"party_type": "Customer" if customer else "", "party": customer or None}).insert()
	return {"name": doc.name, "latitude": lat, "longitude": lng, "party_type": doc.party_type, "party": doc.party}


@frappe.whitelist()
def create_cargo_item(item_name):
	"""Add a material to the cargo item group from the order screen. Only this, so users need no general Item rights."""
	from a3_logiware.setup import ROLES

	frappe.only_for(list(ROLES) + ["System Manager"])
	name = " ".join((item_name or "").split())
	if not name or len(name) > 140:
		frappe.throw(_("Give the material a name (up to 140 characters)"))
	group = settings().cargo_item_group
	if not group:
		frappe.throw(_("Set the Cargo item group in Logiware Settings first"))
	if frappe.db.exists("Item", name) or frappe.db.exists("Item", {"item_name": name}):
		frappe.throw(_("A material called {0} already exists").format(name))
	doc = frappe.get_doc({"doctype": "Item", "item_code": name, "item_name": name, "item_group": group, "stock_uom": "Nos",
		"is_stock_item": 0, "include_item_in_manufacturing": 0}).insert(ignore_permissions=True)
	return {"name": doc.name, "item_name": doc.item_name}


@frappe.whitelist()
def create_company(company_name, phone=None, email=None, location=None, address=None, contact_name=None, contact_phone=None):
	doc = frappe.get_doc({"doctype": "Transport Company", "company_name": (company_name or "").strip(), "phone": phone, "email": email,
		"location": location or None, "address": address})
	if contact_name:
		doc.append("contacts", {"contact_name": contact_name, "phone": contact_phone})
	doc.insert()
	return {"name": doc.name, "phone": doc.phone, "email": doc.email, "location": doc.location, "address": doc.address,
		"contacts": [{"contact_name": c.contact_name, "phone": c.phone, "email": c.email} for c in doc.contacts]}


@frappe.whitelist()
def add_company_contact(company, contact_name, phone=None, email=None):
	doc = frappe.get_doc("Transport Company", company)
	doc.append("contacts", {"contact_name": contact_name, "phone": phone, "email": email})
	doc.save()
	return [{"contact_name": c.contact_name, "phone": c.phone, "email": c.email} for c in doc.contacts if c.active]


# ---------------- bookings ----------------
def _booking_payload(doc):
	out = doc.as_dict()
	out.trips = frappe.get_all(TRIP, filters={"booking": doc.name}, fields=["name", "booking_row", "status", "vehicle", "driver_name", "helpers", "trip_date",
		"scheduled_on", "eta", "start_time", "end_time", "duration_hours", "from_location", "to_location", "cost", "acknowledged_on"], order_by="creation")
	legs = frappe.get_all("Transport Trip Leg", filters={"parent": ["in", [t.name for t in out.trips] or [""]]}, fields=["*"], order_by="idx")
	for t in out.trips:
		t.legs = [x for x in legs if x.parent == t.name]
	out.lines = doc.billing_lines()
	out.invoice_status = frappe.db.get_value("Sales Invoice", doc.sales_invoice, ["docstatus", "status", "outstanding_amount"], as_dict=True) if doc.sales_invoice else None
	out.so_docstatus = frappe.db.get_value("Sales Order", doc.sales_order, "docstatus") if doc.sales_order else None
	return out


@frappe.whitelist()
def booking(name):
	doc = frappe.get_doc(TB, name)
	doc.check_permission("read")
	return _booking_payload(doc)


@frappe.whitelist()
def save_booking(doc):
	"""Create or update a booking. Trip-owned fields on vehicle rows always come from the server."""
	data = _parse(doc)
	data["doctype"] = TB
	for k in ("status", "sales_order", "sales_invoice", "net_total", "tax_total", "grand_total", "docstatus", "owner", "creation", "modified"):
		data.pop(k, None)
	if data.get("name") and frappe.db.exists(TB, data["name"]):
		d = frappe.get_doc(TB, data["name"])
		if d.status in ("Delivered", "Invoiced", "Cancelled"):
			frappe.throw(_("{0} is {1} and can no longer be edited").format(d.name, d.status))
		keep = {r.name: r for r in d.vehicles}
		trip_fields = ("vehicle", "driver", "driver_name", "helpers", "trip", "trip_status")
		rows = data.get("vehicles") or []
		kept = {r.get("name") for r in rows}
		for old in d.vehicles:
			if old.trip and old.trip_status in ACTIVE + ("Delivered", "Closed") and old.name not in kept:
				frappe.throw(_("Vehicle line {0} has trip {1}; cancel the trip before removing the line").format(old.idx, old.trip))
		for r in rows:
			old = keep.get(r.get("name"))
			for f in trip_fields:
				r[f] = old.get(f) if old else None
			if old and old.trip and old.trip_status in ACTIVE + ("Delivered", "Closed") and (r.get("pickup") != old.pickup or r.get("drop") != old.drop):
				frappe.throw(_("Vehicle line {0} already has trip {1}; cancel the trip to change its route").format(old.idx, old.trip))
		d.update({k: v for k, v in data.items() if k != "name"})
		d.save()
	else:
		data.pop("name", None)
		for r in data.get("vehicles") or []:
			for f in ("name", "vehicle", "driver", "driver_name", "helpers", "trip", "trip_status"):
				r.pop(f, None)
		d = frappe.get_doc(data).insert()
	return _booking_payload(d)


MR = "Customer Material Request"


def _mr_payload(d):
	out = d.as_dict()
	out["items"] = [{k: r.get(k) for k in ("item", "qty", "packaging", "weight_kg")} for r in d.items]
	return out


@frappe.whitelist()
def save_material_request(doc):
	"""Create or update an Open material request; status and booking link are server-owned."""
	data = _parse(doc)
	data["doctype"] = MR
	for k in ("status", "transport_booking", "total_weight", "docstatus", "owner", "creation", "modified"):
		data.pop(k, None)
	data["items"] = [{k: r.get(k) for k in ("item", "qty", "packaging", "weight_kg")} for r in data.get("items") or []]
	if data.get("name") and frappe.db.exists(MR, data["name"]):
		d = frappe.get_doc(MR, data["name"])
		d.update({k: v for k, v in data.items() if k != "name"})
		d.save()
	else:
		data.pop("name", None)
		d = frappe.get_doc(data).insert()
	return _mr_payload(d)


@frappe.whitelist()
def material_request(name):
	d = frappe.get_doc(MR, name)
	d.check_permission("read")
	return _mr_payload(d)


@frappe.whitelist()
def material_requests(customer=None, status="Open"):
	filters = {"status": status}
	if customer:
		filters["customer"] = customer
	return frappe.get_list(MR, filters=filters, fields=["name", "customer", "request_date", "total_weight", "status", "transport_booking"],
		order_by="request_date desc, creation desc", limit_page_length=200)


@frappe.whitelist()
def cancel_material_request(name):
	d = frappe.get_doc(MR, name)
	d.check_permission("write")
	if d.status != "Open":
		frappe.throw(_("{0} is {1}; only open requests can be cancelled").format(d.name, d.status))
	d.db_set("status", "Cancelled")
	return _mr_payload(d)


TABS = {
	"all": {},
	"assign": {"status": "New"},
	"assigned": {"status": ["in", ["Vehicle Assigned", "In-Transit"]]},
	"delivered": {"status": "Delivered"},
	"invoiced": {"status": "Invoiced"},
	"cancelled": {"status": "Cancelled"},
}


@frappe.whitelist()
def bookings(tab="all", search=None, customer=None, status=None, from_date=None, to_date=None, page=1, page_size=20):
	base = {}
	if customer:
		base["customer"] = customer
	if status:
		base["status"] = status
	if from_date and to_date:
		base["booking_date"] = ["between", [from_date, to_date]]
	elif from_date:
		base["booking_date"] = [">=", from_date]
	elif to_date:
		base["booking_date"] = ["<=", to_date]
	or_filters = None
	if search:
		like = ["like", f"%{search}%"]
		or_filters = {f: like for f in ("name", "customer_name", "job_number", "job_owner_name")}
	counts = {k: len(frappe.get_list(TB, filters={**base, **v}, or_filters=or_filters, pluck="name", limit_page_length=0)) for k, v in TABS.items()}
	page, size = max(1, cint(page)), min(max(1, cint(page_size)), 100)
	rows = frappe.get_list(TB, fields=BOOKING_LIST_FIELDS, filters={**base, **TABS.get(tab, {})}, or_filters=or_filters,
		order_by="booking_date desc, creation desc", limit_start=(page - 1) * size, limit_page_length=size)
	if rows:
		vehicles = frappe.get_all("Transport Booking Vehicle", filters={"parent": ["in", [r.name for r in rows]]},
			fields=["parent", "vehicle_type", "pickup", "drop", "vehicle", "trip_status"], order_by="idx")
		for r in rows:
			r.vehicles = [v for v in vehicles if v.parent == r.name]
	return {"rows": rows, "counts": counts, "page": page, "page_size": size}


@frappe.whitelist()
def booking_action(name, action):
	doc = frappe.get_doc(TB, name)
	if action == "cancel":
		doc.check_permission("write")
		doc.cancel_booking()
	elif action == "delete":
		frappe.delete_doc(TB, name)
		return {}
	else:
		frappe.throw(_("Unknown action {0}").format(action))
	return _booking_payload(frappe.get_doc(TB, name))


# ---------------- vehicles and assignment ----------------
def _vehicle_positions():
	"""Last known place of every vehicle: its latest trip's last reported GPS, else the place it last went to."""
	pos = {}
	for t in frappe.get_all(TRIP, filters={"status": ["!=", "Cancelled"]}, fields=["vehicle", "status", "to_location", "from_location", "last_latitude", "last_longitude",
			"last_position_on", "eta", "name", "booking", "end_time", "modified"], order_by="modified asc"):
		place = t.to_location if t.status in ("Delivered", "Closed") else t.from_location
		pos[t.vehicle] = {"trip": t, "place": place, "lat": t.last_latitude, "lng": t.last_longitude, "on": t.last_position_on or t.modified}
	for m in frappe.get_all("Material Supply Order", filters={"docstatus": 1}, fields=["vehicle", "delivery_site", "pickup_site", "trip_status", "modified", "name"], order_by="modified asc"):
		if m.vehicle and (m.vehicle not in pos or get_datetime(m.modified) > get_datetime(pos[m.vehicle]["on"])):
			place = m.delivery_site if m.trip_status == "Delivered" else m.pickup_site
			pos[m.vehicle] = {"mso": m, "place": place, "lat": None, "lng": None, "on": m.modified}
	coords = {x.name: (flt(x.latitude), flt(x.longitude)) for x in frappe.get_all("Location", fields=["name", "latitude", "longitude"])}
	for p in pos.values():
		if not (p["lat"] and p["lng"]) and coords.get(p["place"]):
			p["lat"], p["lng"] = coords[p["place"]]
	return pos, coords


def _busy():
	"""Live job per vehicle and per driver (transport trip or material-supply load)."""
	busy = {}
	for t in frappe.get_all(TRIP, filters={"status": ["in", ACTIVE]}, fields=["name", "vehicle", "driver", "status", "booking", "to_location", "eta"]):
		busy[t.vehicle] = busy[t.driver] = {"kind": "Transport", "name": t.name, "status": t.status, "booking": t.booking, "to": t.to_location, "eta": t.eta}
	for m in frappe.get_all("Material Supply Order", filters={"docstatus": 1, "trip_status": ["!=", "Delivered"]}, fields=["name", "vehicle", "driver", "trip_status", "delivery_site"]):
		busy[m.vehicle] = {"kind": "Material", "name": m.name, "status": m.trip_status, "to": m.delivery_site}
		if m.driver:
			busy[m.driver] = busy[m.vehicle]
	return busy


@frappe.whitelist()
def vehicles_for_assignment(booking, row):
	"""Every vehicle, ranked: free first, then one already at the pickup, then type match, heavy match, nearest."""
	doc = frappe.get_doc(TB, booking)
	doc.check_permission("read")
	r = next((x for x in doc.vehicles if x.name == row), None)
	if not r:
		frappe.throw(_("Vehicle line not found"))
	heavy = cint(frappe.db.get_value("Transport Vehicle Type", r.vehicle_type, "is_heavy"))
	heavy_types = set(frappe.get_all("Transport Vehicle Type", filters={"is_heavy": 1}, pluck="name"))
	pos, coords = _vehicle_positions()
	busy = _busy()
	hours = flt(settings().assignment_buffer_hours)
	pick = coords.get(r.pickup)
	names = dict(frappe.get_all("Employee", fields=["name", "employee_name"], as_list=True))
	phones = dict(frappe.get_all("Employee", fields=["name", "cell_number"], as_list=True))
	out = []
	for v in frappe.get_list("Vehicle", fields=["name", "plate_full", "make", "model", "transport_type", "fleet_status", "employee"], limit_page_length=0):
		p = pos.get(v.name) or {}
		b = busy.get(v.name)
		eta = b and b.get("eta")
		due_soon = bool(b and b["kind"] == "Transport" and b.get("to") == r.pickup and eta and hours
			and now_datetime() <= get_datetime(eta) <= frappe.utils.add_to_date(now_datetime(), hours=hours))
		dist = haversine_km(pick, (p["lat"], p["lng"])) if pick and pick[0] and p.get("lat") else None
		v.update({
			"driver_name": names.get(v.employee), "driver_phone": phones.get(v.employee), "busy": b,
			"driver_busy": busy.get(v.employee) if v.employee and busy.get(v.employee) is not b else None,
			"last_place": p.get("place"), "lat": p.get("lat"), "lng": p.get("lng"), "distance_km": dist and round(dist, 1),
			"at_pickup": int(p.get("place") == r.pickup or due_soon), "type_match": int(v.transport_type == r.vehicle_type),
			"heavy_match": int(bool(heavy and v.transport_type in heavy_types)),
		})
		v.available = int(not b and not v.driver_busy and (v.fleet_status or "Available") == "Available" and bool(v.employee))
		out.append(v)
	out.sort(key=lambda v: (-v.available, -v.at_pickup, -v.type_match, -v.heavy_match, v.distance_km if v.distance_km is not None else 1e9, v.name))
	return {"row": r.as_dict(), "vehicles": out, "pickup": pick, "drop": coords.get(r.drop)}


@frappe.whitelist()
def assign_vehicle(booking, row, vehicle, driver=None, helpers=None, scheduled_on=None, eta=None, replace=0):
	doc = frappe.get_doc(TB, booking)
	doc.check_permission("write")
	if doc.status in ("Invoiced", "Cancelled"):
		frappe.throw(_("{0} is {1}").format(doc.name, doc.status))
	r = next((x for x in doc.vehicles if x.name == row), None)
	if not r:
		frappe.throw(_("Vehicle line not found"))
	if r.trip and r.trip_status in ACTIVE + ("Delivered", "Closed"):
		old = frappe.get_doc(TRIP, r.trip)
		if not cint(replace):
			frappe.throw(_("Line {0} already has trip {1} ({2})").format(r.idx, old.name, old.vehicle))
		if old.status not in ("Assigned", "Acknowledged", "On Hold"):
			frappe.throw(_("Trip {0} is {1}; it can no longer be reassigned").format(old.name, old.status))
		old.act("cancel")
	trip = frappe.get_doc({
		"doctype": TRIP, "booking": doc.name, "booking_row": r.name, "trip_date": getdate(scheduled_on) if scheduled_on else nowdate(),
		"scheduled_on": scheduled_on or now_datetime(), "eta": eta or None, "vehicle": vehicle, "driver": driver or None, "helpers": helpers,
		"from_location": r.pickup, "to_location": r.drop, "cost": r.cost, "vehicle_type": r.vehicle_type,
	}).insert()
	return _booking_payload(frappe.get_doc(TB, booking))


@frappe.whitelist()
def trip_action(trip, action, args=None):
	"""Move a trip along. The same call serves a driver app (it may send latitude / longitude)."""
	args = _parse(args)
	doc = frappe.get_doc(TRIP, trip)
	doc.check_permission("write")
	doc.act(action, leg=args.get("leg"), latitude=args.get("latitude"), longitude=args.get("longitude"),
		recipient_name=args.get("recipient_name"), recipient_phone=args.get("recipient_phone"))
	return _booking_payload(frappe.get_doc(TB, doc.booking))


@frappe.whitelist()
def fleet_status():
	"""Every vehicle with what it is doing now, its driver and last known position (Vehicle Status screen)."""
	pos, _coords = _vehicle_positions()
	busy = _busy()
	names = dict(frappe.get_all("Employee", fields=["name", "employee_name"], as_list=True))
	phones = dict(frappe.get_all("Employee", fields=["name", "cell_number"], as_list=True))
	since = add_days(nowdate(), -6)
	t7 = {r.vehicle: r for r in frappe.get_all(TRIP, filters={"trip_date": [">=", since], "status": ["!=", "Cancelled"]}, group_by="vehicle",
		fields=["vehicle", "count(name) as n", "sum(cost) as amount"])}
	m7 = {r.vehicle: r for r in frappe.get_all("Material Supply Order", filters={"docstatus": 1, "order_date": [">=", since]}, group_by="vehicle",
		fields=["vehicle", "count(name) as n", "sum(distance_km) as km", "sum(net_profit) as profit"])}
	out = []
	for v in frappe.get_list("Vehicle", fields=["name", "plate_full", "make", "model", "transport_type", "fleet_status", "employee", "fuel_type"], limit_page_length=0, order_by="name"):
		b = busy.get(v.name)
		p = pos.get(v.name) or {}
		if b:
			state = "On Trip" if b["status"] in ("In-Transit",) else ("On Hold" if b["status"] == "On Hold" else "Assigned")
		else:
			state = v.fleet_status or "Available"
		t, m = t7.get(v.name) or {}, m7.get(v.name) or {}
		v.update({"state": state, "job": b, "driver_name": names.get(v.employee), "driver_phone": phones.get(v.employee),
			"last_place": p.get("place"), "lat": p.get("lat"), "lng": p.get("lng"), "position_on": p.get("on"),
			"trips_7d": (t.get("n") or 0) + (m.get("n") or 0), "transport_7d": flt(t.get("amount")), "km_7d": flt(m.get("km")), "profit_7d": flt(m.get("profit"))})
		out.append(v)
	return out


# ---------------- completed jobs and invoicing ----------------
@frappe.whitelist()
def completed_jobs(customer=None, from_date=None, to_date=None):
	filters = {"status": "Delivered", "booking_type": ["!=", "Project Booking"]}  # project loads are billed by their contract
	if customer:
		filters["customer"] = customer
	if from_date:
		filters["booking_date"] = [">=", from_date]
	if to_date:
		filters["booking_date"] = ["between", [from_date or "2000-01-01", to_date]]
	rows = frappe.get_list(TB, fields=BOOKING_LIST_FIELDS, filters=filters, order_by="booking_date asc, name asc", limit_page_length=500)
	for r in rows:
		r.trips = frappe.db.count(TRIP, {"booking": r.name, "status": ["in", ["Delivered", "Closed"]]})
	return rows


@frappe.whitelist()
def invoice_lines(bookings):
	"""Editable invoice lines for the chosen bookings (they must share one customer)."""
	names = _parse(bookings)
	docs = [frappe.get_doc(TB, n) for n in names]
	_check_invoiceable(docs)
	lines = []
	for d in docs:
		for x in d.billing_lines():
			lines.append({**x, "booking": d.name, "booking_date": d.booking_date})
	return {"customer": docs[0].customer, "customer_name": docs[0].customer_name, "lines": lines, "tax_rate": tax_rate(docs[0].company),
		"services": frappe.get_list("Item", fields=["name", "item_name"], filters={"disabled": 0, "item_group": settings().service_item_group}, limit_page_length=0) if settings().service_item_group else []}


def _check_invoiceable(docs):
	if not docs:
		frappe.throw(_("Pick at least one booking"))
	for d in docs:
		d.check_permission("write")
		if d.status != "Delivered":
			frappe.throw(_("{0} is {1}; only delivered bookings can be invoiced").format(d.name, d.status))
		if d.booking_type == "Project Booking":
			frappe.throw(_("{0} is billed with contract {1}: use Bill a period on Project contracts").format(d.name, d.supply_contract))
	if len({d.customer for d in docs}) > 1:
		frappe.throw(_("One invoice is for one customer: {0}").format(", ".join(sorted({d.customer_name or d.customer for d in docs}))))


@frappe.whitelist()
def make_invoice(bookings, lines, remarks=None):
	"""Each booking's Sales Order takes its edited lines and is submitted, then one Sales Invoice bills them all."""
	frappe.only_for(["Material Supply Manager", "Accounts User", "System Manager"])
	names = _parse(bookings)
	lines = _parse(lines)
	docs = [frappe.get_doc(TB, n) for n in names]
	_check_invoiceable(docs)
	for x in lines:
		if x.get("booking") not in names:
			frappe.throw(_("Every line must belong to one of the chosen bookings"))
		if flt(x.get("qty")) <= 0 or flt(x.get("rate")) < 0 or not x.get("item_code"):
			frappe.throw(_("Each line needs an item, a quantity above 0 and a rate"))
	sos = []
	for d in docs:
		mine = [x for x in lines if x["booking"] == d.name]
		if not mine:
			frappe.throw(_("{0} has no lines to bill").format(d.name))
		so = frappe.get_doc("Sales Order", d.sales_order) if d.sales_order else frappe.new_doc("Sales Order")
		if so.docstatus == 2:
			so = frappe.new_doc("Sales Order")
		if so.docstatus == 0:
			so.update({"customer": d.customer, "company": d.company, "transaction_date": d.booking_date, "delivery_date": d.booking_date,
				"transport_booking": d.name, "po_no": d.job_number, "order_type": "Sales", "cost_center": d.cost_center, "project": d.project})
			so.set("items", [])
			for x in mine:
				so.append("items", {"item_code": x["item_code"], "description": x.get("description"), "qty": flt(x["qty"]), "rate": flt(x["rate"]),
					"delivery_date": d.booking_date, "cost_center": d.cost_center, "project": d.project})
			so.flags.ignore_permissions = True
			so.set_missing_values()
			if not so.taxes:
				so.set_taxes()
			so.calculate_taxes_and_totals()
			so.save()
			so.submit()
			d.db_set("sales_order", so.name)
		sos.append(so)
	si = frappe.new_doc("Sales Invoice")
	si.update({"customer": docs[0].customer, "company": docs[0].company, "posting_date": nowdate(), "set_posting_time": 1,
		"transport_booking": docs[0].name if len(docs) == 1 else None, "remarks": remarks})
	for so in sos:
		for it in so.items:
			si.append("items", {"item_code": it.item_code, "description": it.description, "qty": it.qty, "rate": it.rate, "uom": it.uom,
				"sales_order": so.name, "so_detail": it.name, "cost_center": it.cost_center, "project": it.project})
	si.taxes_and_charges = sos[0].taxes_and_charges
	si.flags.ignore_permissions = True
	si.set_missing_values()
	if not si.taxes:
		si.set_taxes()
	si.calculate_taxes_and_totals()
	si.insert()
	si.submit()
	for d in docs:
		d.db_set({"sales_invoice": si.name, "status": "Invoiced"})
	return {"sales_invoice": si.name, "grand_total": si.grand_total,
		"pdf": f"/api/method/frappe.utils.print_format.download_pdf?doctype=Sales%20Invoice&name={si.name}"}


# ---------------- reports ----------------
@frappe.whitelist()
def trip_report(customer=None, status=None, from_date=None, to_date=None):
	"""Trips grouped by customer, with counts and charges (Completed Jobs > Trip report)."""
	filters = {"status": ["!=", "Cancelled"]}
	if customer:
		filters["customer"] = customer
	if status:
		filters["status"] = status
	if from_date or to_date:
		filters["trip_date"] = ["between", [from_date or "2000-01-01", to_date or "2999-12-31"]]
	trips = frappe.get_list(TRIP, filters=filters, fields=["name", "trip_date", "booking", "customer", "vehicle", "vehicle_type", "driver_name", "helpers",
		"status", "from_location", "to_location", "cost", "start_time", "end_time", "duration_hours"], order_by="trip_date desc, creation desc", limit_page_length=2000)
	names = dict(frappe.get_all("Customer", fields=["name", "customer_name"], as_list=True))
	groups = {}
	for t in trips:
		g = groups.setdefault(t.customer, {"customer": t.customer, "customer_name": names.get(t.customer), "trips": [], "amount": 0, "delivered": 0, "bookings": set(), "vehicles": set()})
		g["trips"].append(t)
		g["amount"] += flt(t.cost)
		g["delivered"] += t.status in ("Delivered", "Closed")
		g["bookings"].add(t.booking)
		g["vehicles"].add(t.vehicle)
	out = sorted(groups.values(), key=lambda g: g["customer_name"] or "")
	for g in out:
		g["bookings"], g["vehicles"] = len(g["bookings"]), len(g["vehicles"])
	return out


@frappe.whitelist()
def trip_ledger(customer, from_date=None, to_date=None):
	"""One line per leg of every trip for a customer, oldest first: the printable trip ledger."""
	frappe.has_permission("Customer", "read", customer, throw=True)
	filters = {"customer": customer, "status": ["!=", "Cancelled"]}
	if from_date or to_date:
		filters["trip_date"] = ["between", [from_date or "2000-01-01", to_date or "2999-12-31"]]
	trips = frappe.get_list(TRIP, filters=filters, fields=["name", "trip_date", "booking", "vehicle", "vehicle_type", "driver_name", "helpers", "status", "cost"],
		order_by="trip_date asc, creation asc", limit_page_length=2000)
	legs = frappe.get_all("Transport Trip Leg", filters={"parent": ["in", [t.name for t in trips] or [""]]}, fields=["*"], order_by="idx")
	for t in trips:
		t.legs = [x for x in legs if x.parent == t.name]
	return {"customer": customer, "customer_name": frappe.db.get_value("Customer", customer, "customer_name"), "trips": trips,
		"totals": {"trips": len(trips), "delivered": sum(t.status in ("Delivered", "Closed") for t in trips), "open": sum(t.status in ACTIVE for t in trips),
			"amount": sum(flt(t.cost) for t in trips), "legs": len(legs), "legs_done": sum(x.status == "Completed" for x in legs)}}


# ---------------- customers ----------------
@frappe.whitelist()
def customers(search=None, limit=60):
	filters = {"disabled": 0}
	or_filters = None
	if search:
		like = ["like", f"%{search}%"]
		or_filters = {"customer_name": like, "name": like, "email_id": like, "mobile_no": like}
	rows = frappe.get_list("Customer", fields=["name", "customer_name", "email_id", "mobile_no", "customer_group", "territory"], filters=filters,
		or_filters=or_filters, order_by="customer_name", limit_page_length=min(cint(limit) or 60, 500))
	names = [r.name for r in rows] or [""]
	stats = {r.customer: r for r in frappe.get_all(TB, filters={"customer": ["in", names], "status": ["!=", "Cancelled"]}, group_by="customer",
		fields=["customer", "count(name) as bookings", "max(booking_date) as last_booking"])}
	# frappe's query check refuses CASE expressions, so open jobs get their own count
	open_ = {r.customer: r.n for r in frappe.get_all(TB, filters={"customer": ["in", names], "status": ["in", ["New", "Vehicle Assigned", "In-Transit"]]}, group_by="customer", fields=["customer", "count(name) as n"])}
	owed = {r.customer: r.v for r in frappe.get_all("Sales Invoice", filters={"customer": ["in", names], "docstatus": 1}, group_by="customer", fields=["customer", "sum(outstanding_amount) as v"])}
	mso = {r.delivery_party: r.n for r in frappe.get_all("Material Supply Order", filters={"delivery_party": ["in", names], "docstatus": 1}, group_by="delivery_party", fields=["delivery_party", "count(name) as n"])}
	for r in rows:
		s = stats.get(r.name) or {}
		r.update({"bookings": s.get("bookings") or 0, "open": cint(open_.get(r.name)), "last_booking": s.get("last_booking"), "outstanding": flt(owed.get(r.name)), "supply_orders": mso.get(r.name) or 0})
	return rows


@frappe.whitelist()
def statement(customer, from_date, to_date):
	"""Customer statement from ERPNext's Accounts Receivable report: open invoices as on to_date, with ageing."""
	frappe.has_permission("Customer", "read", customer, throw=True)
	frappe.only_for(["Material Supply Manager", "Accounts User", "Accounts Manager", "System Manager"])
	if getdate(from_date) > getdate(to_date):
		frappe.throw(_("From date is after To date"))
	from erpnext.accounts.report.accounts_receivable.accounts_receivable import execute

	company = settings().company
	_cols, data, *_rest = execute(frappe._dict({"company": company, "report_date": to_date, "party_type": "Customer", "party": [customer],
		"ageing_based_on": "Due Date", "range1": 30, "range2": 60, "range3": 90, "range4": 120, "range": "30, 60, 90, 120"}))
	rows, brought = [], None
	for d in data:
		if not d.get("voucher_no"):
			continue
		row = {k: d.get(k) for k in ("posting_date", "voucher_type", "voucher_no", "due_date", "invoiced", "paid", "credit_note", "outstanding", "age")}
		if getdate(row["posting_date"]) < getdate(from_date):
			brought = brought or {"posting_date": from_date, "voucher_type": "", "voucher_no": _("Brought forward"), "invoiced": 0, "paid": 0, "credit_note": 0, "outstanding": 0, "count": 0}
			for k in ("invoiced", "paid", "credit_note", "outstanding"):
				brought[k] += flt(row[k])
			brought["count"] += 1
		else:
			rows.append(row)
	rows = ([brought] if brought else []) + rows
	ageing = {"0-30": 0, "31-60": 0, "61-90": 0, "91-120": 0, "121+": 0, "not_due": 0}
	for d in data:
		if not d.get("voucher_no"):
			continue
		age, out = cint(d.get("age")), flt(d.get("outstanding"))
		key = "not_due" if age <= 0 else "0-30" if age <= 30 else "31-60" if age <= 60 else "61-90" if age <= 90 else "91-120" if age <= 120 else "121+"
		ageing[key] += out
	return {"customer": customer, "customer_name": frappe.db.get_value("Customer", customer, "customer_name"), "company": company,
		"currency": frappe.db.get_value("Company", company, "default_currency"), "rows": rows, "ageing": ageing,
		"totals": {k: sum(flt(r[k]) for r in rows) for k in ("invoiced", "paid", "credit_note", "outstanding")}}


# ---------------- dashboard ----------------
@frappe.whitelist()
def dashboard():
	today = nowdate()
	since30 = add_days(today, -29)
	daily = {str(r.booking_date): r.n for r in frappe.get_list(TB, filters={"booking_date": [">=", since30], "status": ["!=", "Cancelled"]},
		group_by="booking_date", fields=["booking_date", "count(name) as n"])}
	by_type = frappe.get_all("Transport Booking Vehicle", filters={"parenttype": TB, "creation": [">=", add_days(today, -6)]}, group_by="vehicle_type",
		fields=["vehicle_type", "count(distinct parent) as n"], order_by="n desc")
	vehicles = frappe.db.count("Vehicle")
	busy = {k for k, v in _busy().items() if frappe.db.exists("Vehicle", k)}
	return {
		"kpi": {
			"bookings_today": frappe.db.count(TB, {"booking_date": today, "status": ["!=", "Cancelled"]}),
			"bookings_total": frappe.db.count(TB, {"status": ["!=", "Cancelled"]}),
			"to_assign": frappe.db.count(TB, {"status": "New"}),
			"deployed_today": len(set(frappe.get_all(TRIP, filters={"trip_date": today, "status": ["!=", "Cancelled"]}, pluck="vehicle"))),
			"vehicles": vehicles,
			"busy": len(busy),
			"off_road": frappe.db.count("Vehicle", {"fleet_status": ["in", ["Under Maintenance", "Out of Service"]]}),
			"awaiting_driver": frappe.db.count(TRIP, {"status": "Assigned"}),
			"in_transit": frappe.db.count(TRIP, {"status": "In-Transit"}),
			"to_invoice": frappe.db.count(TB, {"status": "Delivered"}),
			"to_invoice_value": flt(frappe.get_list(TB, filters={"status": "Delivered"}, fields=["sum(net_total) as v"])[0].v),
			"invoiced_today": flt(frappe.get_list("Sales Invoice", filters={"docstatus": 1, "posting_date": today, "transport_booking": ["is", "set"]}, fields=["sum(grand_total) as v"])[0].v)
				+ flt(frappe.db.sql("""select sum(si.grand_total) from `tabSales Invoice` si where si.docstatus=1 and si.posting_date=%s
					and ifnull(si.transport_booking,'')='' and exists(select 1 from `tabSales Invoice Item` i join `tabSales Order` so on so.name=i.sales_order
					where i.parent=si.name and ifnull(so.transport_booking,'')!='')""", today)[0][0]),
		},
		"daily": [{"date": str(add_days(since30, i)), "n": daily.get(str(add_days(since30, i)), 0)} for i in range(30)],
		"by_type": by_type,
		"recent": frappe.get_list(TB, fields=BOOKING_LIST_FIELDS, order_by="creation desc", limit_page_length=8),
	}
