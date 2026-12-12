"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
      <div className="rounded-3xl bg-white border border-[#E5DFD3] p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#E14D2A] bg-[#FFF1ED] border border-[#FAD4C8] px-3 py-0.5 rounded-full">
            ⚡ On-Demand Dispatch
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141416] mt-1.5">
            Instant Service Booking
          </h1>
          <p className="text-xs text-[#66635B] mt-0.5">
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
            <span
              key={item.num}
              className={`px-3 py-1.5 rounded-full font-semibold transition-colors border ${
                step === item.num
                  ? "bg-[#141416] text-[#FAF8F4] border-[#141416] shadow-xs"
                  : step > item.num
                    ? "bg-teal-50 text-teal-800 border-teal-200"
                    : "bg-[#FAF8F4] text-[#66635B] border-[#E5DFD3]"
              }`}
            >
              {item.num}. {item.label}
            </span>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex flex-wrap items-center justify-between gap-2">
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
            <CardTitle className="text-lg">Step 1: Select Service & Issue Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Service Category</label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300 bg-white"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Specific Instant Service</label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300 bg-white"
                >
                  {filteredServices.length === 0 ? (
                    <option value="">No services listed in this category yet</option>
                  ) : (
                    filteredServices.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name} — ₹{svc.price} ({svc.duration} mins)
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Describe the issue or work needed
              </label>
              <textarea
                rows={3}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="e.g. Main fuse tripping repeatedly, urgent inspection needed..."
                className="w-full p-3 text-sm rounded-lg border border-gray-300"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Units / People / Items</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Preferred Service Details</label>
                <input
                  type="text"
                  value={requirementsNote}
                  onChange={(e) => setRequirementsNote(e.target.value)}
                  placeholder="e.g. Bring ladder & spare MCB"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Optional Photo URLs (comma-separated)</label>
                <input
                  type="text"
                  value={photoUrlsText}
                  onChange={(e) => setPhotoUrlsText(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300"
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
                Continue to Location →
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
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-lg text-xs text-indigo-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                EcivreS uses your GPS or map pin solely to discover nearby verified providers and estimate arrival time.
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentGps}
                disabled={isLocating}
              >
                {isLocating ? "Detecting GPS..." : "📍 Use Current GPS Location"}
              </Button>
            </div>

            {locationError && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs">
                {locationError}
              </div>
            )}

            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Saved Addresses</label>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setLatitude(addr.latitude);
                        setLongitude(addr.longitude);
                        setCustomerAddress(addr.addressLine);
                        setLandmark(addr.landmark || "");
                      }}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-indigo-50 text-xs font-medium"
                    >
                      📌 {addr.label}: {addr.addressLine}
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
                className="flex-1 h-9 px-3 text-xs rounded-lg border border-gray-300"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleSearchAddress}>
                Search Location
              </Button>
            </div>

            {searchResults.length > 0 && (
              <div className="border rounded-lg divide-y bg-white text-xs">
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
                    className="w-full text-left px-3 py-2 hover:bg-indigo-50"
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
                <label className="text-xs font-semibold text-gray-700">Confirmed Street Address *</label>
                <input
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="House/Flat No, Building, Street"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Landmark & Access Instructions</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Metro Gate 2, Ring bell twice"
                  className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-gray-600">
              <input
                type="checkbox"
                checked={saveAddressChecked}
                onChange={(e) => setSaveAddressChecked(e.target.checked)}
              />
              Save this address to my address book
            </label>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button onClick={handleDiscoverProviders} disabled={isDiscovering}>
                {isDiscovering ? "Scanning Nearby Providers..." : "Find Nearby Providers →"}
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

            <p className="text-[11px] text-gray-500">
              Privacy protection active: map pins reflect approximate provider zones before acceptance. Exact GPS tracking begins once a provider accepts.
            </p>

            {discovery?.providers?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {discovery.providers.map((p: any) => (
                  <div
                    key={p.providerId}
                    className="p-3.5 rounded-xl border border-gray-200 bg-white flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-gray-900">{p.businessName}</span>
                        {p.isVerified && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                            ✓ Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        ★ {p.ratingAverage.toFixed(1)} ({p.ratingCount} reviews) · ~{p.distanceKm} km away
                      </p>
                      <p className="text-xs text-indigo-700 font-medium mt-0.5">
                        Est. Arrival: {p.estimatedTotalArrivalMinutes} mins
                        {p.estimatedWaitMinutes > 0
                          ? ` (includes ~${p.estimatedWaitMinutes}m current job wait, Queue ${p.activeJobCount}/${p.maxConcurrentJobs})`
                          : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-gray-900">₹{p.servicePrice}</span>
                      <p className="text-[10px] text-gray-500">{p.availabilityStatus}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                No idle providers appeared in the initial preview, but clicking{" "}
                <strong>Continue to Confirm</strong> will automatically expand the live dispatch radar from{" "}
                <strong>1 km → 3 km → 5 km → 10 km → 20 km → 40 km</strong> for 5 minutes!
              </div>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(2)}>
                ← Adjust Location
              </Button>
              <Button onClick={() => setStep(4)}>Review & Confirm →</Button>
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
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                <h4 className="font-bold text-gray-900">Booking Summary</h4>
                <p>
                  <span className="text-gray-500">Service:</span>{" "}
                  <strong>{selectedService?.name}</strong> (x{quantity})
                </p>
                <p>
                  <span className="text-gray-500">Address:</span> {customerAddress}
                </p>
                {landmark && (
                  <p>
                    <span className="text-gray-500">Landmark:</span> {landmark}
                  </p>
                )}
                <p>
                  <span className="text-gray-500">Dispatch Mode:</span>{" "}
                  {discovery?.dispatchStrategy || "CONTROLLED_SIMULTANEOUS"} (1–40 km expansion)
                </p>
                <p>
                  <span className="text-gray-500">Est. Matching Time:</span> 20–90 seconds
                </p>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                <h4 className="font-bold text-gray-900">Price Breakdown</h4>
                <div className="flex justify-between">
                  <span>Service Base Price</span>
                  <span>₹{baseTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Urgent / Instant Dispatch Fee</span>
                  <span>₹{urgentFee.toFixed(2)}</span>
                </div>
                {cancelPenalty > 0 && (
                  <div className="flex justify-between text-red-600 font-semibold">
                    <span>Prior Repeat-Cancellation Fee (3x rule)</span>
                    <span>₹{cancelPenalty.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between font-bold text-base">
                  <span>Estimated Total (Pay After Service)</span>
                  <span>₹{estimatedTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">
                Preferred Payment Method (Settled After Service Completion)
              </label>
              <div className="flex gap-3">
                {(["CASH", "ONLINE"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border ${
                      paymentMethod === m
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-gray-700 border-gray-300"
                    }`}
                  >
                    {m === "CASH" ? "💵 Pay Cash After Service" : "💳 Pay Online After Service"}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <strong>Cancellation Policy:</strong> Free cancellation before a provider accepts. Cancelling after provider acceptance 3 times without an excused reason adds a ₹50 cancellation fee to your next booking.
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(3)}>
                ← Back
              </Button>
              <Button
                onClick={handleConfirmBookNow}
                disabled={isSubmitting}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8"
              >
                {isSubmitting ? "Dispatching..." : "⚡ BOOK NOW"}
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
              <CardTitle className="text-lg flex items-center justify-between">
                <span>Live Dispatch Status: {activeRequest.status.replace(/_/g, " ")}</span>
                <span className="text-xs px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                  Search Radius: {activeRequest.currentRadiusKm} km
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {["CREATED", "MATCHING", "OFFERED"].includes(activeRequest.status) && (
                <div className="p-6 rounded-xl bg-indigo-50 border border-indigo-200 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-indigo-600 animate-ping opacity-75" />
                  <h3 className="text-base font-bold text-indigo-950">
                    Matching Nearby Verified Providers...
                  </h3>
                  <p className="text-xs text-indigo-700">
                    Current search radius: <strong>{activeRequest.currentRadiusKm} km</strong> · Offers sent:{" "}
                    <strong>{activeRequest.offers?.length || 0}</strong> · Expires at{" "}
                    {new Date(activeRequest.expiresAt).toLocaleTimeString()}
                  </p>
                </div>
              )}

              {["EXPIRED", "NO_PROVIDER_FOUND"].includes(activeRequest.status) && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div className="text-xs text-amber-900">
                    No nearby provider accepted within the search deadline. You can retry matching immediately.
                  </div>
                  <Button size="sm" onClick={handleRetryRequest}>
                    🔄 Retry Matching
                  </Button>
                </div>
              )}

              {activeRequest.assignedProvider && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 uppercase">Assigned Provider</p>
                    <h3 className="text-lg font-bold text-gray-900">
                      {activeRequest.assignedProvider.businessName} ✓
                    </h3>
                    <p className="text-xs text-gray-600">
                      ★ {activeRequest.assignedProvider.ratingAverage?.toFixed(1)} · ETA:{" "}
                      <strong>
                        {liveProviderPin?.etaMinutes ?? activeRequest.estimatedArrivalMinutes ?? 12} mins
                      </strong>
                      {activeRequest.estimatedWaitMinutes > 0
                        ? ` (Queued wait: ${activeRequest.estimatedWaitMinutes}m)`
                        : ""}
                    </p>
                    {activeRequest.assignedProvider.phone && (
                      <p className="text-xs text-emerald-800 mt-1">
                        📞 Contact: {activeRequest.assignedProvider.phone}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-gray-900">
                      ₹{activeRequest.estimatedTotal?.toFixed(2)}
                    </span>
                    <p className="text-xs text-gray-500">Method: {activeRequest.paymentMethod}</p>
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
                <div className="p-4 rounded-xl bg-white border-2 border-indigo-200 space-y-3">
                  <h4 className="font-bold text-sm text-gray-900">
                    Service Completed — Choose Payment Settlement (₹{activeRequest.estimatedTotal?.toFixed(2)})
                  </h4>
                  {activeRequest.booking?.payment?.status === "SUCCESS" || settlementMsg ? (
                    <p className="text-xs font-semibold text-emerald-700">
                      ✅ {settlementMsg || "Payment Confirmed & Settled"}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <Button size="sm" onClick={() => handleSettle("CASH")}>
                        💵 Pay with Cash
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleSettle("ONLINE")}>
                        💳 Pay Online (Stripe)
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {!["COMPLETED", "CANCELLED", "EXPIRED"].includes(activeRequest.status) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Optional cancellation reason..."
                    className="flex-1 h-9 px-3 text-xs rounded-lg border border-gray-300"
                  />
                  <Button variant="outline" size="sm" onClick={handleCancelRequest} className="text-red-600 border-red-200">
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
                  <div key={ev.id} className="flex justify-between border-b pb-1.5">
                    <span className="font-medium text-gray-800">
                      {ev.eventType} ({ev.fromStatus || "START"} → {ev.toStatus})
                    </span>
                    <span className="text-gray-400">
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
          <CardContent className="divide-y text-xs">
            {myRequests.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-gray-900">{r.service?.name}</span>
                  <span className="ml-2 px-2 py-0.5 rounded bg-gray-100 font-semibold">
                    {r.status}
                  </span>
                  <p className="text-gray-500 mt-0.5">{r.customerAddress}</p>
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
