import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';
import * as Keychain from 'react-native-keychain';

const BASE_API = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:5001/api/v1' : 'http://localhost:5001/api/v1');
const SOCKET_BASE = BASE_API.replace(/\/api\/v1\/?$/, '');

export interface RealtimeDispatchEventMap {
  'instant.offer.received'?: (payload: any) => void;
  'instant.offer.withdrawn'?: (payload: any) => void;
  'instant.booking.updated'?: (payload: any) => void;
  'instant.location.updated'?: (payload: any) => void;
  bookingStatusUpdate?: (payload: any) => void;
}

export const useRealtimeBooking = (
  userId?: string,
  bookingId?: string,
  handlers?: RealtimeDispatchEventMap,
  requestId?: string,
) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!userId && !bookingId && !requestId) return;

    let mounted = true;
    let activeSocket: Socket | null = null;

    const connectSocket = async () => {
      let token: string | undefined;
      try {
        const credentials = await Keychain.getGenericPassword();
        if (credentials) {
          const parsed = JSON.parse(credentials.password);
          token = parsed.access_token;
        }
      } catch {
        token = undefined;
      }

      if (!mounted) return;

      activeSocket = io(`${SOCKET_BASE}/realtime`, {
        transports: ['websocket', 'polling'],
        auth: token ? { token } : undefined,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1500,
      });

      activeSocket.on('connect', () => {
        if (!mounted) return;
        setIsConnected(true);
        if (userId) {
          activeSocket?.emit('joinUserRoom', { userId });
        }
        if (bookingId) {
          activeSocket?.emit('joinBookingRoom', { bookingId });
        }
        if (requestId) {
          activeSocket?.emit('joinInstantRequestRoom', { requestId });
        }
      });

      activeSocket.on('disconnect', () => {
        if (mounted) setIsConnected(false);
      });

      if (handlers?.['instant.offer.received']) {
        activeSocket.on('instant.offer.received', handlers['instant.offer.received']);
      }
      if (handlers?.['instant.offer.withdrawn']) {
        activeSocket.on('instant.offer.withdrawn', handlers['instant.offer.withdrawn']);
      }
      if (handlers?.['instant.booking.updated']) {
        activeSocket.on('instant.booking.updated', handlers['instant.booking.updated']);
      }
      if (handlers?.['instant.location.updated']) {
        activeSocket.on('instant.location.updated', handlers['instant.location.updated']);
      }
      if (handlers?.bookingStatusUpdate) {
        activeSocket.on('bookingStatusUpdate', handlers.bookingStatusUpdate);
      }

      setSocket(activeSocket);
    };

    connectSocket().catch(() => {});

    return () => {
      mounted = false;
      activeSocket?.disconnect();
    };
  }, [userId, bookingId, requestId]);

  return { socket, isConnected };
};
