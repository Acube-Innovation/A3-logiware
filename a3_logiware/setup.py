"""Install-time setup for A3 Logiware: custom fields, roles, units, branding, company + VAT."""

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields
from frappe.custom.doctype.property_setter.property_setter import make_property_setter

MANAGER = "Material Supply Manager"
ROLES = ["Material Supply User", MANAGER]
# starter lists for a new site, only used while the list is empty (name, heavy)
VEHICLE_TYPES = [("Pickup 1 Ton", 0), ("3 Ton Truck", 0), ("7 Ton Truck", 0), ("10 Ton Truck", 0), ("Tipper Truck", 1),
	("Flatbed Trailer", 1), ("Curtain Side Trailer", 1), ("Lowbed Trailer", 1)]
PACKAGING = ("Pallet", "Box", "Carton", "Crate", "Drum", "Loose")
COMPANY, ABBR = "AL BARQ", "AB"
LOGO = "/assets/a3_logiware/images/logo.png"

CUSTOM_FIELDS = {
	"Location": [
		{"fieldname": "logiware_sec", "fieldtype": "Section Break", "label": "Material Supply", "insert_after": "longitude"},
		{"fieldname": "is_company_yard", "fieldtype": "Check", "label": "Is Company Yard", "insert_after": "logiware_sec"},
		{"fieldname": "is_dumpyard", "fieldtype": "Check", "label": "Is Dumpyard", "insert_after": "is_company_yard"},
		{"fieldname": "logiware_col", "fieldtype": "Column Break", "insert_after": "is_dumpyard"},
		{"fieldname": "party_type", "fieldtype": "Select", "label": "Party Type", "options": "\nCustomer\nSupplier\nCompany", "insert_after": "logiware_col"},
		{"fieldname": "party", "fieldtype": "Dynamic Link", "label": "Party", "options": "party_type", "insert_after": "party_type", "in_standard_filter": 1},
	],
	"Employee": [
		{"fieldname": "default_vehicle", "fieldtype": "Link", "label": "Default Vehicle", "options": "Vehicle", "insert_after": "employee_name"},
		{"fieldname": "crew_role", "fieldtype": "Select", "label": "Crew Role", "options": "\nDriver\nHelper", "insert_after": "default_vehicle", "in_standard_filter": 1},
	],
	"Vehicle": [
		{"fieldname": "plate_full", "fieldtype": "Data", "label": "Plate (as printed)", "insert_after": "license_plate"},
		{"fieldname": "transport_type", "fieldtype": "Link", "label": "Transport Vehicle Type", "options": "Transport Vehicle Type", "insert_after": "plate_full", "in_standard_filter": 1},
		{"fieldname": "fleet_status", "fieldtype": "Select", "label": "Fleet Status", "options": "Available\nUnder Maintenance\nOut of Service",
			"default": "Available", "insert_after": "transport_type", "description": "Whether the vehicle is on a trip is worked out from its trips"},
	],
	"Sales Order": [
		{"fieldname": "transport_booking", "fieldtype": "Link", "label": "Transport Booking", "options": "Transport Booking", "insert_after": "customer", "read_only": 1, "search_index": 1},
	],
	"Sales Invoice": [
		{"fieldname": "transport_booking", "fieldtype": "Link", "label": "Transport Booking", "options": "Transport Booking", "insert_after": "customer", "read_only": 1,
			"description": "Empty on a group invoice: see the Sales Order of each line"},
	],
}


def after_install():
	after_migrate()


def after_migrate():
	create_custom_fields(CUSTOM_FIELDS, update=True)
	for f in ("latitude", "longitude"):  # the site-wide 3 decimals would round a typed GPS position by up to 50 m
		make_property_setter("Location", f, "precision", "6", "Select", validate_fields_for_doctype=False)
	for role in ROLES:
		if not frappe.db.exists("Role", role):
			frappe.get_doc({"doctype": "Role", "role_name": role, "desk_access": 1}).insert(ignore_permissions=True)
	for uom in ("Trip", "Metric Ton"):
		if not frappe.db.exists("UOM", uom):
			frappe.get_doc({"doctype": "UOM", "uom_name": uom, "must_be_whole_number": int(uom == "Trip")}).insert(ignore_permissions=True)
	grant_permissions()
	apply_branding()
	setup_defaults()


