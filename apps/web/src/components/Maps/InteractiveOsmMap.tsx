"use client";

import React, { useMemo } from "react";

export interface MapProviderPin {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  approximate?: boolean;
  distanceKm?: number;
  etaMinutes?: number;
  rating?: number;
}

interface InteractiveOsmMapProps {
  centerLat: number;
  centerLng: number;
  zoom?: number;
  height?: number;
  interactive?: boolean;
  onSelectLocation?: (lat: number, lng: number) => void;
  providers?: MapProviderPin[];
  assignedProviderPin?: MapProviderPin | null;
  searchRadiusKm?: number;
}

function latLngToTilePoint(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function tilePointToLatLng(x: number, y: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat = (latRad * 180) / Math.PI;
  return {
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
  };
}

export const InteractiveOsmMap: React.FC<InteractiveOsmMapProps> = ({
  centerLat,
  centerLng,
  zoom = 14,
  height = 320,
  interactive = false,
  onSelectLocation,
  providers = [],
  assignedProviderPin = null,
  searchRadiusKm,
}) => {
  const TILE_SIZE = 256;

  const mapState = useMemo(() => {
    const clampedZoom = Math.min(17, Math.max(9, zoom));
    const centerPt = latLngToTilePoint(centerLat, centerLng, clampedZoom);
    const centerTileX = Math.floor(centerPt.x);
    const centerTileY = Math.floor(centerPt.y);

    const tiles: Array<{ tx: number; ty: number; left: number; top: number; url: string }> = [];
    const maxTile = Math.pow(2, clampedZoom);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = ((centerTileX + dx) % maxTile + maxTile) % maxTile;
        const ty = Math.min(maxTile - 1, Math.max(0, centerTileY + dy));
        tiles.push({
          tx,
          ty,
          left: (centerTileX + dx - centerPt.x) * TILE_SIZE,
          top: (centerTileY + dy - centerPt.y) * TILE_SIZE,
          url: `https://tile.openstreetmap.org/${clampedZoom}/${tx}/${ty}.png`,
        });
      }
    }

    const toOffset = (lat: number, lng: number) => {
      const pt = latLngToTilePoint(lat, lng, clampedZoom);
      return {
        x: (pt.x - centerPt.x) * TILE_SIZE,
        y: (pt.y - centerPt.y) * TILE_SIZE,
      };
    };

    const metersPerPixel =
      (156543.03392 * Math.cos((centerLat * Math.PI) / 180)) /
      Math.pow(2, clampedZoom);

    const radiusPx = searchRadiusKm ? (searchRadiusKm * 1000) / metersPerPixel : 0;

    return { clampedZoom, centerPt, tiles, toOffset, radiusPx };
  }, [centerLat, centerLng, zoom, searchRadiusKm]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !onSelectLocation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - rect.width / 2;
    const offsetY = e.clientY - rect.top - rect.height / 2;
    const targetTileX = mapState.centerPt.x + offsetX / TILE_SIZE;
    const targetTileY = mapState.centerPt.y + offsetY / TILE_SIZE;
    const coords = tilePointToLatLng(targetTileX, targetTileY, mapState.clampedZoom);
    onSelectLocation(coords.latitude, coords.longitude);
  };

  const assignedOffset = assignedProviderPin
    ? mapState.toOffset(assignedProviderPin.latitude, assignedProviderPin.longitude)
    : null;

  return (
    <div className="space-y-1.5">
      <div
        onClick={handleMapClick}
        style={{ height }}
        className={`relative w-full overflow-hidden rounded-2xl border border-[#E5DFD3] bg-[#EFECE4] select-none ${
          interactive ? "cursor-crosshair" : "cursor-default"
        }`}
      >
        {/* Slippy OpenStreetMap Tiles centered at selected coordinates */}
        <div className="absolute left-1/2 top-1/2">
          {mapState.tiles.map((t) => (
            <img
              key={`${mapState.clampedZoom}-${t.tx}-${t.ty}`}
              src={t.url}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: t.left,
                top: t.top,
                width: TILE_SIZE,
                height: TILE_SIZE,
                maxWidth: "none",
              }}
              className="pointer-events-none opacity-95"
            />
          ))}

          {/* Search radius ring */}
          {mapState.radiusPx > 8 && mapState.radiusPx < 900 && (
            <div
              style={{
                width: mapState.radiusPx * 2,
                height: mapState.radiusPx * 2,
                left: -mapState.radiusPx,
                top: -mapState.radiusPx,
              }}
              className="absolute rounded-full border-2 border-[#E14D2A]/60 bg-[#E14D2A]/10 pointer-events-none"
            />
          )}

          {/* Route line between customer center and live assigned provider */}
          {assignedOffset && (
            <svg
              style={{
                position: "absolute",
                left: -500,
                top: -500,
                width: 1000,
                height: 1000,
              }}
              className="pointer-events-none"
            >
              <line
                x1={500}
                y1={500}
                x2={500 + assignedOffset.x}
                y2={500 + assignedOffset.y}
                stroke="#E14D2A"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            </svg>
          )}

          {/* Customer service location pin */}
          <div
            style={{ left: -14, top: -28 }}
            className="absolute z-20 flex flex-col items-center pointer-events-none"
          >
            <div className="px-2.5 py-0.5 rounded-full bg-[#141416] text-[#FAF8F4] text-[10px] font-bold shadow-md mb-0.5 whitespace-nowrap">
              Service Pin
            </div>
            <div className="w-4 h-4 rounded-full bg-[#E14D2A] border-2 border-white shadow-lg" />
          </div>

          {/* Approximate nearby providers (pre-acceptance privacy pins) */}
          {providers.map((p) => {
            const pos = mapState.toOffset(p.latitude, p.longitude);
            return (
              <div
                key={p.id}
                style={{ left: pos.x - 16, top: pos.y - 16 }}
                className="absolute z-10 flex flex-col items-center pointer-events-none"
              >
                <div className="w-8 h-8 rounded-full bg-amber-400/35 border border-amber-500 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-amber-600 border border-white shadow" />
                </div>
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-white/95 text-[10px] font-bold text-[#141416] shadow border border-[#E5DFD3] whitespace-nowrap">
                  ~{p.distanceKm?.toFixed(1)} km · ★ {p.rating?.toFixed(1)}
                </span>
              </div>
            );
          })}

          {/* Exact live assigned provider marker (post-acceptance only) */}
          {assignedProviderPin && assignedOffset && (
            <div
              style={{ left: assignedOffset.x - 20, top: assignedOffset.y - 26 }}
              className="absolute z-30 flex flex-col items-center pointer-events-none"
            >
              <div className="px-2.5 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold shadow-md whitespace-nowrap mb-0.5">
                {assignedProviderPin.label}
                {assignedProviderPin.etaMinutes ? ` · ${assignedProviderPin.etaMinutes}m` : ""}
              </div>
              <div className="w-4 h-4 rounded-full bg-teal-500 border-2 border-white shadow-lg animate-pulse" />
            </div>
          )}
        </div>

        <div className="absolute bottom-2 left-2 z-30 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-medium text-[#141416] border border-[#E5DFD3]">
          {interactive
            ? "Click anywhere on map to adjust service pin"
            : `Live OpenStreetMap · ${centerLat.toFixed(4)}, ${centerLng.toFixed(4)}`}
        </div>
        <div className="absolute bottom-2 right-2 z-30 bg-white/85 px-2 py-0.5 rounded-full text-[9px] text-[#66635B] border border-[#E5DFD3]">
          © OpenStreetMap contributors
        </div>
      </div>
    </div>
  );
};
