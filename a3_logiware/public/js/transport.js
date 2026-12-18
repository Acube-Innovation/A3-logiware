/* A3 Logiware transport screens. Loaded before logiware.js, which calls window.lwTransport(helpers). */
window.lwTransport = function (h) {
const { reactive, ref, computed, watch, onMounted, onBeforeUnmount, nextTick } = Vue;
const { call, money, num, fmtDate, today, desk, state, toast, run, load, go, Pill } = h;
const T = (m) => "a3_logiware.transport." + m;

// transport masters, loaded once and shared
let tbootP = null;
const tb = () => (tbootP = tbootP || call(T("tboot")).then((r) => (state.tboot = r)));
const reloadTboot = () => { tbootP = null; return tb(); };
const site = (name) => (state.boot.sites || []).find((s) => s.name === name);
const fmtDT = (d) => d ? new Date(d.replace(" ", "T")).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
const localDT = (d) => { const x = d ? new Date(d.replace(" ", "T")) : new Date(); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const toServerDT = (v) => v ? v.replace("T", " ") + ":00" : null;
const lane = (customer, a, b, vt) => {
	const t = state.tboot.tariffs;
	for (const key of [customer, "__standard__"]) {
		const l = (t[key]?.lanes || []).find((x) => x.from_location === a && x.to_location === b && x.vehicle_type === vt);
		if (l) return l.amount;
	}
	return 0;
};
const serviceRate = (customer, item) => state.tboot.tariffs[customer]?.services[item] || state.tboot.tariffs.__standard__?.services[item] || 0;
const km = (a, b) => {
	if (!a || !b || !a.latitude || !b.latitude) return null;
	const R = Math.PI / 180, dLat = (b.latitude - a.latitude) * R, dLng = (b.longitude - a.longitude) * R;
	const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * R) * Math.cos(b.latitude * R) * Math.sin(dLng / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(x));
};
const tripStatus = (s) => s || "Not assigned";

// Leaflet ships with Frappe; load it on first map
let leafletP = null;
function leaflet() {
	if (window.L) return Promise.resolve(window.L);
	return (leafletP = leafletP || new Promise((ok, ko) => {
		const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "/assets/frappe/js/lib/leaflet/leaflet.css"; document.head.appendChild(css);
		const s = document.createElement("script"); s.src = "/assets/frappe/js/lib/leaflet/leaflet.js"; s.onload = () => ok(window.L); s.onerror = ko; document.head.appendChild(s);
	}));
}
async function makeMap(el) {
	const L = await leaflet();
	if (!el || !el.isConnected) return null; // screen closed while Leaflet loaded
	const c = state.tboot.map;
	// no animations: an animated pan/zoom still running when the screen closes throws inside Leaflet
	const m = L.map(el, { zoomControl: true, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([c.lat, c.lng], 10);
	L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
	return { L, m };
}
const pin = (L, color, label) => L.divIcon({ className: "", iconSize: [26, 26], iconAnchor: [13, 13],
	html: `<div class="map-pin" style="--c:${color}">${label || ""}</div>` });

const STEPS = ["Customer", "Cargo", "Vehicles & routes", "Review"];
const TRIP_STEPS = ["Assigned", "Acknowledged", "In-Transit", "Delivered"];

/* ---------------- Material request: the customer's materials, saved, then booked for transport ---------------- */
const MaterialRequest = {
	props: ["name"],
	setup(props) {
		const b = state.boot;
		const t = ref(null);
		const saved = ref(null);
		const open = ref([]);
		const f = reactive({ customer: state.query.get("customer") || "", request_date: today(), remarks: "", q: "" });
		const lines = reactive({}); // item -> { on, qty, packaging, weight_kg }
		const locked = computed(() => !!saved.value && saved.value.status !== "Open");
		const loadOpen = async () => { open.value = await call(T("material_requests"), {}); };
		onMounted(async () => {
			t.value = await load(tb);
			loadOpen();
			if (!props.name) return;
			const d = await load(() => call(T("material_request"), { name: props.name }));
			if (!d) return;
			saved.value = d;
			Object.assign(f, { customer: d.customer, request_date: d.request_date, remarks: d.remarks || "" });
			for (const r of d.items) lines[r.item] = { on: true, qty: r.qty, packaging: r.packaging || "", weight_kg: r.weight_kg || 0 };
		});
		const line = (name) => (lines[name] = lines[name] || { on: false, qty: 1, packaging: "", weight_kg: 0 });
		const shown = computed(() => (t.value?.cargo_items || []).filter((x) => (x.item_name + " " + x.name).toLowerCase().includes(f.q.toLowerCase())));
		const picked = computed(() => (t.value?.cargo_items || []).filter((x) => lines[x.name]?.on));
		const allOn = computed(() => shown.value.length > 0 && shown.value.every((x) => lines[x.name]?.on));
		const toggleAll = (on) => shown.value.forEach((x) => (line(x.name).on = on));
		const weight = computed(() => picked.value.reduce((s, x) => s + (Number(lines[x.name].weight_kg) || 0), 0));
		// typed a material that is not configured yet: offer to add it to the cargo item group
		const newName = computed(() => { const q = f.q.trim().replace(/\s+/g, " "); return q && !(t.value?.cargo_items || []).some((x) => x.item_name.toLowerCase() === q.toLowerCase() || x.name.toLowerCase() === q.toLowerCase()) ? q : ""; });
		const addMaterial = () => run(async () => {
			const it = await call(T("create_cargo_item"), { item_name: newName.value });
			t.value.cargo_items.push(it);
			t.value.cargo_items.sort((a, z) => a.item_name.localeCompare(z.item_name));
			line(it.name).on = true;
			toast(`${it.item_name} added to materials`);
		});
		function check() {
			if (!b.customers.includes(f.customer)) return "Pick a customer from the list";
			if (!picked.value.length) return "Select at least one material";
			const bad = picked.value.find((x) => !(Number(lines[x.name].qty) >= 1));
			if (bad) return `${bad.item_name}: quantity must be at least 1`;
		}
		async function persist() {
			const err = check();
			if (err) { toast(err, true); return null; }
			const d = await call(T("save_material_request"), { doc: { name: saved.value?.name, customer: f.customer, request_date: f.request_date, remarks: f.remarks,
				items: picked.value.map((x) => ({ item: x.name, qty: Number(lines[x.name].qty), packaging: lines[x.name].packaging || null, weight_kg: Number(lines[x.name].weight_kg) || 0 })) } });
			saved.value = d;
			if (props.name !== d.name && history.replaceState) history.replaceState(null, "", "#/material/" + encodeURIComponent(d.name));
			loadOpen();
			return d;
		}
		const save = () => run(async () => { const d = await persist(); if (d) toast(`Material request ${d.name} saved`); });
		const transport = () => run(async () => { const d = await persist(); if (d) go("bookings/new?mr=" + encodeURIComponent(d.name)); });
		const cancel = () => run(async () => {
			if (!confirm(`Cancel material request ${saved.value.name}?`)) return;
			saved.value = await call(T("cancel_material_request"), { name: saved.value.name }); loadOpen(); toast(`${saved.value.name} cancelled`);
		});
		return { b, t, f, saved, open, locked, line, lines, shown, picked, allOn, toggleAll, weight, newName, addMaterial, save, transport, cancel, num, fmtDate, state };
	},
	template: `<div v-if="t" class="order-wrap">
		<div class="grid">
			<div v-if="locked" class="card"><div class="body">{{ saved.name }} is <b>{{ saved.status }}</b><template v-if="saved.transport_booking"> — booking <a :href="'#/bookings/' + saved.transport_booking">{{ saved.transport_booking }}</a></template>. It can no longer be changed.</div></div>
			<div class="card blk" style="--c:var(--navy)"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/><span class="tag">Request</span> Customer <span class="spacer"></span><span v-if="saved" class="sub">{{ saved.name }} · {{ saved.status }}</span></h3>
				<div class="body fields">
					<label class="f" style="grid-column: span 2"><span>Customer *</span><Combo :options="b.customers" v-model="f.customer" placeholder="Type to search" :disabled="locked"/></label>
					
					<label class="f"><span>Request date</span><input type="date" v-model="f.request_date" :disabled="locked"></label>
					<label class="f" style="grid-column: 1 / -1"><span>Remarks</span><input v-model="f.remarks" placeholder="Site, contact, notes" :disabled="locked"></label>
				</div>
			</div>
			<div class="card blk" style="--c:var(--amber)"><h3><Icon class="hi" name="box" style="--c:var(--amber)"/><span class="tag" style="color:var(--navy)">Materials</span> Select the materials to transfer
				<span class="spacer"></span><input v-model="f.q" placeholder="Filter or add a material" style="width:220px" aria-label="Filter or add a material" @keydown.enter.prevent="newName && !locked && addMaterial()"></h3>
				<div class="body" style="overflow-x:auto"><table class="t"><thead><tr><th style="width:32px"><input type="checkbox" :checked="allOn" @change="toggleAll($event.target.checked)" :disabled="locked" aria-label="Select all"></th>
					<th>Material</th><th style="width:110px">Qty</th><th style="width:170px">Packaging</th><th style="width:120px">Weight kg</th></tr></thead>
					<tbody><tr v-for="x in shown" :key="x.name" :style="line(x.name).on ? '' : 'opacity:.65'">
						<td><input type="checkbox" v-model="line(x.name).on" :disabled="locked" :aria-label="'Select ' + x.item_name"></td>
						<td><b>{{ x.item_name }}</b><div class="sub" v-if="x.item_name !== x.name">{{ x.name }}</div></td>
						<td><input type="number" min="1" step="1" v-model.number="line(x.name).qty" @input="line(x.name).on = true" class="numin" :disabled="locked" :aria-label="'Qty ' + x.item_name"></td>
						<td><select v-model="line(x.name).packaging" @change="line(x.name).on = true" :disabled="locked" :aria-label="'Packaging ' + x.item_name"><option value="">—</option><option v-for="p in t.packaging" :value="p">{{ p }}</option></select></td>
						<td><input type="number" min="0" step="any" v-model.number="line(x.name).weight_kg" @input="line(x.name).on = true" class="numin" :disabled="locked" :aria-label="'Weight ' + x.item_name"></td>
					</tr><tr v-if="!shown.length && !newName"><td colspan="5" class="empty">No materials match</td></tr>
					<tr v-if="newName && !locked"><td></td><td colspan="4"><button class="btn sm" :disabled="state.busy" @click="addMaterial">+ Add “{{ newName }}” as a new material</button>
						<span class="sub" style="margin-left:8px">{{ shown.length ? '' : 'Not in the list yet' }}</span></td></tr></tbody></table></div>
			</div>
		</div>
		<div class="grid">
			<div class="card cost"><h3><Icon class="hi" name="list" style="--c:var(--navy)"/>Request summary</h3><div class="body">
				<div class="line"><span>Customer</span><b style="text-align:right">{{ f.customer || '—' }}</b></div>
				<div class="line"><span>Materials</span><span>{{ picked.length }}</span></div>
				<div class="line"><span>Weight</span><span>{{ num(weight, 0) }} kg</span></div>
				<div v-for="x in picked" :key="x.name" class="sub" style="padding:2px 0">{{ x.item_name }} × {{ lines[x.name].qty }}{{ lines[x.name].packaging ? ' ' + lines[x.name].packaging : '' }}</div>
				<div v-if="!locked" class="row" style="margin-top:14px;gap:8px">
					<button v-if="saved" class="btn" :disabled="state.busy" @click="cancel">Cancel</button><span class="spacer"></span>
					<button class="btn" :disabled="state.busy" @click="save">Save</button>
					<button class="btn pri" :disabled="state.busy" @click="transport">Transport →</button>
				</div>
			</div></div>
			<div class="card"><h3><Icon class="hi" name="clock" style="--c:var(--amber)"/>Open requests</h3><div class="body">
				<a v-for="m in open" :key="m.name" :href="'#/material/' + encodeURIComponent(m.name)" class="line" style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed var(--line);text-decoration:none;color:inherit">
					<span><b>{{ m.name }}</b><span class="sub" style="display:block">{{ m.customer }}</span></span><span class="sub" style="text-align:right">{{ fmtDate(m.request_date) }}<br>{{ num(m.total_weight, 0) }} kg</span></a>
				<div v-if="!open.length" class="sub">No open requests</div>
			</div></div>
		</div>
	</div>`,
};

/* ---------------- Booking wizard ---------------- */
const blankVehicle = () => ({ vehicle_type: "", pickup: "", drop: "", cost: 0, remark: "", pickup_company: "", pickup_contact: "", drop_company: "", drop_contact: "", _manual: false });
const BookingForm = {
	props: ["name"],
	setup(props) {
		const b = state.boot;
		const t = ref(null);
		const step = ref(Number(state.query.get("step") || 1));
		const doc = reactive({ customer: state.query.get("customer") || "", job_owner: "", job_number: "", booking_channel: "Call", material_request: "", booking_type: "New Booking", supply_route: "", supply_contract: "", booking_date: today(),
			valid_upto: "", remarks: "", cargo: [], vehicles: [], services: [], cost_center: "", project: "" });
		const contacts = ref([]);
		const saved = ref(null);
		const dlg = reactive({ contact: false, company: false, c: {}, side: null, row: null });
		// first question for a new booking: plain, predefined route, or project contract
		const typeChosen = ref(!!props.name);
		const TYPES = [["New Booking", "Any customer and lanes; priced from the transport rate card", "truck", "orange"],
			["Predefined Route", "A saved route fills customer, pickup, drop and material; priced from the rate card", "routes", "blue"],
			["Project Booking", "An active project contract fills everything; priced at the contract rate and billed with the contract", "contracts", "amber"]];
		const pickType = reactive({ type: "New Booking", route: "", contract: "" });
		const routeOptions = computed(() => b.routes.filter((r) => !doc.customer || !r.customer || r.customer === doc.customer));
		const contractOptions = computed(() => b.contracts.filter((c) => !doc.customer || c.customer === doc.customer));
		const contract = computed(() => (doc.booking_type === "Project Booking" ? b.contracts.find((c) => c.name === doc.supply_contract) : null));
		const tons = computed(() => doc.cargo.reduce((s, c) => s + (Number(c.weight_kg) || 0), 0) / 1000);
		function fillLane(pickup, drop, item, customer) {
			if (customer) doc.customer = customer;
			if (!doc.vehicles.length) doc.vehicles.push(blankVehicle());
			Object.assign(doc.vehicles[0], { pickup, drop, remark: "", _manual: false });
			if (item && !doc.cargo.length) doc.cargo.push({ item, packaging: "", count: 1, weight_kg: 0, length_cm: 0, width_cm: 0, height_cm: 0 });
		}
		function startBooking() {
			const ty = pickType.type;
			if (ty === "Predefined Route") {
				const r = b.routes.find((x) => x.name === pickType.route);
				if (!r) return toast("Pick a route", true);
				Object.assign(doc, { booking_type: ty, supply_route: r.name, supply_contract: "" });
				fillLane(r.pickup_site, r.delivery_site, r.delivery_item, r.customer);
			} else if (ty === "Project Booking") {
				const c = b.contracts.find((x) => x.name === pickType.contract);
				if (!c) return toast("Pick a project contract", true);
				Object.assign(doc, { booking_type: ty, supply_contract: c.name, supply_route: "", services: [] });
				fillLane(c.pickup_site, c.delivery_site, c.delivery_item, c.customer);
			} else Object.assign(doc, { booking_type: ty, supply_route: "", supply_contract: "" });
			doc.vehicles.forEach(priceRow);
			typeChosen.value = true;
		}
		watch(() => [tons.value, doc.vehicles.length], () => contract.value && doc.vehicles.forEach(priceRow));
		// a saved material request fills customer and cargo
		const mrs = ref([]);
		const mrOptions = computed(() => {
			const l = mrs.value.filter((m) => !doc.customer || m.customer === doc.customer);
			return doc.material_request && !l.some((m) => m.name === doc.material_request) ? [{ name: doc.material_request, customer: doc.customer }, ...l] : l;
		});
		async function applyMr(name) {
			if (!name) return;
			const m = await load(() => call(T("material_request"), { name }));
			if (!m) return;
			if (m.status !== "Open" && m.transport_booking !== doc.name) { toast(`${m.name} is already ${m.transport_booking || m.status}`, true); return; }
			doc.material_request = m.name; doc.customer = m.customer;
			doc.cargo = m.items.map((r) => ({ item: r.item, packaging: r.packaging || "", count: r.qty, weight_kg: r.weight_kg || 0, length_cm: 0, width_cm: 0, height_cm: 0 }));
		}
		const pickMr = (name) => (name ? applyMr(name) : (doc.material_request = ""));
		const loadContacts = async () => { contacts.value = doc.customer ? await call(T("customer_contacts"), { customer: doc.customer }) : []; };
		onMounted(async () => {
			t.value = await load(tb);
			call(T("material_requests"), {}).then((r) => (mrs.value = r));
			if (props.name) {
				const d = await load(() => call(T("booking"), { name: props.name }));
				if (!d) return;
				if (["Delivered", "Invoiced", "Cancelled"].includes(d.status)) { toast(`${d.name} is ${d.status} and can no longer be edited`, true); go("bookings/" + d.name); return; }
				Object.keys(doc).forEach((k) => (doc[k] = d[k] ?? doc[k]));
				doc.vehicles = d.vehicles.map((v) => ({ ...v, _manual: true }));
				doc.services = d.services.map((s) => ({ ...s, _manual: true }));
				doc.name = d.name; saved.value = d;
				if (!doc.vehicles.length) doc.vehicles.push(blankVehicle());
			} else {
				if (!doc.vehicles.length) doc.vehicles.push(blankVehicle());
				if (state.query.get("mr")) await applyMr(state.query.get("mr"));
				if (state.query.get("contract")) Object.assign(pickType, { type: "Project Booking", contract: state.query.get("contract") });
				const p = state.query.get("pickup"), q = state.query.get("drop"), vt = state.query.get("vt");
				if (p || q || vt) Object.assign(doc.vehicles[0], { pickup: p || "", drop: q || "", vehicle_type: vt || "" });
			}
			doc.valid_upto = doc.valid_upto || addDays(doc.booking_date, 7);
			loadContacts();
			doc.vehicles.forEach(priceRow);
		});
		const addDays = (d, n) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
		watch(() => doc.customer, () => { const m = mrs.value.find((x) => x.name === doc.material_request); if (m && m.customer !== doc.customer) doc.material_request = ""; doc.job_owner = ""; loadContacts(); doc.vehicles.forEach(priceRow); doc.services.forEach(priceService); });
		watch(() => doc.job_owner, (v) => { const c = contacts.value.find((x) => x.name === v); if (c && !doc.job_number) doc.job_number = c.mobile_no || c.phone || ""; });
		watch(() => doc.booking_date, (v, old) => { if (!doc.valid_upto || doc.valid_upto === addDays(old, 7)) doc.valid_upto = addDays(v, 7); });

		// tariff proposals: a price typed in by hand is never overwritten
		function priceRow(r) {
			const c = contract.value;
			if (c) { // contract rate always wins (the server enforces it too)
				r.cost = c.billing_basis === "Per Trip" ? c.rate : Math.round((c.rate * tons.value * 100) / (doc.vehicles.length || 1)) / 100;
				if (!r.remark && r.pickup && r.drop) r.remark = `${r.pickup} → ${r.drop}`;
				return;
			}
			if (r._manual && r.cost) return;
			const p = lane(doc.customer, r.pickup, r.drop, r.vehicle_type);
			r.cost = p || (r._manual ? r.cost : 0);
			if (!r.remark && r.pickup && r.drop) r.remark = `${r.pickup} → ${r.drop}`;
		}
		function priceService(s) { if (!s._manual || !s.rate) s.rate = serviceRate(doc.customer, s.service_item); }
		const vRows = computed(() => doc.vehicles);
		const addVehicle = (copy) => doc.vehicles.push(copy ? { ...blankVehicle(), ...pick(copy, ["vehicle_type", "pickup", "drop", "cost", "remark", "pickup_company", "pickup_contact", "drop_company", "drop_contact"]), _manual: copy._manual } : blankVehicle());
		const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
		const removeVehicle = (i) => {
			const r = doc.vehicles[i];
			if (r.trip && !["Cancelled", null, ""].includes(r.trip_status)) return toast(`Line ${i + 1} has trip ${r.trip}; cancel the trip first`, true);
			doc.vehicles.splice(i, 1);
			doc.services = doc.services.filter((s) => s.vehicle_row !== i + 1).map((s) => ({ ...s, vehicle_row: s.vehicle_row > i + 1 ? s.vehicle_row - 1 : s.vehicle_row }));
		};
		const servicesFor = (i) => doc.services.filter((s) => s.vehicle_row === i + 1);
		const addService = (i, side) => doc.services.push({ vehicle_row: i + 1, side, service_item: "", qty: 1, rate: 0, crew: "", _manual: false });
		const removeService = (s) => doc.services.splice(doc.services.indexOf(s), 1);
		const addCargo = () => doc.cargo.push({ item: "", packaging: "", count: 1, weight_kg: 0, length_cm: 0, width_cm: 0, height_cm: 0 });
		const vol = (c) => (c.length_cm * c.width_cm * c.height_cm * (c.count || 0)) / 1e6;
		const companyContacts = (name) => (state.tboot.companies.find((c) => c.name === name) || {}).contacts || [];
		const totals = computed(() => {
			const net = doc.vehicles.reduce((s, r) => s + (Number(r.cost) || 0), 0) + doc.services.reduce((s, x) => s + (Number(x.qty) || 0) * (Number(x.rate) || 0), 0);
			const tax = (net * (state.tboot?.tax_rate || 0)) / 100;
			return { net, tax, total: net + tax };
		});

		function check(n) {
			if (n >= 1 && !doc.customer) return "Pick a customer";
			if (n >= 1 && !doc.booking_date) return "Set the booking date";
			if (n >= 2) for (const [i, c] of doc.cargo.entries()) if (!c.item || !(c.count > 0)) return `Cargo line ${i + 1}: item and count are required`;
			if (n >= 3) {
				if (!doc.vehicles.length) return "Add at least one vehicle line";
				for (const [i, r] of doc.vehicles.entries()) {
					if (!r.vehicle_type || !r.pickup || !r.drop) return `Vehicle line ${i + 1}: vehicle type, pickup and drop are required`;
					if (r.pickup === r.drop) return `Vehicle line ${i + 1}: pickup and drop are the same place`;
				}
				for (const s of doc.services) if (!s.service_item || !(s.qty > 0)) return `Line ${s.vehicle_row}: each service needs a service and a quantity`;
			}
		}
		const payload = () => {
			const strip = (rows) => rows.map(({ _manual, ...r }) => r);
			// before step 3, unfinished lines (e.g. a route's pickup/drop without a vehicle type) stay on screen and are not sent
			const vehicles = step.value < 3 ? doc.vehicles.filter(lineReady) : doc.vehicles;
			return { ...doc, company: b.company, cargo: doc.cargo, vehicles: strip(vehicles), services: strip(doc.services) };
		};
		const lineReady = (r) => !!(r.name || (r.vehicle_type && r.pickup && r.drop));
		const save = (next) => run(async () => {
			const err = check(step.value);
			if (err) return toast(err, true);
			const d = await call(T("save_booking"), { doc: payload() });
			const pending = step.value < 3 ? doc.vehicles.filter((r) => !lineReady(r)) : [];
			doc.name = d.name; saved.value = d;
			doc.vehicles = d.vehicles.map((v, i) => ({ ...v, _manual: doc.vehicles[i]?._manual || !!v.cost })).concat(pending);
			doc.services = d.services.map((s) => ({ ...s, _manual: true }));
			if (!doc.vehicles.length) doc.vehicles.push(blankVehicle());
			if (!props.name && history.replaceState) history.replaceState(null, "", `#/bookings/${encodeURIComponent(d.name)}/edit?step=${next}`);
			step.value = next;
		});
		const goStep = (n) => { if (n < step.value) step.value = n; else save(n); };
		const confirmBooking = () => run(async () => { toast(`Booking ${doc.name} confirmed`); go("bookings/" + doc.name); });
		const saveContact = () => run(async () => {
			const c = await call(T("create_contact"), { customer: doc.customer, full_name: dlg.c.full_name, mobile_no: dlg.c.mobile_no, email_id: dlg.c.email_id });
			await loadContacts(); doc.job_owner = c.name; doc.job_number = doc.job_number || c.mobile_no || ""; dlg.contact = false;
		});
		const openCompany = (row, side) => { Object.assign(dlg, { company: true, row, side, c: { company_name: "", phone: "", location: row[side], contact_name: "", contact_phone: "" } }); };
		const saveCompany = () => run(async () => {
			const c = await call(T("create_company"), dlg.c);
			await reloadTboot(); dlg.row[dlg.side + "_company"] = c.name; dlg.row[dlg.side + "_contact"] = c.contacts[0]?.contact_name || ""; dlg.company = false;
		});
		return { b, t, step, doc, contacts, mrOptions, pickMr, typeChosen, TYPES, pickType, routeOptions, contractOptions, contract, startBooking, saved, dlg, STEPS, vRows, addVehicle, removeVehicle, servicesFor, addService, removeService, addCargo, vol,
			companyContacts, totals, priceRow, priceService, goStep, save, confirmBooking, saveContact, openCompany, saveCompany, money, num, state, fmtDate, km, site, tons };
	},
	template: `
	<div v-if="t" class="order-wrap">
		<div class="grid">
			<div v-if="!typeChosen" class="card blk" style="--c:var(--navy)"><h3><Icon class="hi" name="layers" style="--c:var(--orange)"/><span class="tag">Start</span> What kind of booking?</h3><div class="body">
				<div class="types" role="radiogroup" aria-label="Booking type">
					<label v-for="x in TYPES" :key="x[0]" class="type-opt" :class="{ on: pickType.type === x[0] }"><input type="radio" v-model="pickType.type" :value="x[0]"><Icon class="hi" :name="x[2]" :style="'--c:var(--' + x[3] + ')'"/><b>{{ x[0] }}</b><span class="sub">{{ x[1] }}</span></label>
				</div>
				<div class="fields" style="margin-top:14px">
					<label v-if="pickType.type === 'Predefined Route'" class="f" style="grid-column: 1 / -1"><span>Route *</span><select v-model="pickType.route"><option value="">Select…</option>
						<option v-for="r in routeOptions" :value="r.name">{{ r.route_name }} · {{ r.pickup_site }} → {{ r.delivery_site }}{{ r.customer ? ' · ' + r.customer : '' }}</option></select></label>
					<label v-if="pickType.type === 'Project Booking'" class="f" style="grid-column: 1 / -1"><span>Project contract *</span><select v-model="pickType.contract"><option value="">Select…</option>
						<option v-for="c in contractOptions" :value="c.name">{{ c.name }} · {{ c.customer }} · {{ c.pickup_site }} → {{ c.delivery_site }} · {{ c.billing_basis }} @ {{ money(c.rate) }}</option></select></label>
				</div>
				<div v-if="pickType.type === 'Project Booking' && !contractOptions.length" class="sub" style="margin-top:8px">No active contract{{ doc.customer ? ' for ' + doc.customer : '' }}. Add one on <a href="#/contracts">Project contracts</a>.</div>
				<div v-if="pickType.type === 'Predefined Route' && !routeOptions.length" class="sub" style="margin-top:8px">No route{{ doc.customer ? ' for ' + doc.customer : '' }}. Add one on <a href="#/routes">Routes</a>.</div>
				<div class="row" style="margin-top:14px"><span v-if="doc.customer" class="sub">Customer <b>{{ doc.customer }}</b>{{ doc.material_request ? ' · from ' + doc.material_request : '' }}</span>
					<span class="spacer"></span><button class="btn pri" @click="startBooking">Continue →</button></div>
			</div></div>
			<template v-else>
			<div class="card"><div class="body"><div class="wizard">
				<button v-for="(s, i) in STEPS" :class="{ on: step === i + 1, done: step > i + 1 }" @click="goStep(i + 1)" :disabled="state.busy"><b>{{ i + 1 }}</b>{{ s }}</button>
			</div></div></div>

			<!-- 1. customer -->
			<div v-if="step === 1" class="card blk" style="--c:var(--navy)"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/><span class="tag">Booking</span> Customer and job<span class="spacer"></span><span class="sub">{{ doc.booking_type }}{{ doc.supply_route ? ' · ' + doc.supply_route : '' }}{{ doc.supply_contract ? ' · ' + doc.supply_contract : '' }}</span><button v-if="!doc.name" class="btn sm" @click="typeChosen = false">Change type</button></h3><div class="body fields">
				<label class="f" style="grid-column: span 2"><span>Customer *</span><Combo :options="b.customers" v-model="doc.customer" placeholder="Type to search" :disabled="!!saved && !!saved.trips.length"/></label>
				
				<label class="f"><span>Job owner <a href="#" @click.prevent="doc.customer ? (dlg.contact = true, dlg.c = {}) : null" class="sub">+ new</a></span>
					<select v-model="doc.job_owner" :disabled="!doc.customer"><option value="">Select…</option><option v-for="c in contacts" :value="c.name">{{ c.full_name }}{{ c.mobile_no ? ' · ' + c.mobile_no : '' }}</option></select></label>
				<label class="f"><span>Job number</span><input v-model="doc.job_number" placeholder="Customer reference or phone"></label>
				<label class="f"><span>Material request</span><select :value="doc.material_request" @change="pickMr($event.target.value)" :disabled="!!saved && !!saved.trips.length">
					<option value="">— none —</option><option v-for="m in mrOptions" :value="m.name">{{ m.name }}{{ doc.customer ? '' : ' · ' + m.customer }}</option></select></label>
				<label class="f"><span>Booking channel</span><select v-model="doc.booking_channel"><option>Call</option><option>Mobile App</option><option>Email</option><option>Walk-in</option></select></label>
				<label class="f"><span>Booking date *</span><input type="date" v-model="doc.booking_date"></label>
				<label class="f"><span>Valid up to</span><input type="date" v-model="doc.valid_upto" :min="doc.booking_date"></label>
				<label class="f" style="grid-column: 1 / -1"><span>Remarks</span><textarea v-model="doc.remarks" rows="2"></textarea></label>
			</div></div>

			<!-- 2. cargo -->
			<div v-if="step === 2" class="card blk" style="--c:var(--amber)"><h3><Icon class="hi" name="box" style="--c:var(--amber)"/><span class="tag" style="color:var(--navy)">Cargo</span> What is being moved <span class="spacer"></span><button class="btn sm" @click="addCargo">+ Add cargo</button></h3>
				<div class="body" style="overflow-x:auto">
					<table class="t" v-if="doc.cargo.length"><thead><tr><th>Item</th><th>Packaging</th><th class="num">Count</th><th class="num">Weight kg</th><th class="num">L cm</th><th class="num">W cm</th><th class="num">H cm</th><th class="num">CBM</th><th></th></tr></thead>
						<tbody><tr v-for="(c, i) in doc.cargo">
							<td><select v-model="c.item" style="min-width:170px" aria-label="Item"><option value="">Select…</option><option v-if="c.item && !t.cargo_items.some((x) => x.name === c.item)" :value="c.item">{{ c.item }}</option><option v-for="x in t.cargo_items" :value="x.name">{{ x.item_name }}</option></select></td>
							<td><select v-model="c.packaging" style="min-width:120px" aria-label="Packaging"><option value="">—</option><option v-for="p in t.packaging">{{ p }}</option></select></td>
							<td><input type="number" min="1" v-model.number="c.count" class="numin" style="width:70px" aria-label="Count"></td>
							<td><input type="number" min="0" v-model.number="c.weight_kg" class="numin"></td>
							<td><input type="number" min="0" v-model.number="c.length_cm" class="numin" style="width:64px" aria-label="L cm"></td>
							<td><input type="number" min="0" v-model.number="c.width_cm" class="numin" style="width:64px" aria-label="W cm"></td>
							<td><input type="number" min="0" v-model.number="c.height_cm" class="numin" style="width:64px" aria-label="H cm"></td>
							<td class="num">{{ num(vol(c), 3) }}</td>
							<td><button class="btn sm danger" @click="doc.cargo.splice(i, 1)" aria-label="Remove cargo line">✕</button></td>
						</tr></tbody>
						<tfoot><tr><td colspan="2">Total</td><td class="num">{{ doc.cargo.reduce((s, c) => s + (c.count || 0), 0) }}</td><td class="num">{{ num(doc.cargo.reduce((s, c) => s + (c.weight_kg || 0), 0), 0) }}</td><td colspan="3"></td><td class="num">{{ num(doc.cargo.reduce((s, c) => s + vol(c), 0), 3) }}</td><td></td></tr></tfoot>
					</table>
					<div v-else class="sub">No cargo listed. Cargo is for the driver and the paperwork; it does not change the price. You can skip this step.</div>
				</div></div>

			<!-- 3. vehicles -->
			<template v-if="step === 3">
				<div v-for="(r, i) in vRows" class="card blk" style="--c:var(--orange)">
					<h3><Icon class="hi" name="truck" style="--c:var(--navy)"/><span class="tag">Line {{ i + 1 }}</span> {{ r.vehicle_type || 'Vehicle' }} <span class="sub" v-if="r.pickup && r.drop">{{ r.pickup }} → {{ r.drop }}<span v-if="km(site(r.pickup), site(r.drop))"> · ~{{ num(km(site(r.pickup), site(r.drop)) * 1.3, 0) }} km</span></span>
						<span class="spacer"></span><span v-if="r.trip" :class="'pill ' + r.trip_status">{{ r.trip_status }} · {{ r.vehicle }}</span>
						<button class="btn sm" @click="addVehicle(r)">Duplicate</button><button class="btn sm danger" @click="removeVehicle(i)" v-if="vRows.length > 1">Remove</button></h3>
					<div class="body">
						<div class="fields">
							<label class="f"><span>Vehicle type *</span><select v-model="r.vehicle_type" @change="r._manual = false; priceRow(r)"><option value="">Select…</option><option v-for="v in t.vehicle_types" :value="v.name">{{ v.name }}</option></select></label>
							<label class="f"><span>Pickup *</span><select v-model="r.pickup" @change="r._manual = false; priceRow(r)" :disabled="!!r.trip && r.trip_status !== 'Cancelled'"><option value="">Select…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
							<label class="f"><span>Drop *</span><select v-model="r.drop" @change="r._manual = false; priceRow(r)" :disabled="!!r.trip && r.trip_status !== 'Cancelled'"><option value="">Select…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
							<label class="f"><span>Charge ({{ b.currency }})</span><input type="number" min="0" step="any" v-model.number="r.cost" @input="r._manual = true" :readonly="!!contract">
								<small class="sub" v-if="contract">contract {{ contract.billing_basis }} rate{{ contract.billing_basis === 'Per MT' ? ' × ' + num(tons, 2) + ' t' + (vRows.length > 1 ? ' ÷ ' + vRows.length + ' trucks' : '') : '' }}</small>
								<small class="sub" v-else-if="r.vehicle_type && r.pickup && r.drop && !r._manual">{{ r.cost ? 'from tariff' : 'no tariff lane: enter a price' }}</small></label>
						</div>
						<div class="fields" style="margin-top:10px">
							<label class="f"><span>Pickup company <a href="#" class="sub" @click.prevent="openCompany(r, 'pickup')">+ new</a></span><select v-model="r.pickup_company"><option value="">—</option><option v-for="c in t.companies" :value="c.name">{{ c.name }}</option></select></label>
							<label class="f"><span>Pickup contact</span><Combo :options="companyContacts(r.pickup_company).map((c) => c.contact_name + (c.phone ? ' · ' + c.phone : ''))" v-model="r.pickup_contact" placeholder="Name · phone"/></label>
							<label class="f"><span>Drop company <a href="#" class="sub" @click.prevent="openCompany(r, 'drop')">+ new</a></span><select v-model="r.drop_company"><option value="">—</option><option v-for="c in t.companies" :value="c.name">{{ c.name }}</option></select></label>
							<label class="f"><span>Drop contact</span><Combo :options="companyContacts(r.drop_company).map((c) => c.contact_name + (c.phone ? ' · ' + c.phone : ''))" v-model="r.drop_contact" placeholder="Name · phone"/></label>
							<label class="f" style="grid-column: 1 / -1"><span>Remark</span><input v-model="r.remark"></label>
						</div>
						<div class="svc">
							<div class="row"><b>Additional services</b><span class="spacer"></span><button v-if="doc.booking_type !== 'Project Booking'" class="btn sm" @click="addService(i, 'Pickup')">+ At pickup</button><button v-if="doc.booking_type !== 'Project Booking'" class="btn sm" @click="addService(i, 'Drop')">+ At drop</button></div>
							<table class="t" v-if="servicesFor(i).length"><thead><tr><th>Where</th><th>Service</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th><th>Crew</th><th></th></tr></thead><tbody>
								<tr v-for="s in servicesFor(i)">
									<td><select v-model="s.side"><option>Pickup</option><option>Drop</option></select></td>
									<td><select v-model="s.service_item" @change="s._manual = false; priceService(s)"><option value="">Select…</option><option v-for="x in t.services" :value="x.name">{{ x.item_name }}</option></select></td>
									<td><input type="number" min="0" step="any" v-model.number="s.qty" class="numin"></td>
									<td><input type="number" min="0" step="any" v-model.number="s.rate" @input="s._manual = true" class="numin"></td>
									<td class="num">{{ money((s.qty || 0) * (s.rate || 0)) }}</td>
									<td><Combo :options="t.crew.map((c) => ({ value: c.employee_name, label: c.crew_role }))" append v-model="s.crew" placeholder="Names"/></td>
									<td><button class="btn sm danger" @click="removeService(s)" aria-label="Remove service">✕</button></td>
								</tr></tbody></table>
							
						</div>
					</div>
				</div>
				<div><button class="btn" @click="addVehicle()">+ Add vehicle line</button> <span class="sub">One line per vehicle. Need 3 trucks on the same route? Add a line and press Duplicate.</span></div>
			</template>

			<!-- 4. review -->
			<div v-if="step === 4 && saved" class="card"><h3><Icon class="hi" name="eye" style="--c:var(--blue)"/>Review {{ saved.name }}<span class="spacer"></span><Pill :s="saved.status"/></h3><div class="body">
				<div class="fields">
					<div><div class="sub">Customer</div><b>{{ saved.customer_name }}</b></div>
					<div><div class="sub">Job owner</div><b>{{ saved.job_owner_name || '—' }}</b><div class="sub">{{ saved.job_number }}</div></div>
					<div><div class="sub">Date</div><b>{{ fmtDate(saved.booking_date) }}</b><div class="sub">valid to {{ fmtDate(saved.valid_upto) }}</div></div>
					<div><div class="sub">Cargo</div><b>{{ saved.cargo.length }} line(s)</b><div class="sub">{{ num(saved.cargo.reduce((s, c) => s + (c.weight_kg || 0), 0), 0) }} kg</div></div>
				</div>
				<table class="t" style="margin-top:14px"><thead><tr><th>Item</th><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>
					<tr v-for="l in saved.lines"><td>{{ l.item_code }}</td><td style="white-space:pre-line">{{ l.description }}</td><td class="num">{{ num(l.qty, 2) }}</td><td class="num">{{ money(l.rate) }}</td><td class="num">{{ money(l.amount) }}</td></tr>
					<tr v-if="!saved.lines.length"><td colspan="5" class="empty">No priced lines yet</td></tr></tbody>
					<tfoot><tr><td colspan="4">Net</td><td class="num">{{ money(saved.net_total) }}</td></tr><tr><td colspan="4">VAT</td><td class="num">{{ money(saved.tax_total) }}</td></tr><tr><td colspan="4">Total</td><td class="num">{{ money(saved.grand_total) }}</td></tr></tfoot></table>
				<div v-if="doc.booking_type === 'Project Booking'" class="docs-note" style="margin-top:12px">Billed with contract {{ doc.supply_contract }}: delivered loads go on the contract's period invoice (Project contracts → Bill a period).</div>
				<div v-else class="docs-note" style="margin-top:12px">A draft Sales Order {{ saved.sales_order || '' }} follows this booking. It is submitted and invoiced from Completed Jobs once the trips are delivered.</div>
			</div></div>
			</template>
		</div>

		<div class="card cost"><h3><Icon class="hi" name="list" style="--c:var(--navy)"/>Booking summary</h3><div class="body">
			<div class="line"><span>Customer</span><b style="text-align:right">{{ doc.customer || '—' }}</b></div>
			<div class="line"><span>Booking</span><span>{{ doc.name || 'new' }}</span></div>
			<div class="line"><span>Type</span><span style="text-align:right">{{ doc.booking_type }}<span class="sub" v-if="doc.supply_contract || doc.supply_route">{{ doc.supply_contract || doc.supply_route }}</span></span></div>
			<div class="line"><span>Vehicles</span><span>{{ doc.vehicles.length }}</span></div>
			<div class="line"><span>Services</span><span>{{ doc.services.length }}</span></div>
			<div class="line"><span>Net</span><span>{{ money(totals.net) }}</span></div>
			<div class="line"><span>VAT {{ t.tax_rate }}%</span><span>{{ money(totals.tax) }}</span></div>
			<div class="total"><span>Total</span><span>{{ money(totals.total) }}</span></div>
			<div class="sub">{{ b.currency }}</div>
			<div v-if="typeChosen" class="row" style="margin-top:14px">
				<button v-if="step > 1" class="btn" :disabled="state.busy" @click="step--">← Back</button>
				<span class="spacer"></span>
				<button v-if="step < 4" class="btn pri" :disabled="state.busy" @click="save(step + 1)">Save & next →</button>
				<button v-else class="btn pri" :disabled="state.busy" @click="confirmBooking">Confirm booking</button>
			</div>
		</div></div>

		<div class="modal-bg" v-if="dlg.contact" @click.self="dlg.contact = false"><div class="card modal" role="dialog" aria-modal="true" aria-label="New job owner"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/>New job owner for {{ doc.customer }}</h3><div class="body grid">
			<label class="f"><span>Name *</span><input v-model="dlg.c.full_name" autofocus></label>
			<label class="f"><span>Mobile</span><input v-model="dlg.c.mobile_no"></label>
			<label class="f"><span>Email</span><input type="email" v-model="dlg.c.email_id"></label>
			<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.contact = false">Close</button><button class="btn pri" :disabled="state.busy || !dlg.c.full_name" @click="saveContact">Save</button></div>
		</div></div></div>
		<div class="modal-bg" v-if="dlg.company" @click.self="dlg.company = false"><div class="card modal" role="dialog" aria-modal="true" aria-label="New company"><h3><Icon class="hi" name="plus" style="--c:var(--orange)"/>New {{ dlg.side }} company</h3><div class="body grid">
			<label class="f"><span>Company name *</span><input v-model="dlg.c.company_name" autofocus></label>
			<label class="f"><span>Phone</span><input v-model="dlg.c.phone"></label>
			<label class="f"><span>Place</span><select v-model="dlg.c.location"><option value="">—</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
			<label class="f"><span>Address</span><input v-model="dlg.c.address"></label>
			<div class="fields"><label class="f"><span>Contact person</span><input v-model="dlg.c.contact_name"></label><label class="f"><span>Contact phone</span><input v-model="dlg.c.contact_phone"></label></div>
			<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.company = false">Close</button><button class="btn pri" :disabled="state.busy || !dlg.c.company_name" @click="saveCompany">Save</button></div>
		</div></div></div>
	</div>`,
};

/* ---------------- All bookings ---------------- */
const TABS = [["all", "All"], ["assign", "To assign"], ["assigned", "On the road"], ["delivered", "Delivered"], ["invoiced", "Invoiced"], ["cancelled", "Cancelled"]];
const Bookings = {
	components: { Pill },
	setup() {
		const f = reactive({ tab: state.query.get("tab") || "all", search: "", customer: state.query.get("customer") || "", from_date: "", to_date: "", page: 1 });
		const d = ref({ rows: [], counts: {} });
		const reload = () => load(async () => (d.value = await call(T("bookings"), { ...f, page_size: 20 })));
		let tm;
		watch(() => [f.tab, f.customer, f.from_date, f.to_date], () => { f.page = 1; reload(); });
		watch(() => f.page, reload);
		watch(() => f.search, () => { clearTimeout(tm); tm = setTimeout(() => { f.page = 1; reload(); }, 300); });
		onMounted(reload);
		const csv = () => {
			const cols = ["name", "booking_date", "customer_name", "job_owner_name", "job_number", "status", "net_total", "grand_total", "sales_order", "sales_invoice"];
			const body = [cols.concat(["routes"]).join(",")].concat(d.value.rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? "")).concat([JSON.stringify(r.vehicles.map((v) => `${v.vehicle_type}: ${v.pickup} > ${v.drop}`).join("; "))]).join(","))).join("\n");
			const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = "transport-bookings.csv"; a.click();
		};
		const pages = computed(() => Math.max(1, Math.ceil((d.value.counts[f.tab] || 0) / 20)));
		return { f, d, TABS, go, money, fmtDate, state, csv, pages, tripStatus };
	},
	template: `
	<div>
		<div class="row" style="margin-bottom:12px">
			<div class="chips" role="group" aria-label="Booking stage"><button v-for="t in TABS" class="chip" :class="{ on: f.tab === t[0] }" @click="f.tab = t[0]">{{ t[1] }} <span class="cnt">{{ d.counts[t[0]] ?? '…' }}</span></button></div>
			<span class="spacer"></span><a class="btn pri" href="#/bookings/new"><Icon name="truck"/>New transport order</a>
		</div>
		<div class="row" style="margin-bottom:14px">
			<input v-model="f.search" placeholder="Search booking, customer, job #" style="width:240px" aria-label="Search">
			<Combo :options="state.boot.customers" v-model="f.customer" placeholder="Any customer" style="width:220px" aria-label="Customer"/>
			<label class="row" style="gap:6px"><span class="sub">From</span><input type="date" v-model="f.from_date" style="width:150px"></label>
			<label class="row" style="gap:6px"><span class="sub">To</span><input type="date" v-model="f.to_date" style="width:150px"></label>
			<span class="spacer"></span><button class="btn sm" @click="csv">Export CSV</button>
		</div>
		<div class="card"><table class="t">
			<thead><tr><th>Booking</th><th>Customer</th><th>Vehicles and routes</th><th>Status</th><th class="num">Total</th><th></th></tr></thead>
			<tbody>
				<tr v-for="r in d.rows" class="click" @click="go('bookings/' + r.name)">
					<td><b>{{ r.name }}</b><div class="sub">{{ fmtDate(r.booking_date) }} · {{ r.booking_channel }}</div></td>
					<td>{{ r.customer_name }}<div class="sub">{{ r.job_owner_name }}{{ r.job_number ? ' · ' + r.job_number : '' }}</div></td>
					<td><div v-for="v in r.vehicles.slice(0, 3)" class="vline"><span>{{ v.vehicle_type }}</span> {{ v.pickup }} → {{ v.drop }} <span :class="'pill sm ' + tripStatus(v.trip_status)">{{ v.vehicle || tripStatus(v.trip_status) }}</span></div>
						<div v-if="r.vehicles.length > 3" class="sub">+ {{ r.vehicles.length - 3 }} more</div></td>
					<td><Pill :s="r.status"/></td>
					<td class="num"><b>{{ money(r.grand_total) }}</b><div class="sub">{{ r.sales_invoice || r.sales_order || '' }}</div></td>
					<td @click.stop><a v-if="['New', 'Vehicle Assigned'].includes(r.status)" class="btn sm pri" :href="'#/assign/' + r.name">Assign</a></td>
				</tr>
				<tr v-if="!d.rows.length"><td colspan="6" class="empty">No bookings here</td></tr>
			</tbody></table>
			<div class="row pager"><span class="sub">{{ d.counts[f.tab] || 0 }} bookings</span><span class="spacer"></span>
				<button class="btn sm" :disabled="f.page <= 1" @click="f.page--">‹ Prev</button><span class="sub">Page {{ f.page }} of {{ pages }}</span><button class="btn sm" :disabled="f.page >= pages" @click="f.page++">Next ›</button></div>
		</div>
	</div>`,
};

