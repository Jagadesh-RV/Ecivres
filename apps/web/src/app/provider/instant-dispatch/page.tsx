"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { instantBookingApi } from "../../../lib/api/instant-booking";
import {
  createRealtimeSocket,
  playUrgentDispatchAlert,
  stopUrgentDispatchAlert,
} from "../../../lib/realtime-sound";
import { useAuthStore } from "../../../stores/auth-store";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";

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
  const [actionMsg, setActionMsg] = useState("");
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

  // Keep provider GPS location fresh (< 300s stale cutoff) while online
  const currentOnlineStatus = dashboard?.availability?.onlineStatus;
  useEffect(() => {
    if (currentOnlineStatus !== "ONLINE" && currentOnlineStatus !== "BUSY") return;
    const heartbeat = setInterval(() => {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      if (Number.isFinite(parsedLat) && Number.isFinite(parsedLng)) {
        instantBookingApi
          .updateProviderLocation({ latitude: parsedLat, longitude: parsedLng })
          .catch(() => {});
      }
    }, 60000);
    return () => clearInterval(heartbeat);
  }, [currentOnlineStatus, lat, lng]);

  // Countdown tick for incoming urgent request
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

  // Real-time Socket.IO incoming dispatch listener + ringtone/vibration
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
      setActionMsg(`Provider availability switched to ${onlineStatus}.`);
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Failed updating availability");
    }
  };

  const handleUpdateGps = async (useBrowserGps: boolean) => {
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
          setActionMsg("Live GPS coordinates broadcasted to matching engine.");
          refreshDashboard();
        },
        () => setActionMsg("Browser GPS permission denied — enter coordinates below instead."),
      );
      return;
    }

    try {
      await instantBookingApi.updateProviderLocation({
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
      });
      setActionMsg("Provider location updated.");
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Invalid location coordinates");
    }
  };

  const handleAccept = async (offerId: string) => {
    stopUrgentDispatchAlert();
    try {
      await instantBookingApi.acceptOffer(offerId);
      setIncomingOffer(null);
      setActionMsg("Job accepted! Proceed to En Route when ready.");
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Could not accept offer");
      setIncomingOffer(null);
      refreshDashboard();
    }
  };

  const handleDecline = async (offerId: string) => {
    stopUrgentDispatchAlert();
    try {
      await instantBookingApi.declineOffer(offerId, "Provider busy");
      setIncomingOffer(null);
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Could not decline offer");
    }
  };

  const handleTransition = async (
    requestId: string,
    status: "PROVIDER_EN_ROUTE" | "ARRIVED" | "SERVICE_IN_PROGRESS" | "COMPLETED",
  ) => {
    try {
      await instantBookingApi.transitionStatus(requestId, status);
      setActionMsg(`Job updated to ${status.replace(/_/g, " ")}.`);
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Transition failed");
    }
  };

  const handleCollectCash = async (requestId: string) => {
    try {
      await instantBookingApi.settleRequest(requestId, "CASH");
      setActionMsg("Cash settlement confirmed!");
      refreshDashboard();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || "Settlement failed");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-indigo-600" />
      </div>
    );
  }

  const onlineStatus = dashboard?.availability?.onlineStatus || "OFFLINE";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚡ Instant Dispatch Console</h1>
          <p className="text-xs text-gray-500 mt-1">
            Toggle online presence, broadcast GPS, accept urgent offers (max 3 queued jobs), and track live payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              onlineStatus === "ONLINE"
                ? "bg-emerald-100 text-emerald-800"
                : onlineStatus === "BUSY"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-gray-200 text-gray-700"
            }`}
          >
            Status: {onlineStatus} (Queue {dashboard?.metrics?.activeQueueCount || 0}/
            {dashboard?.metrics?.maxConcurrentJobs || 3})
          </span>
          <Button size="sm" onClick={() => handleToggleStatus("ONLINE")}>
            🟢 Go Online
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleToggleStatus("PAUSED")}>
            ⏸️ Pause
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleToggleStatus("OFFLINE")}>
            ⚫ Go Offline
          </Button>
        </div>
      </div>

      {dashboard?.provider && dashboard.provider.isVerified === false && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-300 text-red-900 text-xs font-medium">
          Verification Pending: Your provider account is not yet verified by an Admin (`isVerified = false`). Only verified providers receive Instant Dispatch requests — approve this account in Admin → Providers.
        </div>
      )}

      {actionMsg && (
        <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-medium">
          {actionMsg}
        </div>
      )}

      {/* URGENT FULL-PROMINENCE INCOMING REQUEST CARD */}
      {incomingOffer && (
        <div className="p-5 rounded-2xl bg-slate-950 text-white border-2 border-amber-400 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold uppercase animate-pulse">
              INCOMING INSTANT SERVICE REQUEST
            </span>
            <span className="text-lg font-mono font-bold text-amber-300">
              Expires in: {countdown}s
            </span>
          </div>

          <div>
            <h2 className="text-xl font-bold">{incomingOffer.categoryName} Required</h2>
            <p className="text-sm text-slate-300">{incomingOffer.serviceName}</p>
            <p className="text-xs text-slate-400 mt-1">{incomingOffer.issueDescription}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-900 p-3 rounded-xl">
            <div>
              <span className="text-slate-400 block">Distance</span>
              <strong className="text-sm">{incomingOffer.distanceKm} km</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Estimated Travel</span>
              <strong className="text-sm">{incomingOffer.estimatedTravelMinutes} mins</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Est. Payout</span>
              <strong className="text-sm text-emerald-400">₹{incomingOffer.indicativePayout}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Duration / Queue</span>
              <strong className="text-sm">
                {incomingOffer.estimatedDurationMinutes}m (Wait {incomingOffer.estimatedWaitMinutes}m)
              </strong>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => handleAccept(incomingOffer.offerId)}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              ACCEPT JOB
            </Button>
            <Button
              variant="outline"
              onClick={() => handleDecline(incomingOffer.offerId)}
              className="flex-1 border-red-400 text-red-300 hover:bg-red-950"
            >
              DECLINE
            </Button>
          </div>
        </div>
      )}

      {/* PROVIDER LOCATION & DISPATCH SETTINGS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Live Location Broadcaster</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="Latitude"
                className="h-9 px-3 rounded-lg border border-gray-300"
              />
              <input
                type="text"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="Longitude"
                className="h-9 px-3 rounded-lg border border-gray-300"
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleUpdateGps(true)}>
                📡 Use Browser GPS
              </Button>
              <Button size="sm" onClick={() => handleUpdateGps(false)}>
                Save Coordinates
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dispatch Preferences & Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span>Service Radius (km):</span>
              <input
                type="number"
                min={1}
                max={40}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Math.min(40, Math.max(1, Number(e.target.value) || 10)))}
                className="w-20 h-8 px-2 rounded border border-gray-300"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={available24x7}
                onChange={(e) => setAvailable24x7(e.target.checked)}
              />
              Available 24/7 for Instant Requests (override weekly schedule)
            </label>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleToggleStatus((onlineStatus === "OFFLINE" ? "ONLINE" : onlineStatus) as any)}
            >
              Save Dispatch Preferences
            </Button>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t text-center">
              <div>
                <span className="text-gray-500 block">Acceptance</span>
                <strong>{dashboard?.provider?.acceptanceRate ?? 100}%</strong>
              </div>
              <div>
                <span className="text-gray-500 block">Completed</span>
                <strong>{dashboard?.provider?.completedInstantJobs ?? 0}</strong>
              </div>
              <div>
                <span className="text-gray-500 block">Instant Net</span>
                <strong>₹{dashboard?.metrics?.netInstantEarnings ?? 0}</strong>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ACTIVE & QUEUED JOBS (MAX 3) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Active & Queued Instant Jobs ({dashboard?.activeJobs?.length || 0}/3)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {dashboard?.activeJobs?.length ? (
            dashboard.activeJobs.map((job: any) => (
              <div
                key={job.id}
                className="p-4 rounded-xl border border-gray-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm">{job.service?.name}</strong>
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold">
                      {job.status}
                    </span>
                  </div>
                  <p className="text-gray-600">
                    Address: {job.customerAddress} {job.landmark ? `(${job.landmark})` : ""}
                  </p>
                  <p className="text-gray-500">
                    Client: {job.customer?.customerProfile?.firstName || job.customer?.email} ·
                    Total: ₹{job.estimatedTotal} ({job.paymentMethod})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {job.status === "ACCEPTED" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "PROVIDER_EN_ROUTE")}>
                      🚗 Start En Route
                    </Button>
                  )}
                  {job.status === "PROVIDER_EN_ROUTE" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "ARRIVED")}>
                      📍 Mark Arrived
                    </Button>
                  )}
                  {job.status === "ARRIVED" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "SERVICE_IN_PROGRESS")}>
                      🛠️ Start Service
                    </Button>
                  )}
                  {job.status === "SERVICE_IN_PROGRESS" && (
                    <Button size="sm" onClick={() => handleTransition(job.id, "COMPLETED")}>
                      ✅ Complete Service
                    </Button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500">No active instant jobs currently in your queue.</p>
          )}
        </CardContent>
      </Card>

      {dashboard?.completedJobs?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Completed Instant Jobs</CardTitle>
          </CardHeader>
          <CardContent className="divide-y text-xs">
            {dashboard.completedJobs.map((job: any) => (
              <div key={job.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <strong>{job.service?.name}</strong> — ₹{job.estimatedTotal} ({job.paymentMethod})
                  <span className="ml-2 text-gray-500">
                    Payment: {job.booking?.payment?.status || "PENDING"}
                  </span>
                </div>
                {job.booking?.payment?.status !== "SUCCESS" && job.paymentMethod === "CASH" && (
                  <Button size="sm" variant="outline" onClick={() => handleCollectCash(job.id)}>
                    Confirm Cash Collected
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