def setup_defaults(args=None):
	"""Fills the Logiware Settings the transport screens cannot work without. Only blank ones: a value picked in Desk stays."""
	root = frappe.db.get_value("Item Group", {"is_group": 1, "parent_item_group": ["is", "not set"]})
	if not root or not frappe.db.exists("UOM", "Nos"):
		return  # ERPNext's setup wizard has not run yet; its setup_wizard_complete hook calls this again
	s = frappe.get_doc("Logiware Settings")

	def group(name):
		if not frappe.db.exists("Item Group", name):
			frappe.get_doc({"doctype": "Item Group", "item_group_name": name, "parent_item_group": root}).insert(ignore_permissions=True)
		return name

	blank = {}
	if not s.company and (company := frappe.defaults.get_global_default("company")):
		blank["company"] = company
	if not s.cargo_item_group:
		blank["cargo_item_group"] = group("Cargo")
	if not s.service_item_group:
		blank["service_item_group"] = group("Additional Services")
	if not s.transport_item:
		item = "Transportation Charges"
		if not frappe.db.exists("Item", item):
			frappe.get_doc({"doctype": "Item", "item_code": item, "item_name": item, "item_group": group("Transport Services"), "stock_uom": "Nos",
				"is_stock_item": 0, "include_item_in_manufacturing": 0}).insert(ignore_permissions=True)
		blank["transport_item"] = item
	if blank:
		# save the whole document: on a new site its defaults (company, trip costs, map) are not stored until the first save
		s.update(blank)
		s.save(ignore_permissions=True)


def go_live(args=None):
	"""Once per site, by patch or after the setup wizard: everything the app needs before people can enter their own data."""
	setup_defaults()
	if not frappe.db.count("Transport Vehicle Type"):
		for name, heavy in VEHICLE_TYPES:
			frappe.get_doc({"doctype": "Transport Vehicle Type", "type_name": name, "is_heavy": heavy}).insert(ignore_permissions=True)
	if not frappe.db.count("Cargo Packaging"):
		for name in PACKAGING:
			frappe.get_doc({"doctype": "Cargo Packaging", "packaging": name}).insert(ignore_permissions=True)
	# one customer PO / weighbridge book covers many truck loads
	frappe.db.set_single_value("Selling Settings", "allow_against_multiple_purchase_orders", 1)
	company = frappe.db.get_single_value("Logiware Settings", "company")
	# only a Saudi company that has no sales tax template of its own
	if company and frappe.db.get_value("Company", company, "country") == "Saudi Arabia" and not frappe.db.exists("Sales Taxes and Charges Template", {"company": company}):
		setup_vat(company)
	# System Manager alone cannot read customers or orders, so an admin could not open the portal
	for user in frappe.get_all("Has Role", filters={"role": "System Manager", "parenttype": "User", "parent": ["not in", ("Administrator", "Guest")]}, pluck="parent"):
		if frappe.db.get_value("User", user, "enabled"):
			frappe.get_doc("User", user).add_roles(MANAGER)