/* ---------------- Booking detail ---------------- */
const BookingView = {
	props: ["name"],
	components: { Pill },
	setup(props) {
		const o = ref(null);
		const dlg = reactive({ open: false, trip: null, action: "", leg: null, recipient_name: "", recipient_phone: "" });
		const reload = () => load(async () => (o.value = await call(T("booking"), { name: props.name })));
		onMounted(reload);
		const tripOf = (row) => o.value.trips.filter((t) => t.booking_row === row.name).slice(-1)[0];
		const act = (trip, action, args) => run(async () => { o.value = await call(T("trip_action"), { trip: trip.name, action, args }); toast(`Trip ${trip.name}: ${action.replace("_", " ")}`); });
		const askLeg = (trip, action) => {
			const leg = trip.legs.find((l) => ["In-Transit", "Arrived"].includes(l.status)) || trip.legs.find((l) => l.status === "Pending");
			Object.assign(dlg, { open: true, trip, action, leg, recipient_name: "", recipient_phone: "" });
		};
		const doLeg = async () => { await act(dlg.trip, dlg.action, { leg: dlg.leg?.idx, recipient_name: dlg.recipient_name, recipient_phone: dlg.recipient_phone }); dlg.open = false; };
		const bookingAct = (action, msg) => confirm(msg) && run(async () => {
			const r = await call(T("booking_action"), { name: props.name, action });
			if (action === "delete") { toast("Booking deleted"); go("bookings"); } else { o.value = r; toast("Booking cancelled"); }
		});
		const canEdit = computed(() => o.value && !["Delivered", "Invoiced", "Cancelled"].includes(o.value.status));
		const started = computed(() => o.value && o.value.trips.some((t) => ["In-Transit", "Delivered", "Closed"].includes(t.status)));
		const svc = (i) => o.value.services.filter((s) => s.vehicle_row === i);
		const stepIdx = (t) => TRIP_STEPS.indexOf(t.status === "Closed" ? "Delivered" : t.status);
		return { o, tripOf, act, askLeg, doLeg, dlg, bookingAct, canEdit, started, svc, stepIdx, TRIP_STEPS, money, num, fmtDate, fmtDT, desk, state, go };
	},
	template: `
	<div v-if="o">
		<div class="row" style="margin-bottom:14px">
			<h2 style="margin:0">{{ o.name }}</h2><Pill :s="o.status"/>
			<span class="sub">{{ o.customer_name }} · {{ fmtDate(o.booking_date) }}<span v-if="o.job_number"> · job {{ o.job_number }}</span></span>
			<span class="spacer"></span>
			<a v-if="canEdit" class="btn" :href="'#/bookings/' + o.name + '/edit?step=3'">Edit</a>
			<a v-if="['New', 'Vehicle Assigned'].includes(o.status)" class="btn pri" :href="'#/assign/' + o.name">Assign vehicles</a>
			<a v-if="o.status === 'Delivered' && o.booking_type !== 'Project Booking'" class="btn pri" :href="'#/jobs/invoice?b=' + o.name">Invoice</a>
			<a v-if="o.supply_contract" class="btn" href="#/contracts">Contract {{ o.supply_contract }}</a>
			<a v-if="o.sales_invoice" class="btn blue" :href="'/api/method/frappe.utils.print_format.download_pdf?doctype=Sales%20Invoice&name=' + o.sales_invoice" target="_blank" rel="noopener">Invoice PDF</a>
			<button v-if="canEdit" class="btn danger" :disabled="state.busy || started" @click="bookingAct('cancel', 'Cancel this booking and its open trips?')">Cancel</button>
			<button v-if="!started && !o.sales_invoice && o.so_docstatus !== 1" class="btn danger sm" :disabled="state.busy" @click="bookingAct('delete', 'Delete this booking for good?')">Delete</button>
			<a class="btn sm" :href="desk('Transport Booking', o.name)">Desk</a>
		</div>
		<div class="order-wrap">
			<div class="grid">
				<div v-for="r in o.vehicles" class="card blk" :style="'--c:' + (r.trip_status === 'Delivered' || r.trip_status === 'Closed' ? 'var(--green)' : r.trip ? 'var(--blue)' : 'var(--orange)')">
					<h3><Icon class="hi" name="truck" style="--c:var(--navy)"/><span class="tag">Line {{ r.idx }}</span> {{ r.vehicle_type }} <span class="sub">{{ money(r.cost) }}</span><span class="spacer"></span>
						<span v-if="r.trip" :class="'pill ' + r.trip_status">{{ r.trip_status }}</span><span v-else class="pill Draft">Not assigned</span>
						<a v-if="(!r.trip || r.trip_status === 'Cancelled') && canEdit" class="btn sm pri" :href="'#/assign/' + o.name + '?row=' + r.name">Assign</a>
						<a v-if="r.trip && ['Assigned', 'Acknowledged', 'On Hold'].includes(r.trip_status)" class="btn sm" :href="'#/assign/' + o.name + '?row=' + r.name">Reassign</a></h3>
					<div class="body">
						<div class="route-line">
							<div class="stop" style="--c:var(--orange)"><div class="dot"></div><b>{{ r.pickup }}</b><span class="sub">{{ r.pickup_company || 'Pickup' }}</span><span class="sub">{{ r.pickup_contact }}</span></div><div class="bar"></div>
							<div class="stop" style="--c:var(--blue)"><div class="dot"></div><b>{{ r.drop }}</b><span class="sub">{{ r.drop_company || 'Drop' }}</span><span class="sub">{{ r.drop_contact }}</span></div>
						</div>
						<div v-if="svc(r.idx).length" class="sub" style="margin-top:6px">Services: <span v-for="s in svc(r.idx)">{{ s.service_item }} × {{ num(s.qty) }} at {{ s.side.toLowerCase() }} ({{ money(s.amount) }}){{ s.crew ? ', ' + s.crew : '' }}; </span></div>
						<template v-if="tripOf(r)">
							<div class="trip-box">
								<div class="row"><b>{{ tripOf(r).name }}</b><span class="plate-sm">{{ tripOf(r).vehicle }}</span><span>{{ tripOf(r).driver_name }}</span><span class="sub" v-if="tripOf(r).helpers">+ {{ tripOf(r).helpers }}</span>
									<span class="spacer"></span><span class="sub">start {{ fmtDT(tripOf(r).scheduled_on) }}<span v-if="tripOf(r).eta"> · ETA {{ fmtDT(tripOf(r).eta) }}</span></span></div>
								<div class="steps" style="margin-top:10px" v-if="tripOf(r).status !== 'Cancelled'"><div v-for="(s, i) in TRIP_STEPS" class="st" :class="{ done: i <= stepIdx(tripOf(r)) }">{{ s }}</div></div>
								<table class="t legs"><tbody><tr v-for="l in tripOf(r).legs"><td><span :class="'pill sm ' + (l.leg_type === 'Pickup' ? 'Assigned' : 'In Transit')">{{ l.leg_type }}</span></td><td>{{ l.location }}</td>
									<td><span :class="'pill sm ' + l.status">{{ l.status }}</span></td><td class="sub">{{ l.arrived_on ? 'arrived ' + fmtDT(l.arrived_on) : '' }}</td><td class="sub">{{ l.completed_on ? 'done ' + fmtDT(l.completed_on) : '' }}{{ l.recipient_name ? ' · ' + l.recipient_name : '' }}</td></tr></tbody></table>
								<div class="row" style="margin-top:8px">
									<button v-if="tripOf(r).status === 'Assigned'" class="btn sm" :disabled="state.busy" @click="act(tripOf(r), 'acknowledge')">Driver acknowledged</button>
									<button v-if="['Assigned', 'Acknowledged'].includes(tripOf(r).status)" class="btn sm blue" :disabled="state.busy" @click="act(tripOf(r), 'start')">Start trip</button>
									<button v-if="tripOf(r).status === 'In-Transit'" class="btn sm" :disabled="state.busy" @click="askLeg(tripOf(r), 'arrive')">Arrived</button>
									<button v-if="tripOf(r).status === 'In-Transit'" class="btn sm blue" :disabled="state.busy" @click="askLeg(tripOf(r), 'complete_leg')">Complete stop</button>
									<button v-if="['Assigned', 'Acknowledged', 'In-Transit'].includes(tripOf(r).status)" class="btn sm pri" :disabled="state.busy" @click="askLeg(tripOf(r), 'deliver')">Mark delivered</button>
									<button v-if="tripOf(r).status === 'Delivered'" class="btn sm" :disabled="state.busy" @click="act(tripOf(r), 'close')">Close trip</button>
									<button v-if="['Assigned', 'Acknowledged'].includes(tripOf(r).status)" class="btn sm" :disabled="state.busy" @click="act(tripOf(r), 'hold')">Hold</button>
									<button v-if="tripOf(r).status === 'On Hold'" class="btn sm" :disabled="state.busy" @click="act(tripOf(r), 'resume')">Resume</button>
									<button v-if="['Assigned', 'Acknowledged', 'On Hold'].includes(tripOf(r).status)" class="btn sm danger" :disabled="state.busy" @click="confirm('Cancel trip ' + tripOf(r).name + '?') && act(tripOf(r), 'cancel')">Cancel trip</button>
									<span class="spacer"></span><a class="sub" :href="desk('Transport Trip', tripOf(r).name)">desk</a>
								</div>
							</div>
						</template>
					</div>
				</div>
				<div class="card" v-if="o.cargo.length"><h3><Icon class="hi" name="box" style="--c:var(--amber)"/>Cargo</h3><table class="t"><thead><tr><th>Item</th><th>Packaging</th><th class="num">Count</th><th class="num">Weight kg</th><th class="num">CBM</th></tr></thead><tbody>
					<tr v-for="c in o.cargo"><td>{{ c.item }}</td><td>{{ c.packaging }}</td><td class="num">{{ c.count }}</td><td class="num">{{ num(c.weight_kg, 0) }}</td><td class="num">{{ num(c.volume_cbm, 3) }}</td></tr></tbody></table></div>
				<div class="card" v-if="o.remarks"><h3><Icon class="hi" name="note" style="--c:var(--navy)"/>Remarks</h3><div class="body" style="white-space:pre-line">{{ o.remarks }}</div></div>
			</div>
			<div class="card cost"><h3><Icon class="hi" name="receipt" style="--c:var(--orange)"/>Billing</h3><div class="body">
				<div class="line" v-for="l in o.lines"><span>{{ l.item_code }}<span class="sub">{{ l.description.split('\\n')[0] }}</span></span><span>{{ money(l.amount) }}</span></div>
				<div class="line"><span>Net</span><span>{{ money(o.net_total) }}</span></div>
				<div class="line"><span>VAT</span><span>{{ money(o.tax_total) }}</span></div>
				<div class="total"><span>Total</span><span>{{ money(o.grand_total) }}</span></div>
				<div class="sub">{{ state.boot.currency }}</div>
				<div class="docs-note"><div><b>Job owner:</b> {{ o.job_owner_name || '—' }}</div>
					<div v-if="o.sales_order"><b>Sales Order:</b> <a :href="desk('Sales Order', o.sales_order)" target="_blank" rel="noopener">{{ o.sales_order }}</a> {{ o.so_docstatus === 1 ? '(submitted)' : '(draft)' }}</div>
					<div v-if="o.sales_invoice"><b>Invoice:</b> <a :href="desk('Sales Invoice', o.sales_invoice)" target="_blank" rel="noopener">{{ o.sales_invoice }}</a> {{ o.invoice_status ? '· ' + o.invoice_status.status : '' }}</div></div>
			</div></div>
		</div>
		<div class="modal-bg" v-if="dlg.open" @click.self="dlg.open = false"><div class="card modal" role="dialog" aria-modal="true" aria-label="Trip stop"><h3><Icon class="hi" name="check" style="--c:var(--blue)"/>{{ dlg.action === 'arrive' ? 'Arrived at' : dlg.action === 'deliver' ? 'Mark delivered' : 'Complete stop' }}: {{ dlg.action === 'deliver' ? dlg.trip.to_location : dlg.leg?.location }}</h3><div class="body grid">
			<template v-if="dlg.action !== 'arrive'"><label class="f"><span>Received / handed over by</span><input v-model="dlg.recipient_name" autofocus></label>
			<label class="f"><span>Their phone</span><input v-model="dlg.recipient_phone"></label></template>
			<div v-else class="sub">Records the arrival time now.</div>
			<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.open = false">Close</button><button class="btn blue" :disabled="state.busy" @click="doLeg">Save</button></div>
		</div></div></div>
	</div>`,
};

