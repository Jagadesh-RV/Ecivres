# Phase 31 — 03: Database Schema & Additive Migration Report

## 1. Migration Artifact
- **File:** `apps/api/prisma/migrations/20261210000000_phase31_instant_booking_dispatch/migration.sql`
- **Generation Method:** Deterministic `prisma migrate diff --from-migrations ... --to-schema-datamodel ... --script` (additive DDL only; zero destructive `DROP` statements on existing marketplace data).

## 2. Schema Additions & Purpose
- **Enums Added:**
  - `InstantDispatchStatus`: `CREATED`, `MATCHING`, `OFFERED`, `ACCEPTED`, `PROVIDER_EN_ROUTE`, `ARRIVED`, `SERVICE_IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `NO_PROVIDER_FOUND`
  - `OfferStatus`: `PENDING`, `ACCEPTED`, `DECLINED`, `EXPIRED`, `WITHDRAWN`
  - `ProviderOnlineStatus`: `OFFLINE`, `ONLINE`, `BUSY`, `PAUSED`
- **Existing Models Extended (Additive Nullable/Defaulted Columns):**
  - `User`: `postAcceptCancelCount`, `pendingCancelFeeAmount`
  - `ProviderProfile`: `acceptanceRate`, `cancellationCount`, `completedInstantJobs`, `avgArrivalMinutes`
  - `Category`: `instantEnabled` (default `true`), `defaultStrategy`, `radiusStepsKm` (`[1,3,5,10,20,40]`), `urgentFeeAmount` (`50`), `maxConcurrentJobs` (`3`)
  - `Service`: `instantBookingEnabled` (default `true`), `baseUrgentFee`
  - `Booking`: `bookingType` (`SCHEDULED` | `INSTANT`), `paymentMethod`, `urgentFee`, `cancellationFeeApplied`, `customerLat`, `customerLng`, `serviceAddress`, `landmark`, `completedAt`
- **New Relational Models:**
  - `CustomerAddress`: Saved addresses with validated `latitude`/`longitude`, `landmark`, and default flag.
  - `ProviderAvailability`: `onlineStatus`, `instantBookingEnabled`, `available24x7`, `serviceRadiusKm`, `maxConcurrentJobs`, `activeJobCount`, `weeklySchedule`, `breakWindows`, `pausedUntil`.
  - `ProviderLocation`: Indexed (`geohash`, `(latitude, longitude)`, `updatedAt`) live provider GPS snapshot (`1:1` per `providerId`).
  - `ProviderLocationHistory`: Trail logged exclusively when a provider holds active en-route/in-progress instant bookings.
  - `InstantBookingRequest`: Durable request lifecycle, `idempotencyKey @unique`, pricing breakdown (`basePrice`, `urgentFee`, `cancellationSurcharge`, `estimatedTotal`), radius wave cursor (`currentRadiusKm`, `radiusWaveIndex`), and `correlationId`.
  - `ProviderDispatchOffer`: Dispatch wave offers with `@@unique([requestId, providerId])` preventing duplicate offers per provider per request.
  - `BookingEvent`: Immutable state-transition & audit timeline.
  - `DevicePushToken` & `NotificationDeliveryLog`: Persistent multi-device token registry and urgent push delivery/ack tracking.
  - `DispatchOutboxJob`: Idempotent delayed wave/expiry job queue.
  - `DispatchPolicyConfig`: Global and per-category runtime tuning knobs.

## 3. Verification Status
- `pnpm --filter api exec prisma validate` -> Valid.
- `pnpm --filter api run db:generate` -> Generated Prisma Client `v7.9.1`.
- `scripts/validate-database-migrations.ps1` -> Exited `0`.
- **Live PostgreSQL Execution:** **BLOCKED — DOCKER DAEMON INACTIVE** (`docker ps` failed on `//./pipe/dockerDesktopLinuxEngine`; `prisma migrate status` reported `P1001: Can't reach database server at localhost:5433`). Run `pnpm --filter api exec prisma migrate deploy` once Docker PostgreSQL is started.
