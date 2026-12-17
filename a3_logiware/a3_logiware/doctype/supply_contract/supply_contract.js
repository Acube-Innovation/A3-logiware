// Copyright (c) 2026, Acube and contributors
frappe.ui.form.on("Supply Contract", {
	refresh(frm) {
		if (frm.is_new()) return;
		frm.add_custom_button(__("Bill a Period"), () => {
			const d = frappe.datetime;
			frappe.prompt(
				[
					{ fieldname: "period_start", fieldtype: "Date", label: __("From"), reqd: 1, default: d.month_start() },
					{ fieldname: "period_end", fieldtype: "Date", label: __("To"), reqd: 1, default: d.month_end() },
				],
				(v) => frm.call("bill_period", v).then(() => frm.reload_doc()),
				__("Bill delivered loads")
			);
		});
	},
});