/* ---------------- Assign vehicle ---------------- */
const Assign = {
	props: ["name"],
	components: { Pill },
	setup(props) {
		const o = ref(null), d = ref(null), rowName = ref(state.query.get("row") || ""), chosen = ref(null), mapEl = ref(null);
		const f = reactive({ tab: "available", q: "" });
		const form = reactive({ driver: "", helpers: [], scheduled_on: localDT(), eta: "" });
		let map = null, layer = null;
		const openRows = computed(() => (o.value?.vehicles || []).filter((r) => !r.trip || ["Cancelled", "Assigned", "Acknowledged", "On Hold"].includes(r.trip_status)));
		const row = computed(() => (o.value?.vehicles || []).find((r) => r.name === rowName.value));
		const loadRanked = () => load(async () => { if (!rowName.value) return; d.value = await call(T("vehicles_for_assignment"), { booking: props.name, row: rowName.value }); chosen.value = null; draw(); });
		onMounted(async () => {
			await load(tb);
			o.value = await load(() => call(T("booking"), { name: props.name }));
			if (!o.value) return;
			if (!rowName.value || !row.value) rowName.value = (openRows.value.find((r) => !r.trip || r.trip_status === "Cancelled") || openRows.value[0] || {}).name || "";
			await nextTick();
			map = await makeMap(mapEl.value); if (map) layer = map.L.layerGroup().addTo(map.m);
			loadRanked();
		});
		onBeforeUnmount(() => { map && map.m.remove(); map = null; }); // late loads then see no map
		watch(rowName, loadRanked);
		function draw() {
			if (!map || !d.value) return;
			const { L, m } = map;
			layer.clearLayers();
			const pts = [];
			if (d.value.pickup?.[0]) { L.marker(d.value.pickup, { icon: pin(L, "#faa71a", "P") }).bindTooltip("Pickup: " + d.value.row.pickup).addTo(layer); pts.push(d.value.pickup); }
			if (d.value.drop?.[0]) { L.marker(d.value.drop, { icon: pin(L, "#36baec", "D") }).bindTooltip("Drop: " + d.value.row.drop).addTo(layer); pts.push(d.value.drop); }
			if (pts.length === 2) L.polyline(pts, { color: "#17212f", weight: 2, dashArray: "6 6" }).addTo(layer);
			for (const v of d.value.vehicles) {
				if (!v.lat) continue;
				const c = chosen.value?.name === v.name ? "#e03131" : v.available ? "#12a454" : "#adb5bd";
				L.circleMarker([v.lat, v.lng], { radius: chosen.value?.name === v.name ? 9 : 6, color: "#fff", weight: 2, fillColor: c, fillOpacity: 1 })
					.bindTooltip(`${v.name} · ${v.transport_type || ''} · ${v.available ? 'free' : 'busy'}`).on("click", () => choose(v)).addTo(layer);
			}
			if (pts.length) m.fitBounds(L.latLngBounds(pts).pad(0.4));
		}
		const shown = computed(() => (d.value?.vehicles || []).filter((v) => (f.tab === "all" || (f.tab === "available" ? v.available : !v.available))
			&& (v.name + " " + (v.driver_name || "") + " " + (v.transport_type || "") + " " + (v.last_place || "")).toLowerCase().includes(f.q.toLowerCase())));
		const choose = (v) => {
			chosen.value = v; form.driver = v.employee || ""; form.helpers = [];
			form.eta = form.eta || localDT(new Date(Date.now() + 45 * 60000).toISOString());
			draw();
			if (map && v.lat) map.m.panTo([v.lat, v.lng]);
		};
		watch(() => form.scheduled_on, (v) => { if (v) { const x = new Date(v); x.setMinutes(x.getMinutes() + 45 - x.getTimezoneOffset()); form.eta = x.toISOString().slice(0, 16); } });
		const blockers = computed(() => {
			const v = chosen.value; if (!v) return [];
			const out = [];
			if (v.busy) out.push(`on ${v.busy.kind.toLowerCase()} job ${v.busy.name} (${v.busy.status})`);
			if (v.fleet_status && v.fleet_status !== "Available") out.push(v.fleet_status.toLowerCase());
			if (!form.driver) out.push("no driver");
			return out;
		});
		const assign = () => run(async () => {
			const r = row.value;
			const replace = r.trip && r.trip_status !== "Cancelled";
			if (replace && !confirm(`Line ${r.idx} already has ${r.vehicle}. Cancel that trip and assign ${chosen.value.name}?`)) return;
			o.value = await call(T("assign_vehicle"), { booking: props.name, row: r.name, vehicle: chosen.value.name, driver: form.driver, helpers: form.helpers.join(", "),
				scheduled_on: toServerDT(form.scheduled_on), eta: toServerDT(form.eta), replace: replace ? 1 : 0 });
			toast(`${chosen.value.name} assigned to line ${r.idx}`);
			const next = openRows.value.find((x) => !x.trip || x.trip_status === "Cancelled");
			if (next) { rowName.value = next.name; } else go("bookings/" + props.name);
		});
		const drivers = computed(() => (state.tboot?.crew || []).filter((c) => c.crew_role === "Driver"));
		const helpers = computed(() => (state.tboot?.crew || []).filter((c) => c.crew_role === "Helper"));
		return { o, d, rowName, row, openRows, chosen, mapEl, f, form, shown, choose, blockers, assign, drivers, helpers, money, num, fmtDT, state };
	},
	template: `
	<div v-if="o" class="assign">
		<div class="card a-list">
			<h3><Icon class="hi" name="truck" style="--c:var(--navy)"/>Vehicles<span class="spacer"></span><span class="sub" v-if="d">{{ d.vehicles.filter(v => v.available).length }} free</span></h3>
			<div class="body" style="padding-bottom:6px">
				<div class="chips"><button v-for="t in [['available','Free'],['all','All'],['busy','Busy']]" class="chip" :class="{ on: f.tab === t[0] }" @click="f.tab = t[0]">{{ t[1] }}</button></div>
				<input v-model="f.q" placeholder="Plate, driver, type, place" style="margin-top:8px" aria-label="Search vehicles">
			</div>
			<div class="a-scroll">
				<div v-for="v in shown" class="vcard" :class="{ on: chosen && chosen.name === v.name, off: !v.available }" @click="choose(v)" tabindex="0" @keyup.enter="choose(v)">
					<div class="row"><span class="plate">{{ v.name }}</span><span class="spacer"></span>
						<span v-if="v.busy" class="pill sm In Transit">{{ v.busy.status }}</span><span v-else-if="v.fleet_status && v.fleet_status !== 'Available'" class="pill sm Cancelled">{{ v.fleet_status }}</span><span v-else class="pill sm Delivered">Free</span></div>
					<div class="sub">{{ v.transport_type || 'No type' }} · {{ v.model }}</div>
					<div>{{ v.driver_name || 'No driver' }} <span class="sub">{{ v.driver_phone }}</span></div>
					<div class="sub">{{ v.last_place || 'No trips yet' }}<span v-if="v.distance_km != null"> · {{ v.distance_km }} km from pickup</span></div>
					<div class="flags"><span v-if="v.at_pickup" class="flag">★ at pickup</span><span v-if="v.type_match" class="flag">type match</span><span v-if="v.heavy_match && !v.type_match" class="flag">heavy</span></div>
				</div>
				<div v-if="d && !shown.length" class="empty">No vehicles</div>
			</div>
		</div>
		<div class="card a-map"><div ref="mapEl" class="map"></div></div>
		<div class="grid a-side">
			<div class="card"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/>{{ o.name }} · {{ o.customer_name }}</h3><div class="body">
				<div v-for="r in o.vehicles" class="rowpick" :class="{ on: r.name === rowName, done: r.trip && r.trip_status !== 'Cancelled' }" @click="rowName = r.name">
					<b>Line {{ r.idx }} · {{ r.vehicle_type }}</b><div class="sub">{{ r.pickup }} → {{ r.drop }}</div>
					<div v-if="r.trip && r.trip_status !== 'Cancelled'" class="sub pos">{{ r.trip_status }}: {{ r.vehicle }} · {{ r.driver_name }}</div>
				</div>
			</div></div>
			<div class="card" v-if="chosen && row"><h3><Icon class="hi" name="truck" style="--c:var(--navy)"/>Assign {{ chosen.name }} to line {{ row.idx }}</h3><div class="body grid">
				<div class="sub">{{ chosen.transport_type }}{{ chosen.transport_type !== row.vehicle_type ? ' (booked: ' + row.vehicle_type + ')' : '' }}</div>
				<label class="f"><span>Driver</span><select v-model="form.driver"><option value="">Select…</option><option v-for="x in drivers" :value="x.name">{{ x.employee_name }}{{ x.name === chosen.employee ? ' ★' : '' }}</option></select></label>
				<div class="f"><span class="lbl">Helpers</span><div class="helpers"><label v-for="x in helpers" class="row" style="gap:6px"><input type="checkbox" :value="x.employee_name" v-model="form.helpers" style="width:auto">{{ x.employee_name }}</label></div></div>
				<label class="f"><span>Start</span><input type="datetime-local" v-model="form.scheduled_on"></label>
				<label class="f"><span>ETA at pickup</span><input type="datetime-local" v-model="form.eta"></label>
				<div v-if="blockers.length" class="neg sub">Cannot assign: {{ blockers.join(', ') }}</div>
				<div class="row"><span class="spacer"></span><button class="btn" @click="chosen = null">Reset</button><button class="btn pri" :disabled="state.busy || blockers.length" @click="assign">{{ row.trip && row.trip_status !== 'Cancelled' ? 'Reassign' : 'Assign vehicle' }}</button></div>
			</div></div>
			<div v-else class="card"><div class="body sub">Pick a line, then a vehicle from the list or the map. Green dots are free vehicles at their last known place.</div></div>
		</div>
	</div>`,
};

