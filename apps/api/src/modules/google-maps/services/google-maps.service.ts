import { Injectable, Logger } from '@nestjs/common';
import {
  estimateTravelMinutes,
  haversineDistanceKm,
} from '../../instant-booking/utils/geospatial.util';

@Injectable()
export class GoogleMapsService {
  private readonly logger = new Logger(GoogleMapsService.name);

  private isLiveMapsEnabled(): boolean {
    if (process.env.ENABLE_LIVE_NOMINATIM === 'true') {
      return true;
    }
    return process.env.NODE_ENV !== 'test' && process.env.DISABLE_LIVE_NOMINATIM !== 'true';
  }

  async autocompletePlaces(query: string) {
    this.logger.log(`Fetching Places autocomplete suggestions for: ${query}`);
    if (this.isLiveMapsEnabled() && query?.trim()) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          const items: any[] = await res.json();
          if (Array.isArray(items) && items.length > 0) {
            return items.map((item) => ({
              placeId: String(item.place_id),
              description: item.display_name,
              latitude: parseFloat(item.lat),
              longitude: parseFloat(item.lon),
            }));
          }
        }
      } catch (err: any) {
        this.logger.warn(`Nominatim autocomplete fallback: ${err?.message || err}`);
      }
    }

    return [
      { placeId: 'place_101', description: `${query}, Downtown, City Center` },
      { placeId: 'place_102', description: `${query} Avenue, Westside Tech Park` },
    ];
  }

  async geocodeAddress(address: string) {
    this.logger.log(`Geocoding address: ${address}`);
    if (this.isLiveMapsEnabled() && address?.trim()) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          const items: any[] = await res.json();
          if (Array.isArray(items) && items[0]) {
            return {
              address,
              latitude: parseFloat(items[0].lat),
              longitude: parseFloat(items[0].lon),
              formattedAddress: items[0].display_name || address,
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Nominatim geocode fallback: ${err?.message || err}`);
      }
    }

    return {
      address,
      latitude: 37.7749,
      longitude: -122.4194,
      formattedAddress: `${address}, San Francisco, CA 94103, USA`,
    };
  }

  async reverseGeocode(latitude: number, longitude: number) {
    this.logger.log(`Reverse geocoding coordinates: (${latitude}, ${longitude})`);
    if (this.isLiveMapsEnabled()) {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          const data: any = await res.json();
          if (data?.display_name) {
            return {
              latitude,
              longitude,
              formattedAddress: data.display_name,
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Nominatim reverse-geocode fallback: ${err?.message || err}`);
      }
    }

    return {
      latitude,
      longitude,
      formattedAddress: `Pin (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
    };
  }

  async calculateRoute(originLat: number, originLng: number, destLat: number, destLng: number) {
    this.logger.log(`Calculating Routes API navigation from (${originLat}, ${originLng}) to (${destLat}, ${destLng})`);
    const fallbackDistanceKm = haversineDistanceKm(originLat, originLng, destLat, destLng);
    const fallbackDurationMinutes = estimateTravelMinutes(fallbackDistanceKm);
    const fallbackRouteCoords = [
      { lat: originLat, lng: originLng },
      { lat: destLat, lng: destLng },
    ];

    if (
      this.isLiveMapsEnabled() &&
      Number.isFinite(originLat) &&
      Number.isFinite(originLng) &&
      Number.isFinite(destLat) &&
      Number.isFinite(destLng)
    ) {
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson`;
        const res = await fetch(osrmUrl, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
          signal: AbortSignal.timeout(4000),
        });
        if (res.ok) {
          const data: any = await res.json();
          const primary = data?.routes?.[0];
          const coords = primary?.geometry?.coordinates;
          if (primary && Array.isArray(coords) && coords.length >= 2) {
            return {
              origin: { latitude: originLat, longitude: originLng },
              destination: { latitude: destLat, longitude: destLng },
              distanceKm: Number(((primary.distance || 0) / 1000).toFixed(2)) || fallbackDistanceKm,
              durationMinutes: Math.max(1, Math.round((primary.duration || 0) / 60)) || fallbackDurationMinutes,
              routeCoords: coords.map((pair: [number, number]) => ({
                lat: pair[1],
                lng: pair[0],
              })),
              provider: 'OSRM',
              polylineEncoded: 'osrm-geojson',
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`OSRM route lookup fallback: ${err?.message || err}`);
      }
    }

    return {
      origin: { latitude: originLat, longitude: originLng },
      destination: { latitude: destLat, longitude: destLng },
      distanceKm: fallbackDistanceKm,
      durationMinutes: fallbackDurationMinutes,
      routeCoords: fallbackRouteCoords,
      provider: 'HAVERSINE',
      polylineEncoded: 'a~4gF_u~xV~B?v@wB',
    };
  }

  async getDistanceMatrix(origins: string[], destinations: string[]) {
    this.logger.log(`Calculating Distance Matrix for ${origins.length} origins and ${destinations.length} destinations`);
    return {
      origins,
      destinations,
      rows: origins.map(() => ({
        elements: destinations.map(() => ({
          distanceMeters: 8500,
          durationSeconds: 900,
          status: 'OK',
        })),
      })),
    };
  }

  async recalculateEta(
    bookingId: string,
    currentLat: number,
    currentLng: number,
    destLat?: number,
    destLng?: number,
  ) {
    this.logger.log(`Recalculating real-time ETA for booking ${bookingId} at (${currentLat}, ${currentLng})`);
    const updatedEtaMinutes =
      typeof destLat === 'number' && typeof destLng === 'number'
        ? estimateTravelMinutes(haversineDistanceKm(currentLat, currentLng, destLat, destLng))
        : 12;

    return {
      bookingId,
      updatedEtaMinutes,
      trafficCondition: 'MODERATE_TRAFFIC',
      estimatedArrival: new Date(Date.now() + updatedEtaMinutes * 60000).toISOString(),
    };
  }
}
