# Phase 31 — 05: Dispatch Engine, Concurrency Locking & Failure Handling

## 1. Dispatch Modes
- **`CONTROLLED_SIMULTANEOUS` (Default):** Dispatches waves up to `maxOfferBatchSize` (default `6`) highest-ranked eligible providers at the active radius tier (`1 -> 3 -> 5 -> 10 -> 20 -> 40 km`), minimizing match latency while avoiding spam floods.
- **`SEQUENTIAL` Mode:** Dispatches top-ranked candidates one-at-a-time (`batchSize = 1`) for categories preferring staggered assignment.

## 2. Atomic First-Accept-Wins Guarantee
Implemented in `DispatchEngineService.acceptOffer` inside `prisma.$transaction`:
1. Validates offer ownership (`offer.providerId === provider.id`), verified status, expiry (`offer.expiresAt > now` and `request.expiresAt > now`), and provider queue capacity (`activeJobCount < min(3, maxConcurrentJobs)`).
2. Performs an **atomic conditional update**:
   ```ts
   const claim = await tx.instantBookingRequest.updateMany({
     where: {
       id: offer.requestId,
       assignedProviderId: null,
       status: { in: ['MATCHING', 'OFFERED'] },
     },
     data: { assignedProviderId: provider.id, status: 'ACCEPTED', ... },
   });
   ```
3. If `claim.count === 0`, the offer is marked `WITHDRAWN` and `ConflictException` (`409`) is thrown — guaranteeing two concurrent accept clicks can never assign two providers to the same request.
4. Winning accept atomically:
   - Marks winning offer `ACCEPTED` and losing `PENDING` offers `WITHDRAWN`.
   - Increments `ProviderAvailability.activeJobCount` and sets `onlineStatus = 'BUSY'` when queue hits `3`.
   - Creates linked `Booking` (`bookingType = 'INSTANT'`, `status = 'CONFIRMED'`) and `Payment` (`status = 'PENDING'`).
   - Consumes & resets any pending `pendingCancelFeeAmount` surcharge on the customer's user record.
   - Broadcasts `instant.offer.withdrawn` to losing providers so ringtones/modals close immediately.

## 3. Idempotency & Edge-Case Handling
- **Customer Duplicate Submission:** `CreateInstantBookingDto.idempotencyKey` prevents double requests on mobile flaky networks.
- **Provider Offer Accept Retry:** Re-submitting `acceptOffer` for an already-won offer returns the winning assignment cleanly instead of corrupting queue counters.
- **No Provider / Timeout:** Exhausting `40 km` marks `NO_PROVIDER_FOUND`; customer can trigger `POST /requests/:id/retry` without re-entering address or issue details.
- **Provider Cancellation Re-Dispatch:** If an assigned provider cancels before `expiresAt`, their `cancellationCount` increments, `acceptanceRate` drops, queue slot frees, and a fresh `DISPATCH_WAVE` launches excluding that provider.