/* ---------------- Book on map ---------------- */
const BookOnMap = {
	setup() {
		const b = state.boot;
		const mapEl = ref(null);
		const f = reactive({ customer: "", vehicle_type: "", pickup: "", drop: "", mode: "pickup" });
		const dlg = reactive({ open: false, name: "", lat: 0, lng: 0 });
		let map = null, dots = null, sel = null;
		onMounted(async () => {
			await load(tb);
			await nextTick();
			map = await makeMap(mapEl.value);
			if (!map) return;
			dots = map.L.layerGroup().addTo(map.m); sel = map.L.layerGroup().addTo(map.m);
			drawSites();
			map.m.on("click", (e) => onClick(e.latlng));
		});
		onBeforeUnmount(() => { map && map.m.remove(); map = null; }); // late loads then see no map
		function drawSites() {
			const { L } = map;
			dots.clearLayers();
			const pts = [];
			for (const s of b.sites) {
				if (!s.latitude) continue;
				pts.push([s.latitude, s.longitude]);
				L.circleMarker([s.latitude, s.longitude], { radius: 5, color: "#fff", weight: 1, fillColor: s.is_company_yard ? "#17212f" : "#6b7280", fillOpacity: .9 })
					.bindTooltip(s.name).on("click", (e) => { map.L.DomEvent.stopPropagation(e); setPoint(s.name); }).addTo(dots);
			}
			if (pts.length) map.m.fitBounds(L.latLngBounds(pts).pad(0.1));
		}
		function drawSel() {
			if (!map) return;
			const { L } = map;
			sel.clearLayers();
			const p = site(f.pickup), d = site(f.drop);
			if (p?.latitude) L.marker([p.latitude, p.longitude], { icon: pin(L, "#faa71a", "P") }).bindTooltip("Pickup: " + p.name).addTo(sel);
			if (d?.latitude) L.marker([d.latitude, d.longitude], { icon: pin(L, "#36baec", "D") }).bindTooltip("Drop: " + d.name).addTo(sel);
			if (p?.latitude && d?.latitude) { L.polyline([[p.latitude, p.longitude], [d.latitude, d.longitude]], { color: "#17212f", weight: 2, dashArray: "6 6" }).addTo(sel); map.m.fitBounds(L.latLngBounds([[p.latitude, p.longitude], [d.latitude, d.longitude]]).pad(0.3)); }
		}
		watch(() => [f.pickup, f.drop], drawSel);
		const setPoint = (name) => { f[f.mode] = name; if (f.mode === "pickup" && !f.drop) f.mode = "drop"; };
		function onClick(ll) {
			const near = b.sites.filter((s) => s.latitude).map((s) => ({ s, d: km(s, { latitude: ll.lat, longitude: ll.lng }) })).sort((a, z) => a.d - z.d)[0];
			if (near && near.d < 0.3) return setPoint(near.s.name);
			Object.assign(dlg, { open: true, name: "", lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) });
		}
		const savePlace = () => run(async () => {
			const l = await call(T("create_location"), { location_name: dlg.name, latitude: dlg.lat, longitude: dlg.lng, customer: f.customer || null });
			b.sites.push({ name: l.name, latitude: l.latitude, longitude: l.longitude, party_type: l.party_type, party: l.party });
			dlg.open = false; drawSites(); setPoint(l.name);
		});
		const price = computed(() => f.customer && f.pickup && f.drop && f.vehicle_type ? lane(f.customer, f.pickup, f.drop, f.vehicle_type) : null);
		const dist = computed(() => km(site(f.pickup), site(f.drop)));
		const lanesFrom = computed(() => {
			if (!f.pickup || !state.tboot) return [];
			const t = state.tboot.tariffs, seen = {};
			for (const key of [f.customer, "__standard__"]) for (const l of t[key]?.lanes || []) if (l.from_location === f.pickup) { const k = l.to_location + l.vehicle_type; if (!seen[k]) seen[k] = l; }
			return Object.values(seen).sort((a, z) => a.to_location.localeCompare(z.to_location) || a.amount - z.amount);
		});
		const book = () => run(async () => {
			if (!f.customer || !f.pickup || !f.drop || !f.vehicle_type) return toast("Pick the customer, vehicle type, pickup and drop", true);
			const d = await call(T("save_booking"), { doc: { company: b.company, customer: f.customer, booking_date: today(), booking_channel: "Call",
				vehicles: [{ vehicle_type: f.vehicle_type, pickup: f.pickup, drop: f.drop, remark: `${f.pickup} → ${f.drop}` }] } });
			toast(`${d.name} created; add cargo and services`);
			go(`bookings/${encodeURIComponent(d.name)}/edit?step=2`);
		});
		return { b, mapEl, f, dlg, savePlace, price, dist, lanesFrom, book, money, num, state };
	},
	template: `
	<div class="bom">
		<div class="card"><h3><Icon class="hi" name="map" style="--c:var(--blue)"/>Book on map</h3><div class="body grid">
			<label class="f"><span>Customer</span><Combo :options="b.customers" v-model="f.customer" placeholder="Type to search"/></label>
			<label class="f"><span>Vehicle type</span><select v-model="f.vehicle_type"><option value="">Select…</option><option v-for="v in (state.tboot?.vehicle_types || [])" :value="v.name">{{ v.name }}</option></select></label>
			<div class="seg" role="group" aria-label="Map click sets"><button :class="{ on: f.mode === 'pickup' }" @click="f.mode = 'pickup'">Set pickup</button><button :class="{ on: f.mode === 'drop' }" @click="f.mode = 'drop'">Set drop</button></div>
			<label class="f"><span><i class="dotc" style="background:var(--orange)"></i> Pickup</span><select v-model="f.pickup"><option value="">Click the map or pick…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
			<label class="f"><span><i class="dotc" style="background:var(--blue)"></i> Drop</span><select v-model="f.drop"><option value="">Click the map or pick…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
			<div class="docs-note" v-if="f.pickup && f.drop">
				<div v-if="dist">Straight line {{ num(dist, 1) }} km · road ~{{ num(dist * 1.3, 0) }} km</div>
				<div v-if="price"><b>Tariff: {{ money(price) }} {{ b.currency }}</b></div><div v-else-if="price === 0">No tariff lane for this route and vehicle; price it on the booking.</div>
			</div>
			<button class="btn pri" :disabled="state.busy" @click="book">Continue to booking →</button>
			<div v-if="lanesFrom.length"><div class="sub" style="margin:6px 0">Tariff lanes from {{ f.pickup }}</div>
				<table class="t"><tbody><tr v-for="l in lanesFrom" class="click" @click="f.drop = l.to_location; f.vehicle_type = l.vehicle_type"><td>{{ l.to_location }}</td><td class="sub">{{ l.vehicle_type }}</td><td class="num">{{ money(l.amount) }}</td></tr></tbody></table></div>
			<div class="sub">Click a grey dot to use a known place. Click anywhere else to save a new place with its GPS position.</div>
		</div></div>
		<div class="card"><div ref="mapEl" class="map tall"></div></div>
		<div class="modal-bg" v-if="dlg.open" @click.self="dlg.open = false"><div class="card modal" role="dialog" aria-modal="true" aria-label="New place"><h3><Icon class="hi" name="map" style="--c:var(--blue)"/>New place</h3><div class="body grid">
			<div class="sub">GPS {{ dlg.lat.toFixed(6) }}, {{ dlg.lng.toFixed(6) }}{{ f.customer ? ' · saved as a site of ' + f.customer : '' }}</div>
			<label class="f"><span>Place name *</span><input v-model="dlg.name" autofocus placeholder="e.g. Customer warehouse, Gate 3"></label>
			<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.open = false">Close</button><button class="btn pri" :disabled="state.busy || !dlg.name" @click="savePlace">Save and use as {{ f.mode }}</button></div>
		</div></div></div>
	</div>`,
};

