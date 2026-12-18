"use client";

import React, { useState } from "react";
import { MapPin } from "lucide-react";
import { client } from "../../lib/axios";
import { Button } from "../ui/button";
import { PlacesAutocompleteInput } from "../Maps/PlacesAutocompleteInput";

interface AddAddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddAddressModal: React.FC<AddAddressModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [label, setLabel] = useState("Home");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const resetForm = () => {
    setLabel("Home");
    setStreetAddress("");
    setCity("");
    setState("");
    setPostalCode("");
    setIsDefault(false);
    setLatitude(undefined);
    setLongitude(undefined);
    setError("");
  };

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("Geolocation is unavailable in this browser.");
      return;
    }
    setIsDetectingGps(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setIsDetectingGps(false);
      },
      (err) => {
        setError(err.message || "Unable to fetch current GPS location.");
        setIsDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!streetAddress.trim()) {
      setError("Please enter your street address.");
      return;
    }
    setIsSubmitting(true);
    setError("");

    try {
      await client.post("/users/addresses", {
        label,
        streetAddress: streetAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        isDefault,
        ...(latitude !== undefined && longitude !== undefined
          ? { latitude, longitude }
          : {}),
      });
      resetForm();
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg || "Failed to save address");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-card border border-border rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-divider pb-3">
          <h3 className="text-base font-bold text-foreground">Add New Service Address</h3>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="text-muted-foreground hover:text-foreground text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-[var(--status-error-soft)] text-[var(--status-error)] rounded-lg border border-[var(--status-error)]/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">
              Quick Search Address (OpenStreetMap)
            </label>
            <PlacesAutocompleteInput
              placeholder="Search neighborhood, street, or city..."
              onSelectPlace={(place) => {
                if (place.streetAddress) setStreetAddress(place.streetAddress);
                if (place.city) setCity(place.city);
                if (place.state) setState(place.state);
                if (place.postalCode) setPostalCode(place.postalCode);
                if (typeof place.latitude === "number" && typeof place.longitude === "number") {
                  setLatitude(place.latitude);
                  setLongitude(place.longitude);
                }
              }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Address Label</label>
            <select
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full px-3.5 py-2 text-xs text-foreground border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-role-accent/25 bg-card"
            >
              <option value="Home">Home</option>
              <option value="Office">Office</option>
              <option value="Apartment">Apartment</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-text-secondary">Street Address</label>
            <input
              type="text"
              placeholder="House / flat no., street name, area"
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-xs text-foreground bg-card border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-role-accent/25"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">City</label>
              <input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 text-xs text-foreground bg-card border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-role-accent/25"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">State / Landmark</label>
              <input
                type="text"
                placeholder="State / Landmark"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3.5 py-2 text-xs text-foreground bg-card border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-role-accent/25"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-text-secondary">Postal Code</label>
              <input
                type="text"
                placeholder="Postal code"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2 text-xs text-foreground bg-card border border-border-strong rounded-lg focus:outline-none focus:ring-2 focus:ring-role-accent/25"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={isDetectingGps}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-role-accent hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" />
              {isDetectingGps
                ? "Detecting GPS..."
                : latitude !== undefined && longitude !== undefined
                  ? `GPS Pin: ${latitude}, ${longitude}`
                  : "Attach Current GPS Pin (Optional)"}
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded border-border-strong"
            />
            Set as default service address
          </label>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                onClose();
              }}
              className="px-4 py-2 text-xs font-semibold text-text-secondary hover:text-foreground border border-border-strong rounded-lg"
            >
              Cancel
            </button>
            <Button type="submit" disabled={isSubmitting} size="sm">
              {isSubmitting ? "Saving..." : "Save Address"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
