import { Injectable, Logger } from '@nestjs/common';
import {
  estimateTravelMinutes,
  haversineDistanceKm,
} from '../../instant-booking/utils/geospatial.util';

@Injectable()
export class GoogleMapsService {
  private readonly logger = new Logger(GoogleMapsService.name);

  async autocompletePlaces(query: string) {
    this.logger.log(`Fetching Places autocomplete suggestions for: ${query}`);
    if (process.env.ENABLE_LIVE_NOMINATIM === 'true' && query?.trim()) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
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
    if (process.env.ENABLE_LIVE_NOMINATIM === 'true' && address?.trim()) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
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
    if (process.env.ENABLE_LIVE_NOMINATIM === 'true') {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': 'EcivresMarketplace/1.0' },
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
    const distanceKm = haversineDistanceKm(originLat, originLng, destLat, destLng);
    const durationMinutes = estimateTravelMinutes(distanceKm);
    return {
      origin: { latitude: originLat, longitude: originLng },
      destination: { latitude: destLat, longitude: destLng },
      distanceKm,
      durationMinutes,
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