/* ---------------- Completed jobs: invoicing queue + trip report ---------------- */
const Jobs = {
	components: { Pill },
	setup() {
		const tab = ref(state.query.get("tab") || "invoice");
		const f = reactive({ customer: "", from_date: "", to_date: "" });
		const rows = ref([]), picked = ref([]);
		const rf = reactive({ customer: "", status: "", from_date: "", to_date: "" });
		const rep = ref([]);
		const ledger = ref(null);
		const reload = () => load(async () => { rows.value = await call(T("completed_jobs"), f); picked.value = picked.value.filter((n) => rows.value.some((r) => r.name === n)); });
		const reloadRep = () => load(async () => (rep.value = await call(T("trip_report"), rf)));
		watch(f, reload); watch(rf, reloadRep);
		watch(tab, (t) => t === "report" && !rep.value.length && reloadRep());
		onMounted(() => { reload(); if (tab.value === "report") reloadRep(); });
		const pickedCustomers = computed(() => new Set(rows.value.filter((r) => picked.value.includes(r.name)).map((r) => r.customer)));
		const invoice = () => {
			if (pickedCustomers.value.size > 1) return toast("One invoice is for one customer. Pick bookings of the same customer.", true);
			go("jobs/invoice?b=" + picked.value.map(encodeURIComponent).join(","));
		};
		const pickAllOf = (c) => (picked.value = rows.value.filter((r) => r.customer === c).map((r) => r.name));
		const openLedger = (g) => load(async () => (ledger.value = await call(T("trip_ledger"), { customer: g.customer, from_date: rf.from_date, to_date: rf.to_date })));
		const tot = computed(() => ({ trips: rep.value.reduce((s, g) => s + g.trips.length, 0), amount: rep.value.reduce((s, g) => s + g.amount, 0), bookings: rep.value.reduce((s, g) => s + g.bookings, 0) }));
		const printLedger = () => window.print();
		return { tab, f, rows, picked, pickedCustomers, invoice, pickAllOf, rf, rep, tot, ledger, openLedger, printLedger, money, num, fmtDate, fmtDT, go, state, can: () => state.boot.user.can_invoice };
	},
	template: `
	<div>
		<div class="row" style="margin-bottom:14px"><div class="seg"><button :class="{ on: tab === 'invoice' }" @click="tab = 'invoice'">Ready to invoice</button><button :class="{ on: tab === 'report' }" @click="tab = 'report'">Trip report</button></div></div>
		<template v-if="tab === 'invoice'">
			<div class="row" style="margin-bottom:14px">
				<Combo :options="state.boot.customers" v-model="f.customer" placeholder="Any customer" style="width:240px" aria-label="Customer"/>
				<label class="row" style="gap:6px"><span class="sub">From</span><input type="date" v-model="f.from_date" style="width:150px"></label>
				<label class="row" style="gap:6px"><span class="sub">To</span><input type="date" v-model="f.to_date" style="width:150px"></label>
				<span class="spacer"></span><span class="sub">{{ rows.length }} delivered, not invoiced</span>
				<button v-if="can()" class="btn pri" :disabled="!picked.length" @click="invoice">Invoice {{ picked.length || '' }} selected</button>
			</div>
			<div class="card"><table class="t"><thead><tr><th style="width:30px"></th><th>Booking</th><th>Customer</th><th class="num">Trips</th><th class="num">Net</th><th class="num">Total</th><th>Sales Order</th><th></th></tr></thead><tbody>
				<tr v-for="r in rows" :class="{ sel: picked.includes(r.name) }">
					<td><input type="checkbox" :value="r.name" v-model="picked" style="width:auto" :aria-label="'Select ' + r.name"></td>
					<td><a :href="'#/bookings/' + r.name"><b>{{ r.name }}</b></a><div class="sub">{{ fmtDate(r.booking_date) }}</div></td>
					<td>{{ r.customer_name }}<div class="sub">{{ r.job_owner_name }}{{ r.job_number ? ' · ' + r.job_number : '' }} · <a href="#" @click.prevent="pickAllOf(r.customer)">pick all of this customer</a></div></td>
					<td class="num">{{ r.trips }}</td><td class="num">{{ money(r.net_total) }}</td><td class="num"><b>{{ money(r.grand_total) }}</b></td><td class="sub">{{ r.sales_order }}</td>
					<td><a v-if="can()" class="btn sm pri" :href="'#/jobs/invoice?b=' + r.name">Invoice</a></td>
				</tr>
				<tr v-if="!rows.length"><td colspan="8" class="empty">Nothing waiting to be invoiced</td></tr></tbody></table></div>
			<div v-if="!can()" class="sub" style="margin-top:8px">Invoicing is done by a manager or accounts user.</div>
		</template>
		<template v-else>
			<div class="row" style="margin-bottom:14px">
				<Combo :options="state.boot.customers" v-model="rf.customer" placeholder="Any customer" style="width:240px" aria-label="Customer"/>
				<select v-model="rf.status" style="width:160px" aria-label="Trip status"><option value="">Any status</option><option v-for="s in ['Assigned','Acknowledged','In-Transit','Delivered','Closed','On Hold']">{{ s }}</option></select>
				<label class="row" style="gap:6px"><span class="sub">From</span><input type="date" v-model="rf.from_date" style="width:150px"></label>
				<label class="row" style="gap:6px"><span class="sub">To</span><input type="date" v-model="rf.to_date" style="width:150px"></label>
			</div>
			<div class="grid kpis" style="margin-bottom:14px">
				<div class="card kpi" style="--c:var(--navy)"><Icon class="ki" name="user" style="--c:var(--navy)"/><div class="l">Customers</div><div class="v">{{ rep.length }}</div></div>
				<div class="card kpi" style="--c:var(--blue)"><Icon class="ki" name="routes" style="--c:var(--blue)"/><div class="l">Trips</div><div class="v">{{ tot.trips }}</div></div>
				<div class="card kpi" style="--c:var(--amber)"><Icon class="ki" name="orders" style="--c:var(--amber)"/><div class="l">Bookings</div><div class="v">{{ tot.bookings }}</div></div>
				<div class="card kpi" style="--c:var(--orange)"><Icon class="ki" name="receipt" style="--c:var(--orange)"/><div class="l">Trip charges</div><div class="v">{{ money(tot.amount) }}</div></div>
			</div>
			<div class="card" v-for="g in rep" style="margin-bottom:14px"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/>{{ g.customer_name }}<span class="sub">{{ g.trips.length }} trips · {{ g.delivered }} delivered · {{ g.bookings }} bookings · {{ g.vehicles }} vehicles · {{ money(g.amount) }}</span><span class="spacer"></span><button class="btn sm" @click="openLedger(g)">Ledger</button></h3>
				<table class="t"><thead><tr><th>Date</th><th>Trip</th><th>Booking</th><th>Vehicle</th><th>Driver</th><th>Route</th><th>Status</th><th class="num">Charge</th></tr></thead><tbody>
					<tr v-for="t in g.trips"><td>{{ fmtDate(t.trip_date) }}</td><td>{{ t.name }}</td><td><a :href="'#/bookings/' + t.booking">{{ t.booking }}</a></td><td>{{ t.vehicle }}<div class="sub">{{ t.vehicle_type }}</div></td>
						<td>{{ t.driver_name }}<div class="sub">{{ t.helpers }}</div></td><td>{{ t.from_location }} → {{ t.to_location }}</td><td><span :class="'pill ' + t.status">{{ t.status }}</span></td><td class="num">{{ money(t.cost) }}</td></tr></tbody></table></div>
			<div v-if="!rep.length" class="card empty">No trips match</div>
		</template>
		<div class="modal-bg" v-if="ledger" @click.self="ledger = null"><div class="card modal wide print-area" role="dialog" aria-modal="true" aria-label="Trip ledger">
			<h3><Icon class="hi" name="file" style="--c:var(--blue)"/>Trip ledger · {{ ledger.customer_name }}<span class="spacer"></span><button class="btn sm no-print" @click="printLedger">Print</button><button class="btn sm no-print" @click="ledger = null">Close</button></h3>
			<div class="body">
				<div class="sub">{{ rf.from_date ? fmtDate(rf.from_date) : 'Beginning' }} to {{ rf.to_date ? fmtDate(rf.to_date) : 'today' }} · {{ state.boot.company }}</div>
				<div class="fields" style="margin:10px 0"><div><div class="sub">Trips</div><b>{{ ledger.totals.trips }}</b></div><div><div class="sub">Delivered</div><b>{{ ledger.totals.delivered }}</b></div><div><div class="sub">Open</div><b>{{ ledger.totals.open }}</b></div><div><div class="sub">Legs done</div><b>{{ ledger.totals.legs_done }} / {{ ledger.totals.legs }}</b></div><div><div class="sub">Trip charges</div><b>{{ money(ledger.totals.amount) }}</b></div></div>
				<table class="t"><thead><tr><th>#</th><th>Date</th><th>Leg</th><th>Trip / booking</th><th>Place</th><th>Started</th><th>Arrived</th><th>Done</th><th>Status</th><th>Vehicle / driver</th></tr></thead><tbody>
					<template v-for="(t, n) in ledger.trips"><tr v-for="(l, i) in t.legs"><td>{{ i === 0 ? n + 1 : '' }}</td><td>{{ fmtDate(t.trip_date) }}</td><td>{{ l.leg_type }}</td><td>{{ t.name }}<div class="sub">{{ t.booking }}</div></td><td>{{ l.location }}<div class="sub">{{ l.recipient_name }}</div></td>
						<td class="sub">{{ fmtDT(l.started_on) }}</td><td class="sub">{{ fmtDT(l.arrived_on) }}</td><td class="sub">{{ fmtDT(l.completed_on) }}</td><td><span :class="'pill sm ' + l.status">{{ l.status }}</span></td><td>{{ t.vehicle }}<div class="sub">{{ t.driver_name }}</div></td></tr></template>
				</tbody></table>
			</div></div></div>
	</div>`,
};

