# Phase 31 — 11: Operational Runbook & Admin Controls

## 1. Admin Dispatch Policy Tuning (`GET /admin/overview`, `PATCH /admin/policies`)
Authorized `ADMIN` operators can monitor and configure instant dispatch globally or per category at `/admin/dispatch`:
- Switch default strategy between **`CONTROLLED_SIMULTANEOUS`** and **`SEQUENTIAL`**.
- Tune the **Radius Expansion Ladder** (default `1, 3, 5, 10, 20, 40` km).
- Adjust **Offer Batch Size**, **Offer Timeout Seconds** (default `25s`), **Match Deadline** (default `180s`), **Urgent Fee** (`₹50`), **Queued Job Limit** (`<= 3`), **Distance vs. Rating Weights**, and **Repeat Cancel Penalty Threshold / Fee**.
- Inspect active requests, unmatched/expired failures, durable `DispatchOutboxJob` depth, and currently online providers.

## 2. Database Migration & Deployment Sequence
Once Docker / managed PostgreSQL is reachable:
```bash
# 1. Verify schema & pending migrations
pnpm --filter api exec prisma migrate status

# 2. Apply additive Phase 31 migration (safe, zero table drops)
pnpm --filter api exec prisma migrate deploy

# 3. Regenerate Prisma Client (if not baked into build image)
pnpm --filter api run db:generate
```

## 3. Environment Variables Reference
- `JWT_SECRET` — Shared JWT signing/verification secret for HTTP REST & Socket.IO `/realtime`.
- `DATABASE_URL` — PostgreSQL connection string (`localhost:5433` in Docker dev compose).
- `ENABLE_LIVE_NOMINATIM=true` — Optional toggle enabling live OpenStreetMap Nominatim HTTP geocoding (defaults safely to deterministic offline/cache mode in CI/sandbox).
- `DISABLE_DISPATCH_POLLER=true` — Optional flag to disable the 3s background `DispatchOutboxJob` poller in isolated workers or tests.
- `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` — Required for production killed-state FCM push wakeup.

## 4. Incident Recovery Procedures
- **Worker/API Restart During Dispatch:** Because waves schedule `DispatchOutboxJob` records in PostgreSQL, restarting the API resumes pending wave expansions within 3 seconds without losing customer requests.
- **Provider Stuck `BUSY`:** If a provider cancels or finishes out-of-band, completing or cancelling the linked `InstantBookingRequest` restores `activeJobCount` cleanly; admins can also inspect `activeJobs` on `/admin/dispatch`.
