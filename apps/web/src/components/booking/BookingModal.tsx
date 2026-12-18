"use client";

import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Clock,
  Camera,
  X,
  MapPin,
  Navigation,
  FileText,
  Calendar,
} from "lucide-react";
import { client } from "@/lib/axios";
import { useRouter } from "next/navigation";
import { InteractiveOsmMap } from "@/components/Maps/InteractiveOsmMap";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: {
    id: string;
    name: string;
    price: number;
    duration: number;
    provider?: { businessName: string };
  };
}

async function compressPhoto(file: File): Promise<string> {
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
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function BookingModal({ isOpen, onClose, service }: BookingModalProps) {
  const router = useRouter();
  const [scheduledDate, setScheduledDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("10:00");
  const [problemDescription, setProblemDescription] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [serviceAddress, setServiceAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [instructions, setInstructions] = useState("");
  const [latitude, setLatitude] = useState<number>(12.9716);
  const [longitude, setLongitude] = useState<number>(77.5946);
  const [hasCustomPin, setHasCustomPin] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    client
      .get("/users/addresses")
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setSavedAddresses(list);
        const def = list.find((a: any) => a.isDefault) || list[0];
        if (def && !serviceAddress) {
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
      .catch(() => {});
  }, [isOpen]);

  if (!service) return null;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const remaining = 4 - photoUrls.length;
      const converted = await Promise.all(files.slice(0, remaining).map(compressPhoto));
      setPhotoUrls((prev) => [...prev, ...converted].slice(0, 4));
    } catch {
      setError("Could not process one of the selected images.");
    } finally {
      e.target.value = "";
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation is unavailable in this browser.");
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
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
          if (r.ok) {
            const g = await r.json();
            if (g?.display_name) setServiceAddress(g.display_name);
          }
        } catch {
          // ignore offline reverse-geocode errors
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setError(err.message || "Unable to fetch GPS location.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledDate) {
      setError("Please select a booking date");
      return;
    }
    if (!problemDescription.trim() || problemDescription.trim().length < 5) {
      setError("Please describe the problem or work needed");
      return;
    }
    if (!serviceAddress.trim()) {
      setError("Please provide the service address");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      const fullDateTime = new Date(`${scheduledDate}T${timeSlot}:00`).toISOString();

      const res = await client.post("/bookings", {
        serviceId: service.id,
        scheduledAt: fullDateTime,
        problemDescription: problemDescription.trim(),
        photoUrls,
        serviceAddress: serviceAddress.trim(),
        landmark: landmark.trim() || undefined,
        instructions: instructions.trim() || undefined,
        ...(hasCustomPin ? { latitude, longitude } : {}),
        ...(selectedAddressId ? { addressId: selectedAddressId } : {}),
      });

      const bookingId = res.data.id;
      onClose();
      router.push(`/customer/bookings/${bookingId}/confirmation`);
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to create booking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto p-4 sm:p-6 backdrop-blur-xs rounded-2xl">
        <DialogHeader>
          <DialogTitle>Schedule Service Appointment</DialogTitle>
          <DialogDescription>
            Provide date, problem details, photos, and service location for {service.provider?.businessName || "Verified Provider"}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {error && (
            <div className="p-3 text-xs text-[var(--status-error)] bg-[var(--status-error-soft)] border border-[var(--status-error)]/30 rounded-lg">
              {error}
            </div>
          )}

          <div className="p-3 bg-secondary rounded-xl border border-border space-y-1">
            <h4 className="font-bold text-sm text-foreground">{service.name}</h4>
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {service.duration} mins</span>
              <span className="font-bold text-role-accent text-sm">₹{service.price.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Date *
              </label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-border-strong text-xs bg-card text-foreground"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> Time *
              </label>
              <input
                type="time"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-border-strong text-xs bg-card text-foreground"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1">
              <FileText className="h-3 w-3 text-role-accent" /> Describe the Problem *
            </label>
            <textarea
              rows={2}
              placeholder="Explain what needs fixing or servicing..."
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-border-strong text-xs bg-card text-foreground"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1">
                <Camera className="h-3 w-3 text-role-accent" /> Attach Photos (Up to 4)
              </label>
              <label className="text-[11px] font-bold text-role-accent hover:underline cursor-pointer">
                + Upload Photos
                <input type="file" accept="image/*" multiple onChange={handlePhotoSelect} className="hidden" />
              </label>
            </div>
            {photoUrls.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {photoUrls.map((src, i) => (
                  <div key={i} className="relative h-14 rounded-lg overflow-hidden border border-border">
                    <img src={src} alt={`Issue ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotoUrls((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-text-secondary inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-role-accent" /> Address &amp; Pin Location *
              </label>
              <button
                type="button"
                onClick={handleUseGps}
                disabled={isLocating}
                className="text-[11px] font-bold text-role-accent hover:underline inline-flex items-center gap-1"
              >
                <Navigation className="h-3 w-3" /> {isLocating ? "Locating..." : "Use GPS"}
              </button>
            </div>

            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {savedAddresses.map((addr) => (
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
                    className="px-2.5 py-1 rounded-full border border-border bg-secondary text-[11px] font-semibold text-foreground"
                  >
                    {addr.label}: {addr.streetAddress || addr.addressLine}
                  </button>
                ))}
              </div>
            )}

            <InteractiveOsmMap
              centerLat={latitude}
              centerLng={longitude}
              height={150}
              interactive
              onSelectLocation={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
                setHasCustomPin(true);
                setSelectedAddressId(undefined);
              }}
            />

            <input
              type="text"
              placeholder="Street address, area, city, postal code"
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-border-strong text-xs bg-card text-foreground"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nearby landmark (optional)"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-border-strong text-xs bg-card text-foreground"
              />
              <input
                type="text"
                placeholder="Gate / floor notes (optional)"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-border-strong text-xs bg-card text-foreground"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-divider">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Booking..." : "Confirm Appointment"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
