import { useState, useEffect, useCallback } from 'react';
import { useLocationPermission } from './useLocationPermission';

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}

const DEFAULT_FALLBACK_LOCATION: Coordinates = {
  latitude: 12.9716,
  longitude: 77.5946,
};

export const useCustomerLocation = () => {
  const { hasPermission, permissionDenied, requestPermission } = useLocationPermission();
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const captureCurrentLocation = useCallback(async (): Promise<Coordinates> => {
    setLocating(true);
    setError(null);
    const granted = await requestPermission('CUSTOMER');
    if (!granted) {
      setLocating(false);
      setError('Location permission denied. Please choose a saved or searched address.');
      return DEFAULT_FALLBACK_LOCATION;
    }

    const geo = (globalThis as any)?.navigator?.geolocation;
    if (geo && typeof geo.getCurrentPosition === 'function') {
      return new Promise((resolve) => {
        geo.getCurrentPosition(
          (pos: any) => {
            const coords: Coordinates = {
              latitude: Number(pos.coords.latitude),
              longitude: Number(pos.coords.longitude),
              accuracyMeters: pos.coords.accuracy ? Number(pos.coords.accuracy) : undefined,
            };
            setLocation(coords);
            setLocating(false);
            resolve(coords);
          },
          () => {
            setLocation(DEFAULT_FALLBACK_LOCATION);
            setLocating(false);
            setError('GPS signal unavailable. Using selected fallback area — please verify address.');
            resolve(DEFAULT_FALLBACK_LOCATION);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
        );
      });
    }

    setLocation(DEFAULT_FALLBACK_LOCATION);
    setLocating(false);
    return DEFAULT_FALLBACK_LOCATION;
  }, [requestPermission]);

  useEffect(() => {
    if (!location && hasPermission) {
      captureCurrentLocation().catch(() => {});
    }
  }, [hasPermission, location, captureCurrentLocation]);

  return {
    location,
    setManualLocation: setLocation,
    locating,
    error,
    hasPermission,
    permissionDenied,
    captureCurrentLocation,
  };
};
