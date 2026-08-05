import type { IconName } from "@/components/icons";

/**
 * Single source of truth for all marketing copy.
 * Edit the text here — components read from these arrays.
 */

export const site = {
  name: "a3-logistics.ai",
  product: "A3 Logiware",
  company: "Acube Innovation Pvt Ltd",
  tagline: "automate. accelerate. achieve.",
  description:
    "A3 Logiware is an all-in-one logistics platform for freight, warehousing, distribution and 3PL operators — TMS, WMS, fleet, customs and role-based portals on a powerful ERPNext backend.",
  url: "https://a3-logistics.ai",
  email: "info@acube.co",
  salesEmail: "sales@acube.co",
  phone: "+91 62358 66111",
  whatsapp: "916235866111",
  address:
    "Acube Innovation Pvt Ltd, Vismaya, Infopark Rd, Infopark Campus, Kakkanad, Kochi, Kerala 682042",
  ctaPrimary: "Book a Demo",
  ctaSecondary: "Explore the Platform",
  salesContacts: [
    { name: "Ramya Jithin", role: "Sales Manager", phone: "+91 90745 35028" },
    { name: "Ratheesh Vijayan", role: "Sales Manager", phone: "+91 62358 66111" },
  ],
  offices: [
    { city: "Kochi, India", label: "Development", detail: "Vismaya, Infopark Campus, Kakkanad, Kochi 682042" },
    { city: "Kochi, India", label: "Sales", detail: "Shanthi Emerald, Cheruparambath Rd, Ernakulam, Kochi 682020" },
    { city: "Sydney, Australia", label: "On-site", detail: "29 Tobruk Street, New South Wales 2565" },
  ],
};

