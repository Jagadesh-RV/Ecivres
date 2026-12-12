"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Zap,
  MapPin,
  Radio,
  CheckCircle2,
  XCircle,
  Navigation,
  ShieldAlert,
  Play,
  Flag,
  Wallet,
  Compass,
} from "lucide-react";
import { instantBookingApi } from "../../../lib/api/instant-booking";
import {
  createRealtimeSocket,
  playUrgentDispatchAlert,
  stopUrgentDispatchAlert,
} from "../../../lib/realtime-sound";
import { useAuthStore } from "../../../stores/auth-store";
import { Button } from "../../../components/ui/button";
import { PageSkeleton } from "../../../components/ui/page-header";

const PRESET_COORDS = [
  { label: "Salem (11.6632, 78.1529)", lat: "11.6632", lng: "78.1529" },
  { label: "Bengaluru (12.9716, 77.5946)", lat: "12.9716", lng: "77.5946" },
  { label: "Chennai (13.0827, 80.2707)", lat: "13.0827", lng: "80.2707" },
];

export default function ProviderInstantDispatchPage() {
  const { user } = useAuthStore();
  const [dashboard, setDashboard] = useState<any>(null);
  const [incomingOffer, setIncomingOffer] = useState<any>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [lat, setLat] = useState<string>("12.9716");
  const [lng, setLng] = useState<string>("77.5946");
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [available24x7, setAvailable24x7] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastHeartbeat, setLastHeartbeat] = useState<string | null>(null);
  const initializedRef = useRef(false);
  const lastAlertedOfferRef = useRef<string | null>(null);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await instantBookingApi.getProviderDashboard();
      setDashboard(data);
      if (!initializedRef.current) {
        if (data?.availability) {
          setRadiusKm(data.availability.serviceRadiusKm ?? 10);
          setAvailable24x7(Boolean(data.availability.available24x7));
        }
        if (data?.location) {
          setLat(String(data.location.latitude));
          setLng(String(data.location.longitude));
        }
        initializedRef.current = true;
      }
      if (data?.pendingOffers?.length > 0) {
        const top = data.pendingOffers[0];
        setIncomingOffer(top);
        setCountdown(top.expiresInSeconds || 20);
        if (lastAlertedOfferRef.current !== top.offerId) {
          lastAlertedOfferRef.current = top.offerId;
          playUrgentDispatchAlert();
        }
      }
    } catch (err) {
      console.error("Failed loading provider instant dispatch dashboard", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
    const pollTimer = setInterval(() => {
      refreshDashboard();
    }, 4000);
    return () => clearInterval(pollTimer);
  }, [refreshDashboard]);

  // Automatic 60s GPS heartbeat while ONLINE or BUSY so location never goes stale (> 300s)
  const currentOnlineStatus = dashboard?.availability?.onlineStatus;
  useEffect(() => {
    if (currentOnlineStatus !== "ONLINE" && currentOnlineStatus !== "BUSY") return;
    const heartbeat = setInterval(() => {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
        instantBookingApi
          .updateProviderLocation({ latitude: parsedLat, longitude: parsedLng })
          .then(() => setLastHeartbeat(new Date().toLocaleTimeString()))
          .catch(() => {});
      }
    }, 60000);
    return () => clearInterval(heartbeat);
  }, [currentOnlineStatus, lat, lng]);

  useEffect(() => {
    if (!incomingOffer) {
      stopUrgentDispatchAlert();
      return;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          stopUrgentDispatchAlert();
          setIncomingOffer(null);
          refreshDashboard();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [incomingOffer, refreshDashboard]);

  useEffect(() => {
    if (!user?.id) return;
    const socket = createRealtimeSocket();
    socket.on("connect", () => {
      socket.emit("joinUserRoom", { userId: user.id });
    });

    socket.on("instant.offer.received", (offer: any) => {
      setIncomingOffer(offer);
      setCountdown(offer.expiresInSeconds || 25);
      playUrgentDispatchAlert();
      refreshDashboard();
    });

    socket.on("instant.offer.withdrawn", (payload: any) => {
      setIncomingOffer((curr: any) => {
        if (curr && curr.offerId === payload.offerId) {
          stopUrgentDispatchAlert();
          return null;
        }
        return curr;
      });
      refreshDashboard();
    });

    socket.on("instant.booking.updated", () => {
      refreshDashboard();
    });

    return () => {
      stopUrgentDispatchAlert();
      socket.disconnect();
    };
  }, [user?.id, refreshDashboard]);

  const handleToggleStatus = async (onlineStatus: "ONLINE" | "OFFLINE" | "PAUSED") => {
    try {
      await instantBookingApi.updateProviderAvailability({
        onlineStatus,
        serviceRadiusKm: radiusKm,
        available24x7,
        maxConcurrentJobs: 3,
      });
      toast.success(`Dispatch status set to ${onlineStatus} (${radiusKm} km radius).`);
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed updating availability");
    }
  };

  const handleUpdateGps = async (useBrowserGps: boolean, overrideLat?: string, overrideLng?: string) => {
    if (useBrowserGps && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          setLat(pos.coords.latitude.toFixed(6));
          setLng(pos.coords.longitude.toFixed(6));
          await instantBookingApi.updateProviderLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
          });
          setLastHeartbeat(new Date().toLocaleTimeString());
          toast.success("Live GPS coordinates broadcasted to matching engine.");
          refreshDashboard();
        },
        () => toast.error("Browser GPS permission declined — select a preset or enter coordinates."),
      );
      return;
    }

    const targetLat = parseFloat(overrideLat ?? lat);
    const targetLng = parseFloat(overrideLng ?? lng);
    try {
      await instantBookingApi.updateProviderLocation({
        latitude: targetLat,
        longitude: targetLng,
      });
      setLastHeartbeat(new Date().toLocaleTimeString());
      toast.success(`GPS coordinates updated (${targetLat.toFixed(4)}, ${targetLng.toFixed(4)}).`);
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Invalid location coordinates");
    }
  };

  const handleAccept = async (offerId: string) => {
    stopUrgentDispatchAlert();
    try {
      await instantBookingApi.acceptOffer(offerId);
      setIncomingOffer(null);
      toast.success("Instant job claimed! Head to Active Queue to start travel.");
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Could not accept offer");
      setIncomingOffer(null);
      refreshDashboard();
    }
  };

  const handleDecline = async (offerId: string) => {
    stopUrgentDispatchAlert();
    try {
      await instantBookingApi.declineOffer(offerId, "Provider busy");
      setIncomingOffer(null);
      toast.info("Offer declined; routing to next nearby pro.");
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Could not decline offer");
    }
  };

  const handleTransition = async (
    requestId: string,
    status: "PROVIDER_EN_ROUTE" | "ARRIVED" | "SERVICE_IN_PROGRESS" | "COMPLETED",
  ) => {
    try {
      await instantBookingApi.transitionStatus(requestId, status);
      toast.success(`Booking transitioned to ${status.replace(/_/g, " ")}.`);
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Transition failed");
    }
  };

  const handleCollectCash = async (requestId: string) => {
    try {
      await instantBookingApi.settleRequest(requestId, "CASH");
      toast.success("Cash settlement recorded!");
      refreshDashboard();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Settlement failed");
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={2} />;
  }

  const onlineStatus = dashboard?.availability?.onlineStatus || "OFFLINE";

  return (
    <div className="space-y-6">
      {/* Dark Command Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-6 shadow-lg border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                onlineStatus === "ONLINE"
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                  : onlineStatus === "BUSY"
                    ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
                    : "bg-slate-800 text-slate-300 border-slate-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  onlineStatus === "ONLINE"
                    ? "bg-emerald-400 animate-pulse"
                    : onlineStatus === "BUSY"
                      ? "bg-amber-400"
                      : "bg-slate-400"
                }`}
              />
              {onlineStatus} · Queue {dashboard?.metrics?.activeQueueCount || 0}/
              {dashboard?.metrics?.maxConcurrentJobs || 3}
            </span>
            {lastHeartbeat && (
              <span className="text-[11px] text-slate-400 font-mono">
                GPS Sync: {lastHeartbeat}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            Instant Dispatch Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Broadcast live coordinates, manage your 1–40 km coverage zone, and accept urgent jobs in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
            onClick={() => handleToggleStatus("ONLINE")}
          >
            Go Online
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
            onClick={() => handleToggleStatus("PAUSED")}
          >
            Pause
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-slate-200 hover:bg-white/20 hover:text-white"
            onClick={() => handleToggleStatus("OFFLINE")}
          >
            Go Offline
          </Button>
        </div>
      </div>

      {dashboard?.provider && dashboard.provider.isVerified === false && (
        <div className="rounded-2xl bg-red-50 border border-red-300 p-4 flex items-start gap-3 text-red-900">
          <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-extrabold">Verification Pending — Live Requests Blocked</p>
            <p>
              Your provider profile currently has <code className="font-mono font-bold">isVerified = false</code>. Approve this partner once in{" "}
              <Link href="/admin/providers" className="underline font-bold">
                Admin → Provider Verification
              </Link>{" "}
              to receive live instant offers.
            </p>
          </div>
        </div>
      )}

      {/* URGENT INCOMING REQUEST OVERLAY */}
      {incomingOffer && (
        <div className="rounded-3xl bg-slate-950 text-white border-2 border-amber-400 shadow-2xl p-6 space-y-5 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider">
              <Radio className="h-3.5 w-3.5 animate-ping" />
              Incoming Instant Request
            </span>
            <span className="text-xl font-mono font-extrabold text-amber-300 tabular-nums">
              {countdown}s remaining
            </span>
          </div>

          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-1000"
              style={{ width: `${Math.min(100, (countdown / 25) * 100)}%` }}
            />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold">{incomingOffer.categoryName} Required</h2>
            <p className="text-sm font-semibold text-indigo-300 mt-0.5">{incomingOffer.serviceName}</p>
            <p className="text-xs text-slate-300 mt-1">{incomingOffer.issueDescription}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-900 border border-slate-800 p-4 rounded-2xl">
            <div>
              <span className="text-slate-400 block">Distance</span>
              <strong className="text-base tabular-nums">{incomingOffer.distanceKm} km</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Est. Travel</span>
              <strong className="text-base tabular-nums">{incomingOffer.estimatedTravelMinutes} mins</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Indicative Payout</span>
              <strong className="text-base text-emerald-400 tabular-nums">₹{incomingOffer.indicativePayout}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Duration / Wait</span>
              <strong className="text-base tabular-nums">
                {incomingOffer.estimatedDurationMinutes}m (Wait {incomingOffer.estimatedWaitMinutes}m)
              </strong>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              onClick={() => handleAccept(incomingOffer.offerId)}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base"
            >
              <CheckCircle2 className="h-5 w-5" />
              ACCEPT REQUEST
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => handleDecline(incomingOffer.offerId)}
              className="flex-1 border-red-500/40 bg-red-950/30 text-red-300 hover:bg-red-950 hover:text-white"
            >
              <XCircle className="h-5 w-5" />
              DECLINE
            </Button>
          </div>
        </div>
      )}

      {/* GPS & PREFERENCES GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-600" />
              Live Location Broadcaster
            </h3>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              60s Auto Heartbeat
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Latitude</label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500 block mb-1">Longitude</label>
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => handleUpdateGps(true)}>
              <Compass className="h-3.5 w-3.5" />
              Use Browser GPS
            </Button>
            <Button size="sm" onClick={() => handleUpdateGps(false)}>
              Save Coordinates
            </Button>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-400 mb-2">Quick City Test Presets:</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COORDS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setLat(p.lat);
                    setLng(p.lng);
                    handleUpdateGps(false, p.lat, p.lng);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 rounded-lg transition-colors cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <h3 className="text-base font-extrabold text-slate-900">Dispatch Coverage & Telemetry</h3>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">Service Radius</span>
              <span className="text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full tabular-nums">
                {radiusKm} km
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value) || 10)}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">
              Available 24/7 (Override Weekly Hours)
            </span>
            <input
              type="checkbox"
              checked={available24x7}
              onChange={(e) => setAvailable24x7(e.target.checked)}
              className="h-4 w-4 accent-indigo-600 rounded"
            />
          </label>

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              handleToggleStatus((onlineStatus === "OFFLINE" ? "ONLINE" : onlineStatus) as any)
            }
          >
            Save Dispatch Preferences
          </Button>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[11px] text-slate-500 block">Acceptance</span>
              <strong className="text-base font-extrabold text-slate-900 tabular-nums">
                {dashboard?.provider?.acceptanceRate ?? 100}%
              </strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[11px] text-slate-500 block">Completed</span>
              <strong className="text-base font-extrabold text-slate-900 tabular-nums">
                {dashboard?.provider?.completedInstantJobs ?? 0}
              </strong>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50">
              <span className="text-[11px] text-emerald-700 block">Instant Net</span>
              <strong className="text-base font-extrabold text-emerald-800 tabular-nums">
                ₹{dashboard?.metrics?.netInstantEarnings ?? 0}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ACTIVE & QUEUED JOBS */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            Active & Queued Instant Jobs ({dashboard?.activeJobs?.length || 0}/3)
          </h3>
          <span className="text-xs text-slate-500">Max 3 concurrent jobs supported</span>
        </div>

        {dashboard?.activeJobs?.length ? (
          <div className="space-y-3">
            {dashboard.activeJobs.map((job: any) => (
              <div
                key={job.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-extrabold text-slate-900">{job.service?.name}</strong>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                      {job.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Address: {job.customerAddress} {job.landmark ? `(${job.landmark})` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    Client: {job.customer?.customerProfile?.firstName || job.customer?.email} ·
                    Total: ₹{job.estimatedTotal} ({job.paymentMethod})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {job.status === "ACCEPTED" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "PROVIDER_EN_ROUTE")}>
                      <Navigation className="h-3.5 w-3.5" /> Start En Route
                    </Button>
                  )}
                  {job.status === "PROVIDER_EN_ROUTE" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "ARRIVED")}>
                      <Flag className="h-3.5 w-3.5" /> Mark Arrived
                    </Button>
                  )}
                  {job.status === "ARRIVED" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "SERVICE_IN_PROGRESS")}>
                      <Play className="h-3.5 w-3.5" /> Start Service
                    </Button>
                  )}
                  {job.status === "SERVICE_IN_PROGRESS" && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => handleTransition(job.id, "COMPLETED")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete Service
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-4">
            No active instant jobs currently in your queue. Stay online to receive nearby requests.
          </p>
        )}
      </div>

      {dashboard?.completedJobs?.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
          <h3 className="text-base font-extrabold text-slate-900">Recent Completed Instant Jobs</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {dashboard.completedJobs.map((job: any) => (
              <div key={job.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-slate-900">{job.service?.name}</strong> — ₹{job.estimatedTotal} ({job.paymentMethod})
                  <span className="ml-2 text-slate-500">
                    Payment: {job.booking?.payment?.status || "PENDING"}
                  </span>
                </div>
                {job.booking?.payment?.status !== "SUCCESS" && job.paymentMethod === "CASH" && (
                  <Button size="xs" variant="outline" onClick={() => handleCollectCash(job.id)}>
                    <Wallet className="h-3.5 w-3.5" /> Confirm Cash Collected
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
