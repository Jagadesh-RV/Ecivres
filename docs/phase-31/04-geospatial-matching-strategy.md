# Phase 31 — 04: Geospatial Discovery & Ranking Strategy

## 1. Scalability Strategy Without Unbounded Full-Table Scans
1. **Indexed Geohash + Bounding Box Prefilter:**
   - Every `ProviderLocation` row stores `latitude`, `longitude`, a precision-6 `geohash`, and `updatedAt` indexed in PostgreSQL.
   - `boundingBoxForRadius(lat, lng, radiusKm)` computes a rectangular latitude/longitude envelope before querying.
2. **Database-Side Filtering & Haversine Distance (`GeoMatchingService`):**
   - Primary path uses parameterized `prisma.$queryRaw` joining `ProviderLocation`, `ProviderProfile`, `ProviderAvailability`, and `Service`.
   - Filters enforced inside SQL before rows leave PostgreSQL (`LIMIT 100`):
     - `pp."isVerified" = true`
     - `pa."instantBookingEnabled" = true`
     - `pa."onlineStatus" IN ('ONLINE', 'BUSY')`
     - `pa."pausedUntil" IS NULL OR pa."pausedUntil" <= NOW()`
     - `pa."activeJobCount" < LEAST(pa."maxConcurrentJobs", globalMaxQueue)` (enforcing max `3` queued/active jobs)
     - `pl."updatedAt" >= staleCutoff` (default `300s` freshness)
     - Bounding-box `BETWEEN` + `s."categoryId"` / optional `s."id"` match
   - Falls back cleanly to a constrained Prisma `findMany({ take: 100 })` when `$queryRaw` is unavailable in isolated test runners.

## 2. Operating Hours & 24/7 Override
- `isWithinOperatingHours(weeklySchedule, available24x7, now)` checks the provider's configured schedule for the current weekday and time window, while allowing instant participation if `available24x7 === true`.

## 3. Distance + Rating Weighted Ranking
- `rankProviderCandidate` computes:
  $$\text{score} = (1 - \frac{\min(d, R)}{R}) \cdot 0.65 + (\frac{\text{rating}}{5}) \cdot 0.35 - (\text{activeJobCount} \cdot 0.08)$$
- Idle providers naturally outrank busy providers at equal distance/rating, while queued providers remain eligible up to `activeJobCount < 3` with an explicit `estimatedWaitMinutes = activeJobCount * 35` estimate surfaced to customers.

## 4. Radius Expansion Ladder
- Configurable per category and globally, defaulting to:
  `1 km -> 3 km -> 5 km -> 10 km -> 20 km -> 40 km`
- Both `radiusKm` and the provider's configured `serviceRadiusKm` cap must allow the match.
