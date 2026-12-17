import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Features } from "@/components/Features";
import { Solutions } from "@/components/Solutions";
import { Portals } from "@/components/Portals";
import { Platform } from "@/components/Platform";
import { Integrations } from "@/components/Integrations";
import { Pricing } from "@/components/Pricing";
import { MobileApps } from "@/components/MobileApps";
import { CtaBand } from "@/components/CtaBand";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Solutions />
        <Portals />
        <Platform />
        <Integrations />
        <Pricing />
        <MobileApps />
        <CtaBand />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
