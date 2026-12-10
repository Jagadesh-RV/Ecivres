import { Vibration } from 'react-native';
import {
  ECIVRES_URGENT_CHANNEL,
  startUrgentOfferAlert,
  stopUrgentOfferAlert,
} from '../src/services/notifications/instantAlertService';
import client from '../src/services/api/client';
import { instantBookingService } from '../src/services/api/instantBookingService';

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
  AppState: { addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
  PermissionsAndroid: {
    PERMISSIONS: {
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
      POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
    },
    RESULTS: { GRANTED: 'granted', DENIED: 'denied' },
    request: jest.fn().mockResolvedValue('denied'),
  },
  Alert: { alert: jest.fn() },
  Vibration: {
    vibrate: jest.fn(),
    cancel: jest.fn(),
  },
}));

describe('Phase 31 Mobile Instant Booking & Urgent Alert Dispatch', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines Android high-importance urgent channel metadata', () => {
    expect(ECIVRES_URGENT_CHANNEL.id).toBe('ecivres_instant_urgent');
    expect(ECIVRES_URGENT_CHANNEL.importance).toBe('MAX');
    expect(ECIVRES_URGENT_CHANNEL.vibrationPattern.length).toBeGreaterThan(2);
  });

  it('starts urgent vibration alert on incoming offer and stops cleanly on action/expiry', () => {
    jest.spyOn(client, 'post').mockResolvedValue({ data: { acknowledged: true } });

    const cleanup = startUrgentOfferAlert('offer-123');
    expect(Vibration.vibrate).toHaveBeenCalledWith(ECIVRES_URGENT_CHANNEL.vibrationPattern, true);

    cleanup();
    expect(Vibration.cancel).toHaveBeenCalled();

    stopUrgentOfferAlert('offer-123');
    expect(Vibration.cancel).toHaveBeenCalledTimes(3); // once before start, once in cleanup, once in stop
  });

  it('posts compliant instant booking request payload via mobile API client', async () => {
    const postSpy = jest.spyOn(client, 'post').mockResolvedValue({
      data: { id: 'req-mob-1', status: 'MATCHING', estimatedTotal: 550 },
    });

    const created = await instantBookingService.createInstantBooking({
      serviceId: 'srv-elec-1',
      issueDescription: 'Fuse box tripping repeatedly',
      customerAddress: 'Indiranagar 100ft Rd, Bengaluru',
      latitude: 12.9784,
      longitude: 77.6408,
      paymentMethod: 'CASH',
      quantity: 1,
    });

    expect(postSpy).toHaveBeenCalledWith('/instant-booking/requests', expect.objectContaining({
      serviceId: 'srv-elec-1',
      paymentMethod: 'CASH',
    }));
    expect(created.status).toBe('MATCHING');
  });

  it('settles completed instant booking via Cash or Online', async () => {
    const postSpy = jest.spyOn(client, 'post').mockResolvedValue({
      data: { settled: true, paymentMethod: 'ONLINE' },
    });

    const res = await instantBookingService.settleRequestPayment('req-mob-1', 'ONLINE');
    expect(postSpy).toHaveBeenCalledWith('/instant-booking/requests/req-mob-1/settle', {
      paymentMethod: 'ONLINE',
    });
    expect(res.settled).toBe(true);
  });
});
