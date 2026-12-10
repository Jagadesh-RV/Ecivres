# Phase 31 — 01: Existing Architecture & Requirements Discovery Audit

## 1. Repository Architecture Discovered
- **Monorepo:** `pnpm` workspace (`apps/api`, `apps/web`, `apps/mobile`).
- **Backend (`apps/api`):** NestJS + Prisma ORM (`7.9.1`) + PostgreSQL (`15`), JWT authentication, RBAC (`RolesGuard` covering 11 platform roles including `CUSTOMER`, `PROVIDER`, `ADMIN`), Socket.IO (`EventsGateway` on `/realtime` namespace), `PaymentsService` (Stripe integration + 10% commission split), `GoogleMapsService`, `PushService` & `PushDispatcherService`, `NotificationsService`.
- **Web (`apps/web`):** Next.js `16.3.3` App Router, Tailwind UI, Role-segmented sidebars (`CustomerSidebar`, `ProviderSidebar`, `AdminSidebar`), Axios client, Zustand `auth-store`.
- **Mobile (`apps/mobile`):** Bare React Native `0.87.0` + React `19.2.3` + React Navigation Stack/Tabs + `react-native-keychain` token storage + `socket.io-client`.

## 2. Reused Infrastructure vs. New Phase 31 Capabilities
- **Preserved Unchanged:** Scheduled bookings (`BookingsModule` / `bookings.service.ts` & `/bookings`), existing auth (`AuthModule`), Stripe `PaymentsService`, existing role hierarchy.
- **Upgraded in Place (No Duplicate Systems):**
  - `EventsGateway` (`apps/api/src/modules/events/events.gateway.ts`): Upgraded with HMAC-SHA256 JWT handshake auth, room anti-forgery verification, and `instant.offer.received`, `instant.offer.withdrawn`, `instant.booking.updated`, and `instant.location.updated` emitters.
  - `GoogleMapsService` (`apps/api/src/modules/google-maps/services/google-maps.service.ts`): Upgraded with real Haversine distance/ETA calculations and opt-in `ENABLE_LIVE_NOMINATIM` OSM geocoding/reverse-geocoding while maintaining backwards compatibility.
  - `PushService` & `PushDispatcherService` (`apps/api/src/modules/push/`): Persistent `DevicePushToken` database storage, `NotificationDeliveryLog` status tracking, and Android `ecivres_instant_urgent` / APNs Time-Sensitive notification payload shaping.
- **Added Dedicated Module:** `InstantBookingModule` (`apps/api/src/modules/instant-booking/`) registered in `AppModule`.

## 3. Confirmed Product Requirements (Owner-Approved)
1. **Universal Eligibility:** All existing (`17`) and newly created categories & services default to `instantEnabled = true` / `instantBookingEnabled = true`.
2. **Dispatch Strategy:** `CONTROLLED_SIMULTANEOUS` default (configurable per category or globally by Admin, with `SEQUENTIAL` mode also supported).
3. **Radius Ladder:** `1 km -> 3 km -> 5 km -> 10 km -> 20 km -> 40 km`.
4. **Provider Queued Jobs:** Providers already in active jobs can accept additional instant requests with customer wait-time estimation, capped at `3` concurrent/queued jobs (`maxConcurrentJobs = 3`).
5. **Payment:** Post-service settlement choosing **Online (Stripe)** or **Cash**.
6. **Location Privacy:** Jittered ~550m approximate coordinates pre-acceptance; exact live coordinates revealed only after acceptance and terminated upon `COMPLETED`/`CANCELLED`.
7. **Operating Hours:** Online status + configured weekly operating hours (with `available24x7` override).
8. **Urgent Fee:** Configurable urgent fee (`₹50` default), sharing the platform's 10% commission model.
9. **Cancellation Policy:** Free before acceptance; `3` unexcused post-acceptance cancellations trigger a `₹50` penalty surcharge applied to the customer's next booking.
10. **Ranking:** Weighted Distance (`0.65`) + Rating (`0.35`) with active queue wait penalty.
