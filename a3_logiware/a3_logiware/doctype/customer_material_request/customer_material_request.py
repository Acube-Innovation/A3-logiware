import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import cint, flt


class CustomerMaterialRequest(Document):
	"""Materials a customer needs moved; becomes the cargo of a Transport Booking."""

	def validate(self):
		if not self.items:
			frappe.throw(_("Select at least one material"))
		seen = set()
		for r in self.items:
			if cint(r.qty) <= 0:
				frappe.throw(_("Row {0}: quantity must be more than 0").format(r.idx))
			if flt(r.weight_kg) < 0:
				frappe.throw(_("Row {0}: weight can't be negative").format(r.idx))
			if (r.item, r.packaging or "") in seen:
				frappe.throw(_("Row {0}: {1} is listed twice").format(r.idx, r.item))
			seen.add((r.item, r.packaging or ""))
		self.total_weight = sum(flt(r.weight_kg) for r in self.items)
		stored = None if self.is_new() else frappe.db.get_value(self.doctype, self.name, "status")
		if stored and stored != "Open":
			frappe.throw(_("{0} is {1} and can no longer be changed").format(self.name, stored))

	def on_trash(self):
		if self.status == "Booked":
			frappe.throw(_("{0} is used by booking {1}; delete or cancel the booking first").format(self.name, self.transport_booking))