export const nav = [
  { label: "Features", href: "/#features" },
  { label: "Solutions", href: "/#solutions" },
  { label: "Portals", href: "/#portals" },
  { label: "Platform", href: "/#platform" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
];

export const hero = {
  eyebrow: "Official ERPNext Partner",
  title: "Run freight, fleet and warehouse on one ERPNext-powered platform",
  subtitle:
    "A3 Logiware unifies transportation, warehousing, distribution, customs clearance and customer engagement — built on a battle-tested ERPNext backend so your operations and accounting finally live in one place.",
  bullets: [
    "Ocean, air, road & rail freight on one screen",
    "Real-time tracking with electronic proof of delivery",
    "Warehousing, customs clearance & 3PL distribution",
  ],
};

export const stats = [
  { value: "All-in-one", label: "TMS + WMS + Freight + ERP" },
  { value: "8", label: "Role-based web portals" },
  { value: "4", label: "Freight modes, one platform" },
  { value: "ERPNext", label: "Enterprise-grade backbone" },
];

export type Feature = {
  slug: string;
  icon: IconName;
  title: string;
  description: string;
  points: string[];
};

export const features: Feature[] = [
  {
    slug: "freight-forwarding",
    icon: "container",
    title: "Freight Forwarding",
    description: "Ocean, air, road and rail freight managed end-to-end.",
    points: ["Multi-modal shipment planning", "Airway bills & cargo manifests", "Container & vessel scheduling"],
  },
  {
    slug: "transportation-management",
    icon: "truck",
    title: "Transportation & Fleet",
    description: "Route optimization, fleet maintenance and driver management.",
    points: ["Vehicle scheduling & tracking", "Multi-carrier rate comparison", "Fuel & mileage monitoring"],
  },
  {
    slug: "warehouse-management",
    icon: "warehouse",
    title: "Warehousing & WMS",
    description: "Real-time inventory, fulfillment and stock visibility.",
    points: ["Barcode & RFID stock tracking", "Pick-pack-dispatch workflows", "Cross-docking & bonded storage"],
  },
  {
    slug: "shipment-tracking",
    icon: "mapPin",
    title: "Live Shipment Tracking",
    description: "GPS visibility from booking to delivered.",
    points: ["Live GPS & track-on-map", "Automated status notifications", "Customer self-service tracking"],
  },
  {
    slug: "epod",
    icon: "scan",
    title: "Electronic Proof of Delivery",
    description: "Signatures, photos and documents captured at the doorstep.",
    points: ["Digital signatures & photos", "Instant POD availability", "Audit-ready delivery records"],
  },
  {
    slug: "reverse-logistics",
    icon: "returns",
    title: "Reverse Logistics",
    description: "Returns and reprocessing handled as smoothly as deliveries.",
    points: ["Return pickups & approvals", "Stock re-entry workflows", "Credit & settlement tracking"],
  },
  {
    slug: "demand-forecasting",
    icon: "chart",
    title: "Demand Forecasting",
    description: "Plan capacity with data instead of guesswork.",
    points: ["Volume & lane forecasting", "Seasonal trend analysis", "Capacity & resource planning"],
  },
  {
    slug: "automated-workflows",
    icon: "bolt",
    title: "Automated Workflows",
    description: "Bookings, approvals and billing that run themselves.",
    points: ["Auto job-card & trip creation", "Approval chains & escalations", "Weight-based auto billing"],
  },
  {
    slug: "scheduling-planning",
    icon: "calendar",
    title: "Scheduling & Planning",
    description: "Trips, docks and crews planned with precision.",
    points: ["Trip & delivery scheduling", "Dock & bay planning", "Packing crew allocation"],
  },
  {
    slug: "exception-management",
    icon: "shield",
    title: "Exception Management",
    description: "Delays and holds surfaced before customers ask.",
    points: ["Delay & customs-hold alerts", "Escalation workflows", "Root-cause reporting"],
  },
  {
    slug: "document-management",
    icon: "book",
    title: "Documents & Compliance",
    description: "Every consignment note, permit and declaration in one place.",
    points: ["E-way bill & customs docs", "Certificates of origin & permits", "Multi-language documentation"],
  },
  {
    slug: "analytics-benchmarking",
    icon: "sparkles",
    title: "BI Analytics & Benchmarking",
    description: "Logistics KPIs and cost insights for management.",
    points: ["Logistics KPI dashboards", "Performance benchmarking", "Cost-reduction analysis"],
  },
];

export type Segment = {
  slug: string;
  icon: IconName;
  title: string;
  description: string;
  image: string;
};

export const segments: Segment[] = [
  { slug: "road-freight", icon: "truck", title: "Road Freight", description: "Overland transport with route optimization, fleet maintenance and driver management.", image: "/images/seg-road-freight.svg" },
  { slug: "warehousing", icon: "warehouse", title: "Warehousing", description: "Real-time inventory, pick-pack-dispatch, cross-docking and bonded warehousing.", image: "/images/seg-warehousing.svg" },
  { slug: "packing-relocation", icon: "box", title: "Packing & Relocation", description: "Industrial packing, parcels, integrated weighing and dispatch labels.", image: "/images/seg-packing-relocation.svg" },
  { slug: "air-sea-shipping", icon: "ship", title: "Air / Sea Shipping", description: "Air cargo and ocean freight with automated scheduling and freight documentation.", image: "/images/seg-air-sea-shipping.svg" },
  { slug: "customs-3pl", icon: "globe", title: "Customs & 3PL", description: "Automated customs clearance, duty calculation and third-party logistics distribution.", image: "/images/seg-customs-3pl.svg" },
];

export const portals: {
  eyebrow: string;
  title: string;
  subtitle: string;
  points: { icon: IconName; title: string; text: string }[];
} = {
  eyebrow: "8 role-based web portals",
  title: "A dedicated portal for every stakeholder in your supply chain",
  subtitle:
    "Most logistics software stops at the back office. A3 Logiware ships with dedicated web portals for operators, drivers, customers, vendors and security — everyone works on the same live data.",
  points: [
    { icon: "users", title: "Operator Management", text: "Bookings, shipment allocations, trip assignments and exception alerts from one interface." },
    { icon: "box", title: "Store & Inventory", text: "Inward materials, stock transfers and barcode/QR-based inventory reconciliation." },
    { icon: "shield", title: "Gate Entry & Security", text: "Vehicle entry/exit, gate pass validation and a digital audit trail for all gate operations." },
    { icon: "truck", title: "Transporter & Fleet Partner", text: "Trip assignments, shipment status updates, freight invoices and POD submissions." },
    { icon: "mapPin", title: "Customer Shipment Tracking", text: "Live consignment tracking on maps, document downloads and support requests." },
    { icon: "route", title: "Driver & Delivery Executive", text: "Trip schedules, navigation, delivery updates and proof-of-delivery capture." },
    { icon: "cart", title: "Vendor & Supplier", text: "Purchase orders, delivery schedules, invoice submissions and payment status." },
    { icon: "warehouse", title: "Warehouse Supervisor & Dispatch", text: "Picking, packing, dispatch planning, manpower allocation and loading KPIs." },
  ],
};

export const platform: {
  eyebrow: string;
  title: string;
  subtitle: string;
  modules: { icon: IconName; title: string; text: string }[];
} = {
  eyebrow: "Powered by ERPNext",
  title: "An enterprise backbone under your logistics front-end",
  subtitle:
    "A3 Logiware is built on ERPNext by Acube Innovation, an Official ERPNext Partner. Your freight, warehousing, billing, payroll and accounting run on one open, scalable system — no fragile integrations between disconnected tools.",
  modules: [
    { icon: "chart", title: "Accounting & Tax", text: "Receivables, payables, budgeting, taxation and real-time financial reporting." },
    { icon: "cart", title: "Buying & Procurement", text: "Suppliers, purchase requests, RFQs and vendor payment tracking." },
    { icon: "users", title: "Sales, CRM & Leads", text: "Quotations, sales orders, lead tracking and customer communication." },
    { icon: "box", title: "Inventory & Stock", text: "Real-time stock visibility, warehouse transfers, batches and valuation." },
    { icon: "key", title: "Asset Management", text: "Vehicles, equipment and machinery with depreciation and maintenance schedules." },
    { icon: "shield", title: "HR & Payroll", text: "Employee records, attendance, shifts, salary slips and statutory compliance." },
    { icon: "calendar", title: "Project Management", text: "Task allocation, milestone tracking, project costing and progress monitoring." },
    { icon: "chat", title: "Support & Service", text: "Ticket management, SLA monitoring and customer support workflows." },
    { icon: "bolt", title: "Users, Access & APIs", text: "Role-based permissions, workflow approvals and open REST APIs." },
  ],
};

export type IntegrationItem = {
  name: string;
  /** path to a brand logo SVG in /public/logos, when available */
  logo?: string;
  /** brand color used for the monogram badge when there is no logo */
  color?: string;
};

export const integrations: {
  eyebrow: string;
  title: string;
  groups: { name: string; items: IntegrationItem[] }[];
} = {
  eyebrow: "Ecosystem, plugins & add-ons",
  title: "Extend the platform with the tools your operation relies on",
  groups: [
    {
      name: "Tracking & Fleet",
      items: [
        { name: "Live GPS & Tracking", color: "#1B8DC0" },
        { name: "Track-on-Map Routes", color: "#29ABE2" },
        { name: "Google Maps", logo: "/logos/googlemaps.svg" },
        { name: "Driver Mobile App", color: "#F7941E" },
        { name: "Fuel & Mileage Monitor", color: "#E07C0A" },
      ],
    },
    {
      name: "Compliance & Documents",
      items: [
        { name: "E-Way Bill", color: "#2A3342" },
        { name: "Customs Systems", color: "#1B8DC0" },
        { name: "Denied Party Screening", color: "#E73C33" },
        { name: "Frappe Drive", color: "#0089FF" },
      ],
    },
    {
      name: "Analytics & BI",
      items: [
        { name: "Frappe Insights", color: "#0089FF" },
        { name: "Logistics KPI Dashboard", color: "#F7941E" },
        { name: "Multi-Branch Dashboard", color: "#29ABE2" },
        { name: "Metabase", logo: "/logos/metabase.svg" },
        { name: "Power BI", color: "#E0A800" },
      ],
    },
    {
      name: "Messaging & CRM",
      items: [
        { name: "WhatsApp", logo: "/logos/whatsapp.svg" },
        { name: "SMS Alerts", color: "#1E88E5" },
        { name: "Email Notifications", color: "#5B6472" },
        { name: "CRM & Lead Extension", color: "#F7941E" },
      ],
    },
  ],
};

export type Plan = {
  name: string;
  blurb: string;
  highlight?: boolean;
  /** One-time implementation price in USD; omit for custom-priced packages */
  price?: number;
  features: string[];
  cta: string;
};

export const pricing: Plan[] = [
  {
    name: "Basic",
    blurb: "The complete ERPNext logistics core, implemented and live.",
    price: 10000,
    cta: "Talk to Us",
    features: [
      "ERPNext implementation",
      "Accounting, stock & inventory",
      "Procurement, CRM, sales & HR",
      "Payroll, asset, project & service",
      "Vehicle fleet management",
      "Bonded warehousing & compliance",
      "Parcel, carton & dispatch labels",
      "Air–sea cargo & freight",
      "3PL & distribution management",
      "Go-live support & training",
    ],
  },
  {
    name: "Professional",
    blurb: "Adds portals, tracking and customer-facing tools on top of Basic.",
    highlight: true,
    price: 15000,
    cta: "Talk to Us",
    features: [
      "All Basic version features",
      "Operations dashboard & monitoring",
      "WhatsApp / SMS notifications",
      "Multi-branch operations",
      "CRM & lead management",
      "Basic booking portal & website",
      "Customer shipment-tracking portal",
      "Live GPS & track-on-map routes",
      "Project logistics",
      "Customs clearance & documentation",
      "Go-live support & training",
    ],
  },
  {
    name: "Advanced",
    blurb: "The full platform — every portal, integration and mobile app.",
    price: 25000,
    cta: "Talk to Us",
    features: [
      "All Professional features",
      "Frappe Insights & Drive",
      "BI analytics & logistics KPIs",
      "All role-based web portals",
      "3rd-party source APIs",
      "Independent sub-domains",
      "All ERPNext integrations",
      "Custom portal design",
      "Theme-based website",
      "Mobile apps — operator, customer & driver",
      "Go-live support & training",
    ],
  },
  {
    name: "Dedicated",
    blurb: "A fully customized package built around your workflows.",
    cta: "Talk to Us",
    features: [
      "Custom package scoped to your operation",
      "2-hour consultation included",
      "Choose the modules, portals & integrations you need",
      "Built for scalability",
    ],
  },
];

export type EngagementModel = {
  name: string;
  monthly: number;
  description: string;
  bullets: string[];
};

export const engagementModels: EngagementModel[] = [
  {
    name: "Basic Resource Augmentation",
    monthly: 1500,
    description: "For startups and small businesses that need dedicated ERPNext or software development capacity.",
    bullets: ["Dedicated developers for fixes & enhancements", "You manage the project, we execute", "Quick onboarding, cost-efficient scaling"],
  },
  {
    name: "Managed Development Support",
    monthly: 1800,
    description: "A structured development approach for growing businesses that need consistent output.",
    bullets: ["Sprint-based delivery & code reviews", "QA support and reporting", "Project coordinator & SLAs"],
  },
  {
    name: "Full Implementation & Lifecycle",
    monthly: 2160,
    description: "Complete ERPNext lifecycle services with structured execution and long-term stability.",
    bullets: ["Requirement analysis to migration", "Training and go-live support", "Project manager–led delivery"],
  },
  {
    name: "Strategic Partnership / Dedicated Team",
    monthly: 2592,
    description: "A full partnership with a dedicated multi-role team for enterprises seeking scalable growth.",
    bullets: ["Developers & specialists on call", "Optimization, integrations & improvements", "Regular reviews & roadmap planning"],
  },
];

export const apps: {
  eyebrow: string;
  title: string;
  items: { slug: string; icon: IconName; title: string; text: string }[];
} = {
  eyebrow: "Anywhere access",
  title: "Apps for operators, customers and drivers",
  items: [
    { slug: "operator", icon: "users", title: "Operator App", text: "Trip management, dispatch monitoring, booking approvals and live operational KPIs." },
    { slug: "customer", icon: "phone", title: "Customer App", text: "Delivery bookings, live shipment tracking, documents and proof-of-delivery downloads." },
    { slug: "driver", icon: "truck", title: "Driver App", text: "Trip schedules, navigation, delivery status updates and ePOD capture on the road." },
  ],
};

export const footerLinks = {
  Product: [
    { label: "Features", href: "/#features" },
    { label: "Solutions", href: "/#solutions" },
    { label: "Portals", href: "/#portals" },
    { label: "Pricing", href: "/#pricing" },
  ],
  Company: [
    { label: "About Acube", href: "https://acubeinnovations.com" },
    { label: "Contact", href: "/#contact" },
    { label: "Book a Demo", href: "/#contact" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/legal/privacy" },
    { label: "Terms of Service", href: "/legal/terms" },
  ],
};

/* ─────────────────────────────────────────────────────────────
   Per-feature detail pages (/features/[slug])
   ───────────────────────────────────────────────────────────── */

export type MockVariant =
  | "board"
  | "calendar"
  | "list"
  | "pos"
  | "chart"
  | "chat"
  | "kpi"
  | "phone";

export type MockRow = { label: string; meta: string; tone?: "ok" | "warn" | "info" };

export type FeatureMedia =
  | { kind: "mock"; variant: MockVariant; title?: string; rows?: MockRow[] }
  | { kind: "image"; src: string; alt: string };

export type FeatureBlock = {
  heading: string;
  body: string;
  bullets: string[];
  media: FeatureMedia;
};

export type FeaturePage = {
  eyebrow: string;
  tagline: string;
  heroImage: string;
  intro: string;
  blocks: FeatureBlock[];
  outcomes: string[];
};

export const featurePages: Record<string, FeaturePage> = {
  "freight-forwarding": {
    eyebrow: "Freight Forwarding",
    tagline: "Ocean, air, road and rail freight — planned, booked and tracked from one screen.",
    heroImage: "/images/hero-2.svg",
    intro:
      "Freight that crosses modes shouldn't cross systems. A3 Logiware manages multi-modal shipments end-to-end — airway bills, cargo manifests, container schedules and consignment notes all live in one platform, connected to your billing and accounts.",
    blocks: [
      {
        heading: "Every mode, one workflow",
        body: "Book and monitor ocean, air, road and rail legs of the same consignment without re-keying data between tools.",
        bullets: [
          "Multi-modal shipment planning and booking",
          "Airway bills, cargo manifests and B/L management",
          "Container tracking and vessel scheduling",
          "Rate management and capacity planning",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Consignment CNS-1024 · Legs",
          rows: [
            { label: "Kochi ICD → Nhava Sheva", meta: "Rail · Departed", tone: "ok" },
            { label: "Nhava Sheva → Jebel Ali", meta: "Sea · In transit", tone: "info" },
            { label: "Jebel Ali → Riyadh", meta: "Road · Scheduled", tone: "warn" },
          ],
        },
      },
      {
        heading: "Documentation that keeps up with the cargo",
        body: "Shipping records and compliance documents are generated and stored centrally, so hand-offs between ports, warehouses and partners never stall.",
        bullets: [
          "Centralized shipping & compliance documents",
          "Automated notifications on status and delays",
          "Coordination across ports, warehouses and partners",
          "Freight invoices tied straight to accounting",
        ],
        media: { kind: "mock", variant: "chart", title: "Freight · This month" },
      },
    ],
    outcomes: ["4 freight modes", "Centralized documents", "Faster hand-offs"],
  },

  "transportation-management": {
    eyebrow: "Transportation & Fleet",
    tagline: "Route optimization, fleet maintenance and driver management that cut cost per kilometre.",
    heroImage: "/images/hero-1.svg",
    intro:
      "A3 Logiware boosts overland transport with route optimization, fleet maintenance scheduling and driver management. Dispatch notes, freight invoices, consignment notes and vehicle logs are centralized for easy access and regulatory compliance.",
    blocks: [
      {
        heading: "A fleet you can actually see",
        body: "Vehicle scheduling, live tracking, fuel monitoring and driver allocation — with automated maintenance alerts before breakdowns happen.",
        bullets: [
          "Vehicle scheduling, tracking and route optimization",
          "Automated maintenance alerts and downtime reports",
          "Fuel and mileage monitoring",
          "Driver allocation and performance",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Fleet · Now",
          rows: [
            { label: "KL-07-BX 2041 · Kochi → Chennai", meta: "On route", tone: "ok" },
            { label: "KL-43-AT 0918 · Service due", meta: "3 days", tone: "warn" },
            { label: "TN-09-CZ 5512 · Loading", meta: "Bay 4", tone: "info" },
          ],
        },
      },
      {
        heading: "Multi-carrier shipping without the spreadsheet",
        body: "Compare rates, pick carriers and monitor deliveries across providers, with automated label generation and real-time tracking updates.",
        bullets: [
          "Carrier rate comparison and selection",
          "Automated label generation",
          "Carrier API integration for live status",
          "Fewer shipping errors, happier customers",
        ],
        media: { kind: "mock", variant: "board", title: "Dispatch Board" },
      },
    ],
    outcomes: ["Lower transport costs", "Live fleet visibility", "Regulatory compliance"],
  },

  "warehouse-management": {
    eyebrow: "Warehousing & WMS",
    tagline: "Real-time inventory, pick-pack-dispatch and bonded warehousing — fulfillment without the firefighting.",
    heroImage: "/images/hero-3.svg",
    intro:
      "A3 Logiware offers flexible warehousing with real-time inventory management, order processing and stock visibility. Pick-pack-dispatch workflows, cross-docking and bonded warehousing keep fulfillment efficient and auditable.",
    blocks: [
      {
        heading: "Stock that counts itself",
        body: "Barcode and RFID support give precise stock visibility, while automated workflows prevent overstocking and shortages.",
        bullets: [
          "Barcode & RFID inventory tracking",
          "Automated stock adjustments and reorder controls",
          "Detailed stock reports and turnover analysis",
          "Storage location monitoring in real time",
        ],
        media: { kind: "mock", variant: "board", title: "Warehouse · Zones" },
      },
      {
        heading: "From order to dispatch, hands-free",
        body: "Order processing runs from placement to dispatch with batch processing, partial deliveries, carrier integrations and dock scheduling for cross-docking.",
        bullets: [
          "Pick-pack-dispatch workflow",
          "Cross-docking with automated dock scheduling",
          "Cold chain & perishable logistics with temperature logs",
          "Bonded warehousing with duty calculation",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Orders · Today",
          rows: [
            { label: "SO-0871 · 42 cartons", meta: "Picking", tone: "info" },
            { label: "SO-0868 · 12 pallets", meta: "Dispatched", tone: "ok" },
            { label: "SO-0864 · Cold chain", meta: "2–4°C hold", tone: "warn" },
          ],
        },
      },
    ],
    outcomes: ["Accurate stock", "Faster fulfillment", "Bonded compliance"],
  },

  "shipment-tracking": {
    eyebrow: "Live Shipment Tracking",
    tagline: "GPS visibility from booking to delivered — for your team and your customers.",
    heroImage: "/images/hero-4.svg",
    intro:
      "“Where is my shipment?” should never need a phone call. A3 Logiware tracks consignments live on maps, pushes automated status notifications, and gives customers a self-service portal to see it all themselves.",
    blocks: [
      {
        heading: "Track-on-map, in real time",
        body: "Live GPS integration plots every vehicle and consignment on the map, with transit progress and estimated arrival kept current automatically.",
        bullets: [
          "Live GPS & tracking integration",
          "Track-on-map route visualization",
          "Automated ETA and delay notifications",
          "Exception alerts for holds and diversions",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "In Transit · 128 shipments",
          rows: [
            { label: "TRK-2041 · Kochi → Chennai", meta: "On time", tone: "ok" },
            { label: "AWB 618-2249 · DXB → COK", meta: "Customs hold", tone: "warn" },
            { label: "CNT-8802 · Mundra → Colombo", meta: "In transit", tone: "info" },
          ],
        },
      },
      {
        heading: "Customers who track themselves",
        body: "The customer portal and mobile app show booking, dispatch, transit and delivery confirmation — cutting support calls and building trust.",
        bullets: [
          "Customer self-service tracking portal",
          "WhatsApp / SMS / email status alerts",
          "Shipment document downloads",
          "Support requests raised in context",
        ],
        media: { kind: "mock", variant: "phone", title: "Customer App" },
      },
    ],
    outcomes: ["Fewer status calls", "Live ETAs", "Happier customers"],
  },

  "epod": {
    eyebrow: "Electronic Proof of Delivery",
    tagline: "Signatures, photos and documents captured at the doorstep — instantly available to everyone.",
    heroImage: "/images/hero-1.svg",
    intro:
      "Paper PODs get lost, disputed and filed late. With A3 Logiware, drivers capture signatures, photos and delivery documents in the mobile app — and the record is instantly available to operations, billing and the customer.",
    blocks: [
      {
        heading: "Capture at the point of delivery",
        body: "Drivers upload proof of delivery, customer signatures, images and invoices directly from the doorstep.",
        bullets: [
          "Digital signature capture",
          "Photo evidence of delivered goods",
          "Delay and incident reporting in real time",
          "Works from the driver mobile app",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Deliveries · Today",
          rows: [
            { label: "DEL-1204 · Signed by consignee", meta: "POD ✓", tone: "ok" },
            { label: "DEL-1207 · Photo captured", meta: "POD ✓", tone: "ok" },
            { label: "DEL-1210 · Receiver unavailable", meta: "Rescheduled", tone: "warn" },
          ],
        },
      },
      {
        heading: "Audit-ready records, zero paperwork",
        body: "Every delivery-related record is stored securely, simplifying compliance, verification and billing disputes.",
        bullets: [
          "Instant POD access for customers",
          "Secure, centralized delivery records",
          "Billing released on confirmed delivery",
          "Audit and verification made simple",
        ],
        media: { kind: "mock", variant: "chart", title: "Delivery performance" },
      },
    ],
    outcomes: ["No lost PODs", "Faster billing", "Audit-ready records"],
  },

  "reverse-logistics": {
    eyebrow: "Reverse Logistics",
    tagline: "Returns, rejections and re-entries handled with the same discipline as deliveries.",
    heroImage: "/images/hero-3.svg",
    intro:
      "Returns are where margins leak. A3 Logiware manages reverse logistics end-to-end — return pickups, approvals, stock re-entry and settlements — so goods coming back are as visible as goods going out.",
    blocks: [
      {
        heading: "A managed path back to the warehouse",
        body: "Return requests flow through approvals into scheduled pickups, with every movement tracked to the shelf.",
        bullets: [
          "Return requests and approval workflows",
          "Scheduled return pickups",
          "Condition checks on receipt",
          "Stock re-entry with full traceability",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Returns · This week",
          rows: [
            { label: "RET-0341 · Damaged carton", meta: "Inspection", tone: "warn" },
            { label: "RET-0338 · Wrong address", meta: "Restocked", tone: "ok" },
            { label: "RET-0336 · Refused delivery", meta: "In transit", tone: "info" },
          ],
        },
      },
      {
        heading: "Settlements that close themselves",
        body: "Credits, replacements and write-offs are tied to the return record, so finance and operations always agree.",
        bullets: [
          "Credit notes tied to returns",
          "Replacement dispatch workflows",
          "Write-off approvals with audit trail",
          "Reverse-flow reporting",
        ],
        media: { kind: "mock", variant: "chart", title: "Returns · Trend" },
      },
    ],
    outcomes: ["Visible returns", "Clean settlements", "Less shrinkage"],
  },

  "demand-forecasting": {
    eyebrow: "Demand Forecasting",
    tagline: "Plan lanes, capacity and crews with data instead of gut feel.",
    heroImage: "/images/hero-2.svg",
    intro:
      "A3 Logiware turns your own shipment history into forward visibility — forecasting volumes by lane and season so you can allocate vehicles, warehouse space and manpower before the surge hits.",
    blocks: [
      {
        heading: "See next month's volumes today",
        body: "Historical trends and seasonality feed forecasts for lanes, modes and warehouses.",
        bullets: [
          "Volume forecasting by lane and mode",
          "Seasonal and event-driven trend analysis",
          "Warehouse space and capacity planning",
          "Fleet and manpower allocation",
        ],
        media: { kind: "mock", variant: "chart", title: "Forecast · Next 8 weeks" },
      },
      {
        heading: "Decisions backed by your own data",
        body: "Forecasts sit next to live operations, so planners see plan-versus-actual and adjust while it still matters.",
        bullets: [
          "Plan vs actual dashboards",
          "Early warning on capacity crunches",
          "Data-driven rate negotiations",
          "Feeds BI and KPI reporting",
        ],
        media: { kind: "mock", variant: "kpi", title: "Branch capacity" },
      },
    ],
    outcomes: ["Right-sized capacity", "Fewer surprises", "Better rates"],
  },

  "automated-workflows": {
    eyebrow: "Automated Workflows",
    tagline: "Bookings, approvals, billing and alerts that run without chasing.",
    heroImage: "/images/hero-4.svg",
    intro:
      "Manual steps are where shipments stall. A3 Logiware automates the repetitive spine of logistics — job cards, trip sheets, approvals, weight-based billing and notifications — so your team handles exceptions, not routine.",
    blocks: [
      {
        heading: "From booking to trip sheet, automatically",
        body: "A confirmed booking creates the job card, allocates the vehicle, notifies the driver and opens the billing record — no re-keying.",
        bullets: [
          "Auto job-card and trip creation",
          "Vehicle and driver auto-allocation rules",
          "Approval chains with escalations",
          "Automated email / WhatsApp / SMS alerts",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Workflow · BK-3391",
          rows: [
            { label: "Booking confirmed", meta: "Auto", tone: "ok" },
            { label: "Trip sheet TS-114 created", meta: "Auto", tone: "ok" },
            { label: "Manager approval", meta: "Pending", tone: "warn" },
          ],
        },
      },
      {
        heading: "Billing that writes itself",
        body: "Integrated weighing feeds weight-based billing; delivery confirmation releases the invoice straight into ERPNext accounting.",
        bullets: [
          "Automated weight capture and verification",
          "Weight- and distance-based billing rules",
          "Invoice on delivery confirmation",
          "Fewer disputes, faster collections",
        ],
        media: { kind: "mock", variant: "pos", title: "Freight Invoice · Auto" },
      },
    ],
    outcomes: ["Less manual work", "Faster invoicing", "Fewer errors"],
  },

  "scheduling-planning": {
    eyebrow: "Scheduling & Planning",
    tagline: "Trips, docks, flights and crews — planned with precision, adjusted in real time.",
    heroImage: "/images/hero-1.svg",
    intro:
      "A3 Logiware plans the moving parts of your operation on one calendar: delivery trips, dock and bay slots, flight and vessel schedules, and packing crews — with drag-and-drop adjustments when reality intervenes.",
    blocks: [
      {
        heading: "Plan the day before it happens",
        body: "Trip scheduling, dock planning and crew allocation share the same view, so conflicts show up before they cost you.",
        bullets: [
          "Trip and delivery scheduling",
          "Dock and bay slot planning",
          "Flight, vessel and container schedules",
          "Packing crew and equipment allocation",
        ],
        media: { kind: "mock", variant: "calendar", title: "Dispatch schedule" },
      },
      {
        heading: "Adjust without the chaos",
        body: "When a vehicle breaks down or a vessel slips, replanning cascades to affected trips, crews and customer notifications automatically.",
        bullets: [
          "Live schedule adjustments",
          "Automatic downstream re-planning",
          "Customer notifications on changes",
          "Utilization reporting per vehicle and bay",
        ],
        media: { kind: "mock", variant: "board", title: "Today · Bays" },
      },
    ],
    outcomes: ["No double-booked docks", "Higher utilization", "Calmer operations"],
  },

  "exception-management": {
    eyebrow: "Exception Management",
    tagline: "Delays, holds and incidents surfaced before your customers notice.",
    heroImage: "/images/hero-3.svg",
    intro:
      "In logistics, the plan is the easy part. A3 Logiware watches for the exceptions — customs holds, missed cut-offs, vehicle breakdowns, temperature excursions — and routes them to the right person with an escalation clock running.",
    blocks: [
      {
        heading: "Every exception has an owner",
        body: "Alerts create actionable tasks with severity, owner and SLA — not just another unread notification.",
        bullets: [
          "Customs-hold and delay alerts",
          "Escalation workflows with SLA timers",
          "Incident capture from the driver app",
          "Cold-chain temperature excursion alerts",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "Exceptions · Open",
          rows: [
            { label: "AWB 618-2249 · Customs hold", meta: "2h open", tone: "warn" },
            { label: "TRK-2044 · Breakdown NH-544", meta: "Rescue sent", tone: "info" },
            { label: "SO-0864 · Temp excursion", meta: "Resolved", tone: "ok" },
          ],
        },
      },
      {
        heading: "Learn from every miss",
        body: "Root-cause reporting turns exceptions into patterns you can fix — by lane, carrier, customer or warehouse.",
        bullets: [
          "Root-cause and trend reporting",
          "Carrier and lane performance scoring",
          "Customer-impact visibility",
          "Feeds performance benchmarking",
        ],
        media: { kind: "mock", variant: "chart", title: "Exceptions · Trend" },
      },
    ],
    outcomes: ["Faster recovery", "Fewer repeat failures", "Proactive service"],
  },

  "document-management": {
    eyebrow: "Documents & Compliance",
    tagline: "E-way bills, customs declarations, permits and PODs — generated, checked and filed automatically.",
    heroImage: "/images/hero-2.svg",
    intro:
      "A3 Logiware automates the paperwork of moving goods: import/export documents, customs declarations, certificates of origin, e-way bills and dangerous goods declarations — generated from shipment data and checked for compliance before they can hold up cargo.",
    blocks: [
      {
        heading: "Documents from data, not typing",
        body: "The system creates customs declarations, permits and certificates from the shipment record, and validates compliance requirements to reduce errors and speed approvals.",
        bullets: [
          "Auto-generated customs declarations & permits",
          "E-way bill & compliance integration",
          "Certificates of origin and packing lists",
          "Dangerous goods declarations",
        ],
        media: {
          kind: "mock",
          variant: "list",
          title: "CNS-1024 · Documents",
          rows: [
            { label: "Customs declaration", meta: "Filed", tone: "ok" },
            { label: "Certificate of origin", meta: "Generated", tone: "ok" },
            { label: "E-way bill", meta: "Valid · 3 days", tone: "info" },
          ],
        },
      },
      {
        heading: "Duty, tax and screening built in",
        body: "Accurate duty and tariff calculations stay current with customs regulations, with denied-party screening and compliance reports for secure trade.",
        bullets: [
          "Automatic duty & tax calculation",
          "Up-to-date tariff codes",
          "Denied party screening",
          "Compliance reports and audit trail",
        ],
        media: { kind: "mock", variant: "chart", title: "Clearance times" },
      },
    ],
    outcomes: ["Faster clearance", "Fewer penalties", "Zero lost documents"],
  },

  "analytics-benchmarking": {
    eyebrow: "BI Analytics & Benchmarking",
    tagline: "Logistics KPIs, cost insights and branch benchmarking for the people running the business.",
    heroImage: "/images/hero-4.svg",
    intro:
      "A3 Logiware ships with BI analytics and a logistics KPI dashboard for management — on-time delivery, fleet utilization, cost per shipment, warehouse turnover — with Frappe Insights, Metabase and Power BI ready for deeper analysis.",
    blocks: [
      {
        heading: "The numbers that run logistics",
        body: "Customizable dashboards track inventory accuracy, order fulfillment rates, stock turnover and delivery performance in real time.",
        bullets: [
          "On-time delivery and fleet utilization KPIs",
          "Warehouse performance and turnover reports",
          "Cost per shipment and lane profitability",
          "Customizable management dashboards",
        ],
        media: { kind: "mock", variant: "chart", title: "KPIs · This month" },
      },
      {
        heading: "Benchmark every branch",
        body: "Multi-branch dashboards compare hubs side by side, revealing where performance and cost diverge — and why.",
        bullets: [
          "Branch-by-branch benchmarking",
          "Multi-branch operations dashboard",
          "Frappe Insights / Metabase / Power BI ready",
          "Data-driven cost reduction",
        ],
        media: { kind: "mock", variant: "kpi", title: "Branches" },
      },
    ],
    outcomes: ["Visible costs", "Benchmarked branches", "Faster decisions"],
  },
};

export function getFeaturePage(slug: string) {
  const feature = features.find((f) => f.slug === slug);
  const page = featurePages[slug];
  if (!feature || !page) return null;
  return { feature, page };
}

/* ─────────────────────────────────────────────────────────────
   Solution / use-case pages (/solutions/[slug])
   ───────────────────────────────────────────────────────────── */

export type Challenge = { problem: string; answer: string; bullets: string[] };
export type SolutionSection = { heading: string; body: string; bullets: string[] };

export type SolutionPage = {
  eyebrow: string;
  tagline: string;
  heroImage: string;
  readTime: string;
  intro: string[];
  challengesTitle: string;
  challenges: Challenge[];
  sections: SolutionSection[];
  results: string[];
  /** feature slugs to cross-link */
  relatedFeatures: string[];
};

export const solutionPages: Record<string, SolutionPage> = {
  "road-freight": {
    eyebrow: "Service · Road Freight",
    tagline: "Seamless road freight management — route optimization, fleet maintenance and driver management that enhance operational efficiency.",
    heroImage: "/images/seg-road-freight.svg",
    readTime: "5 min read",
    intro: [
      "Overland transport is won on utilization and lost on paperwork. Fleets run half-empty, consignment notes go missing, and by the time the freight invoice is raised, the margin story is already written.",
      "A3 Logiware boosts road freight with route optimization, fleet maintenance scheduling and driver management — with dispatch notes, freight invoices, consignment notes and vehicle logs centralized for easy access and regulatory compliance.",
    ],
    challengesTitle: "The problems road freight operators run into",
    challenges: [
      {
        problem: "Fleets you can't see, costs you can't control",
        answer:
          "Without live visibility, vehicles idle, routes overlap and fuel disappears. A3 Logiware simplifies fleet management with vehicle scheduling, tracking, maintenance, fuel monitoring, driver allocation and route optimization.",
        bullets: [
          "Real-time fleet visibility with GPS integration",
          "Automated maintenance alerts before breakdowns",
          "Fuel & mileage monitoring per vehicle",
        ],
      },
      {
        problem: "Multi-carrier shipping managed by phone and spreadsheet",
        answer:
          "Comparing rates and chasing carrier updates by hand wastes hours and invites errors. The platform enables rate comparison, carrier selection, shipment tracking and delivery monitoring across providers.",
        bullets: [
          "Carrier rate comparison and selection",
          "Automated label generation and rate calculation",
          "Carrier API integration for live delivery status",
        ],
      },
      {
        problem: "Compliance documents scattered across cabs and cabins",
        answer:
          "E-way bills, consignment notes and vehicle logs live in the same system as the trip itself — generated from shipment data and ready for any inspection.",
        bullets: [
          "E-way bill & compliance integration",
          "Centralized dispatch notes and vehicle logs",
          "Audit-ready document trail per trip",
        ],
      },
    ],
    sections: [
      {
        heading: "TMS integration, from booking to billing",
        body: "ERPNext supports Transport Management System workflows end-to-end — dispatch notes and freight invoices flow from the same record, so tracking and billing never disagree.",
        bullets: [
          "Dispatch notes and freight invoices from one record",
          "Weight- and distance-based billing rules",
          "Live GPS & track-on-map plugins available",
        ],
      },
      {
        heading: "Drivers as connected as the trucks",
        body: "The driver mobile app puts trip schedules, navigation and delivery updates in every cab, with ePOD capture closing the loop at the doorstep.",
        bullets: [
          "Driver mobile app integration",
          "Real-time delivery status updates",
          "Electronic proof of delivery on every drop",
        ],
      },
    ],
    results: ["Higher fleet utilization", "Lower cost per km", "Compliant paperwork", "Faster billing"],
    relatedFeatures: ["transportation-management", "shipment-tracking", "epod", "automated-workflows", "scheduling-planning"],
  },

  "warehousing": {
    eyebrow: "Service · Warehousing",
    tagline: "Flexible warehousing with real-time inventory, order processing and stock visibility — from cross-docking to bonded storage.",
    heroImage: "/images/seg-warehousing.svg",
    readTime: "6 min read",
    intro: [
      "A warehouse is either a profit engine or a black box. When stock counts drift and picking runs on memory, fulfillment slows, shrinkage grows, and every audit is a scramble.",
      "A3 Logiware offers flexible warehousing solutions with real-time inventory management, order processing and stock visibility — supporting pick-pack-dispatch workflows, cross-docking and bonded warehousing for efficient fulfillment.",
    ],
    challengesTitle: "The problems warehouse operators run into",
    challenges: [
      {
        problem: "Stock records that never match the shelf",
        answer:
          "Manual counts and disconnected tools breed errors. Real-time inventory tracking with barcode and RFID support ensures precise stock visibility, while automated workflows streamline adjustments and prevent overstocking or shortages.",
        bullets: [
          "Barcode & RFID stock tracking",
          "Automated adjustment workflows",
          "Stock reports and turnover analysis",
        ],
      },
      {
        problem: "Fulfillment that can't keep pace",
        answer:
          "A3 Logiware automates order processing from placement to dispatch — batch processing, partial deliveries and carrier integrations — with the pick-pack-dispatch workflow cutting shipping errors.",
        bullets: [
          "Pick-pack-dispatch workflows",
          "Batch processing and partial deliveries",
          "Same-day, next-day and scheduled fulfillment",
        ],
      },
      {
        problem: "Special cargo, special headaches",
        answer:
          "Perishables and bonded goods need controls generic tools don't have. Cold chain management tracks temperature and humidity in real time; bonded warehousing automates duty calculations and customs compliance.",
        bullets: [
          "Cold chain reports and stock rotation logs",
          "Bonded goods tracked from storage to release",
          "Duty calculation reports and digital licenses",
        ],
      },
    ],
    sections: [
      {
        heading: "Cross-docking and project logistics, scheduled",
        body: "Automated dock scheduling cuts storage time with swift inbound-to-outbound transfers, while project logistics manages resource allocation, vendor coordination and milestone tracking.",
        bullets: [
          "Dock receipts, transfer orders and shipment manifests",
          "Reduced handling time and storage cost",
          "Project plans, equipment logs and milestone reports",
        ],
      },
      {
        heading: "Reporting that finds the slow-moving stock",
        body: "Warehouse performance reports cover order accuracy, processing times and storage efficiency; stock turnover reports flag inventory that's quietly eating margin.",
        bullets: [
          "Customizable warehouse dashboards",
          "Order fulfillment and accuracy metrics",
          "Slow-moving stock identification",
        ],
      },
    ],
    results: ["Accurate inventory", "Faster order fulfillment", "Cold-chain compliance", "Lower storage costs"],
    relatedFeatures: ["warehouse-management", "demand-forecasting", "automated-workflows", "analytics-benchmarking", "reverse-logistics"],
  },

  "packing-relocation": {
    eyebrow: "Service · Packing & Relocation",
    tagline: "Industrial packing and movement — packing crews, materials, weighing and labels managed on one platform.",
    heroImage: "/images/seg-packing-relocation.svg",
    readTime: "5 min read",
    intro: [
      "Packing and relocation jobs live or die on coordination: crews, materials, weights, labels and compliance documents all have to line up on the day.",
      "With A3 Logiware, businesses efficiently plan and execute packing and relocation services — scheduling packing crews, managing equipment and materials inventory, and handling everything from mail and parcels to industrial packing.",
    ],
    challengesTitle: "The problems packing & relocation teams run into",
    challenges: [
      {
        problem: "Crews and materials booked on whiteboards",
        answer:
          "The platform schedules packing crews and manages equipment and materials inventory, so every job has the right people and supplies committed before it starts.",
        bullets: [
          "Packing crew scheduling",
          "Packing materials management",
          "Equipment allocation per job",
        ],
      },
      {
        problem: "Weights and bills that don't agree",
        answer:
          "Integrated weighing enables automated weight capture, real-time verification and accurate weight-based billing — no more disputed invoices.",
        bullets: [
          "Automated weight capture",
          "Real-time weight verification",
          "Accurate weight-based billing",
        ],
      },
      {
        problem: "Parcels and packets slipping through the cracks",
        answer:
          "Mail and packet handling gets automated sorting, real-time tracking and digital proof of delivery; parcel operations add automated booking and carrier rate comparison.",
        bullets: [
          "Automated sorting and tracking for mail & packets",
          "Parcel booking with carrier rate comparison",
          "Digital proof of delivery",
        ],
      },
    ],
    sections: [
      {
        heading: "Labels and compliance at industrial scale",
        body: "Generate and manage carton and dispatch labels with barcodes, QR codes and bulk printing, while packing workflows follow shipping standards with the right documentation.",
        bullets: [
          "Barcode / QR carton and dispatch labels",
          "Bulk label printing for faster dispatch",
          "Packing lists and dangerous goods declarations",
        ],
      },
      {
        heading: "Safe handling, documented",
        body: "ERPNext streamlines industrial packing with workflows and materials management based on shipping standards — customizable packing slips keep every shipment compliant.",
        bullets: [
          "Standards-based packing workflows",
          "Customizable packing slip templates",
          "Compliance-ready shipment records",
        ],
      },
    ],
    results: ["Coordinated crews", "Billing that matches the scale", "Traceable parcels", "Compliant packing"],
    relatedFeatures: ["scheduling-planning", "automated-workflows", "document-management", "epod", "warehouse-management"],
  },

  "air-sea-shipping": {
    eyebrow: "Service · Air / Sea Shipping",
    tagline: "Air cargo and ocean freight with automated scheduling, real-time tracking and efficient freight documentation.",
    heroImage: "/images/seg-air-sea-shipping.svg",
    readTime: "5 min read",
    intro: [
      "International freight multiplies the moving parts: flights and vessels, airway bills and manifests, ports, carriers and customs — each with its own clock.",
      "A3 Logiware simplifies air and sea shipping with automated scheduling, real-time tracking and efficient freight documentation — streamlining customs clearance, minimizing delays and keeping shipping operations transparent.",
    ],
    challengesTitle: "The problems air & sea shippers run into",
    challenges: [
      {
        problem: "Air cargo coordinated across carriers by email",
        answer:
          "A3 Logiware simplifies air cargo with flight scheduling, cargo booking, real-time tracking and airline integration — managing airway bills, cargo manifests, capacity planning and rate management in one place.",
        bullets: [
          "Flight scheduling and cargo booking",
          "Airway bills and cargo manifests",
          "Capacity planning and rate management",
        ],
      },
      {
        problem: "Containers that go quiet mid-ocean",
        answer:
          "Sea freight operations improve with container tracking, vessel scheduling and space reservation management — real-time tracking improves visibility and reduces shipment delays.",
        bullets: [
          "Container tracking and vessel scheduling",
          "Space reservation management",
          "Smooth coordination between ports, warehouses and partners",
        ],
      },
      {
        problem: "Compliance that changes by country",
        answer:
          "Automated notifications cover shipment status, delays, international aviation, customs and security regulations — with centralized document management for shipping records and compliance documents.",
        bullets: [
          "Centralized shipping & compliance documents",
          "Regulation-aware alerts and notifications",
          "Faster cargo movement across multiple carriers",
        ],
      },
    ],
    sections: [
      {
        heading: "One freight file per consignment",
        body: "Booking, documents, tracking events and charges accumulate on a single shipment record — so operations, customer service and billing read from the same page.",
        bullets: [
          "Single record from booking to delivery",
          "Automated workflows reduce manual effort",
          "Freight charges flow straight to invoicing",
        ],
      },
      {
        heading: "Optimize cargo planning across modes",
        body: "With centralized freight management, businesses reduce manual work, optimize cargo planning and improve overall supply chain efficiency for air and ocean freight alike.",
        bullets: [
          "Air + sea legs planned together",
          "Utilization and profitability by lane",
          "Supply-chain-wide visibility",
        ],
      },
    ],
    results: ["Fewer shipment delays", "Transparent operations", "Compliant documentation", "Better cargo utilization"],
    relatedFeatures: ["freight-forwarding", "shipment-tracking", "document-management", "exception-management", "demand-forecasting"],
  },

  "customs-3pl": {
    eyebrow: "Service · Customs & 3PL",
    tagline: "Automated customs clearance and third-party logistics distribution — faster procedures, fewer delays.",
    heroImage: "/images/seg-customs-3pl.svg",
    readTime: "5 min read",
    intro: [
      "Customs is where good shipments go to wait. Manual declarations, misclassified tariffs and missing certificates turn hours into days — and penalties into line items.",
      "A3 Logiware simplifies the customs clearing process with automated document generation, duty calculation and compliance checks — and runs 3PL warehouse, inventory and distribution management in the same system.",
    ],
    challengesTitle: "The problems customs & 3PL operators run into",
    challenges: [
      {
        problem: "Declarations drafted by hand, rejected by customs",
        answer:
          "The system automatically creates import and export documents — customs declarations, permits and certificates of origin — and checks compliance requirements to reduce errors and speed approvals.",
        bullets: [
          "Auto-generated declarations, permits & certificates",
          "Built-in compliance checks",
          "Fewer rejections and resubmissions",
        ],
      },
      {
        problem: "Duty surprises and penalty risk",
        answer:
          "A3 Logiware automatically calculates duties, taxes and tariff codes accurately, staying updated with the latest customs regulations to help businesses avoid penalties.",
        bullets: [
          "Automatic duty & tax calculation",
          "Current tariff codes, always",
          "Denied party screening for secure trade",
        ],
      },
      {
        problem: "3PL clients demanding visibility you can't give",
        answer:
          "3PL operations run with warehouse, inventory and distribution management in one system — automated stock updates, real-time tracking and client-ready reporting.",
        bullets: [
          "Automated stock updates per client",
          "Real-time tracking and reporting",
          "Bills of lading and warehouse receipts managed digitally",
        ],
      },
    ],
    sections: [
      {
        heading: "Connected to customs systems",
        body: "The platform integrates with customs systems for faster processing and smooth data exchange, with compliance reports supporting secure and compliant trade operations.",
        bullets: [
          "Direct customs-system integration",
          "Compliance reports on demand",
          "Full audit trail per consignment",
        ],
      },
      {
        heading: "Distribution as a service, profitably",
        body: "With inventory, billing and distribution on one backbone, 3PL providers give each client accurate stock, timely dispatches and clean invoices — without multiplying headcount.",
        bullets: [
          "Client-wise inventory and billing",
          "Distribution planning and dispatch",
          "Scales across warehouses and branches",
        ],
      },
    ],
    results: ["Faster clearance", "No penalty surprises", "Client-ready reporting", "Scalable 3PL operations"],
    relatedFeatures: ["document-management", "warehouse-management", "shipment-tracking", "analytics-benchmarking", "automated-workflows"],
  },
};

export function getSolutionPage(slug: string) {
  const segment = segments.find((s) => s.slug === slug);
  const page = solutionPages[slug];
  if (!segment || !page) return null;
  return { segment, page };
}

/* ─────────────────────────────────────────────────────────────
   Mobile app pages (/apps/[slug])
   ───────────────────────────────────────────────────────────── */

export type AppScreenKind = "booking" | "qr" | "invoice" | "stat" | "list" | "checklist";
export type AppRow = { label: string; meta?: string; tone?: "ok" | "warn" | "info"; done?: boolean };
export type AppScreen = {
  kind: AppScreenKind;
  title: string;
  value?: string;
  sub?: string;
  total?: string;
  cta?: string;
  rows?: AppRow[];
};
export type AppBlock = { heading: string; body: string; bullets: string[]; screen: AppScreen };
export type AppPage = {
  eyebrow: string;
  tagline: string;
  heroImage: string;
  intro: string;
  highlights: { icon: IconName; label: string }[];
  blocks: AppBlock[];
};

export const appPages: Record<string, AppPage> = {
  "operator": {
    eyebrow: "Operator App",
    tagline: "Trips, bookings and dispatches — approved, assigned and monitored from anywhere.",
    heroImage: "/images/hero-1.svg",
    intro:
      "The Operator App puts the control tower in your pocket. Operators securely log in to view assigned trips, accept or reject requests, and update trip progress in real time — improving coordination and operational efficiency.",
    highlights: [
      { icon: "route", label: "Trips" },
      { icon: "check", label: "Approvals" },
      { icon: "truck", label: "Dispatch" },
      { icon: "shield", label: "Exceptions" },
      { icon: "chart", label: "KPIs" },
      { icon: "chat", label: "Alerts" },
    ],
    blocks: [
      {
        heading: "Every trip, live",
        body: "Assigned trips appear with status, vehicle and driver — updated in real time as the day unfolds.",
        bullets: ["Assigned trips at a glance", "Live progress updates", "Vehicle & driver details"],
        screen: {
          kind: "list",
          title: "Trips · Today",
          rows: [
            { label: "TS-114 · Kochi → Chennai", meta: "On route", tone: "ok" },
            { label: "TS-116 · Kochi → Coimbatore", meta: "Loading", tone: "info" },
            { label: "TS-118 · Airport pickup", meta: "Delayed", tone: "warn" },
          ],
        },
      },
      {
        heading: "Accept or reject in a tap",
        body: "New booking requests arrive with pickup, delivery and vehicle details — approve them before the customer refreshes the page.",
        bullets: ["Booking requests with full detail", "One-tap accept / reject", "Auto-notify customer & driver"],
        screen: {
          kind: "list",
          title: "Booking Requests",
          rows: [
            { label: "BK-3391 · 12 pallets", meta: "New", tone: "info" },
            { label: "BK-3389 · Cold chain", meta: "Accepted", tone: "ok" },
            { label: "BK-3387 · Oversize load", meta: "Review", tone: "warn" },
          ],
        },
      },
      {
        heading: "Dispatch readiness at a glance",
        body: "Pending dispatches, vehicle availability and loading status roll up into one live number set.",
        bullets: ["Pending vs dispatched", "Vehicle availability", "Loading bay status"],
        screen: {
          kind: "stat",
          title: "Dispatch",
          value: "42",
          sub: "shipments today · 6 pending",
          rows: [
            { label: "Vehicles available", meta: "9", tone: "ok" },
            { label: "Bays loading", meta: "3", tone: "info" },
          ],
        },
      },
      {
        heading: "Exceptions come to you",
        body: "Delays, customs holds and breakdowns surface as alerts with owners and clocks — not as tomorrow's surprises.",
        bullets: ["Delay & hold alerts", "Escalation with SLA timers", "Act from the phone"],
        screen: {
          kind: "list",
          title: "Exceptions",
          rows: [
            { label: "AWB 618-2249 · Customs", meta: "2h open", tone: "warn" },
            { label: "TRK-2044 · Breakdown", meta: "Rescue sent", tone: "info" },
            { label: "SO-0864 · Temp alert", meta: "Resolved", tone: "ok" },
          ],
        },
      },
      {
        heading: "The day's numbers, live",
        body: "On-time rate, shipments moved and revenue booked — the KPIs that matter, straight from operations.",
        bullets: ["On-time delivery rate", "Shipments & revenue today", "Branch comparison"],
        screen: {
          kind: "stat",
          title: "Today",
          value: "96%",
          sub: "on-time delivery ▲ 2%",
          rows: [
            { label: "Shipments moved", meta: "128", tone: "ok" },
            { label: "Revenue booked", meta: "₹8.4L", tone: "info" },
          ],
        },
      },
    ],
  },

  "customer": {
    eyebrow: "Customer App",
    tagline: "Booking, live tracking and documents — self-service logistics your customers will actually use.",
    heroImage: "/images/hero-4.svg",
    intro:
      "The Customer App turns every phone into a booking desk. Customers create delivery bookings with pickup and delivery details, select vehicle types, schedule shipments, track them live and download documents — without calling your team.",
    highlights: [
      { icon: "calendar", label: "Book" },
      { icon: "mapPin", label: "Track" },
      { icon: "chart", label: "Invoices" },
      { icon: "book", label: "Documents" },
      { icon: "scan", label: "POD" },
      { icon: "chat", label: "Support" },
    ],
    blocks: [
      {
        heading: "Book a shipment in seconds",
        body: "Pickup, delivery, vehicle type and schedule — a booking flow that takes less time than a phone call.",
        bullets: ["Pickup & delivery details", "Vehicle type selection", "Instant confirmation"],
        screen: { kind: "booking", title: "Book a shipment", value: "Kochi → Chennai", sub: "12 pallets · Closed truck", cta: "Book now" },
      },
      {
        heading: "Track it live, no calls needed",
        body: "In transit, delivered or delayed — every consignment reports its own status in real time.",
        bullets: ["Live status per shipment", "ETA updates", "Delay notifications"],
        screen: {
          kind: "list",
          title: "My Shipments",
          rows: [
            { label: "CNS-1024 · Chennai", meta: "In transit", tone: "info" },
            { label: "CNS-1019 · Bengaluru", meta: "Delivered", tone: "ok" },
            { label: "CNS-1027 · Mumbai", meta: "Delayed", tone: "warn" },
          ],
        },
      },
      {
        heading: "Invoices, itemised and downloadable",
        body: "Freight, handling and surcharges itemised per shipment — downloadable as a PDF whenever finance asks.",
        bullets: ["Itemised freight invoices", "Download PDF anytime", "GST-ready billing"],
        screen: {
          kind: "invoice",
          title: "Invoice #FI-2043",
          total: "₹48,600",
          cta: "Download PDF",
          rows: [
            { label: "Freight · 12 pallets", meta: "₹38,400" },
            { label: "Loading & handling", meta: "₹6,200" },
            { label: "E-way bill & docs", meta: "₹4,000" },
          ],
        },
      },
      {
        heading: "Proof of delivery, on demand",
        body: "Signatures, photos and delivery confirmations are attached to each shipment the moment the driver captures them.",
        bullets: ["Digitally captured POD", "Photo evidence", "Instant availability"],
        screen: { kind: "qr", title: "POD · CNS-1019", sub: "Signed · 14:32, consignee gate", cta: "View POD" },
      },
      {
        heading: "Help that knows your shipment",
        body: "Raise a support request from the shipment itself — context included, resolution faster.",
        bullets: ["In-context support requests", "Live status on tickets", "Notification history"],
        screen: {
          kind: "list",
          title: "Support",
          rows: [
            { label: "Reschedule delivery", meta: "Approved", tone: "ok" },
            { label: "Address change", meta: "In review", tone: "warn" },
            { label: "Extra labour request", meta: "Confirmed", tone: "info" },
          ],
        },
      },
    ],
  },

  "driver": {
    eyebrow: "Driver App",
    tagline: "Trips, navigation and ePOD — everything a driver needs, nothing they don't.",
    heroImage: "/images/hero-2.svg",
    intro:
      "The Driver App gives delivery personnel their day in one screen: trip schedules, delivery instructions, navigation details and assigned shipments — with status updates and proof-of-delivery capture built in.",
    highlights: [
      { icon: "route", label: "Trips" },
      { icon: "mapPin", label: "Navigate" },
      { icon: "sync", label: "Status" },
      { icon: "scan", label: "ePOD" },
      { icon: "chat", label: "Report" },
      { icon: "clock", label: "Attendance" },
    ],
    blocks: [
      {
        heading: "Today's trips, in order",
        body: "Assigned deliveries arrive as an ordered task list — tap one for instructions, contacts and cargo details.",
        bullets: ["Ordered stop list", "Delivery instructions", "Consignee contacts"],
        screen: {
          kind: "checklist",
          title: "My Trips · Today",
          rows: [
            { label: "Stop 1 · Infopark, Kochi", done: true },
            { label: "Stop 2 · Aluva warehouse", done: true },
            { label: "Stop 3 · Thrissur depot", done: false },
            { label: "Stop 4 · Palakkad hub", done: false },
          ],
        },
      },
      {
        heading: "Update status as you roll",
        body: "In Transit, Delivered or Delayed — one tap keeps customers and administrators tracking in real time.",
        bullets: ["One-tap status updates", "Customers notified instantly", "Delay reasons logged"],
        screen: {
          kind: "list",
          title: "Deliveries",
          rows: [
            { label: "DEL-1204 · Infopark", meta: "Delivered", tone: "ok" },
            { label: "DEL-1207 · Aluva", meta: "In transit", tone: "info" },
            { label: "DEL-1210 · Thrissur", meta: "Delayed", tone: "warn" },
          ],
        },
      },
      {
        heading: "Capture proof at the door",
        body: "Signatures, photos and documents upload from the doorstep — the POD is filed before the truck leaves the gate.",
        bullets: ["Signature & photo capture", "Document upload", "Offline-tolerant sync"],
        screen: { kind: "qr", title: "ePOD · DEL-1204", sub: "Capture signature & photo", cta: "Complete delivery" },
      },
      {
        heading: "Report issues from the road",
        body: "Breakdowns, damage or refused deliveries — report with photos and location, and operations sees it immediately.",
        bullets: ["Incident reports with photos", "Location attached", "Straight to the operator"],
        screen: {
          kind: "list",
          title: "Reports",
          rows: [
            { label: "Traffic delay · NH-544", meta: "Logged", tone: "info" },
            { label: "Carton damage · Stop 2", meta: "In review", tone: "warn" },
            { label: "Toll receipt uploaded", meta: "Done", tone: "ok" },
          ],
        },
      },
      {
        heading: "Your day, summed up",
        body: "Deliveries completed, kilometres driven and attendance — captured automatically for HR and payroll.",
        bullets: ["Deliveries completed", "Distance & fuel log", "Feeds HR & payroll"],
        screen: {
          kind: "stat",
          title: "Today",
          value: "11",
          sub: "deliveries completed",
          rows: [
            { label: "Distance", meta: "284 km", tone: "info" },
            { label: "On-time", meta: "10 of 11", tone: "ok" },
          ],
        },
      },
    ],
  },
};

export function getAppPage(slug: string) {
  const app = apps.items.find((a) => a.slug === slug);
  const page = appPages[slug];
  if (!app || !page) return null;
  return { app, page };
}
