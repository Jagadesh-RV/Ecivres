# Phase 31 — 02: Instant Booking & Dispatch System Architecture

## 1. End-to-End Dispatch Architecture

```mermaid
flowchart LR
  Customer["Customer (Web / Mobile)"] -->|"POST /instant-booking/requests"| API["InstantBookingController"]
  API --> Service["InstantBookingService"]
  Service -->|"Create INSTANT Request + Outbox"| DB[("PostgreSQL (Prisma)")]
  Service --> Engine["DispatchEngineService"]
  Engine -->|"Bounding-Box + Haversine SQL"| Geo["GeoMatchingService"]
  Geo --> DB
  Engine -->|"Batch Offers + Expiry"| Gateway["EventsGateway (/realtime Socket.IO)"]
  Engine -->|"High-Priority Alert + Log"| Push["PushDispatcherService"]
  Gateway -->|"instant.offer.received"| Provider["Provider (Web / Mobile)"]
  Provider -->|"POST /offers/:id/accept"| Engine
  Engine -->|"Atomic $transaction Claim"| DB
  Engine -->|"instant.offer.withdrawn"| Competing["Competing Providers"]
  Engine -->|"Create Booking(INSTANT) + Payment(PENDING)"| DB
  Provider -->|"POST /provider/location"| Service
  Service -->|"En-Route / Active Only"| Gateway
  Gateway -->|"instant.location.updated"| Customer
```

## 2. State Machine & Transitions

```mermaid
stateDiagram-v2
  [*] --> MATCHING : Customer confirms BOOK NOW
  MATCHING --> OFFERED : Wave candidates found
  MATCHING --> NO_PROVIDER_FOUND : Max 40 km exhausted
  OFFERED --> MATCHING : Timeout / Declined -> Next radius wave
  OFFERED --> ACCEPTED : First provider atomic claim
  OFFERED --> CANCELLED : Customer free cancel pre-accept
  MATCHING --> EXPIRED : Match deadline reached
  NO_PROVIDER_FOUND --> MATCHING : Customer clicks Retry
  ACCEPTED --> PROVIDER_EN_ROUTE : Provider starts travel
  ACCEPTED --> MATCHING : Provider cancels (auto re-dispatch if before deadline)
  PROVIDER_EN_ROUTE --> ARRIVED : Provider marks arrival
  ARRIVED --> SERVICE_IN_PROGRESS : Work started
  SERVICE_IN_PROGRESS --> COMPLETED : Work done & queue slot freed
  ACCEPTED --> CANCELLED : Customer post-accept cancel (3x -> ₹50 next fee)
```

## 3. Core Architectural Invariants
- **Durable State Before Emit:** `InstantBookingRequest`, `ProviderDispatchOffer`, `BookingEvent`, and `DispatchOutboxJob` are persisted in PostgreSQL before any Socket.IO or push notification leaves the server.
- **Background Crash Recovery:** `DispatchEngineService` polls `DispatchOutboxJob` every 3s (disabled cleanly when `NODE_ENV === 'test'` or `DISABLE_DISPATCH_POLLER === 'true'`) so expired offers or pending waves resume cleanly after API restarts.
- **No Duplicate Cores:** Instant acceptance materializes a standard linked `Booking` (`bookingType = 'INSTANT'`) and `Payment` (`status = 'PENDING'`), preserving unified revenue, dispute, and settlement tracking.
