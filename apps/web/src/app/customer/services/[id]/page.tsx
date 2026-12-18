"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Clock,
  ShieldCheck,
  Zap,
  Calendar,
  MapPin,
  Navigation,
  Search,
  Camera,
  X,
  FileText,
  CreditCard,
  Banknote,
} from "lucide-react";
import { client } from "../../../../lib/axios";
import { Button } from "../../../../components/ui/button";
import { RatingStars } from "../../../../components/ui/RatingStars";
import { PageSkeleton } from "../../../../components/ui/page-header";
import { InteractiveOsmMap } from "../../../../components/Maps/InteractiveOsmMap";
import { PlacesAutocompleteInput } from "../../../../components/Maps/PlacesAutocompleteInput";
import { uploadMediaFile } from "../../../../lib/storage";

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.68));
      };
      img.onerror = () => reject(new Error("Unsupported image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function ServiceDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();

  const [service, setService] = useState<any>(null);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState("");

  // Booking form fields
  const todayStr = new Date().toISOString().split("T")[0];
  const [scheduledDate, setScheduledDate] = useState(todayStr);
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const [problemDescription, setProblemDescription] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [instructions, setInstructions] = useState("");
  const [latitude, setLatitude] = useState<number>(12.9716);
  const [longitude, setLongitude] = useState<number>(77.5946);
  const [hasCustomPin, setHasCustomPin] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "CASH">("ONLINE");
  const [repeatFrequency, setRepeatFrequency] = useState<"ONE_TIME" | "WEEKLY" | "BIWEEKLY" | "MONTHLY">("ONE_TIME");
  const [repeatCount, setRepeatCount] = useState(3);

  useEffect(() => {
    Promise.all([
      client.get(`/services/${resolvedParams.id}`).then((res) => res.data),
      client.get("/users/addresses").then((res) => res.data).catch(() => []),
    ])
      .then(([svcData, addrData]) => {
        setService(svcData);
        const list = Array.isArray(addrData) ? addrData : [];
        setSavedAddresses(list);
        const def = list.find((a: any) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setServiceAddress(
            [def.streetAddress || def.addressLine, def.city, def.postalCode].filter(Boolean).join(", "),
          );
          setLandmark(def.landmark || def.state || "");
          if (typeof def.latitude === "number" && typeof def.longitude === "number" && (def.latitude !== 0 || def.longitude !== 0)) {
            setLatitude(def.latitude);
            setLongitude(def.longitude);
            setHasCustomPin(true);
          }
        }
      })
      .catch((err) => console.error("Failed to load service details", err))
      .finally(() => setIsLoading(false));
  }, [resolvedParams.id]);

  const handlePhotoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 4 - photoUrls.length;
    if (remaining <= 0) {
      toast.error("You can attach up to 4 photos per booking.");
      return;
    }

    try {
      const uploadedUrls = await Promise.all(
        files.slice(0, remaining).map((file) => uploadMediaFile(file, "attachment")),
      );
      setPhotoUrls((prev) => [...prev, ...uploadedUrls].slice(0, 4));
    } catch {
      toast.error("Could not process one of the selected images.");
    } finally {
      e.target.value = "";
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (photoUrls.length >= 4) {
      toast.error("Maximum 4 photos supported.");
      return;
    }
    setPhotoUrls((prev) => [...prev, trimmed]);
    setPhotoUrlInput("");
  };

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    setIsLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setHasCustomPin(true);
        setSelectedAddressId(undefined);
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
          );
          if (resp.ok) {
            const geo = await resp.json();
            if (geo?.display_name) setServiceAddress(geo.display_name);
          }
        } catch {
          // Leave existing address text or let user edit cleanly
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setError(err.message || "Unable to fetch GPS location. Please enter address manually.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSearchLocation = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setIsLocating(true);
    setError("");
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`,
      );
      if (resp.ok) {
        const results = await resp.json();
        if (Array.isArray(results) && results[0]) {
          const hit = results[0];
          setLatitude(Number(parseFloat(hit.lat).toFixed(6)));
          setLongitude(Number(parseFloat(hit.lon).toFixed(6)));
          setHasCustomPin(true);
          setSelectedAddressId(undefined);
          if (hit.display_name) setServiceAddress(hit.display_name);
        } else {
          toast.info("Location not found on map. Try a nearby street or landmark.");
        }
      }
    } catch {
      toast.error("Unable to search map right now. You can enter your address manually.");
    } finally {
      setIsLocating(false);
    }
  };

  const handleSelectMapPin = async (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setHasCustomPin(true);
    setSelectedAddressId(undefined);
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      );
      if (resp.ok) {
        const geo = await resp.json();
        if (geo?.display_name) setServiceAddress(geo.display_name);
      }
    } catch {
      // Allow manual address entry when reverse-geocode unavailable
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledDate || !scheduledTime) {
      setError("Please select a date and time for the appointment.");
      return;
    }
    const parsedSchedule = new Date(`${scheduledDate}T${scheduledTime}:00`);
    if (Number.isNaN(parsedSchedule.getTime())) {
      setError("Please enter a valid appointment date and time.");
      return;
    }
    if (!problemDescription.trim() || problemDescription.trim().length < 5) {
      setError("Please describe the problem or work required (at least 5 characters).");
      return;
    }
    if (!serviceAddress.trim()) {
      setError("Please provide or select a service address.");
      return;
    }

    setIsBooking(true);
    setError("");
    try {
      const basePayload = {
        serviceId: resolvedParams.id,
        scheduledAt: parsedSchedule.toISOString(),
        problemDescription: problemDescription.trim(),
        photoUrls,
        serviceAddress: serviceAddress.trim(),
        landmark: landmark.trim() || undefined,
        instructions: instructions.trim() || undefined,
        ...(hasCustomPin ? { latitude, longitude } : {}),
        ...(selectedAddressId ? { addressId: selectedAddressId } : {}),
        paymentMethod,
      };

      if (repeatFrequency === "ONE_TIME") {
        await client.post("/bookings", basePayload);
        toast.success("Scheduled booking confirmed with your problem & location details!");
      } else {
        await client.post("/bookings/recurring", {
          ...basePayload,
          frequency: repeatFrequency,
          occurrences: repeatCount,
        });
        toast.success(`${repeatCount} recurring ${repeatFrequency.toLowerCase()} bookings scheduled!`);
      }
      router.push("/customer/bookings");
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to book service");
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return <PageSkeleton rows={3} />;
  }

  if (!service) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm rounded-3xl bg-card border border-border">
        Service listing not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      <Link href="/customer/services" className="inline-block">
        <Button variant="ghost" size="sm" className="-ml-2">
          <ArrowLeft className="h-4 w-4" /> Back to Services
        </Button>
      </Link>

      <div className="bg-card rounded-3xl border border-border p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-divider pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-role-accent bg-role-surface border border-role-accent/25 px-3 py-1 rounded-full">
              {service.category?.name || "Professional Service"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground mt-3">
              {service.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
              Offered by{" "}
              <span className="font-bold text-foreground inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-role-accent" />
                {service.provider?.businessName || "Verified Provider"}
              </span>
            </p>
          </div>
          <div className="rounded-2xl ink-panel text-[#F1F0EA] px-5 py-4 text-left md:text-right shrink-0 border border-[#2B3435]">
            <span className="text-3xl font-extrabold tabular-nums">₹{service.price?.toFixed(2)}</span>
            <p className="text-xs text-[#C7C9C4] mt-1 inline-flex md:justify-end items-center gap-1 w-full">
              <Clock className="h-3.5 w-3.5 text-[#C7A77B]" /> {service.duration} mins duration
            </p>
          </div>
        </div>

        <div className="border-b border-divider pb-6 space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
            Service Description
          </h3>
          <p className="text-sm text-text-secondary leading-relaxed">{service.description}</p>
          <div className="flex items-center gap-2 pt-1">
            <RatingStars rating={4.9} />
            <span className="text-xs text-muted-foreground font-semibold">(24 verified customer reviews)</span>
          </div>
        </div>

        <form onSubmit={handleBook} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4 text-role-accent" /> Schedule Appointment Details
            </h3>
            <Link href="/customer/instant-booking">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-role-accent hover:underline">
                <Zap className="h-3.5 w-3.5" /> Need it right now? Book Instantly →
              </span>
            </Link>
          </div>

          {error && (
            <div className="p-3.5 text-xs text-[var(--status-error)] bg-[var(--status-error-soft)] rounded-xl border border-[var(--status-error)]/30 font-medium">
              {error}
            </div>
          )}

          {/* 1. Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-text-secondary">Preferred Date &amp; Time *</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  min={todayStr}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full h-10 px-3 text-sm text-foreground border border-border-strong bg-secondary rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
                  required
                />
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full h-10 px-3 text-sm text-foreground border border-border-strong bg-secondary rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { label: "9:00 AM", val: "09:00" },
                  { label: "11:00 AM", val: "11:00" },
                  { label: "2:00 PM", val: "14:00" },
                  { label: "5:00 PM", val: "17:00" },
                ].map((slot) => (
                  <button
                    key={slot.val}
                    type="button"
                    onClick={() => setScheduledTime(slot.val)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                      scheduledTime === slot.val
                        ? "bg-role-accent text-role-on-accent border-role-accent"
                        : "bg-card text-text-secondary border-border hover:border-role-accent"
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary">Payment Method</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("ONLINE")}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    paymentMethod === "ONLINE"
                      ? "bg-role-accent text-role-on-accent border-role-accent"
                      : "bg-secondary text-text-secondary border-border"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" /> Pay Online
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    paymentMethod === "CASH"
                      ? "bg-role-accent text-role-on-accent border-role-accent"
                      : "bg-secondary text-text-secondary border-border"
                  }`}
                >
                  <Banknote className="h-3.5 w-3.5" /> Cash After Service
                </button>
              </div>

              <div className="pt-2 space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Repeat Schedule
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["ONE_TIME", "WEEKLY", "BIWEEKLY", "MONTHLY"] as const).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setRepeatFrequency(freq)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                        repeatFrequency === freq
                          ? "bg-role-accent text-role-on-accent border-role-accent"
                          : "bg-card text-text-secondary border-border hover:border-role-accent"
                      }`}
                    >
                      {freq === "ONE_TIME"
                        ? "One-time"
                        : freq === "WEEKLY"
                          ? "Weekly"
                          : freq === "BIWEEKLY"
                            ? "Bi-weekly"
                            : "Monthly"}
                    </button>
                  ))}
                  {repeatFrequency !== "ONE_TIME" && (
                    <select
                      value={repeatCount}
                      onChange={(e) => setRepeatCount(Number(e.target.value))}
                      className="h-7 px-2 rounded-full border border-border bg-card text-[11px] font-bold text-foreground"
                    >
                      {[2, 3, 4, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} visits
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Problem / Work Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-role-accent" />
              Describe the Problem or Work Needed *
            </label>
            <textarea
              rows={3}
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="Explain what needs fixing, symptoms, equipment model, or size of work so the specialist arrives prepared..."
              className="w-full p-3.5 text-sm text-foreground border border-border-strong bg-secondary rounded-xl focus:bg-card focus:outline-none focus:border-role-accent"
              required
            />
          </div>

          {/* 3. Photo Attachments */}
          <div className="space-y-2.5 rounded-2xl border border-border bg-secondary/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-role-accent" />
                Attach Problem Photos (Optional, up to 4)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-role-soft text-role-deep border border-role-accent/30 hover:opacity-90 cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                Upload Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFilesSelected}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="Or paste an image URL (https://...)"
                className="flex-1 h-9 px-3 text-xs text-foreground border border-border-strong bg-card rounded-xl focus:outline-none focus:border-role-accent"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddPhotoUrl}>
                Attach URL
              </Button>
            </div>

            {photoUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {photoUrls.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(0, 24)}`}
                    className="relative group rounded-xl overflow-hidden border border-border bg-card h-24"
                  >
                    <img
                      src={src}
                      alt={`Attached issue ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove attachment"
                      className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Service Address & Pinpoint Location */}
          <div className="space-y-4 rounded-2xl border border-border bg-secondary/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-role-accent" />
                Service Address &amp; Pin Location *
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseGps}
                disabled={isLocating}
              >
                <Navigation className="h-3.5 w-3.5" />
                {isLocating ? "Locating..." : "Use My GPS Location"}
              </Button>
            </div>

            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
                  Quick Fill from Saved Addresses
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => {
                    const line = [addr.streetAddress || addr.addressLine, addr.city].filter(Boolean).join(", ");
                    const active = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setServiceAddress(
                            [addr.streetAddress || addr.addressLine, addr.city, addr.postalCode].filter(Boolean).join(", "),
                          );
                          setLandmark(addr.landmark || addr.state || "");
                          if (typeof addr.latitude === "number" && typeof addr.longitude === "number" && (addr.latitude !== 0 || addr.longitude !== 0)) {
                            setLatitude(addr.latitude);
                            setLongitude(addr.longitude);
                            setHasCustomPin(true);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-role-accent text-role-on-accent border-role-accent"
                            : "bg-card text-foreground border-border hover:border-role-accent"
                        }`}
                      >
                        <MapPin className="h-3 w-3" />
                        {addr.label}: {line}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <PlacesAutocompleteInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Type street, area, or landmark for live suggestions..."
                onSelectPlace={(place) => {
                  setSearchQuery(place.description);
                  setServiceAddress(place.description);
                  if (typeof place.latitude === "number" && typeof place.longitude === "number") {
                    setLatitude(place.latitude);
                    setLongitude(place.longitude);
                    setHasCustomPin(true);
                    setSelectedAddressId(undefined);
                  }
                }}
              />
              <Button type="button" variant="outline" size="sm" onClick={handleSearchLocation} disabled={isLocating} className="shrink-0 h-10">
                <Search className="h-3.5 w-3.5" /> Pin Area
              </Button>
            </div>

            <InteractiveOsmMap
              centerLat={latitude}
              centerLng={longitude}
              height={210}
              interactive
              onSelectLocation={handleSelectMapPin}
            />
            {hasCustomPin && (
              <p className="text-[11px] font-semibold text-role-accent">
                Pinned GPS Location: {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-text-secondary">Confirmed Street Address *</label>
              <input
                type="text"
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Door no., street name, area, city, postal code"
                className="w-full h-10 px-3.5 text-sm text-foreground border border-border-strong bg-card rounded-xl focus:outline-none focus:border-role-accent"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Nearby Landmark (Optional)</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Opposite park / near junction"
                  className="w-full h-10 px-3.5 text-xs text-foreground border border-border-strong bg-card rounded-xl focus:outline-none focus:border-role-accent"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Access / Gate Instructions (Optional)</label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Gate code, floor number, parking notes"
                  className="w-full h-10 px-3.5 text-xs text-foreground border border-border-strong bg-card rounded-xl focus:outline-none focus:border-role-accent"
                />
              </div>
            </div>
          </div>

          <Button type="submit" disabled={isBooking} className="w-full sm:w-auto px-8">
            {isBooking ? "Confirming Booking..." : "Confirm Scheduled Reservation"}
          </Button>
        </form>
      </div>
    </div>
  );
}