const InvoiceEditor = {
	setup() {
		const names = (state.query.get("b") || "").split(",").filter(Boolean).map(decodeURIComponent);
		const d = ref(null), lines = ref([]), remarks = ref(""), done = ref(null);
		onMounted(() => load(async () => { d.value = await call(T("invoice_lines"), { bookings: names }); lines.value = d.value.lines.map((x) => ({ ...x })); }));
		const add = () => lines.value.push({ booking: names[0], item_code: "", description: "", qty: 1, rate: 0 });
		const tot = computed(() => { const net = lines.value.reduce((s, x) => s + (Number(x.qty) || 0) * (Number(x.rate) || 0), 0); const tax = (net * (d.value?.tax_rate || 0)) / 100; return { net, tax, total: net + tax }; });
		const submit = () => run(async () => {
			for (const x of lines.value) if (!x.item_code || !(x.qty > 0)) return toast("Each line needs an item and a quantity", true);
			if (!confirm(`Submit the Sales Order(s) and raise one invoice for ${money(tot.value.total)}?`)) return;
			done.value = await call(T("make_invoice"), { bookings: names, lines: lines.value, remarks: remarks.value });
			toast(`Invoice ${done.value.sales_invoice} raised`);
		});
		return { names, d, lines, remarks, done, add, tot, submit, money, num, fmtDate, desk, state };
	},
	template: `
	<div v-if="d" class="order-wrap">
		<div class="card"><h3><Icon class="hi" name="receipt" style="--c:var(--orange)"/>Tax invoice · {{ d.customer_name }}<span class="spacer"></span><span class="sub">{{ names.length }} booking(s): {{ names.join(', ') }}</span></h3>
			<table class="t"><thead><tr><th>Booking</th><th>Item</th><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th><th></th></tr></thead><tbody>
				<tr v-for="(x, i) in lines">
					<td><select v-model="x.booking" :disabled="!!done"><option v-for="n in names">{{ n }}</option></select></td>
					<td><select v-if="!x.vehicle_row" v-model="x.item_code" :disabled="!!done"><option value="">Select…</option><option v-for="s in d.services" :value="s.name">{{ s.item_name }}</option></select><b v-else>{{ x.item_code }}</b></td>
					<td><textarea v-model="x.description" rows="2" :disabled="!!done"></textarea></td>
					<td><input type="number" min="0" step="any" v-model.number="x.qty" class="numin" :disabled="!!done"></td>
					<td><input type="number" min="0" step="any" v-model.number="x.rate" class="numin" :disabled="!!done"></td>
					<td class="num">{{ money((x.qty || 0) * (x.rate || 0)) }}</td>
					<td><button class="btn sm danger" :disabled="!!done" @click="lines.splice(i, 1)" aria-label="Remove line">✕</button></td>
				</tr></tbody></table>
			<div class="body"><button class="btn sm" :disabled="!!done" @click="add">+ Add charge (waiting time, labour…)</button>
				<label class="f" style="margin-top:12px"><span>Remarks on the invoice</span><textarea v-model="remarks" rows="2" :disabled="!!done"></textarea></label></div>
		</div>
		<div class="card cost"><h3><Icon class="hi" name="receipt" style="--c:var(--orange)"/>Totals</h3><div class="body">
			<div class="line"><span>Net</span><span>{{ money(tot.net) }}</span></div>
			<div class="line"><span>VAT {{ d.tax_rate }}%</span><span>{{ money(tot.tax) }}</span></div>
			<div class="total"><span>Total</span><span>{{ money(tot.total) }}</span></div>
			<div class="sub">{{ state.boot.currency }}</div>
			<div v-if="!done" class="row" style="margin-top:14px"><a class="btn" href="#/jobs">← Back</a><span class="spacer"></span><button class="btn pri" :disabled="state.busy || !lines.length" @click="submit">Submit invoice</button></div>
			<div v-else class="docs-note"><b>Invoice {{ done.sales_invoice }}</b> · {{ money(done.grand_total) }}<div class="row" style="margin-top:8px"><a class="btn sm blue" :href="done.pdf" target="_blank" rel="noopener">PDF</a><a class="btn sm" :href="desk('Sales Invoice', done.sales_invoice)" target="_blank" rel="noopener">Open in desk</a><a class="btn sm" href="#/jobs">Back to jobs</a></div></div>
		</div></div>
	</div>`,
};

