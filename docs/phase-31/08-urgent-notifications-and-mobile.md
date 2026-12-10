# Phase 31 — 08: Urgent Push Notifications, Ringtones & Background Limitations

## 1. Notification Delivery Architecture
- **Socket.IO Primary Channel (`/realtime`):** Instant foreground & active-session delivery of `instant.offer.received` and `instant.offer.withdrawn`.
- **Push Channel (`PushService` & `PushDispatcherService`):**
  - Persists multi-device tokens in `DevicePushToken` (`ANDROID`, `IOS`, `WEB`).
  - Logs every dispatch push attempt (`QUEUED`, `DISPATCHED`, `DELIVERED`, `OPENED`, `ACCEPTED`, `FAILED`) in `NotificationDeliveryLog`.
  - Configures Android high-importance channel **`ecivres_instant_urgent`** (`importance: MAX`, sound `ecivres_urgent_ring`, vibration `[0, 450, 200, 450, 200, 600]`) and APNs `time-sensitive` (`interruption-level: time-sensitive`).

## 2. Android Manifest & Runtime Permissions (`apps/mobile`)
Declared in `apps/mobile/android/app/src/main/AndroidManifest.xml`:
- `ACCESS_FINE_LOCATION` & `ACCESS_COARSE_LOCATION`
- `POST_NOTIFICATIONS` (requested at runtime on Android 13+ / API >= 33 in `useLocationPermission.ts`)
- `VIBRATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`
- `USE_FULL_SCREEN_INTENT` (annotated for Android 14+ Google Play urgent dispatch policy compliance)

## 3. Clean Lifecycle & Audio/Vibration Cleanup
- **Web (`apps/web/src/lib/realtime-sound.ts`):** Dual-tone Web Audio API oscillator ringtone + `navigator.vibrate`, halted cleanly via `stopUrgentAlert()` on accept, decline, offer withdrawal, timeout, or component unmount.
- **Mobile (`apps/mobile/src/services/notifications/instantAlertService.ts`):** `startUrgentOfferAlert` triggers haptic pattern and records `/push/ack/:offerId`; `stopUrgentOfferAlert` and `AppState` listeners prevent orphaned vibration loops.

## 4. Documented OS & Environment Caveats
- **Killed-App Push Delivery:** Live remote wakeups when an Android/iOS app is force-killed depend on configuring real `FIREBASE_PRIVATE_KEY` / APNs `.p8` credentials in staging secrets; local dev builds without FCM secrets fall back gracefully to in-app Socket.IO + polling and record audit state honestly.
- **iOS Focus / Silent Mode:** iOS silences non-critical sound alerts unless the Time-Sensitive entitlement is approved by Apple.
- **Android Battery Optimization (OEM Doze Mode):** Providers should exempt EcivreS from aggressive background battery throttling if running multi-hour dispatch shifts.
