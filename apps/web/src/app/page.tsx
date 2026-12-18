import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EcivreSLogo } from "@/components/brand/EcivreSLogo";
import { HERO_VISUALS, resolveCategoryVisual } from "@/lib/brand-visuals";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
  Home,
  Truck,
  Laptop,
  Paintbrush,
  Car,
} from "lucide-react";

const POPULAR_CATEGORIES = [
  { name: "Electrical & Wiring", icon: Zap, tone: "bg-role-soft text-role-accent border-role-accent/25" },
  { name: "Plumbing & Pipe Repair", icon: Wrench, tone: "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/25" },
  { name: "Home Cleaning", icon: Sparkles, tone: "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-[var(--status-warning)]/25" },
  { name: "Moving & Packers", icon: Truck, tone: "bg-secondary text-foreground border-border" },
  { name: "HVAC & Appliances", icon: Home, tone: "bg-[var(--status-info-soft)] text-[var(--status-info)] border-[var(--status-info)]/25" },
  { name: "IT & Tech Support", icon: Laptop, tone: "bg-secondary text-foreground border-border" },
  { name: "Painting & Renovation", icon: Paintbrush, tone: "bg-[var(--status-warning-soft)] text-[var(--status-warning)] border-[var(--status-warning)]/25" },
  { name: "Auto Care & Mechanic", icon: Car, tone: "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/25" },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col pb-24">
      {/* Porcelain & Ink Editorial Hero */}
      <section className="relative overflow-hidden hero-mesh pt-16 sm:pt-24 pb-20 border-b border-border">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
              <div className="flex justify-center lg:justify-start">
                <EcivreSLogo variant="full" size="lg" />
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-surface border border-border px-4 py-1.5 text-xs font-bold text-foreground shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-brand-brass animate-pulse" />
                PORCELAIN &amp; INK · 1 KM → 40 KM SMART DISPATCH
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-[-0.035em] text-foreground leading-[1.05]">
                Verified Specialists{" "}
                <span className="text-brand-brass">Dispatched Calmly</span>
                , Or Right On Schedule.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                From urgent electrical repairs to curated home services — EcivreS connects customers, verified providers, operations teams, and enterprises on one quiet, architectural platform.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link href="/customer/instant-booking">
                  <Button variant="brand" size="lg" className="h-12 px-7 text-sm sm:text-base rounded-full">
                    <Zap className="h-4 w-4" />
                    Book Instantly Now
                  </Button>
                </Link>
                <Link href="/customer/services">
                  <Button size="lg" variant="outline" className="h-12 px-6 text-sm sm:text-base rounded-full">
                    <Calendar className="h-4 w-4" />
                    Schedule a Service
                  </Button>
                </Link>
                <Link href="/login/provider">
                  <Button size="lg" variant="ghost" className="h-12 px-5 text-sm sm:text-base rounded-full">
                    Partner Login <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-5 pt-6 max-w-lg mx-auto lg:mx-0 border-t border-border">
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">17+</p>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Verticals</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">1–40 km</p>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Radius Ladder</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tabular-nums">Zero Fee</p>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Pre-Accept Cancel</p>
                </div>
              </div>
            </div>

            {/* Ink Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl ink-panel p-7 shadow-2xl border border-[#2B3435] space-y-5 relative">
                <div className="flex items-center justify-between border-b border-[#2B3435] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#8FBAB4] animate-ping" />
                    <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#C7A77B]">
                      Live Dispatch Radar
                    </span>
                  </div>
                  <span className="text-[11px] font-mono bg-[#252D2E] border border-[#3F4A4C] px-3 py-1 rounded-full text-[#EAE4D9]">
                    Wave 1 · 3 km
                  </span>
                </div>

                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[#222A2B] border border-[#2B3435] p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#527C7A]/20 border border-[#8FBAB4]/30 flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-[#8FBAB4]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#F1F0EA]">Verified Specialist Claimed</p>
                        <p className="text-xs text-[#C7C9C4]">2.4 km away · ★ 4.9 · ETA 9 mins</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#65C394] bg-[#163025] border border-[#65C394]/30 px-2.5 py-1 rounded-full">
                      LOCKED
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#1C2223] border border-[#2B3435] p-4">
                      <p className="text-[10px] text-[#949B98] uppercase tracking-wider font-bold">GPS Privacy</p>
                      <p className="text-sm font-bold mt-1 text-[#F1F0EA]">Jittered Until Accept</p>
                    </div>
                    <div className="rounded-xl bg-[#1C2223] border border-[#2B3435] p-4">
                      <p className="text-[10px] text-[#949B98] uppercase tracking-wider font-bold">Active Queue</p>
                      <p className="text-sm font-bold mt-1 text-[#F1F0EA]">Up to 3 Concurrent Jobs</p>
                    </div>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-[#949B98]">
                  <span>Single-Winner Atomic Concurrency</span>
                  <Link href="/register" className="text-[#C7A77B] hover:text-white font-bold inline-flex items-center gap-1">
                    Try Now <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Service Verticals */}
      <section className="container mx-auto px-4 sm:px-6 max-w-6xl pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-brass">Curated Catalog</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-foreground mt-1">
              Explore Every Service Vertical
            </h2>
          </div>
          <Link href="/customer/services" className="text-sm font-bold text-foreground hover:text-brand-brass inline-flex items-center gap-1.5">
            Browse Full Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const visualUrl = resolveCategoryVisual(cat.name);
            return (
              <Link
                key={cat.name}
                href="/customer/instant-booking"
                className="group relative overflow-hidden rounded-2xl border border-border bg-card hover:border-brand-brass hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <div className="relative h-28 w-full overflow-hidden border-b border-border/60">
                  <img
                    src={visualUrl}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141819]/75 via-[#141819]/15 to-transparent" />
                  <div className={`absolute bottom-2.5 left-3 h-9 w-9 rounded-xl border backdrop-blur-sm flex items-center justify-center shadow-sm ${cat.tone}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <h3 className="font-bold text-foreground text-sm sm:text-base">{cat.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    Instant &amp; Scheduled <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Architectural Guarantees */}
      <section className="container mx-auto px-4 sm:px-6 max-w-6xl pt-24">
        <div className="rounded-3xl ink-panel p-8 sm:p-12 border border-[#2B3435] shadow-2xl">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8FBAB4]">Enterprise Standards</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] mt-1 text-[#F1F0EA]">
              Built For Speed, Privacy &amp; Accountability
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#1C2223] border border-[#2B3435] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-[#527C7A]/20 border border-[#8FBAB4]/30 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-[#8FBAB4]" />
              </div>
              <h3 className="text-lg font-bold text-[#F1F0EA]">Verified Professionals</h3>
              <p className="text-sm text-[#C7C9C4] leading-relaxed">
                Admin-verified specialists with ~550m jittered discovery pins pre-accept and live route tracking strictly during active jobs.
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2223] border border-[#2B3435] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-[#647D63]/20 border border-[#A2BD98]/30 flex items-center justify-center">
                <Clock className="h-5 w-5 text-[#A2BD98]" />
              </div>
              <h3 className="text-lg font-bold text-[#F1F0EA]">Wave Expansion Dispatch</h3>
              <p className="text-sm text-[#C7C9C4] leading-relaxed">
                Controlled simultaneous matching expands 1 → 3 → 5 → 10 → 20 → 40 km ranked by real distance and partner rating.
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2223] border border-[#2B3435] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-[#96764D]/20 border border-[#C7A77B]/30 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-[#C7A77B]" />
              </div>
              <h3 className="text-lg font-bold text-[#F1F0EA]">Post-Service Settlement</h3>
              <p className="text-sm text-[#C7C9C4] leading-relaxed">
                Pay after completion via Cash or Online Stripe checkout with transparent itemized fees and fair cancellation safeguards.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
