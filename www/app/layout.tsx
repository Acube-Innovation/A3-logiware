import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/content";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Logistics, Freight & Warehouse Management Platform`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: [
    "logistics ERP",
    "TMS software",
    "warehouse management system",
    "freight forwarding software",
    "fleet management",
    "customs clearance software",
    "3PL software",
    "ERPNext logistics",
    "e-way bill",
    "electronic proof of delivery",
    "A3 Logiware",
    "a3-logistics.ai",
  ],
  authors: [{ name: site.company, url: "https://acubeinnovations.com" }],
  creator: site.company,
  openGraph: {
    type: "website",
    url: site.url,
    title: `${site.name} — All-in-one logistics platform`,
    description: site.description,
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — All-in-one logistics platform`,
    description: site.description,
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "A3 Logiware",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web, iOS, Android",
  description: site.description,
  url: site.url,
  publisher: {
    "@type": "Organization",
    name: site.company,
    url: "https://acubeinnovations.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Vismaya, Infopark Rd, Infopark Campus, Kakkanad",
      addressLocality: "Kochi",
      addressRegion: "Kerala",
      postalCode: "682042",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-62358-66111",
      email: site.email,
      contactType: "sales",
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
        <WhatsAppFloat />
      </body>
    </html>
  );
}
