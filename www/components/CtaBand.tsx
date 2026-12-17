import { Icons } from "./icons";
import { ScheduleDemoButton } from "./DemoScheduler";

export function CtaBand() {
  return (
    <section className="section">
      <div className="container-px">
        <div className="relative overflow-hidden rounded-xl2 bg-brand-gradient px-8 py-14 text-center shadow-card sm:px-16">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
          <div className="absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-sky/30 blur-3xl" />
          <h2 className="relative mx-auto max-w-2xl text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            Ready to run your logistics on one platform?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/90">
            Join freight, warehousing and 3PL operators modernizing operations with
            A3 Logiware and the power of ERPNext behind them.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <ScheduleDemoButton className="btn bg-white px-7 py-3.5 text-base font-semibold text-orange-dark hover:bg-white/90">
              Schedule a demo
            </ScheduleDemoButton>
            <a href="/#features" className="btn-sky px-7 py-3.5 text-base">
              <Icons.sparkles className="h-4 w-4" />
              Explore the platform
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
