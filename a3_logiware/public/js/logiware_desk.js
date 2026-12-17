// Desk navbar: a brand-coloured button beside the logo that goes back to the Logiware portal dashboard
function lw_portal_btn() {
	const brand = document.querySelector(".navbar .navbar-brand");
	if (!brand || document.querySelector(".lw-portal-btn")) return;
	brand.insertAdjacentHTML("afterend",
		`<a class="lw-portal-btn" href="/logiware#/dashboard" title="${__("Logiware dashboard")}" aria-label="${__("Logiware dashboard")}">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z"/></svg></a>`);
}
// the navbar may be drawn after this file runs: also hook Frappe's toolbar_setup event
$(document).on("toolbar_setup", lw_portal_btn);
$(lw_portal_btn);
