# Phase 31 — 06: API & WebSocket Contracts

## 1. REST Endpoints (`/api/v1/instant-booking`)
All endpoints enforce `JwtAuthGuard`; provider routes enforce `@Roles('PROVIDER')`; admin routes enforce `@Roles('ADMIN')`.

| Method | Path | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/addresses` | Customer | List saved service addresses |
| `POST` | `/addresses` | Customer | Create saved address with validated GPS |
| `DELETE` | `/addresses/:id` | Customer | Remove saved address (ownership enforced) |
| `GET` | `/geocode?query=` | Auth User | Autocomplete/geocode address query |
| `GET` | `/reverse-geocode?latitude=&longitude=` | Auth User | Convert GPS coordinates to readable address |
| `GET` | `/discover` | Customer | Privacy-safe nearby provider discovery (jittered pins) |
| `POST` | `/requests` | Customer | Create durable instant booking & start wave 0 |
| `GET` | `/requests` | Customer | List own instant booking requests |
| `GET` | `/requests/:id` | Customer/Provider/Admin | Get status, timeline & conditional live tracking |
| `POST` | `/requests/:id/retry` | Customer | Retry expired / unmatched request |
| `POST` | `/requests/:id/cancel` | Customer/Provider | Cancel request (pre-accept free / 3x penalty / auto-redispatch) |
| `POST` | `/requests/:id/settle` | Customer | Post-service Online or Cash settlement |
| `GET` | `/provider/dashboard` | Provider | Availability, incoming offers, max-3 queue, metrics |
| `PATCH` | `/provider/availability` | Provider | Online/Offline/Paused, 24x7, hours, max concurrent |
| `POST` | `/provider/location` | Provider | GPS heartbeat with anti-spoofing velocity check |
| `POST` | `/offers/:offerId/accept` | Provider | Atomic first-accept-wins offer claim |
| `POST` | `/offers/:offerId/decline` | Provider | Decline offer & enqueue fallback wave |
| `PATCH` | `/requests/:id/status` | Provider | Advance `PROVIDER_EN_ROUTE -> ARRIVED -> SERVICE_IN_PROGRESS -> COMPLETED` |
| `POST` | `/push/register` | Auth User | Persist device push token (`ANDROID`/`IOS`/`WEB`) |
| `POST` | `/push/ack/:offerId` | Auth User | Log push delivery/open receipt |
| `GET` | `/admin/overview` | Admin | Telemetry, active requests, failures, online pool |
| `PATCH` | `/admin/policies` | Admin | Tune strategy, radius ladder, urgent fee & penalty |

## 2. WebSocket Events (`/realtime` Namespace)
- **Authentication:** `EventsGateway.handleConnection` validates JWT tokens from `handshake.auth.token` / headers (`JWT_SECRET`).
- **Anti-Forgery:** `joinUserRoom` rejects mismatched `userId` attempts (`{ status: 'forbidden' }`).
- **Server-Emitted Events:**
  - `instant.offer.received` -> `user_<providerUserId>` (sent with approximate customer area summary only)
  - `instant.offer.withdrawn` -> `user_<providerUserId>` (sent immediately when another provider wins or customer cancels)
  - `instant.booking.updated` -> `instant_<requestId>`, `user_<customerId>`, `user_<providerUserId>`
  - `instant.location.updated` -> `instant_<requestId>` (only emitted while status is `ACCEPTED`, `PROVIDER_EN_ROUTE`, `ARRIVED`, or `SERVICE_IN_PROGRESS`)
