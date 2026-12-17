import frappe
from frappe import _
from frappe.model.document import Document


class TransportTariff(Document):
	def validate(self):
		if self.is_standard:
			self.customer = None
			other = frappe.db.get_value("Transport Tariff", {"is_standard": 1, "disabled": 0, "name": ["!=", self.name]})
			if other and not self.disabled:
				frappe.throw(_("{0} is already the standard tariff").format(other))
		elif not self.customer:
			frappe.throw(_("Pick a customer, or tick Standard Tariff"))
		seen = set()
		for lane in self.lanes:
			key = (lane.from_location, lane.to_location, lane.vehicle_type)
			if key in seen:
				frappe.throw(_("Lane {0} → {1} for {2} is listed twice").format(*key))
			seen.add(key)
		for s in self.services:
			if s.service_item in seen:
				frappe.throw(_("Service {0} is listed twice").format(s.service_item))
			seen.add(s.service_item)
