/* A3 Logiware front end: Vue 3 (global build shipped with Frappe), hash routing, Frappe JSON API. */
(() => {
const { createApp, reactive, computed, watch, ref, onMounted } = Vue;
const API = "a3_logiware.api.";

async function call(method, args = {}) {
	const r = await fetch("/api/method/" + (method.includes(".") ? method : API + method), {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json", "X-Frappe-CSRF-Token": window.csrf_token },
		body: JSON.stringify(args),
	});
	const j = await r.json().catch(() => ({}));
	if (r.status === 403 && /Login|Guest/.test(JSON.stringify(j))) location.href = "/login?redirect-to=/logiware";
	if (!r.ok) {
		let msg = j.exception || r.statusText;
		try { msg = JSON.parse(j._server_messages).map((m) => JSON.parse(m).message).join(" ") || msg; } catch (e) {}
		throw new Error(msg.replace(/<[^>]+>/g, "").replace(/^[\w.]+Error: /, ""));
	}
	return j.message;
}

const money = (v) => (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v, d = 1) => (Number(v) || 0).toLocaleString("en-US", { maximumFractionDigits: d });
const fmtDate = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "";
const today = () => new Date().toISOString().slice(0, 10);
const desk = (dt, name) => `/app/${dt.toLowerCase().replace(/ /g, "-")}/${encodeURIComponent(name)}`;

const state = reactive({ boot: null, route: "", toast: null, busy: false });
function toast(msg, err = false) {
	state.toast = { msg, err };
	clearTimeout(toast.t);
	toast.t = setTimeout(() => (state.toast = null), err ? 7000 : 3500);
}
async function run(fn) {
	if (state.busy) return;
	state.busy = true;
	try { return await fn(); } catch (e) { toast(e.message, true); } finally { state.busy = false; }
}
// data loads are never blocked by the busy flag; only user actions (run) are
async function load(fn) {
	try { return await fn(); } catch (e) { toast(e.message, true); }
}
const go = (path) => (location.hash = "#/" + path);

const ICONS = {
	list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
	receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h4"/>',
	file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
	layers: '<path d="M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>',
	eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
	note: '<path d="M4 4h16v12l-4 4H4zM16 20v-4h4M8 9h8M8 13h5"/>',
	chart: '<path d="M3 3v18h18M8 17v-6M13 17V7M18 17v-4"/>',
	clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
	user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
	box: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
	pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
	flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
	wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
	dashboard: '<path d="M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z"/>',
	orders: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4"/>',
	plus: '<path d="M12 5v14M5 12h14"/>',
	contracts: '<path d="M8 7V3m8 4V3M7 11h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z"/>',
	fleet: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zm13 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/>',
	reports: '<path d="M3 3v18h18M7 15l4-4 3 3 6-6"/>',
	check: '<path d="M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/>',
	people: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
	routes: '<path d="M9 20l-5.4-2.7A1 1 0 0 1 3 16.4V4.6a1 1 0 0 1 1.4-.9L9 6m0 14 6-3m-6 3V6m6 11 4.6 2.3a1 1 0 0 0 1.4-.9V6.6a1 1 0 0 0-.6-.9L15 3m0 14V3M9 6l6-3"/>',
};
ICONS.truck = ICONS.fleet; ICONS.map = ICONS.routes;
const Icon = { props: ["name"], template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="ico"></svg>`, computed: { ico() { return ICONS[this.name]; } } };
const Pill = { props: ["s"], template: `<span :class="'pill ' + s">{{ s }}</span>` };
// transport screens live in transport.js and share these helpers
// type-ahead dropdown that opens under its field (the browser's datalist popup can open anywhere)
const Combo = {
	inheritAttrs: false,
	props: { modelValue: { default: "" }, options: { type: Array, default: () => [] }, placeholder: String, disabled: Boolean, append: Boolean },
	emits: ["update:modelValue"],
	setup(props, { emit }) {
		const open = ref(false), hi = ref(0), typed = ref(false), inp = ref(null);
		const items = computed(() => props.options.map((o) => (typeof o === "object" ? o : { value: o, label: "" })));
		const term = computed(() => { const v = String(props.modelValue || ""); return props.append ? v.split(",").pop().trim() : v; });
		const shown = computed(() => { const q = typed.value ? term.value.toLowerCase() : ""; return items.value.filter((o) => !q || (o.value + " " + (o.label || "")).toLowerCase().includes(q)).slice(0, 100); });
		const input = (e) => { emit("update:modelValue", e.target.value); typed.value = true; open.value = true; hi.value = 0; };
		function pick(o) {
			let v = o.value;
			if (props.append) { const parts = String(props.modelValue || "").split(",").map((x) => x.trim()); parts[parts.length - 1] = v; v = parts.filter(Boolean).join(", "); }
			emit("update:modelValue", v); open.value = false; typed.value = false;
		}
		function key(e) {
			if (e.key === "ArrowDown") { e.preventDefault(); if (!open.value) { open.value = true; hi.value = 0; } else hi.value = Math.min(hi.value + 1, shown.value.length - 1); }
			else if (e.key === "ArrowUp") { e.preventDefault(); hi.value = Math.max(hi.value - 1, 0); }
			else if (e.key === "Enter" && open.value && shown.value[hi.value]) { e.preventDefault(); pick(shown.value[hi.value]); }
			else if (e.key === "Escape") open.value = false;
		}
		const toggle = () => { if (props.disabled) return; if (open.value) open.value = false; else { typed.value = false; inp.value.focus(); open.value = true; } };
		const blur = () => { open.value = false; typed.value = false; };
		return { open, hi, inp, shown, input, pick, key, toggle, blur };
	},
	template: `<div class="combo" :class="$attrs.class" :style="$attrs.style">
		<input ref="inp" :value="modelValue" @input="input" @keydown="key" @focus="open = true" @blur="blur" :placeholder="placeholder" :disabled="disabled"
			role="combobox" :aria-expanded="open" :aria-label="$attrs['aria-label']" autocomplete="off">
		<button type="button" class="caret" tabindex="-1" @mousedown.prevent="toggle" :disabled="disabled" aria-label="Show options">▾</button>
		<ul v-if="open && shown.length" role="listbox"><li v-for="(o, i) in shown" :key="i" role="option" :aria-selected="o.value === modelValue" :class="{ on: i === hi }"
			@mousedown.prevent="pick(o)" @mouseenter="hi = i">{{ o.value }}<small v-if="o.label && o.label !== o.value">{{ o.label }}</small></li></ul>
	</div>`,
};

const TR = window.lwTransport({ call, money, num, fmtDate, today, desk, state, toast, run, load, go, Pill });

/* ---------------- Dashboard ---------------- */
const Dashboard = {
	components: { Pill, TransportDash: TR.components.TransportDash },
	setup() {
		const d = ref(null);
		onMounted(() => load(async () => (d.value = await call("dashboard"))));
		const chart = computed(() => {
			if (!d.value) return null;
			const s = d.value.series, W = 700, H = 200, pad = 28;
			const max = Math.max(1, ...s.map((x) => Math.max(x.revenue, x.profit)));
			const bw = (W - pad) / s.length;
			return {
				W, H, bars: s.map((x, i) => ({
					x: pad + i * bw, w: bw * 0.36,
					rh: (x.revenue / max) * (H - 30), ph: (Math.max(0, x.profit) / max) * (H - 30),
					label: x.date.slice(8), tip: `${fmtDate(x.date)}: ${x.trips} trips, revenue ${money(x.revenue)}, profit ${money(x.profit)}`,
				})), max,
			};
		});
		const statusMax = computed(() => Math.max(1, ...(d.value?.status || []).map((x) => x.n)));
		const colors = { Draft: "#adb5bd", "To Deliver": "#fdbf48", "In Transit": "#36baec", Delivered: "#12a454", Invoiced: "#7c3aed" };
		return { d, chart, statusMax, colors, money, num, fmtDate, go, cur: () => state.boot?.currency };
	},
	template: `
	<div v-if="d">
		<h2 class="sec">Material supply</h2>
		<div class="grid kpis">
			<div class="card kpi" style="--c:var(--orange)"><Icon class="ki" name="orders" style="--c:var(--orange)"/><div class="l">Orders this month</div><div class="v">{{ d.kpi.orders_month }}</div><div class="s">{{ d.kpi.drafts }} drafts waiting</div></div>
			<div class="card kpi" style="--c:var(--blue)"><Icon class="ki" name="receipt" style="--c:var(--blue)"/><div class="l">Revenue (month)</div><div class="v">{{ money(d.kpi.revenue_month) }}</div><div class="s">{{ cur() }}, before VAT</div></div>
			<div class="card kpi" style="--c:var(--green)"><Icon class="ki" name="chart" style="--c:var(--amber)"/><div class="l">Net profit (month)</div><div class="v" :class="d.kpi.profit_month < 0 ? 'neg' : ''">{{ money(d.kpi.profit_month) }}</div><div class="s">after purchase and trip costs</div></div>
			<div class="card kpi" style="--c:var(--amber)"><Icon class="ki" name="box" style="--c:var(--amber)"/><div class="l">Delivered (month)</div><div class="v">{{ num(d.kpi.mt_month) }} MT</div><div class="s">weighbridge actuals where recorded</div></div>
			<div class="card kpi" style="--c:var(--navy)"><Icon class="ki" name="routes" style="--c:var(--navy)"/><div class="l">Trips today</div><div class="v">{{ d.kpi.trips_today }}</div><div class="s">{{ d.kpi.open_trips }} trips not yet delivered</div></div>
		</div>
		<div class="grid" style="grid-template-columns: 2fr 1fr; margin-top:16px">
			<div class="card"><h3><Icon class="hi" name="chart" style="--c:var(--blue)"/>Last 14 days <span class="spacer"></span>
				<span class="legend"><span><i style="background:var(--blue)"></i>Revenue</span><span><i style="background:var(--orange)"></i>Net profit</span></span></h3>
				<div class="body">
					<svg class="chart" :viewBox="'0 0 ' + chart.W + ' ' + chart.H" role="img" aria-label="Revenue and profit per day">
						<text x="0" y="12" font-size="10" fill="#6b7280">{{ money(chart.max) }}</text>
						<line x1="28" :x2="chart.W" :y1="chart.H - 20" :y2="chart.H - 20" stroke="#e5e7eb"/>
						<g v-for="b in chart.bars">
							<title>{{ b.tip }}</title>
							<rect :x="b.x" :y="chart.H - 20 - b.rh" :width="b.w" :height="b.rh" rx="3" fill="#36baec"/>
							<rect :x="b.x + b.w + 2" :y="chart.H - 20 - b.ph" :width="b.w" :height="b.ph" rx="3" fill="#faa71a"/>
							<text :x="b.x + b.w" :y="chart.H - 5" font-size="10" fill="#6b7280" text-anchor="middle">{{ b.label }}</text>
						</g>
					</svg>
				</div>
			</div>
			<div class="card"><h3><Icon class="hi" name="chart" style="--c:var(--blue)"/>Orders by status</h3><div class="body">
				<div class="bar-row" v-for="s in d.status"><span>{{ s.status }}</span>
					<div class="track"><div class="fill" :style="{ width: (s.n / statusMax * 100) + '%', background: colors[s.status] || '#adb5bd' }"></div></div>
					<b class="num">{{ s.n }}</b></div>
				<div class="sub" style="margin-top:14px" v-for="p in d.provision">{{ p.provision }}: {{ p.n }} orders, profit {{ money(p.profit) }}</div>
			</div></div>
		</div>
		<div class="grid g2" style="margin-top:16px">
			<div class="card"><h3><Icon class="hi" name="clock" style="--c:var(--amber)"/>Recent orders <span class="spacer"></span><a href="#/orders" class="btn sm">All orders</a></h3>
				<table class="t"><tbody>
					<tr v-for="o in d.recent" class="click" @click="go('orders/' + o.name)">
						<td><b>{{ o.name }}</b><div class="sub">{{ fmtDate(o.order_date) }} · {{ o.provision }}</div></td>
						<td>{{ o.pickup_party }}<div class="sub">to {{ o.delivery_party || o.delivery_site }}</div></td>
						<td><Pill :s="o.status"/></td>
						<td class="num" :class="o.net_profit < 0 ? 'neg' : ''">{{ money(o.net_profit) }}</td>
					</tr>
				</tbody></table>
			</div>
			<div class="card"><h3><Icon class="hi" name="user" style="--c:var(--navy)"/>Top customers this month</h3>
				<table class="t"><thead><tr><th>Customer</th><th class="num">Trips</th><th class="num">Revenue</th><th class="num">Profit</th></tr></thead><tbody>
					<tr v-for="c in d.top_customers"><td>{{ c.customer }}</td><td class="num">{{ c.trips }}</td><td class="num">{{ money(c.revenue) }}</td><td class="num">{{ money(c.profit) }}</td></tr>
					<tr v-if="!d.top_customers.length"><td colspan="4" class="empty">No submitted orders this month yet</td></tr>
				</tbody></table>
			</div>
		</div>
		<TransportDash/>
	</div>`,
};

/* ---------------- Orders list ---------------- */
const Orders = {
	components: { Pill },
	setup() {
		const f = reactive({ status: "", provision: "", search: "" });
		const rows = ref([]);
		const reload = () => load(async () => (rows.value = await call("orders", f)));
		let t;
		watch(() => [f.status, f.provision], reload);
		watch(() => f.search, () => { clearTimeout(t); t = setTimeout(reload, 300); });
		onMounted(reload);
		return { f, rows, go, money, num, fmtDate, statuses: ["", "Draft", "To Deliver", "In Transit", "Delivered", "Invoiced", "Cancelled"] };
	},
	template: `
	<div>
		<div class="row" style="margin-bottom:14px">
			<div class="chips" role="group" aria-label="Status filter">
				<button v-for="s in statuses" class="chip" :class="{ on: f.status === s }" @click="f.status = s">{{ s || 'All' }}</button>
			</div>
			<span class="spacer"></span>
			<select v-model="f.provision" style="width:170px" aria-label="Provision"><option value="">All provisions</option><option>Drop & Ship</option><option>Predefined Route</option><option>Project Booking</option></select>
			<input v-model="f.search" placeholder="Search order, party, plate, ref #" style="width:250px" aria-label="Search">
			<a class="btn pri" href="#/orders/new">+ New order</a>
		</div>
		<div class="card">
			<table class="t">
				<thead><tr><th>Order</th><th>Pickup</th><th>Delivery</th><th>Item</th><th class="num">Qty</th><th>Vehicle / driver</th><th>Status</th><th class="num">Sale</th><th class="num">Net profit</th></tr></thead>
				<tbody>
					<tr v-for="o in rows" class="click" @click="go('orders/' + o.name)">
						<td><b>{{ o.name }}</b><div class="sub">{{ fmtDate(o.order_date) }} · {{ o.provision }}</div></td>
						<td>{{ o.pickup_party }}<div class="sub">{{ o.pickup_site }}</div></td>
						<td>{{ o.delivery_party || 'Dumpyard' }}<div class="sub">{{ o.delivery_site }}</div></td>
						<td>{{ o.delivery_item }}</td>
						<td class="num">{{ num(o.actual_delivery_qty || o.delivery_qty, 2) }}<div class="sub">{{ o.actual_delivery_qty ? 'actual' : 'planned' }}</div></td>
						<td>{{ o.vehicle }}<div class="sub">{{ o.driver_name }}</div></td>
						<td><Pill :s="o.status"/></td>
						<td class="num">{{ money(o.sale_amount) }}</td>
						<td class="num" :class="o.net_profit < 0 ? 'neg' : ''"><b>{{ money(o.net_profit) }}</b></td>
					</tr>
					<tr v-if="!rows.length"><td colspan="9" class="empty">No orders match</td></tr>
				</tbody>
			</table>
		</div>
	</div>`,
};

/* ---------------- Order screen (new / draft) ---------------- */
const BLANK = () => ({
	provision: "Drop & Ship", supply_route: "", rate_contract: "", order_date: today(), department: "Material Supply",
	start_yard: state.boot.settings.default_start_yard || "", return_yard: "",
	pickup_party_type: "Supplier", pickup_party: "", pickup_site: "", pickup_item: "", pickup_qty: 1, pickup_ref: "",
	delivery_party_type: "Customer", delivery_party: "", delivery_site: "", delivery_item: "", delivery_qty: "", delivery_ref: "",
	vehicle: "", driver: "", sale_rate: 0, buy_rate: 0, distance_km: 0,
});

const OrderForm = {
	props: ["name"],
	setup(props) {
		const b = state.boot;
		const doc = reactive(BLANK());
		const calc = reactive({});
		const loaded = ref(false);
		const yards = computed(() => b.sites.filter((s) => s.is_company_yard));
		const parties = (type) => type === "Supplier" ? b.suppliers : type === "Customer" ? b.customers : [b.company];
		const sitesFor = (type, party) => {
			if (type === "Company") return yards.value;
			if (type === "Dumpyard") return b.sites.filter((s) => s.is_dumpyard);
			const own = b.sites.filter((s) => s.party_type === type && s.party === party);
			return own.length ? own : b.sites.filter((s) => !s.is_company_yard && !s.is_dumpyard);
		};
		// the start point is one Location; the type and customer only narrow the list
		const start = reactive({ type: "Company", customer: "" });
		const syncStart = () => {
			const s = b.sites.find((x) => x.name === doc.start_yard);
			if (s) Object.assign(start, { type: s.is_company_yard ? "Company" : s.is_dumpyard ? "Dumpyard" : "Customer", customer: s.party_type === "Customer" ? s.party || "" : "" });
		};
		const startSites = computed(() => {
			if (start.type !== "Customer") return sitesFor(start.type);
			const open = b.sites.filter((s) => !s.is_company_yard && !s.is_dumpyard && s.party_type !== "Supplier");
			const own = open.filter((s) => start.customer && s.party_type === "Customer" && s.party === start.customer);
			return own.length ? own : open;
		});
		const pickStart = (type, customer = "") => {
			Object.assign(start, { type, customer });
			const own = customer && startSites.value.every((s) => s.party === customer) ? startSites.value : [];
			doc.start_yard = type === "Company" ? b.settings.default_start_yard || "" : own.length === 1 ? own[0].name : "";
		};
		const startFrom = (site) => { doc.start_yard = site; syncStart(); };
		const uom = (item) => (b.items.find((i) => i.name === item) || {}).stock_uom || "";
		const driverName = computed(() => (b.drivers.find((x) => x.name === doc.driver) || {}).employee_name || "");
		const vehicleDrivers = computed(() => {
			const pref = b.drivers.filter((x) => x.default_vehicle === doc.vehicle);
			return pref.length ? pref.concat(b.drivers.filter((x) => x.default_vehicle !== doc.vehicle)) : b.drivers;
		});
		const nextDocs = computed(() => {
			const out = [];
			const sales = doc.delivery_party_type === "Customer" || doc.pickup_party_type === "Customer";
			if (doc.provision === "Project Booking") out.push("Loads billed on the contract at period end");
			else if (sales) out.push("Sales Order to " + (doc.delivery_party_type === "Customer" ? doc.delivery_party || "customer" : doc.pickup_party || "customer"));
			if (doc.pickup_party_type === "Supplier") out.push("Purchase Order to " + (doc.pickup_party || "supplier"));
			return out;
		});

		// the server is the one place rates, distance and profit are worked out
		let t, seq = 0, pending = new Set(); // fields to refill, gathered while several changes wait for one call
		const refresh = (fields = []) => {
			fields.forEach((f) => pending.add(f));
			clearTimeout(t);
			t = setTimeout(async () => {
				const mine = ++seq, clear = [...pending];
				pending.clear();
				const body = Object.assign({ doctype: "Material Supply Order", company: b.company }, doc);
				clear.forEach((k) => (body[k] = k.endsWith("rate") || k === "distance_km" ? 0 : ""));
				try {
					const r = await call("preview", { doc: body });
					if (mine !== seq) return;
					clear.forEach((k) => (doc[k] = r[k] ?? doc[k]));
					if (!doc.driver && r.driver) doc.driver = r.driver;
					Object.assign(calc, r);
				} catch (e) { /* incomplete form: keep the last figures */ }
			}, 250);
		};
		const ROUTE_FIELDS = ["pickup_party", "pickup_site", "delivery_party", "delivery_site", "pickup_item", "delivery_item", "sale_rate", "buy_rate", "distance_km"];

		onMounted(async () => {
			if (props.name) {
				const d = await load(() => call("order", { name: props.name }));
				if (d) Object.keys(BLANK()).concat(["name", "driver"]).forEach((k) => (doc[k] = d[k] ?? doc[k]));
			}
			const qr = state.query && state.query.get("route");
			if (qr && !props.name) { doc.provision = "Predefined Route"; doc.supply_route = qr; }
			syncStart();
			loaded.value = true;
			refresh(qr ? ROUTE_FIELDS : []);
			watch(() => doc.provision, () => { doc.supply_route = ""; doc.rate_contract = ""; });
			watch(() => doc.supply_route, (v) => v && refresh(ROUTE_FIELDS));
			watch(() => doc.rate_contract, (v) => v && refresh(ROUTE_FIELDS));
			watch(() => doc.pickup_party_type, () => { doc.pickup_party = doc.pickup_party_type === "Company" ? b.company : ""; doc.pickup_site = ""; });
			watch(() => doc.delivery_party_type, () => { doc.delivery_party = ""; doc.delivery_site = ""; });
			watch(() => doc.pickup_party, () => { const s = sitesFor(doc.pickup_party_type, doc.pickup_party); if (s.length === 1) doc.pickup_site = s[0].name; refresh(["buy_rate"]); });
			watch(() => doc.delivery_party, () => { const s = sitesFor("Customer", doc.delivery_party); if (s.length === 1) doc.delivery_site = s[0].name; refresh(["sale_rate"]); });
			watch(() => doc.pickup_item, () => refresh(["buy_rate"]));
			watch(() => doc.delivery_item, () => refresh(["sale_rate"]));
			watch(() => [doc.start_yard, doc.pickup_site, doc.delivery_site, doc.return_yard], () => refresh(["distance_km"]));
			watch(() => doc.vehicle, (v) => { const veh = b.vehicles.find((x) => x.name === v); if (veh) doc.driver = veh.employee || ""; refresh(); });
			watch(() => doc.order_date, () => refresh());
			watch(() => [doc.pickup_qty, doc.delivery_qty, doc.sale_rate, doc.buy_rate, doc.distance_km], () => refresh());
		});

		const save = (submit) => run(async () => {
			const d = await call("save_order", { doc: Object.assign({ company: b.company }, doc), submit: submit ? 1 : 0 });
			toast(submit ? `${d.name} submitted${d.sales_order ? ", " + d.sales_order : ""}${d.purchase_order ? ", " + d.purchase_order : ""} created` : `${d.name} saved as draft`);
			go("orders/" + d.name);
		});
		const contract = computed(() => b.contracts.find((c) => c.name === doc.rate_contract));
		return { b, doc, calc, loaded, yards, parties, sitesFor, uom, driverName, vehicleDrivers, nextDocs, save, money, state, contract, start, startSites, pickStart, startFrom };
	},
	template: `
	<div v-if="loaded" class="order-wrap">
		<div class="grid">
			<div class="card"><div class="body">
				<div class="row">
					<div class="seg" role="group" aria-label="Booking provision">
						<button v-for="p in ['Drop & Ship', 'Predefined Route', 'Project Booking']" :class="{ on: doc.provision === p }" @click="doc.provision = p">{{ p }}</button>
					</div>
					<span class="spacer"></span>
					<label class="f" style="width:160px"><span>Order date</span><input type="date" v-model="doc.order_date"></label>
				</div>
				<div class="fields" style="margin-top:12px" v-if="doc.provision !== 'Drop & Ship'">
					<label class="f" v-if="doc.provision === 'Predefined Route'" style="grid-column: span 2"><span>Predefined route</span>
						<select v-model="doc.supply_route"><option value="">Select a route…</option>
							<option v-for="r in b.routes" :value="r.name">{{ r.route_name }} · {{ r.distance_km }} km · {{ money(r.sale_rate) }}</option></select></label>
					<label class="f" v-if="doc.provision === 'Project Booking'" style="grid-column: span 2"><span>Project contract</span>
						<select v-model="doc.rate_contract"><option value="">Select an active contract…</option>
							<option v-for="c in b.contracts" :value="c.name">{{ c.name }} · {{ c.customer }} · {{ c.billing_basis }} @ {{ money(c.rate) }}</option></select></label>
				</div>
				<div class="sub" v-if="contract" style="margin-top:8px">Runs {{ contract.from_date }} to {{ contract.to_date }}. Loads are billed together at period end, so no Sales Order is raised per load.</div>
			</div></div>

			<div class="card blk" style="--c:var(--navy)"><h3><Icon class="hi" name="pin" style="--c:var(--orange)"/><span class="tag">Start</span> Start point <span class="sub">used for mileage only</span><span class="spacer"></span>
				<div class="seg" role="group" aria-label="Start from"><button v-for="t in ['Customer','Company','Dumpyard']" :class="{ on: start.type === t }" @click="pickStart(t)">{{ t }}</button></div></h3><div class="body fields">
				<label class="f" v-if="start.type === 'Customer'"><span>Customer</span><select :value="start.customer" @change="pickStart('Customer', $event.target.value)"><option value="">Any customer</option><option v-for="p in b.customers" :value="p">{{ p }}</option></select></label>
				<label class="f"><span>{{ { Company: 'Company yard', Customer: 'Site', Dumpyard: 'Dumpyard' }[start.type] }}</span><select v-model="doc.start_yard"><option value="">Select…</option><option v-for="s in startSites" :value="s.name">{{ s.name }}</option></select></label>
				<div class="sub" v-if="calc.last_drop && calc.last_drop.delivery_site !== doc.start_yard" style="grid-column:1/-1">This vehicle's last drop that day: <b>{{ calc.last_drop.delivery_site }}</b> ({{ calc.last_drop.name }}) <button class="btn sm" @click="startFrom(calc.last_drop.delivery_site)">Start from here</button></div>
			</div></div>

			<div class="card blk" style="--c:var(--orange)"><h3><Icon class="hi" name="pin" style="--c:var(--orange)"/><span class="tag">Pickup</span> Pickup point <span class="spacer"></span>
				<div class="seg" role="group" aria-label="Pickup from"><button v-for="t in ['Supplier','Customer','Company']" :class="{ on: doc.pickup_party_type === t }" @click="doc.pickup_party_type = t">{{ t }}</button></div></h3>
				<div class="body fields">
					<label class="f"><span>{{ doc.pickup_party_type }}</span><select v-model="doc.pickup_party"><option value="">Select…</option><option v-for="p in parties(doc.pickup_party_type)" :value="p">{{ p }}</option></select></label>
					<label class="f"><span>Site</span><select v-model="doc.pickup_site"><option value="">Select…</option><option v-for="s in sitesFor(doc.pickup_party_type, doc.pickup_party)" :value="s.name">{{ s.name }}</option></select></label>
					<label class="f"><span>Item</span><select v-model="doc.pickup_item"><option value="">Select…</option><option v-for="i in b.items" :value="i.name">{{ i.name }}</option></select></label>
					<label class="f"><span>Qty {{ uom(doc.pickup_item) ? '(' + uom(doc.pickup_item) + ')' : '' }}</span><input type="number" min="0" step="any" v-model.number="doc.pickup_qty"></label>
					<label class="f"><span>Ref # (supplier ticket)</span><input v-model="doc.pickup_ref"></label>
					<label class="f" v-if="doc.pickup_party_type === 'Supplier'"><span>Buying rate</span><input type="number" step="any" v-model.number="doc.buy_rate"></label>
				</div></div>

			<div class="card blk" style="--c:var(--blue)"><h3><Icon class="hi" name="flag" style="--c:var(--blue)"/><span class="tag">Delivery</span> Delivery point <span class="spacer"></span>
				<div class="seg" role="group" aria-label="Deliver to"><button v-for="t in ['Customer','Dumpyard']" :class="{ on: doc.delivery_party_type === t }" @click="doc.delivery_party_type = t">{{ t }}</button></div></h3>
				<div class="body fields">
					<label class="f" v-if="doc.delivery_party_type === 'Customer'"><span>Customer</span><select v-model="doc.delivery_party"><option value="">Select…</option><option v-for="p in b.customers" :value="p">{{ p }}</option></select></label>
					<label class="f"><span>Site</span><select v-model="doc.delivery_site"><option value="">Select…</option><option v-for="s in sitesFor(doc.delivery_party_type, doc.delivery_party)" :value="s.name">{{ s.name }}</option></select></label>
					<label class="f"><span>Item</span><select v-model="doc.delivery_item"><option value="">Select…</option><option v-for="i in b.items" :value="i.name">{{ i.name }}</option></select></label>
					<label class="f"><span>Planned qty {{ uom(doc.delivery_item) ? '(' + uom(doc.delivery_item) + ')' : '' }}</span><input type="number" min="0" step="any" v-model.number="doc.delivery_qty"></label>
					<label class="f"><span>Ref # (weighbridge / customer)</span><input v-model="doc.delivery_ref"></label>
					<label class="f"><span>Selling rate</span><input type="number" step="any" v-model.number="doc.sale_rate" :readonly="doc.provision === 'Project Booking'"></label>
				</div></div>

			<div class="card blk" style="--c:var(--amber)"><h3><Icon class="hi" name="truck" style="--c:var(--navy)"/><span class="tag" style="color:var(--navy)">Vehicle</span> Vehicle, driver and return</h3><div class="body fields">
				<label class="f"><span>Vehicle (plate)</span><Combo :options="b.vehicles.map((v) => ({ value: v.name, label: v.plate_full }))" v-model="doc.vehicle" placeholder="Type a plate"/></label>
				
				<label class="f"><span>Driver</span><select v-model="doc.driver"><option value="">Select…</option><option v-for="d in vehicleDrivers" :value="d.name">{{ d.employee_name }}{{ d.default_vehicle === doc.vehicle && doc.vehicle ? ' ★' : '' }}</option></select></label>
				<label class="f"><span>Return point</span><select v-model="doc.return_yard"><option value="">No return</option><option v-for="s in yards" :value="s.name">{{ s.name }}</option></select></label>
				<label class="f"><span>Distance (km)</span><input type="number" step="any" v-model.number="doc.distance_km"></label>
			</div></div>
		</div>

		<div class="card cost"><h3><Icon class="hi" name="receipt" style="--c:var(--orange)"/>Costing and profit</h3><div class="body">
			<div class="line"><span>Sale<span class="sub">{{ calc.actual_delivery_qty || doc.delivery_qty || 0 }} × {{ money(doc.sale_rate) }}</span></span><b>{{ money(calc.sale_amount) }}</b></div>
			<div class="line"><span>Purchase<span class="sub">{{ doc.pickup_qty }} × {{ money(doc.buy_rate) }}</span></span><span>− {{ money(calc.purchase_amount) }}</span></div>
			<div class="line"><span>Mileage<span class="sub">{{ doc.distance_km }} km × {{ b.settings.cost_per_km }}</span></span><span>− {{ money(calc.mileage_cost) }}</span></div>
			<div class="line"><span>Driver<span class="sub">1 trip</span></span><span>− {{ money(calc.driver_cost) }}</span></div>
			<div class="line"><span>Vehicle depreciation<span class="sub">per trip</span></span><span>− {{ money(calc.depreciation_cost) }}</span></div>
			<div class="total"><span>Net profit</span><span :class="calc.net_profit < 0 ? 'neg' : 'pos'">{{ money(calc.net_profit) }}</span></div>
			<div class="sub">{{ b.currency }}, before VAT</div>
			<div class="docs-note"><b>On submit:</b><div v-for="n in nextDocs">• {{ n }}</div><div>• Trip assigned to {{ driverName || 'the driver' }}</div></div>
			<div class="row" style="margin-top:14px">
				<button class="btn" :disabled="state.busy" @click="save(false)">Save draft</button>
				<button class="btn pri" :disabled="state.busy" @click="save(true)">Submit order</button>
			</div>
		</div></div>
	</div>`,
};

/* ---------------- Order detail (submitted) ---------------- */
const OrderView = {
	props: ["name"],
	components: { Pill, OrderForm },
	setup(props) {
		const o = ref(null);
		const dlg = reactive({ open: false, qty: 0, ref: "" });
		onMounted(() => load(async () => (o.value = await call("order", { name: props.name }))));
		const act = (action, args) => run(async () => {
			o.value = await call("order_action", { name: props.name, action, args });
			toast(action === "make_invoices" ? "Invoices created" : action === "cancel" ? "Order cancelled" : "Updated");
		});
		const cancelOrder = () => confirm("Cancel this order and its Sales / Purchase Orders?") && act("cancel");
		const del = () => confirm("Delete this draft?") && run(async () => { await call("order_action", { name: props.name, action: "delete" }); go("orders"); });
		const steps = ["Assigned", "Acknowledged", "In Transit", "Delivered"];
		const stepIdx = computed(() => steps.indexOf(o.value?.trip_status));
		const next = computed(() => ({ Assigned: "Acknowledged", Acknowledged: "In Transit" })[o.value?.trip_status]);
		const openDelivery = () => Object.assign(dlg, { open: true, qty: o.value.delivery_qty, ref: o.value.delivery_ref || "" });
		const deliver = async () => { await act("record_delivery", { actual_qty: dlg.qty, delivery_ref: dlg.ref }); dlg.open = false; };
		const docs = computed(() => o.value ? [
			["Sales Order", o.value.sales_order], ["Purchase Order", o.value.purchase_order],
			["Sales Invoice", o.value.sales_invoice], ["Purchase Invoice", o.value.purchase_invoice],
		].filter((x) => x[1]) : []);
		return { o, act, del, cancelOrder, steps, stepIdx, next, dlg, openDelivery, deliver, docs, money, num, fmtDate, desk, state, mgr: () => state.boot.user.is_manager };
	},
	template: `
	<div v-if="o">
		<OrderForm v-if="o.docstatus === 0" :name="o.name" :key="o.name"/>
		<template v-else>
		<div class="row" style="margin-bottom:14px">
			<h2 style="margin:0">{{ o.name }}</h2><Pill :s="o.status"/>
			<span class="sub">{{ fmtDate(o.order_date) }} · {{ o.provision }}<span v-if="o.supply_route"> · route {{ o.supply_route }}</span><span v-if="o.rate_contract"> · contract {{ o.rate_contract }}</span></span>
			<span class="spacer"></span>
			<template v-if="o.docstatus === 1">
				<button v-if="next" class="btn" :disabled="state.busy" @click="act('set_trip_status', { trip_status: next })">Mark {{ next }}</button>
				<button v-if="o.trip_status !== 'Delivered' || !o.sales_invoice" class="btn blue" :disabled="state.busy || !!o.sales_invoice" @click="openDelivery">Record delivery</button>
				<button v-if="state.boot.user.can_invoice && ((o.sales_order && !o.sales_invoice) || (o.purchase_order && !o.purchase_invoice))" class="btn pri" :disabled="state.busy" @click="act('make_invoices')">Make invoices</button>
				<button v-if="mgr() && !o.sales_invoice && !o.purchase_invoice" class="btn danger" :disabled="state.busy" @click="cancelOrder">Cancel</button>
			</template>
			<a class="btn sm" :href="desk('Material Supply Order', o.name)">Open in desk</a>
		</div>
		<div class="order-wrap">
			<div class="grid">
				<div class="card"><h3><Icon class="hi" name="routes" style="--c:var(--blue)"/>Trip</h3><div class="body">
					<div class="steps"><div v-for="(s, i) in steps" class="st" :class="{ done: i <= stepIdx }">{{ s }}</div></div>
					<div class="route-line" style="margin-top:22px">
						<div class="stop" style="--c:var(--navy)"><div class="dot"></div><b>{{ o.start_yard }}</b><span class="sub">Start</span></div><div class="bar"></div>
						<div class="stop" style="--c:var(--orange)"><div class="dot"></div><b>{{ o.pickup_site }}</b><span class="sub">{{ o.pickup_party }}</span></div><div class="bar"></div>
						<div class="stop" style="--c:var(--blue)"><div class="dot"></div><b>{{ o.delivery_site }}</b><span class="sub">{{ o.delivery_party || 'Dumpyard' }}</span></div><template v-if="o.return_yard"><div class="bar"></div>
						<div class="stop" style="--c:var(--amber)"><div class="dot"></div><b>{{ o.return_yard }}</b><span class="sub">Return</span></div></template>
					</div>
				</div></div>
				<div class="grid g2">
					<div class="card blk" style="--c:var(--orange)"><h3><Icon class="hi" name="pin" style="--c:var(--orange)"/><span class="tag">Pickup</span> {{ o.pickup_party_type }}</h3><div class="body">
						<div><b>{{ o.pickup_item }}</b> · {{ num(o.pickup_qty, 2) }} {{ o.pickup_uom }}</div>
						<div class="sub">Ref # {{ o.pickup_ref || '—' }} · buy {{ money(o.buy_rate) }}</div></div></div>
					<div class="card blk" style="--c:var(--blue)"><h3><Icon class="hi" name="flag" style="--c:var(--blue)"/><span class="tag">Delivery</span> {{ o.delivery_party_type }}</h3><div class="body">
						<div><b>{{ o.delivery_item }}</b> · planned {{ num(o.delivery_qty, 2) }} {{ o.delivery_uom }}</div>
						<div v-if="o.actual_delivery_qty" class="pos"><b>Delivered {{ num(o.actual_delivery_qty, 2) }} {{ o.delivery_uom }}</b></div>
						<div class="sub">Ref # {{ o.delivery_ref || '—' }} · sell {{ money(o.sale_rate) }}</div></div></div>
				</div>
				<div class="card"><h3><Icon class="hi" name="file" style="--c:var(--blue)"/>Vehicle and documents</h3><div class="body fields">
					<div><div class="sub">Vehicle</div><b>{{ o.vehicle }}</b></div>
					<div><div class="sub">Driver</div><b>{{ o.driver_name }}</b></div>
					<div><div class="sub">Distance</div><b>{{ num(o.distance_km) }} km</b></div>
					<div v-for="d in docs"><div class="sub">{{ d[0] }}</div><a :href="desk(d[0], d[1])" target="_blank" rel="noopener"><b>{{ d[1] }}</b></a></div>
				</div></div>
			</div>
			<div class="card cost"><h3><Icon class="hi" name="receipt" style="--c:var(--orange)"/>Costing and profit</h3><div class="body">
				<div class="line"><span>Sale</span><b>{{ money(o.sale_amount) }}</b></div>
				<div class="line"><span>Purchase</span><span>− {{ money(o.purchase_amount) }}</span></div>
				<div class="line"><span>Mileage</span><span>− {{ money(o.mileage_cost) }}</span></div>
				<div class="line"><span>Driver</span><span>− {{ money(o.driver_cost) }}</span></div>
				<div class="line"><span>Vehicle depreciation</span><span>− {{ money(o.depreciation_cost) }}</span></div>
				<div class="total"><span>Net profit</span><span :class="o.net_profit < 0 ? 'neg' : 'pos'">{{ money(o.net_profit) }}</span></div>
			</div></div>
		</div>
		</template>
		<div v-if="o.docstatus === 0" class="row" style="margin-top:10px"><button class="btn danger sm" @click="del">Delete draft</button></div>
		<div class="modal-bg" v-if="dlg.open" @click.self="dlg.open = false">
			<div class="card modal" role="dialog" aria-modal="true" aria-label="Record delivery"><h3><Icon class="hi" name="check" style="--c:var(--blue)"/>Record delivery</h3><div class="body grid">
				<label class="f"><span>Actual delivered qty ({{ o.delivery_uom }})</span><input type="number" step="any" v-model.number="dlg.qty" autofocus></label>
				<label class="f"><span>Weighbridge / ref #</span><input v-model="dlg.ref"></label>
				<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.open = false">Close</button><button class="btn blue" :disabled="state.busy || !(dlg.qty > 0)" @click="deliver">Save delivery</button></div>
			</div></div>
		</div>
	</div>`,
};

/* ---------------- Contracts ---------------- */
const Contracts = {
	components: { Pill },
	setup() {
		const rows = ref([]);
		const reload = () => load(async () => (rows.value = await call("contracts")));
		onMounted(reload);
		const bill = (c) => {
			const now = new Date(), y = now.getFullYear(), m = now.getMonth();
			const start = prompt("Bill from (YYYY-MM-DD)", new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10));
			if (!start) return;
			const end = prompt("Bill to (YYYY-MM-DD)", new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10));
			if (!end) return;
			run(async () => { const si = await call("bill_contract_period", { name: c.name, period_start: start, period_end: end }); toast(si ? "Invoice " + si + " raised" : "No delivered loads in that period"); }).then(reload);
		};
		// new contract: the sites, material and rate every load under it uses
		const iso = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
		const dlg = reactive({ open: false, c: {} });
		const openNew = () => {
			const n = new Date();
			dlg.c = { customer: "", job_no: "", from_date: iso(new Date(n.getFullYear(), n.getMonth(), 1)), to_date: iso(new Date(n.getFullYear(), n.getMonth() + 1, 0)), billing_basis: "Per Trip", rate: 0,
				pickup_site: "", supplier: "", pickup_item: "", buy_rate: 0, delivery_site: "", delivery_item: "", distance_km: 0 };
			dlg.open = true;
		};
		const saveNew = () => run(async () => {
			const c = dlg.c;
			if (!state.boot.customers.includes(c.customer)) return toast("Pick a customer from the list", true);
			if (!c.pickup_site || !c.delivery_site || !c.delivery_item || !(c.rate > 0)) return toast("Customer, pickup, delivery, material and a rate above 0 are required", true);
			if (c.pickup_site === c.delivery_site) return toast("Pickup and delivery are the same place", true);
			if (c.to_date < c.from_date) return toast("To date is before From date", true);
			const name = await call("save_contract", { doc: c });
			dlg.open = false;
			toast(`Contract ${name} created`);
			state.boot.contracts = (await call("boot")).contracts;
			await reload();
		});
		return { rows, bill, dlg, openNew, saveNew, b: state.boot, state, money, num, fmtDate, desk, mgr: () => state.boot.user.is_manager };
	},
	template: `
	<div class="grid">
		<div class="row"><span class="sub">Contracts fix the customer, sites, material and rate. Material loads: Orders → + New order (Project booking). Transport loads: New transport order → Project booking.</span><span class="spacer"></span>
			<button v-if="mgr()" class="btn pri" @click="openNew">+ New contract</button></div>
		<div class="card" v-for="c in rows"><h3><Icon class="hi" name="contracts" style="--c:var(--amber)"/>{{ c.name }} · {{ c.customer }} <Pill :s="c.status"/><span class="spacer"></span>
			<span class="sub">{{ c.billing_basis }} @ {{ money(c.rate) }}</span>
			<a v-if="c.status === 'Active'" class="btn sm" :href="'#/bookings/new?contract=' + encodeURIComponent(c.name)">Book transport</a>
			<button v-if="mgr() && c.status === 'Active'" class="btn sm pri" @click="bill(c)">Bill a period</button>
			<a class="btn sm" :href="desk('Supply Contract', c.name)">Desk</a></h3>
			<div class="body">
				<div class="fields">
					<div><div class="sub">Period</div><b>{{ fmtDate(c.from_date) }} – {{ fmtDate(c.to_date) }}</b></div>
					<div><div class="sub">Route</div><b>{{ c.pickup_site }} → {{ c.delivery_site }}</b></div>
					<div><div class="sub">Item / supplier</div><b>{{ c.delivery_item }}</b><div class="sub">{{ c.supplier || 'own stock' }}</div></div>
					<div><div class="sub">Loads logged</div><b>{{ c.loads + c.bookings }}</b><div class="sub">{{ c.loads }} material order(s) · {{ c.bookings }} transport booking(s)</div></div>
				</div>
				<table class="t" style="margin-top:12px" v-if="c.periods.length"><thead><tr><th>Billed period</th><th class="num">Trips</th><th class="num">Qty</th><th class="num">Amount</th><th>Invoice</th></tr></thead><tbody>
					<tr v-for="p in c.periods"><td>{{ fmtDate(p.period_start) }} – {{ fmtDate(p.period_end) }}</td><td class="num">{{ p.trips }}</td><td class="num">{{ num(p.qty, 2) }}</td><td class="num">{{ money(p.amount) }}</td>
					<td><a v-if="p.sales_invoice" :href="desk('Sales Invoice', p.sales_invoice)">{{ p.sales_invoice }}</a></td></tr></tbody></table>
				<div v-else class="sub" style="margin-top:10px">Not billed yet. Finished months are billed automatically each night.</div>
			</div></div>
		<div v-if="!rows.length" class="card empty">No project contracts</div>
		<div class="modal-bg" v-if="dlg.open" @click.self="dlg.open = false"><div class="card modal wide" role="dialog" aria-modal="true" aria-label="New project contract"><h3><Icon class="hi" name="contracts" style="--c:var(--amber)"/>New project contract</h3><div class="body grid">
			<div class="fields">
				<label class="f" style="grid-column: span 2"><span>Customer *</span><Combo :options="b.customers" v-model="dlg.c.customer" placeholder="Type to search"/></label>
				<label class="f"><span>Job / PO no.</span><input v-model="dlg.c.job_no"></label>
				<label class="f"><span>From *</span><input type="date" v-model="dlg.c.from_date"></label>
				<label class="f"><span>To *</span><input type="date" v-model="dlg.c.to_date" :min="dlg.c.from_date"></label>
				<label class="f"><span>Billing basis *</span><select v-model="dlg.c.billing_basis"><option>Per Trip</option><option>Per MT</option></select></label>
				<label class="f"><span>Rate ({{ b.currency }}) *</span><input type="number" min="0" step="any" v-model.number="dlg.c.rate"><small class="sub">{{ dlg.c.billing_basis === 'Per Trip' ? 'per trip' : 'per metric ton' }}</small></label>
			</div>
			<div class="fields">
				<label class="f"><span>Pickup site *</span><select v-model="dlg.c.pickup_site"><option value="">Select…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
				<label class="f"><span>Supplier</span><select v-model="dlg.c.supplier"><option value="">Own stock</option><option v-for="x in b.suppliers" :value="x">{{ x }}</option></select></label>
				<label class="f"><span>Pickup item</span><select v-model="dlg.c.pickup_item"><option value="">—</option><option v-for="x in b.items" :value="x.name">{{ x.name }}</option></select></label>
				<label class="f"><span>Buy rate</span><input type="number" min="0" step="any" v-model.number="dlg.c.buy_rate"></label>
			</div>
			<div class="fields">
				<label class="f"><span>Delivery site *</span><select v-model="dlg.c.delivery_site"><option value="">Select…</option><option v-for="s in b.sites" :value="s.name">{{ s.name }}</option></select></label>
				<label class="f"><span>Material billed *</span><select v-model="dlg.c.delivery_item"><option value="">Select…</option><option v-for="x in b.items" :value="x.name">{{ x.name }}</option></select></label>
				<label class="f"><span>Distance (km)</span><input type="number" min="0" step="any" v-model.number="dlg.c.distance_km"></label>
			</div>
			<div class="row"><span class="spacer"></span><button class="btn" @click="dlg.open = false">Close</button><button class="btn pri" :disabled="state.busy" @click="saveNew">Create contract</button></div>
		</div></div></div>
	</div>`,
};

/* ---------------- Routes ---------------- */
const Routes = {
	setup() { return { b: state.boot, money, desk, mgr: () => state.boot.user.is_manager }; },
	template: `
	<div class="card"><h3><Icon class="hi" name="routes" style="--c:var(--blue)"/>Predefined routes <span class="spacer"></span><a v-if="mgr()" class="btn sm pri" href="/app/supply-route/new">+ New route</a></h3>
		<table class="t"><thead><tr><th>Route</th><th>Customer</th><th>Pickup → delivery</th><th>Items</th><th class="num">KM</th><th class="num">Buy</th><th class="num">Sell</th><th></th></tr></thead><tbody>
			<tr v-for="r in b.routes"><td><b>{{ r.route_name }}</b><div class="sub">{{ r.name }}</div></td><td>{{ r.customer }}</td>
			<td>{{ r.pickup_site }} → {{ r.delivery_site }}<div class="sub">{{ r.supplier }}</div></td><td>{{ r.pickup_item }}<div class="sub">{{ r.delivery_item }}</div></td>
			<td class="num">{{ r.distance_km }}</td><td class="num">{{ money(r.buy_rate) }}</td><td class="num">{{ money(r.sale_rate) }}</td>
			<td><a class="btn sm" :href="'#/orders/new?route=' + r.name">Book</a></td></tr>
		</tbody></table></div>`,
};

/* ---------------- Reports ---------------- */
const Reports = {
	setup() {
		const d = new Date(); d.setDate(d.getDate() - 30);
		const f = reactive({ from_date: d.toISOString().slice(0, 10), to_date: today(), customer: "", supplier: "", provision: "", vehicle: "" });
		const rows = ref([]);
		const reload = () => load(async () => (rows.value = (await call("profit_report", { filters: f })).data));
		watch(f, reload);
		onMounted(reload);
		const keys = ["sale_amount", "purchase_amount", "mileage_cost", "driver_cost", "depreciation_cost", "net_profit"];
		const tot = computed(() => Object.fromEntries(keys.map((k) => [k, rows.value.reduce((s, r) => s + (r[k] || 0), 0)])));
		const csv = () => {
			const cols = ["name", "order_date", "provision", "status", "pickup_party", "delivery", "delivery_item", "qty", "vehicle", "driver_name", "distance_km", ...keys];
			const body = [cols.join(",")].concat(rows.value.map((r) => cols.map((c) => JSON.stringify(r[c] ?? "")).join(","))).join("\n");
			const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = "material-supply-profit.csv"; a.click();
		};
		return { f, rows, tot, b: state.boot, money, num, fmtDate, go, csv };
	},
	template: `
	<div>
		<div class="card" style="margin-bottom:14px"><div class="body fields">
			<label class="f"><span>From</span><input type="date" v-model="f.from_date"></label>
			<label class="f"><span>To</span><input type="date" v-model="f.to_date"></label>
			<label class="f"><span>Customer</span><select v-model="f.customer"><option value="">All</option><option v-for="c in b.customers">{{ c }}</option></select></label>
			<label class="f"><span>Supplier</span><select v-model="f.supplier"><option value="">All</option><option v-for="s in b.suppliers">{{ s }}</option></select></label>
			<label class="f"><span>Provision</span><select v-model="f.provision"><option value="">All</option><option>Drop & Ship</option><option>Predefined Route</option><option>Project Booking</option></select></label>
			<label class="f"><span>Vehicle</span><Combo :options="b.vehicles.map((v) => v.name)" v-model="f.vehicle" placeholder="Any"/></label>
			
		</div></div>
		<div class="card"><h3><Icon class="hi" name="chart" style="--c:var(--blue)"/>Material supply profit · {{ rows.length }} orders<span class="spacer"></span>
			<button class="btn sm" @click="csv">Export CSV</button><a class="btn sm" href="/app/query-report/Material Supply Profit">Open in desk</a></h3>
			<div style="overflow-x:auto"><table class="t">
				<thead><tr><th>Order</th><th>Pickup</th><th>Delivery</th><th>Item</th><th class="num">Qty</th><th>Vehicle</th><th class="num">KM</th><th class="num">SO</th><th class="num">PO</th><th class="num">Mileage</th><th class="num">Driver</th><th class="num">Dep.</th><th class="num">Net profit</th></tr></thead>
				<tbody><tr v-for="r in rows" class="click" @click="go('orders/' + r.name)">
					<td><b>{{ r.name }}</b><div class="sub">{{ fmtDate(r.order_date) }}</div></td><td>{{ r.pickup_party }}</td><td>{{ r.delivery }}</td><td>{{ r.delivery_item }}</td>
					<td class="num">{{ num(r.qty, 2) }}</td><td>{{ r.vehicle }}<div class="sub">{{ r.driver_name }}</div></td><td class="num">{{ num(r.distance_km) }}</td>
					<td class="num">{{ money(r.sale_amount) }}</td><td class="num">{{ money(r.purchase_amount) }}</td><td class="num">{{ money(r.mileage_cost) }}</td>
					<td class="num">{{ money(r.driver_cost) }}</td><td class="num">{{ money(r.depreciation_cost) }}</td><td class="num" :class="r.net_profit < 0 ? 'neg' : ''"><b>{{ money(r.net_profit) }}</b></td></tr></tbody>
				<tfoot><tr><td colspan="7">Total</td><td class="num">{{ money(tot.sale_amount) }}</td><td class="num">{{ money(tot.purchase_amount) }}</td><td class="num">{{ money(tot.mileage_cost) }}</td>
					<td class="num">{{ money(tot.driver_cost) }}</td><td class="num">{{ money(tot.depreciation_cost) }}</td><td class="num">{{ money(tot.net_profit) }}</td></tr></tfoot>
			</table></div></div>
	</div>`,
};

/* ---------------- New booking: one screen for both job types ---------------- */
const NewJob = {
	components: { MaterialRequest: TR.components.MaterialRequest, BookingForm: TR.components.BookingForm },
	props: ["type", "name"],
	setup() { return { go }; },
	template: `<div>
		<div class="row" style="margin-bottom:14px;gap:12px">
			<div class="seg" role="tablist" aria-label="Job type">
				<button role="tab" :aria-selected="type === 'material'" :class="{ on: type === 'material' }" @click="go('material/new')"><Icon name="box"/>1 · Material request</button>
				<button role="tab" :aria-selected="type === 'cargo'" :class="{ on: type === 'cargo' }" @click="go('bookings/new')"><Icon name="truck"/>2 · Transport</button>
			</div>
			<span style="font-size:13px;color:var(--muted)">{{ type === 'material' ? 'Select the materials to transfer, then Save or go straight to Transport' : 'Pick a saved material request to fill customer and cargo, then vehicles and routes' }}</span>
		</div>
		<MaterialRequest v-if="type === 'material'" :name="name"/><BookingForm v-else/>
	</div>`,
};

/* ---------------- Shell ---------------- */
const NAV = [
	[null, "Overview"], ["dashboard", "Dashboard", "dashboard"], ["material/new", "New material order", "box"], ["bookings/new", "New transport order", "truck"],
	[null, "Material supply"], ["orders", "Orders", "orders"],
	["routes", "Routes", "routes"], ["contracts", "Project contracts", "contracts"], ["reports", "Profit report", "reports"],
	[null, "Transport"], ...TR.NAV.filter((n) => n[0] !== "bookings/new"),
];

const App = {
	components: { Icon, Dashboard, Orders, OrderForm, NewJob, OrderView, Contracts, Routes, Reports, ...TR.components },
	setup() {
		const parse = () => {
			const [path, query] = (location.hash.replace(/^#\/?/, "") || "dashboard").split("?");
			state.route = path;
			state.query = new URLSearchParams(query || "");
		};
		window.addEventListener("hashchange", parse);
		parse();
		onMounted(() => load(async () => (state.boot = await call("boot"))));
		const view = computed(() => {
			const r = state.route;
			if (r === "material/new") return { c: "NewJob", title: "New material order", props: { type: "material" }, key: "new" + location.hash };
			if (r.startsWith("material/")) { const n = decodeURIComponent(r.slice(9)); return { c: "NewJob", title: "Material request " + n, props: { type: "material", name: n }, key: "mr" + n }; }
			if (r === "bookings/new") return { c: "NewJob", title: "New transport order", props: { type: "cargo" }, key: "new" + location.hash };
			if (r === "orders/new") return { c: "OrderForm", title: "New material supply order", props: {}, key: "new" + location.hash };
			const t = TR.route(r);
			if (t) return t;
			if (r.startsWith("orders/")) { const n = decodeURIComponent(r.slice(7)); return { c: "OrderView", title: "Order " + n, props: { name: n }, key: n }; }
			const m = { dashboard: ["Dashboard", "Dashboard"], orders: ["Orders", "Material supply orders"], contracts: ["Contracts", "Project contracts"], routes: ["Routes", "Predefined routes"], reports: ["Reports", "Profit report"] }[r] || ["Dashboard", "Dashboard"];
			return { c: m[0], title: m[1], props: {}, key: r };
		});
		const active = (p) => state.route === p || (p === "material/new" && state.route.startsWith("material/")) || (p === "orders" && state.route.startsWith("orders/")) || TR.active(p, state.route);
		const initials = computed(() => (state.boot?.user.full_name || "?").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase());
		return { state, view, NAV, active, initials };
	},
	template: `
	<div v-if="!state.boot" class="lw-splash"><img src="/assets/a3_logiware/images/logo.png" alt="A3 Logiware"></div>
	<div v-else class="lw">
		<aside class="side">
			<div class="brand"><img src="/assets/a3_logiware/images/logo.png" alt=""><div><b>A3 <span>Logiware</span></b><small>Supply · Transport</small></div></div>
			<nav class="nav" aria-label="Main">
				<template v-for="n in NAV"><div v-if="!n[0]" class="nav-h">{{ n[1] }}</div><a v-else :href="'#/' + n[0]" :class="{ on: active(n[0]) }"><Icon :name="n[2]"/>{{ n[1] }}</a></template>
			</nav>
			<div class="foot">{{ state.boot.company }}<a href="/app/logiware">Open ERP desk →</a><a href="/?cmd=web_logout">Log out</a></div>
		</aside>
		<main class="main">
			<div class="stripe"></div>
			<header class="top"><h1>{{ view.title }}</h1>
				<div class="who"><span>{{ state.boot.user.full_name }}</span><span class="avatar">{{ initials }}</span></div></header>
			<div class="page"><component :is="view.c" v-bind="view.props" :key="view.key"/></div>
		</main>
		<div v-if="state.toast" class="toast" :class="{ err: state.toast.err }" role="status">{{ state.toast.msg }}</div>
	</div>`,
};

createApp(App).component("Combo", Combo).component("Icon", Icon).mount("#app");
})();
