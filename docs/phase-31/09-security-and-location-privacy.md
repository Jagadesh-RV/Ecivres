# Phase 31 — 09: Location Privacy, Tenant Isolation & Dispatch Security

## 1. Pre-Acceptance vs. Post-Acceptance Privacy Matrix

| Data Element | Browse / Discovery | Matched (`MATCHING`/`OFFERED`) | Active (`ACCEPTED`/`EN_ROUTE`/`ARRIVED`/`IN_PROGRESS`) | Terminal (`COMPLETED`/`CANCELLED`/`EXPIRED`) |
| :--- | :--- | :--- | :--- | :--- |
| **Provider GPS Coordinates** | ~550m jittered approximate pin only | Not exposed to customer | **Exact live GPS revealed** to booking customer & admin | **Blocked (`liveTracking: null`)** |
| **Provider Phone Contact** | `null` | `null` | Revealed to assigned customer | **Blocked (`phone: null`)** |
| **Customer Exact Street Address** | Never shown to unoffered pros | Only `approximateArea` shown in offer popup | Full confirmed address & instructions shown to winner | Retained in booking history only for participants/admin |

## 2. Authentication, Authorization & Anti-Spoofing Controls
1. **Strict Route Guards:** Provider endpoints require `JwtAuthGuard` + `@Roles('PROVIDER')`; Admin monitoring & policy tuning require `@Roles('ADMIN')`.
2. **Resource Ownership Enforced:** Customers can only read, retry, cancel, or settle their own `InstantBookingRequest`; providers can only accept/decline offers targeted to their own `ProviderProfile.id` and transition jobs where `assignedProviderId === provider.id`.
3. **Socket.IO Authentication & Room Anti-Forgery (`EventsGateway`):**
   - Connection handshake verifies JWT signatures (`HS256` with `JWT_SECRET`).
   - `joinUserRoom` rejects mismatched `data.userId !== client.data.userId` attempts (`{ status: 'forbidden' }`) so an attacker cannot subscribe to another provider's offers or customer's live updates.
4. **GPS Validation & Velocity Anti-Spoofing (`InstantBookingService.updateProviderLocation`):**
   - Validates `latitude in [-90, 90]`, `longitude in [-180, 180]`, rejecting `NaN` / non-finite numbers.
   - Rejects implausible teleport jumps exceeding `250 km/h` over distances `> 5 km` (`400 BadRequestException`).
5. **Verified & Unsuspended Provider Enforcement:** Unverified providers cannot appear in discovery or accept instant dispatch offers (`403 Forbidden`).
6. **Concurrency Race Protection:** Atomic conditional `updateMany` inside `$transaction` prevents dual-provider assignment under simultaneous click races.
