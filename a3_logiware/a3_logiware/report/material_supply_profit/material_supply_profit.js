// Copyright (c) 2026, Acube and contributors
frappe.query_reports["Material Supply Profit"] = {
	filters: [
		{ fieldname: "from_date", label: __("From"), fieldtype: "Date", default: frappe.datetime.add_months(frappe.datetime.get_today(), -1) },
		{ fieldname: "to_date", label: __("To"), fieldtype: "Date", default: frappe.datetime.get_today() },
		{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer" },
		{ fieldname: "supplier", label: __("Supplier"), fieldtype: "Link", options: "Supplier" },
		{ fieldname: "vehicle", label: __("Vehicle"), fieldtype: "Link", options: "Vehicle" },
		{ fieldname: "driver", label: __("Driver"), fieldtype: "Link", options: "Employee" },
		{ fieldname: "provision", label: __("Provision"), fieldtype: "Select", options: "\nDrop & Ship\nPredefined Route\nProject Booking" },
	],
	formatter(value, row, column, data, default_formatter) {
		value = default_formatter(value, row, column, data);
		if (column.fieldname === "net_profit" && data && data.net_profit < 0) value = `<span style="color:#d9480f">${value}</span>`;
		return value;
	},
};
