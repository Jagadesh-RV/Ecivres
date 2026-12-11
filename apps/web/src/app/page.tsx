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
  Bug,
  Car,
} from "lucide-react";

const POPULAR_CATEGORIES = [
  { name: "Electrical & Wiring", icon: Zap, tone: "bg-amber-50 text-amber-600 border-amber-200/70" },
  { name: "Plumbing & Pipe Repair", icon: Wrench, tone: "bg-sky-50 text-sky-600 border-sky-200/70" },
  { name: "Home Cleaning", icon: Sparkles, tone: "bg-emerald-50 text-emerald-600 border-emerald-200/70" },
  { name: "Moving & Packers", icon: Truck, tone: "bg-indigo-50 text-indigo-600 border-indigo-200/70" },
  { name: "HVAC & Appliances", icon: Home, tone: "bg-violet-50 text-violet-600 border-violet-200/70" },
  { name: "IT & Tech Support", icon: Laptop, tone: "bg-slate-100 text-slate-700 border-slate-200" },
  { name: "Painting & Renovation", icon: Paintbrush, tone: "bg-rose-50 text-rose-600 border-rose-200/70" },
  { name: "Auto Care & Mechanic", icon: Car, tone: "bg-teal-50 text-teal-600 border-teal-200/70" },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col pb-20">
      {/* Flagship Hero Section */}
      <section className="relative overflow-hidden hero-mesh pt-16 sm:pt-24 pb-20 border-b border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-indigo-200/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live On-Demand Dispatch · 1 km → 40 km Smart Matching
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Trusted Pros On-Demand,{" "}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 bg-clip-text text-transparent">
                  Or Right on Schedule.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Book verified electricians, movers, cleaners, and specialists in seconds. Watch nearby pros get matched instantaneously or lock in an exact calendar slot with zero upfront hassle.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link href="/customer/instant-booking">
                  <Button size="lg" className="h-12 px-6 text-sm sm:text-base shadow-md shadow-indigo-600/25">
                    <Zap className="h-4 w-4 text-amber-300" />
                    Book Instantly Now
                  </Button>
                </Link>
                <Link href="/customer/services">
                  <Button size="lg" variant="outline" className="h-12 px-6 text-sm sm:text-base bg-white">
                    <Calendar className="h-4 w-4 text-indigo-600" />
                    Schedule a Service
                  </Button>
                </Link>
                <Link href="/provider">
                  <Button size="lg" variant="ghost" className="h-12 px-5 text-sm sm:text-base">
                    Partner Portal <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg mx-auto lg:mx-0 border-t border-slate-200/80">
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums">17+</p>
                  <p className="text-xs text-slate-500 font-medium">Service Categories</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums">1–40 km</p>
                  <p className="text-xs text-slate-500 font-medium">Dynamic Radius Ladder</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums">Cash / Card</p>
                  <p className="text-xs text-slate-500 font-medium">Pay After Completion</p>
                </div>
              </div>
            </div>

            {/* Interactive Telemetry Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-slate-950 text-white p-6 shadow-2xl border border-slate-800 space-y-5 relative">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-xs font-bold tracking-wider uppercase text-emerald-400">
                      Live Dispatch Engine
                    </span>
                  </div>
                  <span className="text-[11px] font-mono bg-slate-900 border border-slate-700 px-2.5 py-0.5 rounded-full text-slate-300">
                    Wave 1 · 3 km
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-indigo-400" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Nearby Verified Pro Matched</p>
                        <p className="text-xs text-slate-400">Distance 2.4 km • ★ 4.9 • ETA 9 mins</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                      ACCEPTED
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5">
                      <p className="text-[11px] text-slate-400 uppercase font-semibold">Privacy Guard</p>
                      <p className="text-sm font-bold mt-1 text-slate-100">Exact GPS Post-Accept</p>
                    </div>
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5">
                      <p className="text-[11px] text-slate-400 uppercase font-semibold">Provider Queue</p>
                      <p className="text-sm font-bold mt-1 text-slate-100">Up to 3 Active Jobs</p>
                    </div>
                  </div>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
                  <span>Atomic Lock · Single Winner Guarantee</span>
                  <Link href="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold inline-flex items-center gap-1">
                    Try Live <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="container mx-auto px-4 sm:px-6 max-w-6xl pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Marketplace Catalog</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
              Explore Every Service Vertical
            </h2>
          </div>
          <Link href="/customer/services" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
            Browse all services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {POPULAR_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href="/customer/instant-booking"
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className={`h-11 w-11 rounded-xl border flex items-center justify-center mb-4 transition-transform group-hover:scale-105 ${cat.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">{cat.name}</h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  Instant & Scheduled <ArrowRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Why EcivreS */}
      <section className="container mx-auto px-4 sm:px-6 max-w-6xl pt-24">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-12 border border-slate-800 shadow-xl">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">Built for Reliability</p>
            <h2 className="text-3xl font-extrabold tracking-tight mt-1">Enterprise-Grade Marketplace Guarantees</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <h3 className="text-lg font-bold">Verified Professionals</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Admin-vetted providers with privacy-protected approximate pre-accept pins and live tracking only after acceptance.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Clock className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="text-lg font-bold">Controlled Wave Dispatch</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Automatic 1 → 40 km search expansion ranked by live distance and ratings with concurrent first-accept locking.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-amber-400" />
              </div>
              <h3 className="text-lg font-bold">Transparent Settlement</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Clear upfront estimates with post-service Cash or Online card checkout and fair cancellation protections.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
