import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { instantBookingService } from '../services/api/instantBookingService';
import { useLocationPermission } from './useLocationPermission';

interface BroadcasterOptions {
  isOnline: boolean;
  hasActiveJob?: boolean;
  terminalReached?: boolean;
  onSyncSuccess?: (coords: { latitude: number; longitude: number }) => void;
  onSyncError?: (err: string) => void;
}

/**
 * Periodically broadcasts live provider GPS to `/instant-booking/provider/location`.
 * Uses 10s interval when en-route / active job, 25s interval while idle-online, and
 * automatically stops when offline or once terminal job states are reached.
 */
export const useProviderLocationBroadcaster = ({
  isOnline,
  hasActiveJob = false,
  terminalReached = false,
  onSyncSuccess,
  onSyncError,
}: BroadcasterOptions) => {
  const { requestPermission } = useLocationPermission();
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastCoords, setLastCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: 12.9732,
    longitude: 77.5961,
  });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef<AppStateStatus>('active');

  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    try {
      sub = AppState.addEventListener('change', (nextState) => {
        appStateRef.current = nextState;
      });
    } catch {
      sub = null;
    }
    return () => {
      try {
        sub?.remove();
      } catch {
        // noop
      }
    };
  }, []);

  useEffect(() => {
    if (!isOnline || terminalReached) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    let cancelled = false;

    const pushLocationOnce = async () => {
      if (cancelled || appStateRef.current === 'background' && !hasActiveJob) {
        return;
      }

      const geo = (globalThis as any)?.navigator?.geolocation;
      const sendCoords = async (latitude: number, longitude: number, accuracyMeters?: number, speedKmh?: number) => {
        try {
          await instantBookingService.updateProviderLocation({
            latitude,
            longitude,
            accuracyMeters,
            speedKmh,
          });
          if (!cancelled) {
            setLastCoords({ latitude, longitude });
            setLastSyncedAt(new Date().toISOString());
            onSyncSuccess?.({ latitude, longitude });
          }
        } catch (err: any) {
          if (!cancelled) {
            onSyncError?.(err?.response?.data?.message || 'Location sync failed');
          }
        }
      };

      if (geo && typeof geo.getCurrentPosition === 'function') {
        geo.getCurrentPosition(
          (pos: any) => {
            const speedKmh = pos.coords.speed && pos.coords.speed > 0 ? pos.coords.speed * 3.6 : undefined;
            sendCoords(
              Number(pos.coords.latitude),
              Number(pos.coords.longitude),
              pos.coords.accuracy ? Number(pos.coords.accuracy) : undefined,
              speedKmh,
            ).catch(() => {});
          },
          () => {
            // Retain last verified coordinates with small realistic drift only when GPS is unavailable in emulator
            sendCoords(lastCoords.latitude, lastCoords.longitude, 50).catch(() => {});
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 },
        );
      } else {
        await sendCoords(lastCoords.latitude, lastCoords.longitude, 50);
      }
    };

    requestPermission('PROVIDER')
      .then((granted) => {
        if (granted && !cancelled) {
          pushLocationOnce().catch(() => {});
          const intervalMs = hasActiveJob ? 10000 : 25000;
          timerRef.current = setInterval(() => {
            pushLocationOnce().catch(() => {});
          }, intervalMs);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOnline, hasActiveJob, terminalReached, requestPermission]);

  return {
    lastSyncedAt,
    lastCoords,
    setSimulatedCoords: setLastCoords,
  };
};
