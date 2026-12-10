import { BadRequestException } from '@nestjs/common';

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface WeeklyScheduleDay {
  day: string;
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
}

export function validateCoordinates(latitude: number, longitude: number): void {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new BadRequestException('Invalid geographic coordinates provided.');
  }
}

/**
 * Computes a deterministic base32 geohash string for fast database prefix indexing.
 */
export function encodeGeohash(
  latitude: number,
  longitude: number,
  precision = 6,
): string {
  validateCoordinates(latitude, longitude);
  let idx = 0;
  let bit = 0;
  let evenBit = true;
  let geohash = '';

  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;

  while (geohash.length < precision) {
    if (evenBit) {
      const lngMid = (lngMin + lngMax) / 2;
      if (longitude >= lngMid) {
        idx = idx * 2 + 1;
        lngMin = lngMid;
      } else {
        idx = idx * 2;
        lngMax = lngMid;
      }
    } else {
      const latMid = (latMin + latMax) / 2;
      if (latitude >= latMid) {
        idx = idx * 2 + 1;
        latMin = latMid;
      } else {
        idx = idx * 2;
        latMax = latMid;
      }
    }
    evenBit = !evenBit;

    if (++bit === 5) {
      geohash += BASE32.charAt(idx);
      bit = 0;
      idx = 0;
    }
  }

  return geohash;
}

/**
 * Computes a rectangular lat/lng bounding box around a point for indexed SQL pre-filtering.
 */
export function boundingBoxForRadius(
  latitude: number,
  longitude: number,
  radiusKm: number,
): BoundingBox {
  validateCoordinates(latitude, longitude);
  const safeRadius = Math.max(0.1, radiusKm);
  const latDelta = safeRadius / 111.32;
  const cosLat = Math.max(0.01, Math.abs(Math.cos((latitude * Math.PI) / 180)));
  const lngDelta = safeRadius / (111.32 * cosLat);

  return {
    minLat: Math.max(-90, latitude - latDelta),
    maxLat: Math.min(90, latitude + latDelta),
    minLng: Math.max(-180, longitude - lngDelta),
    maxLng: Math.min(180, longitude + lngDelta),
  };
}

/**
 * Great-circle Haversine distance in kilometers.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}

/**
 * Deterministically jitters provider GPS coordinates into an approximate ~500m area pin
 * before acceptance so private live provider GPS is never leaked to browsing customers.
 */
export function jitterApproximateCoordinates(
  latitude: number,
  longitude: number,
  seed: string,
  offsetMeters = 550,
): Coordinates {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180;
  const distanceKm = (offsetMeters * (0.45 + ((Math.abs(hash >> 4) % 55) / 100))) / 1000;
  const dLat = (distanceKm * Math.cos(angle)) / 111.32;
  const cosLat = Math.max(0.1, Math.cos((latitude * Math.PI) / 180));
  const dLng = (distanceKm * Math.sin(angle)) / (111.32 * cosLat);

  return {
    latitude: Number((latitude + dLat).toFixed(4)),
    longitude: Number((longitude + dLng).toFixed(4)),
  };
}

export function estimateTravelMinutes(distanceKm: number): number {
  // Assume ~24 km/h urban speed + 2 min dispatch preparation
  return Math.max(3, Math.round((distanceKm / 24) * 60 + 2));
}

/**
 * Weighted ranking combining Distance + Rating, while slightly favoring idle providers
 * over providers who already have queued active jobs.
 */
export function rankProviderCandidate(params: {
  distanceKm: number;
  maxRadiusKm: number;
  ratingAverage: number;
  activeJobCount: number;
  distanceWeight?: number;
  ratingWeight?: number;
}): number {
  const distanceWeight = params.distanceWeight ?? 0.65;
  const ratingWeight = params.ratingWeight ?? 0.35;
  const radiusDenominator = Math.max(1, params.maxRadiusKm);

  const normalizedDistanceScore = Math.max(
    0,
    1 - Math.min(params.distanceKm, radiusDenominator) / radiusDenominator,
  );
  const normalizedRatingScore = Math.min(5, Math.max(0, params.ratingAverage)) / 5;
  const queuePenalty = params.activeJobCount * 0.08;

  const rawScore =
    normalizedDistanceScore * distanceWeight +
    normalizedRatingScore * ratingWeight -
    queuePenalty;

  return Number(Math.max(0, rawScore).toFixed(4));
}

/**
 * Checks whether the current timestamp falls within the provider's configured operating hours,
 * unless the provider enabled the 24/7 instant availability override.
 */
export function isWithinOperatingHours(
  weeklySchedule: unknown,
  available24x7: boolean,
  now: Date = new Date(),
): boolean {
  if (available24x7) return true;
  if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) {
    // When a provider has not restricted hours explicitly, allow online presence
    return true;
  }

  const dayNames = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
  ];
  const currentDay = dayNames[now.getDay()];
  const entry = (weeklySchedule as WeeklyScheduleDay[]).find(
    (d) => String(d?.day || '').toUpperCase() === currentDay,
  );

  if (!entry) return true;
  if (!entry.isOpen) return false;
  if (!entry.openTime || !entry.closeTime) return true;

  const [openH, openM] = entry.openTime.split(':').map(Number);
  const [closeH, closeM] = entry.closeTime.split(':').map(Number);
  if ([openH, openM, closeH, closeM].some((n) => Number.isNaN(n))) {
    return true;
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  if (closeMinutes < openMinutes) {
    // Overnight shift (e.g. 20:00 -> 04:00)
    return nowMinutes >= openMinutes || nowMinutes <= closeMinutes;
  }
  return nowMinutes >= openMinutes && nowMinutes <= closeMinutes;
}
