import Link from "next/link";
import { Button } from "@/components/ui/button";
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
  { name: "Electrical & Wiring", icon: Zap, tone: "bg-[#FFF1ED] text-[#E14D2A] border-[#FAD4C8]" },
  { name: "Plumbing & Pipe Repair", icon: Wrench, tone: "bg-teal-50 text-teal-700 border-teal-200" },
  { name: "Home Cleaning", icon: Sparkles, tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { name: "Moving & Packers", icon: Truck, tone: "bg-[#EFECE4] text-[#141416] border-[#DDD6C8]" },
  { name: "HVAC & Appliances", icon: Home, tone: "bg-[#FFF1ED] text-[#C93F1E] border-[#FAD4C8]" },
  { name: "IT & Tech Support", icon: Laptop, tone: "bg-[#EFECE4] text-[#141416] border-[#DDD6C8]" },
  { name: "Painting & Renovation", icon: Paintbrush, tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { name: "Auto Care & Mechanic", icon: Car, tone: "bg-teal-50 text-teal-700 border-teal-200" },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col pb-24">
      {/* Editorial Obsidian & Alabaster Hero */}
      <section className="relative overflow-hidden hero-mesh pt-16 sm:pt-24 pb-20 border-b border-[#E5DFD3]">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E5DFD3] px-4 py-1.5 text-xs font-bold text-[#141416] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#E14D2A] animate-pulse" />
                ON-DEMAND DISPATCH · 1 KM → 40 KM SMART MATCHING
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-[-0.035em] text-[#141416] leading-[1.05]">
                Verified Specialists{" "}
                <span className="text-[#E14D2A]">Dispatched Instantly</span>
                , Or Right On Schedule.
              </h1>

              <p className="text-base sm:text-lg text-[#66635B] max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                From urgent electrical faults to curated home moves — EcivreS connects you with background-verified experts using real-time geospatial wave dispatch and post-service Cash or Stripe checkout.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link href="/customer/instant-booking">
                  <Button variant="accent" size="lg" className="h-12 px-7 text-sm sm:text-base rounded-full">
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

              <div className="grid grid-cols-3 gap-5 pt-6 max-w-lg mx-auto lg:mx-0 border-t border-[#E5DFD3]">
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#141416] tabular-nums">17+</p>
                  <p className="text-[11px] uppercase tracking-wider text-[#66635B] font-bold">Verticals</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#141416] tabular-nums">1–40 km</p>
                  <p className="text-[11px] uppercase tracking-wider text-[#66635B] font-bold">Radius Ladder</p>
                </div>
                <div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#141416] tabular-nums">Zero Fee</p>
                  <p className="text-[11px] uppercase tracking-wider text-[#66635B] font-bold">Pre-Accept Cancel</p>
                </div>
              </div>
            </div>

            {/* Obsidian Telemetry Terminal */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl obsidian-panel text-[#FAF8F4] p-7 shadow-2xl border border-[#26282E] space-y-5 relative">
                <div className="flex items-center justify-between border-b border-[#26282E] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#E14D2A] animate-ping" />
                    <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#FF8A6B]">
                      Live Dispatch Radar
                    </span>
                  </div>
                  <span className="text-[11px] font-mono bg-[#22242A] border border-[#32353E] px-3 py-1 rounded-full text-[#D6D2C9]">
                    Wave 1 · 3 km
                  </span>
                </div>

                <div className="space-y-3.5">
                  <div className="rounded-2xl bg-[#1D1F24] border border-[#2C2F37] p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#E14D2A]/15 border border-[#E14D2A]/30 flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-[#FF8A6B]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Verified Specialist Claimed</p>
                        <p className="text-xs text-[#A19E95]">2.4 km away · ★ 4.9 · ETA 9 mins</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-teal-300 bg-teal-500/15 border border-teal-500/30 px-2.5 py-1 rounded-full">
                      LOCKED
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#191B20] border border-[#282A31] p-4">
                      <p className="text-[10px] text-[#A19E95] uppercase tracking-wider font-bold">GPS Privacy</p>
                      <p className="text-sm font-bold mt-1">Jittered Until Accept</p>
                    </div>
                    <div className="rounded-xl bg-[#191B20] border border-[#282A31] p-4">
                      <p className="text-[10px] text-[#A19E95] uppercase tracking-wider font-bold">Active Queue</p>
                      <p className="text-sm font-bold mt-1">Up to 3 Concurrent Jobs</p>
                    </div>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-[#A19E95]">
                  <span>Single-Winner Atomic Concurrency</span>
                  <Link href="/register" className="text-[#FF8A6B] hover:text-white font-bold inline-flex items-center gap-1">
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
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E14D2A]">Curated Catalog</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[#141416] mt-1">
              Explore Every Service Vertical
            </h2>
          </div>
          <Link href="/customer/services" className="text-sm font-bold text-[#141416] hover:text-[#E14D2A] inline-flex items-center gap-1.5">
            Browse Full Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href="/customer/instant-booking"
                className="group rounded-2xl border border-[#E5DFD3] bg-white p-5 hover:border-[#141416] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className={`h-11 w-11 rounded-xl border flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${cat.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-[#141416] text-sm sm:text-base">{cat.name}</h3>
                <p className="text-xs text-[#66635B] mt-1 flex items-center gap-1">
                  Instant & Scheduled <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Obsidian Architectural Guarantees */}
      <section className="container mx-auto px-4 sm:px-6 max-w-6xl pt-24">
        <div className="rounded-3xl obsidian-panel text-[#FAF8F4] p-8 sm:p-12 border border-[#26282E] shadow-2xl">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-400">Enterprise Standards</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] mt-1">
              Built For Speed, Privacy & Accountability
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#191B20] border border-[#282A31] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-teal-400" />
              </div>
              <h3 className="text-lg font-bold">Verified Professionals</h3>
              <p className="text-sm text-[#A19E95] leading-relaxed">
                Admin-verified specialists with ~550m jittered discovery pins pre-accept and live route tracking strictly during active jobs.
              </p>
            </div>

            <div className="rounded-2xl bg-[#191B20] border border-[#282A31] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-[#E14D2A]/15 border border-[#E14D2A]/30 flex items-center justify-center">
                <Clock className="h-5 w-5 text-[#FF8A6B]" />
              </div>
              <h3 className="text-lg font-bold">Wave Expansion Dispatch</h3>
              <p className="text-sm text-[#A19E95] leading-relaxed">
                Controlled simultaneous matching expands 1 → 3 → 5 → 10 → 20 → 40 km ranked by real distance and partner rating.
              </p>
            </div>

            <div className="rounded-2xl bg-[#191B20] border border-[#282A31] p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold">Post-Service Settlement</h3>
              <p className="text-sm text-[#A19E95] leading-relaxed">
                Pay after completion via Cash or Online Stripe checkout with transparent itemized fees and fair cancellation safeguards.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