/* ---------------- Customers ---------------- */
const Customers = {
	setup() {
		const q = ref(""), rows = ref([]), soa = ref(null);
		const sf = reactive({ open: false, customer: "", from_date: "", to_date: today() });
		let tm;
		const reload = () => load(async () => (rows.value = await call(T("customers"), { search: q.value })));
		watch(q, () => { clearTimeout(tm); tm = setTimeout(reload, 250); });
		onMounted(reload);
		const openSoa = (c) => { const n = new Date(); Object.assign(sf, { open: true, customer: c.name, from_date: new Date(Date.UTC(n.getFullYear(), n.getMonth(), 1)).toISOString().slice(0, 10), to_date: today() }); soa.value = null; };
		const runSoa = () => run(async () => (soa.value = await call(T("statement"), { customer: sf.customer, from_date: sf.from_date, to_date: sf.to_date })));
		const colors = ["#faa71a", "#36baec", "#17212f", "#12a454", "#7c3aed", "#e8590c"];
		return { q, rows, soa, sf, openSoa, runSoa, colors, money, fmtDate, state, print: () => window.print(), can: () => state.boot.user.can_invoice };
	},
	template: `
	<div>
		<div class="row" style="margin-bottom:14px"><input v-model="q" placeholder="Search by name, email or phone" style="width:320px" aria-label="Search customers"><span class="spacer"></span><span class="sub">{{ rows.length }} customers</span><a class="btn sm" href="/app/customer/new" target="_blank" rel="noopener">+ New customer</a></div>
		<div class="vgrid">
			<div class="card veh" v-for="(c, i) in rows">
				<div class="row"><span class="avatar" :style="{ background: colors[i % colors.length], color: '#fff' }">{{ (c.customer_name || '?')[0] }}</span><div style="min-width:0"><b>{{ c.customer_name }}</b><div class="sub">{{ c.customer_group }}</div></div></div>
				<div class="row" style="margin-top:8px;gap:6px">
					<a class="btn sm" :class="{ dis: !c.email_id }" :href="c.email_id ? 'mailto:' + c.email_id : null">{{ c.email_id || 'No email' }}</a>
					<a class="btn sm" :class="{ dis: !c.mobile_no }" :href="c.mobile_no ? 'tel:' + c.mobile_no : null">{{ c.mobile_no || 'No phone' }}</a></div>
				<div class="sub" style="margin-top:8px">{{ c.bookings }} bookings · {{ c.open }} open · {{ c.supply_orders }} supply orders<br>Last booking {{ c.last_booking ? fmtDate(c.last_booking) : '—' }} · Owed <b :class="c.outstanding > 0 ? 'neg' : ''">{{ money(c.outstanding) }}</b></div>
				<div class="row" style="margin-top:10px;gap:6px"><a class="btn sm pri" :href="'#/bookings/new?customer=' + encodeURIComponent(c.name)">Book</a><a class="btn sm" :href="'#/bookings?customer=' + encodeURIComponent(c.name)">Bookings</a><button v-if="can()" class="btn sm" @click="openSoa(c)">Statement</button></div>
			</div>
		</div>
		<div v-if="!rows.length" class="card empty">No customers match</div>
		<div class="modal-bg" v-if="sf.open" @click.self="sf.open = false"><div class="card modal wide print-area" role="dialog" aria-modal="true" aria-label="Statement of account">
			<h3><Icon class="hi" name="file" style="--c:var(--blue)"/>Statement of account · {{ sf.customer }}<span class="spacer"></span><button v-if="soa" class="btn sm no-print" @click="print">Print</button><button class="btn sm no-print" @click="sf.open = false">Close</button></h3>
			<div class="body">
				<div class="row no-print"><label class="f"><span>From</span><input type="date" v-model="sf.from_date"></label><label class="f"><span>To</span><input type="date" v-model="sf.to_date"></label><button class="btn pri" style="align-self:end" :disabled="state.busy || !sf.from_date || !sf.to_date" @click="runSoa">Show</button></div>
				<template v-if="soa">
					<div class="sub" style="margin:10px 0">{{ soa.company }} · outstanding as on {{ fmtDate(sf.to_date) }}, invoices from {{ fmtDate(sf.from_date) }}</div>
					<table class="t"><thead><tr><th>Date</th><th>Voucher</th><th>Due</th><th class="num">Invoiced</th><th class="num">Paid</th><th class="num">Credit note</th><th class="num">Outstanding</th><th class="num">Age</th></tr></thead><tbody>
						<tr v-for="r in soa.rows"><td>{{ fmtDate(r.posting_date) }}</td><td>{{ r.voucher_no }}<div class="sub">{{ r.voucher_type }}{{ r.count ? r.count + ' invoice(s) before the period' : '' }}</div></td><td>{{ fmtDate(r.due_date) }}</td>
							<td class="num">{{ money(r.invoiced) }}</td><td class="num">{{ money(r.paid) }}</td><td class="num">{{ money(r.credit_note) }}</td><td class="num"><b>{{ money(r.outstanding) }}</b></td><td class="num" :class="r.age > 0 ? 'neg' : ''">{{ r.age ?? '' }}</td></tr>
						<tr v-if="!soa.rows.length"><td colspan="8" class="empty">Nothing outstanding</td></tr></tbody>
						<tfoot><tr><td colspan="3">Total</td><td class="num">{{ money(soa.totals.invoiced) }}</td><td class="num">{{ money(soa.totals.paid) }}</td><td class="num">{{ money(soa.totals.credit_note) }}</td><td class="num">{{ money(soa.totals.outstanding) }}</td><td></td></tr></tfoot></table>
					<table class="t" style="margin-top:12px"><thead><tr><th v-for="(v, k) in soa.ageing" class="num">{{ k === 'not_due' ? 'Not due' : k + ' days' }}</th></tr></thead><tbody><tr><td v-for="v in soa.ageing" class="num">{{ money(v) }}</td></tr></tbody></table>
				</template>
			</div></div></div>
	</div>`,
};