def grant_permissions():
	"""What the order screen reads, and the documents it raises, for both Material Supply roles."""
	from frappe.permissions import add_permission, update_permission_property

	for role in ROLES:
		for dt in ("Location", "Customer", "Supplier", "Item", "Item Price", "Vehicle", "Employee", "Company", "Item Group",
				"Cost Center", "Project", "Contact", "Sales Taxes and Charges Template", "Item Tax Template"):
			add_permission(dt, role)
		# Book on Map saves new points; the booking screen adds job owners
		for dt in ("Location", "Contact"):
			for ptype in ("write", "create"):
				update_permission_property(dt, role, 0, ptype, 1)
		for dt in ("Sales Order", "Purchase Order", "Sales Invoice", "Purchase Invoice"):
			add_permission(dt, role)
			for ptype in ("write", "create", "submit"):
				update_permission_property(dt, role, 0, ptype, 1)
	# managers keep the master data; the second list is what those forms link to
	for dt in ("Customer", "Supplier", "Item", "Item Price", "Vehicle"):
		for ptype in ("write", "create"):
			update_permission_property(dt, MANAGER, 0, ptype, 1)
	for dt in ("Customer Group", "Territory", "Supplier Group", "UOM", "Price List", "Account"):  # Account: ERPNext checks it when invoicing
		add_permission(dt, MANAGER)


def apply_branding():
	frappe.db.set_single_value("Website Settings", {"app_name": "A3 Logiware", "app_logo": LOGO, "favicon": "/assets/a3_logiware/images/favicon.png", "banner_image": LOGO})
	frappe.db.set_single_value("Navbar Settings", "app_logo", LOGO)
	frappe.db.set_single_value("System Settings", "app_name", "A3 Logiware")


def setup_company():
	"""Runs the ERPNext setup wizard once (company AL BARQ, SAR, Saudi Arabia) and adds the 15% VAT templates."""
	if not frappe.db.exists("Company", COMPANY):
		from frappe.desk.page.setup_wizard.setup_wizard import setup_complete

		year = frappe.utils.getdate().year
		setup_complete({
			"language": "English", "country": "Saudi Arabia", "timezone": "Asia/Riyadh", "currency": "SAR",
			"company_name": COMPANY, "company_abbr": ABBR, "chart_of_accounts": "Standard",
			"fy_start_date": f"{year}-01-01", "fy_end_date": f"{year}-12-31", "setup_demo": 0,
			"full_name": "Administrator", "email": "admin@example.com",
		})
		frappe.db.commit()
	frappe.db.set_single_value("Logiware Settings", "company", COMPANY)
	# one customer PO / weighbridge book covers many truck loads
	frappe.db.set_single_value("Selling Settings", "allow_against_multiple_purchase_orders", 1)
	setup_vat()
	# fiscal years either side of today, so last month's and next month's documents post
	for year in range(frappe.utils.getdate().year - 1, frappe.utils.getdate().year + 2):
		if not frappe.db.exists("Fiscal Year", str(year)):
			frappe.get_doc({"doctype": "Fiscal Year", "year": str(year), "year_start_date": f"{year}-01-01",
				"year_end_date": f"{year}-12-31", "companies": [{"company": COMPANY}]}).insert(ignore_permissions=True)
	apply_branding()


def setup_vat(company=COMPANY):
	parent = frappe.db.get_value("Account", {"company": company, "account_type": "Tax", "is_group": 1}) or frappe.db.get_value(
		"Account", {"company": company, "account_name": "Duties and Taxes"})
	if not parent:
		return  # a chart of accounts without a tax group: the accountant adds the VAT template
	account = f"VAT 15% - {frappe.db.get_value('Company', company, 'abbr')}"
	if not frappe.db.exists("Account", account):
		frappe.get_doc({"doctype": "Account", "account_name": "VAT 15%", "parent_account": parent, "company": company,
			"account_type": "Tax", "tax_rate": 15}).insert(ignore_permissions=True)
	for dt in ("Sales Taxes and Charges Template", "Purchase Taxes and Charges Template"):
		if not frappe.db.exists(dt, {"company": company, "title": "KSA VAT 15%"}):
			frappe.get_doc({"doctype": dt, "title": "KSA VAT 15%", "company": company, "is_default": 1, "taxes": [
				{"charge_type": "On Net Total", "account_head": account, "rate": 15, "description": "VAT 15%",
					**({"category": "Total", "add_deduct_tax": "Add"} if dt.startswith("Purchase") else {})}
			]}).insert(ignore_permissions=True)
