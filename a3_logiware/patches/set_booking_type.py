import frappe


def execute():
	"""Bookings made before booking types existed were all plain bookings."""
	frappe.db.sql("update `tabTransport Booking` set booking_type='New Booking' where ifnull(booking_type, '')=''")
