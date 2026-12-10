# Phase 31 — 07: Customer, Provider & Admin UI Implementation (Web & Mobile)

## 1. Navigation & Dual Booking Paradigm
Scheduled booking remains intact across all apps. **Book Instantly** was added alongside **Schedule a Service**:
- **Web (`apps/web`):**
  - `CustomerSidebar.tsx`: Added `⚡ Book Instantly` (`/customer/instant-booking`) + kept `🛠️ Schedule a Service` (`/customer/categories`).
  - `apps/web/src/app/customer/page.tsx` & `services/page.tsx`: Dual action cards & header buttons for scheduled vs. instant booking.
  - `ProviderSidebar.tsx`: Added `⚡ Instant Dispatch` (`/provider/instant-dispatch`).
  - `AdminSidebar.tsx`: Added `⚡ Instant Dispatch Monitor` (`/admin/dispatch`).
- **Mobile (`apps/mobile`):**
  - `CustomerNavigator.tsx` & `CustomerDashboard.tsx`: Registered `CustomerInstantBooking` (`CustomerInstantBookingScreen`) alongside `CategoryList` (`🛠️ Schedule a Service`).
  - `ProviderNavigator.tsx` & `ProviderDashboard.tsx`: Registered `ProviderInstantDispatch` (`ProviderInstantDispatchScreen`) above `ProviderBookings`.

## 2. Interactive Map & Privacy Rules (`InteractiveOsmMap.tsx` + Mobile Coordinates)
- Uses OpenStreetMap slippy tile layers with interactive click-to-pin address adjustment, visual radius ring (`1–40 km`), jittered amber provider markers pre-acceptance, green live-tracking marker strictly post-acceptance, and route vector visualization.
- No fake paid API keys are hardcoded; works locally offline/online without Google Maps billing failures, with optional Nominatim geocoding via `ENABLE_LIVE_NOMINATIM`.

## 3. Customer Instant Booking Steps (`CustomerInstantBookingPage` & `CustomerInstantBookingScreen`)
1. **Select Service:** All existing (`17`) & custom categories, specific service, issue details, units/quantity.
2. **Confirm Location:** GPS capture (with clean explanation & permission-denied manual fallback), address search/geocode, saved addresses, landmark, and gate instructions.
3. **Provider Discovery:** Privacy-safe approximate nearby verified pros, distance bands, travel ETA, queue wait times (`activeJobCount < 3`), and starting price.
4. **Booking Summary & BOOK NOW:** Shows itemized estimate + `₹50` urgent fee + any pending `₹50` cancel surcharge + post-service Cash/Online preference + cancellation policy notice.
5. **Live Matching & Post-Service Flow:** Matching status radar (`1 → 40 km`), Retry on `NO_PROVIDER_FOUND`/`EXPIRED`, Free/Penalty-aware Cancel, Conditional Live Tracking map, and after-service Online/Cash settlement.

## 4. Provider Dispatch Console (`ProviderInstantDispatchPage` & `ProviderInstantDispatchScreen`)
- Online/Offline/Paused toggle + 24/7 override + automatic GPS heartbeat (`useProviderLocationBroadcaster`).
- Prominent incoming offer overlay / modal with urgent ringtone (Web Audio API on Web; continuous vibration pattern on Mobile), countdown timer, customer area, distance, travel ETA, queue wait addition, indicative payout (`90%` net share), and large **ACCEPT** / **DECLINE** buttons.
- Active queue list capped at **3 concurrent/queued jobs** with step-by-step lifecycle buttons (`Start Travel` → `Mark Arrived` → `Start Work` → `Complete Job`).
