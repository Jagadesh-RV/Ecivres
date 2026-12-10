import { AppState, AppStateStatus, Platform, Vibration } from 'react-native';
import { instantBookingService } from '../api/instantBookingService';

/**
 * High-importance notification channel config used for Firebase Cloud Messaging
 * / Notifee on Android and Time-Sensitive APNs alerts on iOS.
 *
 * Platform caveats documented for operators:
 * - Android 13+ requires runtime POST_NOTIFICATIONS permission & optional battery
 *   optimization exemption for reliable background wakeups.
 * - Android 14+ restricts USE_FULL_SCREEN_INTENT unless Play Store urgent-call
 *   policy approval is granted; otherwise head-up notification banner + ringtone plays.
 * - iOS Focus / Silent mode suppresses custom notification sounds unless Time-Sensitive
 *   entitlement is provisioned on the Apple Developer account.
 * - Killed-state push wakeup requires live FIREBASE_PRIVATE_KEY / APNs credentials.
 */
export const ECIVRES_URGENT_CHANNEL = {
  id: 'ecivres_instant_urgent',
  name: 'Urgent Instant Service Requests',
  description: 'High-priority dispatch ringtone & vibration for incoming instant jobs',
  importance: 'MAX',
  sound: 'ecivres_urgent_ring',
  vibrationPattern: [0, 450, 200, 450, 200, 600],
};

let activeOfferId: string | null = null;
let appStateSubscription: { remove: () => void } | null = null;

export function startUrgentOfferAlert(offerId: string): () => void {
  stopUrgentOfferAlert();
  activeOfferId = offerId;

  // Trigger haptic/vibration pattern immediately in foreground/unlocked state
  try {
    Vibration.vibrate(ECIVRES_URGENT_CHANNEL.vibrationPattern, true);
  } catch {
    // Ignore vibration failures in headless Jest/emulator environments without vibrator hardware
  }

  // Record best-effort delivery receipt acknowledgement with backend
  instantBookingService.ackOfferPush(offerId).catch(() => {});

  const handleAppStateChange = (nextState: AppStateStatus) => {
    if (nextState !== 'active' && activeOfferId === offerId) {
      // Avoid orphaned continuous vibration if app transitions out without an explicit action
      try {
        Vibration.cancel();
      } catch {
        // noop
      }
    }
  };

  try {
    appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
  } catch {
    appStateSubscription = null;
  }

  return () => stopUrgentOfferAlert(offerId);
}

export function stopUrgentOfferAlert(offerId?: string): void {
  if (offerId && activeOfferId && activeOfferId !== offerId) {
    return;
  }
  activeOfferId = null;
  try {
    Vibration.cancel();
  } catch {
    // noop
  }
  if (appStateSubscription) {
    try {
      appStateSubscription.remove();
    } catch {
      // noop
    }
    appStateSubscription = null;
  }
}

export async function registerDeviceForInstantAlerts(deviceToken?: string): Promise<boolean> {
  const platform: 'ANDROID' | 'IOS' = Platform.OS === 'ios' ? 'IOS' : 'ANDROID';
  const token =
    deviceToken ||
    `ecivres-${platform.toLowerCase()}-${Date.now().toString(36)}-local-device`;

  try {
    await instantBookingService.registerPushToken(token, platform);
    return true;
  } catch {
    return false;
  }
}
