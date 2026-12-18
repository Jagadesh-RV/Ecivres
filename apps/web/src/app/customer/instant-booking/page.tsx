"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Zap,
  MapPin,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Banknote,
  CreditCard,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Phone,
  Compass,
} from "lucide-react";
import { client } from "../../../lib/axios";
import { instantBookingApi } from "../../../lib/api/instant-booking";
import { createRealtimeSocket } from "../../../lib/realtime-sound";
import { useAuthStore } from "../../../stores/auth-store";
import { InteractiveOsmMap, MapProviderPin } from "../../../components/Maps/InteractiveOsmMap";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";

export default function CustomerInstantBookingPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);

  // Step 1: Service selection
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [requirementsNote, setRequirementsNote] = useState("");
  const [photoUrlsText, setPhotoUrlsText] = useState("");

  // Step 2: Location
  const [latitude, setLatitude] = useState<number>(12.9716);
  const [longitude, setLongitude] = useState<number>(77.5946);
  const [customerAddress, setCustomerAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [instructions, setInstructions] = useState("");
  const [locationError, setLocationError] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [saveAddressChecked, setSaveAddressChecked] = useState(false);

  // Step 3: Nearby Providers
  const [discovery, setDiscovery] = useState<any>(null);
  const [isDiscovering, setIsDiscovering] = useState(false);

  // Step 4 & 5: Booking + Live Dispatch/Tracking
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "ONLINE">("CASH");
  const [activeRequest, setActiveRequest] = useState<any>(null);
  const [liveProviderPin, setLiveProviderPin] = useState<MapProviderPin | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [settlementMsg, setSettlementMsg] = useState("");

  const loadInitialData = useCallback(async () => {
    try {
      setError("");
      const [catRes, svcRes, addrRes, reqRes] = await Promise.all([
        client.get("/categories"),
        client.get("/services"),
        instantBookingApi.getAddresses().catch(() => []),
        instantBookingApi.listRequests().catch(() => []),
      ]);
      const catList = Array.isArray(catRes.data) ? catRes.data : catRes.data?.data || [];
      const svcList = Array.isArray(svcRes.data) ? svcRes.data : svcRes.data?.data || [];
      setCategories(catList);
      setServices(svcList.filter((s: any) => s.instantBookingEnabled !== false));
      setSavedAddresses(addrRes || []);
      setMyRequests(reqRes || []);
      if (catList.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(catList[0].id);
      }
      if (addrRes?.length > 0 && !customerAddress) {
        const def = addrRes.find((a: any) => a.isDefault) || addrRes[0];
        setLatitude(def.latitude);
        setLongitude(def.longitude);
        setCustomerAddress(def.addressLine);
        setLandmark(def.landmark || "");
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        setError("Your Customer session expired. Please sign in at /login/customer.");
      } else {
        setError(
          "Marketplace catalog could not load (API/PostgreSQL returned an error). Ensure Docker PostgreSQL is running (`docker compose up -d`).",
        );
      }
    }
  }, [selectedCategoryId, customerAddress]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadInitialData();
    }
  }, [authLoading, isAuthenticated, loadInitialData]);

  const filteredServices = useMemo(() => {
    if (!selectedCategoryId) return services;
    return services.filter((s) => s.categoryId === selectedCategoryId);
  }, [services, selectedCategoryId]);

  useEffect(() => {
    if (filteredServices.length > 0 && !filteredServices.some((s) => s.id === selectedServiceId)) {
      setSelectedServiceId(filteredServices[0].id);
    } else if (filteredServices.length === 0) {
      setSelectedServiceId("");
    }
  }, [filteredServices, selectedServiceId]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId],
  );

  // Realtime WebSocket subscription + polling fallback for active request
  useEffect(() => {
    if (!activeRequest?.id) return;

    const socket = createRealtimeSocket();
    socket.on("connect", () => {
      if (user?.id) socket.emit("joinUserRoom", { userId: user.id });
      socket.emit("joinInstantRequestRoom", { requestId: activeRequest.id });
    });

    socket.on("instant.booking.updated", (updated: any) => {
      if (updated?.id === activeRequest.id) {
        instantBookingApi.getRequest(activeRequest.id).then(setActiveRequest).catch(() => undefined);
      }
    });

    socket.on("instant.location.updated", (loc: any) => {
      if (loc?.requestId === activeRequest.id) {
        setLiveProviderPin({
          id: loc.providerId,
          label: activeRequest.assignedProvider?.businessName || "Provider",
          latitude: loc.latitude,
          longitude: loc.longitude,
          etaMinutes: loc.estimatedArrivalMinutes,
        });
      }
    });

    const timer = setInterval(() => {
      instantBookingApi
        .getRequest(activeRequest.id)
        .then((fresh) => {
          setActiveRequest(fresh);
          if (fresh?.liveTracking?.active) {
            setLiveProviderPin({
              id: fresh.assignedProvider?.id || "assigned",
              label: fresh.assignedProvider?.businessName || "Assigned Provider",
              latitude: fresh.liveTracking.latitude,
              longitude: fresh.liveTracking.longitude,
              etaMinutes: fresh.liveTracking.estimatedArrivalMinutes,
            });
          } else {
            setLiveProviderPin(null);
          }
        })
        .catch(() => undefined);
    }, 4000);

    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, [activeRequest?.id, activeRequest?.assignedProvider?.businessName, user?.id]);

  const handleUseCurrentGps = () => {
    setLocationError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser. Select an address or click the map.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        try {
          const rev = await instantBookingApi.reverseGeocode(lat, lng);
          if (rev?.formattedAddress) setCustomerAddress(rev.formattedAddress);
        } catch {
          if (!customerAddress) {
            setCustomerAddress(`GPS Pin (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
          }
        }
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        setLocationError(
          err.code === 1
            ? "Location permission denied. Please search your address, pick a saved address, or click the map."
            : "Unable to read GPS signal. Select your location manually on the map.",
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSearchAddress = async () => {
    if (!searchQuery.trim()) return;
    try {
      const results = await instantBookingApi.geocode(searchQuery);
      setSearchResults(results || []);
    } catch {
      setSearchResults([]);
    }
  };

  const handleDiscoverProviders = async () => {
    if (!customerAddress.trim()) {
      setError("Please confirm or enter your service street address before discovering providers.");
      return;
    }
    setError("");
    setIsDiscovering(true);
    try {
      if (saveAddressChecked) {
        await instantBookingApi
          .addAddress({
            label: "Pinned Location",
            addressLine: customerAddress,
            landmark,
            latitude,
            longitude,
          })
          .catch(() => undefined);
      }

      const res = await instantBookingApi.discoverProviders({
        categoryId: selectedCategoryId || undefined,
        serviceId: selectedServiceId || undefined,
        latitude,
        longitude,
      });
      setDiscovery(res);
      setStep(3);
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to search nearby providers.");
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleConfirmBookNow = async () => {
    if (!selectedServiceId) {
      setError("Please select a service first.");
      return;
    }
    setError("");
    setIsSubmitting(true);
    try {
      const photoUrls = photoUrlsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await instantBookingApi.createRequest({
        serviceId: selectedServiceId,
        issueDescription: issueDescription.trim() || `${selectedService?.name || "Instant"} request`,
        requirements: requirementsNote ? { notes: requirementsNote } : undefined,
        photoUrls,
        quantity,
        customerAddress,
        landmark,
        instructions,
        latitude,
        longitude,
        paymentMethod,
        idempotencyKey: `web-${user?.id || "anon"}-${selectedServiceId}-${Date.now()}`,
      });
      setActiveRequest(created);
      setStep(5);
      loadInitialData();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to place instant booking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!activeRequest?.id) return;
    try {
      const updated = await instantBookingApi.cancelRequest(
        activeRequest.id,
        cancelReason || "Cancelled by customer",
      );
      setActiveRequest(updated);
      setCancelReason("");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to cancel booking");
    }
  };

  const handleRetryRequest = async () => {
    if (!activeRequest?.id) return;
    try {
      const retried = await instantBookingApi.retryRequest(activeRequest.id);
      setActiveRequest(retried);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to retry matching");
    }
  };

  const handleSettle = async (method: "CASH" | "ONLINE") => {
    if (!activeRequest?.id) return;
    try {
      const res = await instantBookingApi.settleRequest(
        activeRequest.id,
        method,
        method === "ONLINE" ? `WEB-ONLINE-${Date.now()}` : undefined,
      );
      setSettlementMsg(
        res.settled
          ? `Payment settled via ${method}. Thank you!`
          : `Payment intent created (${res.intent?.transactionId}).`,
      );
      const fresh = await instantBookingApi.getRequest(activeRequest.id);
      setActiveRequest(fresh);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to settle payment");
    }
  };

  const urgentFee = Number(discovery?.urgentFeeAmount ?? 50);
  const cancelPenalty = Number(discovery?.pendingCancellationPenalty ?? 0);
  const baseTotal = Number(((selectedService?.price || 0) * quantity).toFixed(2));
  const estimatedTotal = Number((baseTotal + urgentFee + cancelPenalty).toFixed(2));

  const approxProviderPins: MapProviderPin[] = (discovery?.providers || []).map((p: any) => ({
    id: p.providerId,
    label: p.businessName,
    latitude: p.approximateLocation.latitude,
    longitude: p.approximateLocation.longitude,
    approximate: true,
    distanceKm: p.distanceKm,
    etaMinutes: p.estimatedTotalArrivalMinutes,
    rating: p.ratingAverage,
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-card border border-border p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-role-accent bg-role-surface border border-role-accent/25 px-3 py-0.5 rounded-full">
            <Zap className="h-3 w-3" /> On-Demand Dispatch
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground mt-1.5">
            Instant Service Booking
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time nearby provider dispatch (1 km → 40 km expansion) with live arrival tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { num: 1, label: "Service" },
            { num: 2, label: "Location" },
            { num: 3, label: "Nearby Pros" },
            { num: 4, label: "Confirm" },
            { num: 5, label: "Live Radar" },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num as 1 | 2 | 3 | 4 | 5);
              }}
              className={`px-3 py-1.5 rounded-full font-semibold transition-all border ${
                step === item.num
                  ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
                  : step > item.num
                    ? "bg-[var(--status-success-soft)] text-[var(--status-success)] border-[var(--status-success)]/30 cursor-pointer hover:bg-[var(--status-success-soft)]"
                    : "bg-secondary text-muted-foreground border-border cursor-default"
              }`}
            >
              {item.num}. {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-[var(--status-error-soft)] border border-[var(--status-error)]/30 text-[var(--status-error)] text-xs font-medium flex flex-wrap items-center justify-between gap-2">
          <span>{error}</span>
          <Button size="xs" variant="outline" onClick={loadInitialData}>
            Retry
          </Button>
        </div>
      )}

      {/* STEP 1 — SELECT SERVICE */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Step 1: Select Category, Service & Issue Scope</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                Service Category
              </label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
                          : "bg-secondary text-text-secondary border-border hover:border-role-accent hover:text-foreground"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                Choose Instant Service
              </label>
              {filteredServices.length === 0 ? (
                <div className="p-5 rounded-2xl border border-dashed border-border-strong bg-secondary text-xs text-muted-foreground">
                  No services listed in this category yet. Select another category above.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredServices.map((svc) => {
                    const isSelected = selectedServiceId === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setSelectedServiceId(svc.id)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? "bg-role-accent text-role-on-accent border-role-accent ring-2 ring-ring/30 shadow-md"
                            : "bg-card text-foreground border-border hover:border-role-accent"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-sm leading-snug">{svc.name}</span>
                          <span
                            className={`text-xs font-extrabold tabular-nums shrink-0 ${
                              isSelected ? "text-[#FF8A6B]" : "text-role-accent"
                            }`}
                          >
                            ₹{svc.price}
                          </span>
                        </div>
                        <div
                          className={`flex items-center justify-between text-[11px] ${
                            isSelected ? "text-[#C5C1B8]" : "text-muted-foreground"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {svc.duration} mins
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Zap className="h-3 w-3 text-role-accent" /> Instant
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                Describe the issue or work needed
              </label>
              <textarea
                rows={3}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="e.g. Main fuse tripping repeatedly, urgent inspection needed..."
                className="w-full p-3.5 text-sm rounded-xl border border-border-strong bg-secondary text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:border-role-accent focus:ring-2 focus:ring-ring/25"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">Units / People / Items</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-border-strong bg-secondary text-foreground tabular-nums focus:bg-card focus:outline-none focus:border-role-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">Preferred Service Details</label>
                <input
                  type="text"
                  value={requirementsNote}
                  onChange={(e) => setRequirementsNote(e.target.value)}
                  placeholder="e.g. Bring ladder & spare MCB"
                  className="w-full h-10 px-3 text-sm rounded-xl border border-border-strong bg-secondary text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:border-role-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">Optional Photo URLs (comma-separated)</label>
                <input
                  type="text"
                  value={photoUrlsText}
                  onChange={(e) => setPhotoUrlsText(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 text-sm rounded-xl border border-border-strong bg-secondary text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:border-role-accent"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={() => {
                  if (!selectedServiceId) {
                    setError("Please select an available service first.");
                    return;
                  }
                  setError("");
                  setStep(2);
                }}
              >
                Continue to Location <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2 — SERVICE LOCATION & MAP PIN */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Step 2: Confirm Service Location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-2xl obsidian-panel text-[#FAF8F4] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-role-accent shrink-0" />
                <span className="text-[#C5C1B8]">
                  EcivreS uses your GPS or map pin solely to discover nearby verified providers and estimate arrival time.
                </span>
              </div>
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={handleUseCurrentGps}
                disabled={isLocating}
                className="shrink-0"
              >
                <MapPin className="h-3.5 w-3.5" />
                {isLocating ? "Detecting GPS..." : "Use Current GPS"}
              </Button>
            </div>

            {locationError && (
              <div className="p-3 bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 text-[var(--status-warning)] rounded-xl text-xs">
                {locationError}
              </div>
            )}

            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                  Saved Addresses
                </label>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        if (typeof addr.latitude === "number" && typeof addr.longitude === "number" && (addr.latitude !== 0 || addr.longitude !== 0)) {
                          setLatitude(addr.latitude);
                          setLongitude(addr.longitude);
                        }
                        setCustomerAddress(addr.addressLine || addr.streetAddress || "");
                        setLandmark(addr.landmark || addr.state || "");
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-secondary hover:border-role-accent hover:bg-card text-xs font-semibold text-foreground transition-all cursor-pointer"
                    >
                      <MapPin className="h-3 w-3 text-role-accent" />
                      {addr.label}: {addr.addressLine}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search area / street / landmark..."
                className="flex-1 h-10 px-3.5 text-xs rounded-xl border border-border-strong bg-secondary text-foreground focus:bg-card focus:outline-none focus:border-role-accent"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleSearchAddress}>
                Search Location
              </Button>
            </div>

            {searchResults.length > 0 && (
              <div className="border border-border rounded-2xl divide-y divide-divider bg-card text-xs overflow-hidden shadow-md">
                {searchResults.map((r) => (
                  <button
                    key={r.placeId}
                    type="button"
                    onClick={() => {
                      setCustomerAddress(r.description);
                      if (r.latitude && r.longitude) {
                        setLatitude(r.latitude);
                        setLongitude(r.longitude);
                      }
                      setSearchResults([]);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-secondary text-foreground font-medium cursor-pointer"
                  >
                    {r.description}
                  </button>
                ))}
              </div>
            )}

            <InteractiveOsmMap
              centerLat={latitude}
              centerLng={longitude}
              interactive={true}
              onSelectLocation={async (lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
                const rev = await instantBookingApi.reverseGeocode(lat, lng).catch(() => null);
                if (rev?.formattedAddress && !customerAddress) {
                  setCustomerAddress(rev.formattedAddress);
                }
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">Confirmed Street Address *</label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="House/Flat No, Building, Street"
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-border-strong bg-secondary text-foreground focus:bg-card focus:outline-none focus:border-role-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">Landmark & Access Instructions</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Metro Gate 2, Ring bell twice"
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-border-strong bg-secondary text-foreground focus:bg-card focus:outline-none focus:border-role-accent"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={saveAddressChecked}
                onChange={(e) => setSaveAddressChecked(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--role-accent)]"
              />
              Save this address to my address book
            </label>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={handleDiscoverProviders} disabled={isDiscovering}>
                {isDiscovering ? "Scanning Nearby Providers..." : "Find Nearby Providers"} <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 3 — PRIVACY-SAFE NEARBY PROVIDER DISCOVERY */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Step 3: Nearby Verified Providers ({discovery?.providersCount || 0} found within{" "}
              {discovery?.searchRadiusKm || 1} km)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InteractiveOsmMap
              centerLat={latitude}
              centerLng={longitude}
              searchRadiusKm={discovery?.searchRadiusKm || 3}
              providers={approxProviderPins}
              zoom={13}
            />

            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              Privacy protection active: map pins reflect approximate provider zones before acceptance. Exact GPS tracking begins once a provider accepts.
            </p>

            {discovery?.providers?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {discovery.providers.map((p: any) => (
                  <div
                    key={p.providerId}
                    className="p-4 rounded-2xl border border-border bg-secondary flex items-center justify-between gap-3 hover:border-role-accent transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{p.businessName}</span>
                        {p.isVerified && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[var(--status-success-soft)] border border-[var(--status-success)]/30 text-[var(--status-success)] font-bold">
                            <ShieldCheck className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                        ★ {p.ratingAverage.toFixed(1)} ({p.ratingCount} reviews) · ~{p.distanceKm} km away
                      </p>
                      <p className="text-xs text-[var(--status-success)] font-semibold mt-0.5 tabular-nums">
                        Est. Arrival: {p.estimatedTotalArrivalMinutes} mins
                        {p.estimatedWaitMinutes > 0
                          ? ` (includes ~${p.estimatedWaitMinutes}m current job wait, Queue ${p.activeJobCount}/${p.maxConcurrentJobs})`
                          : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-extrabold text-foreground tabular-nums">₹{p.servicePrice}</span>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{p.availabilityStatus}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 text-[var(--status-warning)] text-xs leading-relaxed">
                No idle providers appeared in the initial preview, but clicking{" "}
                <strong>Review & Confirm</strong> will automatically expand the live dispatch radar from{" "}
                <strong>1 km → 3 km → 5 km → 10 km → 20 km → 40 km</strong> for 5 minutes!
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="h-4 w-4" /> Adjust Location
              </Button>
              <Button onClick={() => setStep(4)}>
                Review & Confirm <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4 — CONFIRM INSTANT BOOKING */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Step 4: Confirm Instant Booking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-5 rounded-2xl bg-secondary border border-border space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-[0.08em] text-role-accent">
                  Booking Summary
                </h4>
                <p className="text-foreground">
                  <span className="text-muted-foreground">Service:</span>{" "}
                  <strong>{selectedService?.name}</strong> (x{quantity})
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground">Address:</span> {customerAddress}
                </p>
                {landmark && (
                  <p className="text-foreground">
                    <span className="text-muted-foreground">Landmark:</span> {landmark}
                  </p>
                )}
                <p className="text-foreground">
                  <span className="text-muted-foreground">Dispatch Mode:</span>{" "}
                  <span className="font-mono text-xs">{discovery?.dispatchStrategy || "CONTROLLED_SIMULTANEOUS"}</span> (1–40 km expansion)
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground">Est. Matching Time:</span> 20–90 seconds
                </p>
              </div>

              <div className="p-5 rounded-2xl obsidian-panel text-[#FAF8F4] border border-[#26282E] space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#FF8A6B]">
                  Price Breakdown
                </h4>
                <div className="flex justify-between text-[#C5C1B8]">
                  <span>Service Base Price</span>
                  <span className="tabular-nums font-semibold text-white">₹{baseTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#C5C1B8]">
                  <span>Urgent / Instant Dispatch Fee</span>
                  <span className="tabular-nums font-semibold text-white">₹{urgentFee.toFixed(2)}</span>
                </div>
                {cancelPenalty > 0 && (
                  <div className="flex justify-between text-[#FF8A6B] font-semibold">
                    <span>Prior Repeat-Cancellation Fee (3x rule)</span>
                    <span className="tabular-nums">₹{cancelPenalty.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-[#26282E] pt-3 flex justify-between font-extrabold text-base text-white">
                  <span>Estimated Total (Pay After Service)</span>
                  <span className="tabular-nums text-teal-400">₹{estimatedTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                Preferred Payment Method (Settled After Service Completion)
              </label>
              <div className="flex flex-wrap gap-3">
                {(["CASH", "ONLINE"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      paymentMethod === m
                        ? "bg-role-accent text-role-on-accent border-role-accent shadow-xs"
                        : "bg-card text-text-secondary border-border-strong hover:border-role-accent"
                    }`}
                  >
                    {m === "CASH" ? (
                      <>
                        <Banknote className="h-4 w-4 text-teal-600" />
                        Pay Cash After Service
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4 text-role-accent" />
                        Pay Online After Service
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-secondary border border-border text-xs text-muted-foreground">
              <strong className="text-foreground">Cancellation Policy:</strong> Free cancellation before a provider accepts. Cancelling after provider acceptance 3 times without an excused reason adds a ₹50 cancellation fee to your next booking.
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(3)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button
                variant="accent"
                onClick={handleConfirmBookNow}
                disabled={isSubmitting}
                className="px-8"
              >
                <Zap className="h-4 w-4" />
                {isSubmitting ? "Dispatching..." : "BOOK NOW"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 5 — LIVE MATCHING, TRACKING & POST-SERVICE SETTLEMENT */}
      {step === 5 && activeRequest && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex flex-wrap items-center justify-between gap-2">
                <span>Live Dispatch Status: {activeRequest.status.replace(/_/g, " ")}</span>
                <span className="text-xs px-3 py-1 rounded-full bg-role-accent text-role-on-accent font-bold tabular-nums">
                  Search Radius: {activeRequest.currentRadiusKm} km
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {["CREATED", "MATCHING", "OFFERED"].includes(activeRequest.status) && (
                <div className="p-6 rounded-2xl obsidian-panel text-[#FAF8F4] border border-[#26282E] text-center space-y-3">
                  <div className="relative w-14 h-14 mx-auto flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-[#E14D2A]/40 animate-ping" />
                    <span className="relative h-9 w-9 rounded-full bg-role-accent text-white flex items-center justify-center shadow-lg">
                      <Zap className="h-4 w-4" />
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-white">
                    Matching Nearby Verified Providers...
                  </h3>
                  <p className="text-xs text-[#C5C1B8] tabular-nums">
                    Current search radius: <strong className="text-white">{activeRequest.currentRadiusKm} km</strong> · Offers sent:{" "}
                    <strong className="text-white">{activeRequest.offers?.length || 0}</strong> · Expires at{" "}
                    {new Date(activeRequest.expiresAt).toLocaleTimeString()}
                  </p>
                </div>
              )}

              {["EXPIRED", "NO_PROVIDER_FOUND"].includes(activeRequest.status) && (
                <div className="p-4 rounded-2xl bg-[var(--status-warning-soft)] border border-[var(--status-warning)]/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--status-warning)] font-medium">
                    No nearby provider accepted within the search deadline. You can retry matching immediately.
                  </div>
                  <Button size="sm" variant="accent" onClick={handleRetryRequest}>
                    <RefreshCw className="h-3.5 w-3.5" /> Retry Matching
                  </Button>
                </div>
              )}

              {activeRequest.assignedProvider && (
                <div className="p-4 rounded-2xl bg-[var(--status-success-soft)] border border-[var(--status-success)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold text-[var(--status-success)] uppercase tracking-[0.1em]">Assigned Provider</p>
                    <h3 className="text-lg font-extrabold text-foreground flex items-center gap-1.5 mt-0.5">
                      {activeRequest.assignedProvider.businessName}
                      <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    </h3>
                    <p className="text-xs text-text-secondary tabular-nums">
                      ★ {activeRequest.assignedProvider.ratingAverage?.toFixed(1)} · ETA:{" "}
                      <strong>
                        {liveProviderPin?.etaMinutes ?? activeRequest.estimatedArrivalMinutes ?? 12} mins
                      </strong>
                      {activeRequest.estimatedWaitMinutes > 0
                        ? ` (Queued wait: ${activeRequest.estimatedWaitMinutes}m)`
                        : ""}
                    </p>
                    {activeRequest.assignedProvider.phone && (
                      <p className="text-xs text-[var(--status-success)] font-semibold mt-1 inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> Contact: {activeRequest.assignedProvider.phone}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-foreground tabular-nums">
                      ₹{activeRequest.estimatedTotal?.toFixed(2)}
                    </span>
                    <p className="text-xs text-muted-foreground">Method: {activeRequest.paymentMethod}</p>
                  </div>
                </div>
              )}

              <InteractiveOsmMap
                centerLat={activeRequest.latitude}
                centerLng={activeRequest.longitude}
                assignedProviderPin={liveProviderPin}
                zoom={14}
              />

              {activeRequest.status === "COMPLETED" && (
                <div className="p-5 rounded-2xl bg-secondary border-2 border-role-accent space-y-3">
                  <h4 className="font-extrabold text-sm text-foreground">
                    Service Completed — Choose Payment Settlement (₹{activeRequest.estimatedTotal?.toFixed(2)})
                  </h4>
                  {activeRequest.booking?.payment?.status === "SUCCESS" || settlementMsg ? (
                    <p className="text-xs font-bold text-[var(--status-success)] inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> {settlementMsg || "Payment Confirmed & Settled"}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <Button size="sm" onClick={() => handleSettle("CASH")}>
                        <Banknote className="h-3.5 w-3.5" /> Pay with Cash
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleSettle("ONLINE")}>
                        <CreditCard className="h-3.5 w-3.5" /> Pay Online (Stripe)
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {!["COMPLETED", "CANCELLED", "EXPIRED"].includes(activeRequest.status) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-divider">
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Optional cancellation reason..."
                    className="flex-1 h-9 px-3 text-xs rounded-xl border border-border-strong bg-secondary"
                  />
                  <Button variant="outline" size="sm" onClick={handleCancelRequest} className="text-[var(--status-error)] border-[var(--status-error)]/30 hover:bg-[var(--status-error-soft)]">
                    Cancel Instant Booking
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {activeRequest.events?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Booking Audit Timeline</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {activeRequest.events.map((ev: any) => (
                  <div key={ev.id} className="flex justify-between border-b border-divider pb-2">
                    <span className="font-semibold text-foreground">
                      {ev.eventType} ({ev.fromStatus || "START"} → {ev.toStatus})
                    </span>
                    <span className="text-muted-foreground font-mono">
                      {new Date(ev.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {myRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Instant Requests</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-divider text-xs">
            {myRequests.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-foreground">{r.service?.name}</span>
                  <span className="ml-2 px-2.5 py-0.5 rounded-full bg-secondary text-foreground font-bold text-[10px]">
                    {r.status}
                  </span>
                  <p className="text-muted-foreground mt-0.5">{r.customerAddress}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const fresh = await instantBookingApi.getRequest(r.id);
                    setActiveRequest(fresh);
                    setStep(5);
                  }}
                >
                  Open Tracker
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
