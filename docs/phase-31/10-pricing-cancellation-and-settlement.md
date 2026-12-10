# Phase 31 — 10: Pricing, Urgent Fee, Cancellation Penalties & Settlement

## 1. Transparent Pricing & Commission Formula
For each instant booking:
- **Base Service Estimate:** `service.price * quantity`
- **Urgent Dispatch Fee:** `service.baseUrgentFee ?? policy.urgentFeeAmount ?? 50` (₹50 default)
- **Cancellation Surcharge:** Customer's accumulated `user.pendingCancelFeeAmount` (`₹0` or `₹50`), included visibly on Step 4 Confirm Summary before `BOOK NOW`.
- **Total Payable Estimate:** `basePrice + urgentFee + cancellationSurcharge`
- **Platform Commission & Provider Payout:** Retains EcivreS's existing `10%` platform fee rate on `(basePrice + urgentFee)`, yielding `90%` indicative net provider payout.

## 2. Cancellation Rules & Repeat-Penalty State Machine
1. **Before Provider Acceptance (`CREATED`, `MATCHING`, `OFFERED`, `NO_PROVIDER_FOUND`):**
   - Customer cancellation is **100% Free** (`cancellationFeeCharged = 0`). Pending dispatch offers are immediately `WITHDRAWN`.
2. **After Provider Acceptance (`ACCEPTED`, `PROVIDER_EN_ROUTE`, `ARRIVED`, `SERVICE_IN_PROGRESS`):**
   - Provider's active queue counter decrements (`activeJobCount - 1`), returning availability from `BUSY` to `ONLINE` if slots open.
   - **Excused Cancellations** (`isExcused = true` or reason mentioning provider delay / emergency / provider no-show): Does **not** penalize customer.
   - **Unexcused Cancellations:** Increments `user.postAcceptCancelCount`. On reaching threshold **`3`** (`policy.cancelPenaltyThreshold`), sets `user.pendingCancelFeeAmount = 50` (`policy.cancelPenaltyFee`). Once applied to a subsequent accepted instant booking, `pendingCancelFeeAmount` and `postAcceptCancelCount` reset cleanly to `0`.
3. **Provider Cancellation:**
   - Increments `ProviderProfile.cancellationCount` and reduces `acceptanceRate` by `5%` (bounded `>= 0`).
   - Frees queue slot and **automatically re-dispatches** a new wave excluding the cancelling provider whenever `request.expiresAt > now`.

## 3. Post-Service Payment Timing (Online or Cash)
- Booking confirmation requires **zero upfront charge**; `Payment` is initialized with `status = 'PENDING'`.
- Upon job reaching `COMPLETED`, `POST /instant-booking/requests/:id/settle` lets the customer finalize payment via:
  - **`ONLINE`:** Invokes existing `PaymentsService.createPaymentIntent` (Stripe) + settles `Payment.status = 'SUCCESS'`.
  - **`CASH`:** Records cash collection (`CASH-<requestId>`) by customer or assigned provider, updating `Payment.status = 'SUCCESS'` without duplicating ledger schemas.
