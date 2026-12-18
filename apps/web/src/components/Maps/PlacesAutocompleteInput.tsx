"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";

export interface PlaceSuggestion {
  placeId: string;
  description: string;
  latitude?: number;
  longitude?: number;
  city?: string;
  state?: string;
  postalCode?: string;
  streetAddress?: string;
}

interface PlacesAutocompleteInputProps {
  onSelectPlace?: (place: PlaceSuggestion) => void;
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  className?: string;
}

export const PlacesAutocompleteInput: React.FC<PlacesAutocompleteInputProps> = ({
  onSelectPlace,
  placeholder = "Search street address, area, or landmark...",
  value,
  onChangeText,
  className = "",
}) => {
  const [internalQuery, setInternalQuery] = useState("");
  const query = value !== undefined ? value : internalQuery;

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const suppressNextLookupRef = useRef(false);

  useEffect(() => {
    if (suppressNextLookupRef.current) {
      suppressNextLookupRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(trimmed)}`,
          { signal: ctrl.signal },
        );
        if (!res.ok) {
          setSuggestions([]);
          return;
        }
        const items: any[] = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          const mapped: PlaceSuggestion[] = items.map((item) => {
            const addr = item.address || {};
            const roadParts = [addr.house_number, addr.road, addr.suburb || addr.neighbourhood]
              .filter(Boolean)
              .join(" ");
            return {
              placeId: String(item.place_id),
              description: String(item.display_name || ""),
              latitude: Number(parseFloat(item.lat).toFixed(6)),
              longitude: Number(parseFloat(item.lon).toFixed(6)),
              streetAddress: roadParts || String(item.display_name || "").split(",")[0]?.trim(),
              city: addr.city || addr.town || addr.village || addr.county || "",
              state: addr.state || "",
              postalCode: addr.postcode || "",
            };
          });
          setSuggestions(mapped);
          setShowDropdown(true);
        } else {
          setSuggestions([]);
          setShowDropdown(false);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVal = e.target.value;
    if (onChangeText) {
      onChangeText(nextVal);
    } else {
      setInternalQuery(nextVal);
    }
  };

  const handlePick = (place: PlaceSuggestion) => {
    suppressNextLookupRef.current = true;
    if (onChangeText) {
      onChangeText(place.description);
    } else {
      setInternalQuery(place.description);
    }
    setShowDropdown(false);
    setSuggestions([]);
    onSelectPlace?.(place);
  };

  return (
    <div className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="w-full h-10 pl-9 pr-8 border border-border-strong bg-card text-xs sm:text-sm text-foreground rounded-xl focus:outline-none focus:ring-2 focus:ring-role-accent/25 focus:border-role-accent transition-colors"
        />
        {isSearching && (
          <Loader2 className="absolute right-3 h-3.5 w-3.5 animate-spin text-muted-foreground" />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <ul className="absolute z-40 left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-divider">
          {suggestions.map((s) => (
            <li
              key={s.placeId}
              onClick={() => handlePick(s)}
              className="px-3.5 py-2.5 text-xs text-foreground hover:bg-secondary cursor-pointer flex items-start gap-2.5 transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-role-accent shrink-0 mt-0.5" />
              <span className="leading-snug">{s.description}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
