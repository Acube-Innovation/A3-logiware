// Copyright (c) 2026, Acube and contributors
frappe.ui.form.on("Material Supply Order", {
	setup(frm) {
		const yard = () => ({ filters: { is_company_yard: 1 } });
		frm.set_query("start_yard", () => ({ filters: { party_type: ["!=", "Supplier"] } }));
		frm.set_query("return_yard", yard);
		frm.set_query("pickup_site", () =>
			frm.doc.pickup_party_type === "Company"
				? yard()
				: { filters: { party_type: frm.doc.pickup_party_type, party: frm.doc.pickup_party } }
		);
		frm.set_query("delivery_site", () =>
			frm.doc.delivery_party_type === "Dumpyard"
				? { filters: { is_dumpyard: 1 } }
				: { filters: { party_type: "Customer", party: frm.doc.delivery_party } }
		);
		frm.set_query("rate_contract", () => ({ filters: { status: "Active" } }));
		frm.set_query("supply_route", () => ({ filters: { disabled: 0 } }));
	},

	refresh(frm) {
		if (frm.doc.docstatus !== 1) return;
		const call = (method, args) => frm.call(method, args).then(() => frm.reload_doc());
		if (frm.doc.trip_status !== "Delivered") {
			const next = { Assigned: "Acknowledged", Acknowledged: "In Transit" }[frm.doc.trip_status];
			if (next) frm.add_custom_button(__("Mark {0}", [__(next)]), () => call("set_trip_status", { trip_status: next }), __("Trip"));
			frm.add_custom_button(__("Record Delivery"), () => {
				frappe.prompt(
					[
						{ fieldname: "actual_qty", fieldtype: "Float", label: __("Actual Delivered Qty ({0})", [frm.doc.delivery_uom]), reqd: 1, default: frm.doc.delivery_qty },
						{ fieldname: "delivery_ref", fieldtype: "Data", label: __("Weighbridge / Ref #"), default: frm.doc.delivery_ref },
					],
					(v) => call("record_delivery", v),
					__("Record Delivery")
				);
			}, __("Trip"));
		}
		const can_invoice = ["Material Supply Manager", "Accounts User", "System Manager"].some((r) => frappe.user.has_role(r));
		if (can_invoice && ((frm.doc.sales_order && !frm.doc.sales_invoice) || (frm.doc.purchase_order && !frm.doc.purchase_invoice))) {
			frm.add_custom_button(__("Make Invoices"), () => call("make_invoices"), __("Create"));
		}
	},

	// a fresh route / contract / vehicle refills the dependent fields from the server
	supply_route: (frm) => refill(frm, ["pickup_party", "pickup_site", "delivery_party", "delivery_site", "pickup_item", "delivery_item", "sale_rate", "buy_rate", "distance_km"]),
	rate_contract: (frm) => refill(frm, ["pickup_party", "pickup_site", "delivery_party", "delivery_site", "pickup_item", "delivery_item", "sale_rate", "buy_rate", "distance_km"]),
	pickup_party_type: (frm) => frm.set_value({ pickup_party: "", pickup_site: "" }),
	pickup_party: (frm) => refill(frm, ["buy_rate"]),
	delivery_party: (frm) => refill(frm, ["sale_rate"]),
	pickup_item: (frm) => refill(frm, ["buy_rate"]),
	delivery_item: (frm) => refill(frm, ["sale_rate"]),
	start_yard: (frm) => refill(frm, ["distance_km"]),
	return_yard: (frm) => refill(frm, ["distance_km"]),
	pickup_site: (frm) => refill(frm, ["distance_km"]),
	delivery_site: (frm) => refill(frm, ["distance_km"]),
	pickup_qty: (frm) => refill(frm, []),
	delivery_qty: (frm) => refill(frm, []),
	sale_rate: (frm) => refill(frm, []),
	buy_rate: (frm) => refill(frm, []),
	distance_km: (frm) => refill(frm, []),
});

const COSTS = ["sale_amount", "purchase_amount", "mileage_cost", "driver_cost", "depreciation_cost", "net_profit"];

function refill(frm, clear) {
	if (frm.doc.docstatus !== 0 || frm.__refilling) return;
	const doc = Object.assign({}, frm.doc);
	clear.forEach((f) => (doc[f] = null));
	frappe.call("a3_logiware.a3_logiware.doctype.material_supply_order.material_supply_order.preview", { doc }).then(async (r) => {
		frm.__refilling = true;
		const values = {};
		[...clear, ...COSTS].forEach((f) => { if (r.message[f] !== frm.doc[f]) values[f] = r.message[f]; });
		await frm.set_value(values);
		frm.__refilling = false;
	});
}