/* ---------------- Vehicle status ---------------- */
const VehicleStatus = {
	setup() {
		const rows = ref([]), sel = ref(null), mapEl = ref(null);
		const f = reactive({ tab: "All", q: "" });
		let map = null, layer = null;
		const reload = () => load(async () => { rows.value = await call(T("fleet_status")); if (sel.value) sel.value = rows.value.find((v) => v.name === sel.value.name) || null; draw(); });
		onMounted(async () => { await load(tb); await nextTick(); map = await makeMap(mapEl.value); if (!map) return; layer = map.L.layerGroup().addTo(map.m); await reload(); fit(); });
		onBeforeUnmount(() => { map && map.m.remove(); map = null; }); // late loads then see no map
		const TABS = ["All", "Available", "On Trip", "Assigned", "Off road"];
		const tabMatch = (t, v) => t === "All" || (t === "Off road" ? ["Under Maintenance", "Out of Service"].includes(v.state) : t === "Assigned" ? ["Assigned", "On Hold"].includes(v.state) : v.state === t);
		const inTab = (v) => tabMatch(f.tab, v);
		const shown = computed(() => rows.value.filter((v) => inTab(v) && (v.name + " " + (v.driver_name || "") + " " + (v.transport_type || "") + " " + (v.last_place || "")).toLowerCase().includes(f.q.toLowerCase())));
		const color = (s) => ({ Available: "#12a454", "On Trip": "#36baec", Assigned: "#fdbf48", "On Hold": "#fdbf48" })[s] || "#d9480f";
		function draw() {
			if (!map) return;
			layer.clearLayers();
			for (const v of shown.value) {
				if (!v.lat) continue;
				const on = sel.value?.name === v.name;
				map.L.circleMarker([v.lat, v.lng], { radius: on ? 10 : 6, color: on ? "#17212f" : "#fff", weight: 2, fillColor: color(v.state), fillOpacity: 1 })
					.bindTooltip(`${v.name} · ${v.state}${v.driver_name ? ' · ' + v.driver_name : ''}`).on("click", () => pick(v)).addTo(layer);
			}
		}
		const fit = () => { const pts = rows.value.filter((v) => v.lat).map((v) => [v.lat, v.lng]); if (map && pts.length) map.m.fitBounds(map.L.latLngBounds(pts).pad(0.15)); };
		watch(shown, draw);
		const pick = (v) => { sel.value = v; draw(); if (map && v.lat) map.m.setView([v.lat, v.lng], Math.max(map.m.getZoom(), 12)); };
		const counts = computed(() => Object.fromEntries(TABS.map((t) => [t, rows.value.filter((v) => tabMatch(t, v)).length])));
		return { rows, sel, mapEl, f, TABS, shown, pick, reload, counts, color, money, num, fmtDT, desk };
	},
	template: `
	<div class="vstat">
		<div class="card a-list"><h3><Icon class="hi" name="truck" style="--c:var(--navy)"/>Vehicles<span class="spacer"></span><button class="btn sm" @click="reload">Refresh</button></h3>
			<div class="body" style="padding-bottom:6px"><div class="chips"><button v-for="t in TABS" class="chip" :class="{ on: f.tab === t }" @click="f.tab = t">{{ t }} <span class="cnt">{{ counts[t] }}</span></button></div>
				<input v-model="f.q" placeholder="Plate, driver, type, place" style="margin-top:8px" aria-label="Search vehicles"></div>
			<div class="a-scroll">
				<div v-for="v in shown" class="vcard" :class="{ on: sel && sel.name === v.name }" @click="pick(v)" tabindex="0" @keyup.enter="pick(v)">
					<div class="row"><span class="plate">{{ v.name }}</span><span class="spacer"></span><span class="pill sm" :style="{ background: color(v.state) + '22', color: color(v.state) }">{{ v.state }}</span></div>
					<div class="sub">{{ v.transport_type || 'No type' }} · {{ v.model }}</div>
					<div>{{ v.driver_name || 'No driver' }}</div>
					<div class="sub">{{ v.job ? (v.job.kind + ' ' + v.job.name + ' → ' + (v.job.to || '')) : (v.last_place || 'No trips yet') }}</div>
				</div>
			</div></div>
		<div class="card a-map"><div ref="mapEl" class="map"></div><div class="legend map-legend"><span><i style="background:#12a454"></i>Available</span><span><i style="background:#36baec"></i>On trip</span><span><i style="background:#fdbf48"></i>Assigned</span><span><i style="background:#d9480f"></i>Off road</span></div></div>
		<div class="card a-side dark" v-if="sel"><h3><Icon class="hi" name="truck" style="--c:var(--navy)"/>{{ sel.name }} <span class="sub">{{ sel.make }} {{ sel.model }}</span></h3><div class="body tiles">
			<div><span>Status</span><b>{{ sel.state }}</b></div>
			<div><span>Type</span><b>{{ sel.transport_type || '—' }}</b></div>
			<div><span>Driver</span><b>{{ sel.driver_name || 'No driver' }}</b></div>
			<div><span>Driver phone</span><b><a v-if="sel.driver_phone" :href="'tel:' + sel.driver_phone">{{ sel.driver_phone }}</a><template v-else>—</template></b></div>
			<div style="grid-column: 1 / -1"><span>Current job</span><b v-if="sel.job"><a :href="sel.job.kind === 'Transport' ? '#/bookings/' + sel.job.booking : '#/orders/' + sel.job.name">{{ sel.job.kind }} {{ sel.job.name }}</a> · {{ sel.job.status }} → {{ sel.job.to }}</b><b v-else>None</b></div>
			<div style="grid-column: 1 / -1"><span>Last known place</span><b>{{ sel.last_place || 'No trips yet' }}</b><small v-if="sel.position_on">{{ fmtDT(sel.position_on) }}</small></div>
			<div><span>Latitude</span><b>{{ sel.lat ? sel.lat.toFixed(6) : 'No fix' }}</b></div>
			<div><span>Longitude</span><b>{{ sel.lng ? sel.lng.toFixed(6) : 'No fix' }}</b></div>
			<div><span>Trips, 7 days</span><b>{{ sel.trips_7d }}</b></div>
			<div><span>Transport, 7 days</span><b>{{ money(sel.transport_7d) }}</b></div>
			<div><span>Supply profit, 7 days</span><b>{{ money(sel.profit_7d) }}</b></div>
			<div><span>Fuel</span><b>{{ sel.fuel_type || '—' }}</b></div>
			<div style="grid-column: 1 / -1"><a class="btn sm" :href="desk('Vehicle', sel.name)">Open vehicle in desk</a></div>
		</div></div>
		<div class="card a-side" v-else><div class="body sub">Pick a vehicle to see its driver, current job and last known position. Positions come from the last trip update a driver or operator recorded.</div></div>
	</div>`,
};

/* ---------------- Dashboard section ---------------- */
const TransportDash = {
	components: { Pill },
	setup() {
		const d = ref(null);
		onMounted(() => load(async () => (d.value = await call(T("dashboard")))));
		const max = computed(() => Math.max(1, ...(d.value?.daily || []).map((x) => x.n)));
		const tmax = computed(() => Math.max(1, ...(d.value?.by_type || []).map((x) => x.n)));
		return { d, max, tmax, money, fmtDate, go };
	},
	template: `
	<div v-if="d" style="margin-top:22px">
		<h2 class="sec">Transport</h2>
		<div class="grid kpis">
			<a class="card kpi lnk" href="#/bookings" style="--c:var(--orange)"><Icon class="ki" name="orders" style="--c:var(--orange)"/><div class="l">Bookings today</div><div class="v">{{ d.kpi.bookings_today }}</div><div class="s">{{ d.kpi.bookings_total }} all time</div></a>
			<a class="card kpi lnk" href="#/bookings?tab=assign" style="--c:var(--amber)"><Icon class="ki" name="clock" style="--c:var(--amber)"/><div class="l">Waiting for a vehicle</div><div class="v">{{ d.kpi.to_assign }}</div><div class="s">bookings not assigned</div></a>
			<a class="card kpi lnk" href="#/fleet" style="--c:var(--blue)"><Icon class="ki" name="truck" style="--c:var(--blue)"/><div class="l">Vehicles busy</div><div class="v">{{ d.kpi.busy }}</div><div class="s">of {{ d.kpi.vehicles }} · {{ d.kpi.deployed_today }} sent out today</div></a>
			<a class="card kpi lnk" href="#/bookings?tab=assigned" style="--c:var(--navy)"><Icon class="ki" name="user" style="--c:var(--navy)"/><div class="l">Awaiting driver</div><div class="v">{{ d.kpi.awaiting_driver }}</div><div class="s">{{ d.kpi.in_transit }} trips in transit</div></a>
			<a class="card kpi lnk" href="#/fleet" style="--c:var(--red)"><Icon class="ki" name="wrench" style="--c:var(--orange)"/><div class="l">Off the road</div><div class="v">{{ d.kpi.off_road }}</div><div class="s">maintenance / out of service</div></a>
			<a class="card kpi lnk" href="#/jobs" style="--c:var(--green)"><Icon class="ki" name="receipt" style="--c:var(--blue)"/><div class="l">To invoice</div><div class="v">{{ d.kpi.to_invoice }}</div><div class="s">{{ money(d.kpi.to_invoice_value) }} net · {{ money(d.kpi.invoiced_today) }} invoiced today</div></a>
		</div>
		<div class="grid" style="grid-template-columns: 2fr 1fr; margin-top:16px">
			<div class="card"><h3><Icon class="hi" name="chart" style="--c:var(--blue)"/>Bookings, last 30 days</h3><div class="body">
				<svg class="chart" viewBox="0 0 700 200" role="img" aria-label="Bookings per day, last 30 days">
					<line x1="0" x2="700" y1="180" y2="180" stroke="#e5e7eb"/>
					<g v-for="(x, i) in d.daily"><title>{{ fmtDate(x.date) }}: {{ x.n }} bookings</title>
						<rect :x="i * 23.3 + 2" :y="180 - x.n / max * 160" width="18" :height="x.n / max * 160" rx="3" fill="#faa71a"/>
						<text v-if="i % 5 === 4" :x="i * 23.3 + 11" y="196" font-size="10" fill="#6b7280" text-anchor="middle">{{ x.date.slice(8) }}/{{ x.date.slice(5, 7) }}</text></g>
					<text x="0" y="12" font-size="10" fill="#6b7280">{{ max }}</text>
				</svg></div></div>
			<div class="card"><h3><Icon class="hi" name="chart" style="--c:var(--blue)"/>By vehicle type, 7 days</h3><div class="body">
				<div class="bar-row" v-for="t in d.by_type"><span>{{ t.vehicle_type }}</span><div class="track"><div class="fill" :style="{ width: (t.n / tmax * 100) + '%', background: 'var(--blue)' }"></div></div><b class="num">{{ t.n }}</b></div>
				<div v-if="!d.by_type.length" class="sub">No bookings this week</div></div></div>
		</div>
		<div class="card" style="margin-top:16px"><h3><Icon class="hi" name="clock" style="--c:var(--amber)"/>Recent bookings<span class="spacer"></span><a href="#/bookings" class="btn sm">All bookings</a></h3>
			<table class="t"><tbody><tr v-for="r in d.recent" class="click" @click="go('bookings/' + r.name)"><td><b>{{ r.name }}</b><div class="sub">{{ fmtDate(r.booking_date) }}</div></td><td>{{ r.customer_name }}<div class="sub">{{ r.job_owner_name }}</div></td><td><Pill :s="r.status"/></td><td class="num">{{ money(r.grand_total) }}</td></tr>
				<tr v-if="!d.recent.length"><td class="empty">No bookings yet</td></tr></tbody></table></div>
	</div>`,
};

/* ---------------- routes + nav for the shell ---------------- */
function route(r) {
	if (r === "bookings/new") return { c: "BookingForm", title: "New transport booking", props: {}, key: "nb" + location.hash.split("?")[1] };
	let m = r.match(/^bookings\/([^/]+)\/edit$/);
	if (m) { const n = decodeURIComponent(m[1]); return { c: "BookingForm", title: "Edit booking " + n, props: { name: n }, key: "eb" + n }; }
	m = r.match(/^bookings\/([^/]+)$/);
	if (m) { const n = decodeURIComponent(m[1]); return { c: "BookingView", title: "Booking " + n, props: { name: n }, key: "vb" + n }; }
	m = r.match(/^assign\/([^/]+)$/);
	if (m) { const n = decodeURIComponent(m[1]); return { c: "Assign", title: "Assign vehicles · " + n, props: { name: n }, key: "as" + location.hash }; }
	if (r === "jobs/invoice") return { c: "InvoiceEditor", title: "Invoice", props: {}, key: "inv" + location.hash };
	const s = { bookings: ["Bookings", "Transport bookings"], map: ["BookOnMap", "Book on map"], jobs: ["Jobs", "Completed jobs"], customers: ["Customers", "Customers"], fleet: ["VehicleStatus", "Vehicle status"] }[r];
	return s ? { c: s[0], title: s[1], props: {}, key: r + location.hash } : null;
}
const NAV = [["bookings/new", "New transport order", "truck"], ["bookings", "All bookings", "orders"], ["map", "Book on map", "routes"], ["jobs", "Completed jobs", "check"],
	["fleet", "Vehicle status", "fleet"], ["customers", "Customers", "people"]];
const active = (p, r) => r === p || (p === "bookings" && (r.startsWith("bookings/") && r !== "bookings/new" || r.startsWith("assign/"))) || (p === "jobs" && r.startsWith("jobs/"));
return { components: { MaterialRequest, BookingForm, Bookings, BookingView, Assign, BookOnMap, Jobs, InvoiceEditor, Customers, VehicleStatus, TransportDash }, route, NAV, active };
};
