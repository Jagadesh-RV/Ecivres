-- Real Provider Payout Ledger & Withdrawal Requests
CREATE TABLE IF NOT EXISTS "ProviderPayoutRequest" (
  "id" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "providerUserId" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "bankAccountName" TEXT NOT NULL,
  "accountLast4" TEXT NOT NULL,
  "routingLast4" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  CONSTRAINT "ProviderPayoutRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ProviderPayoutRequest_providerUserId_status_idx"
  ON "ProviderPayoutRequest"("providerUserId", "status");

CREATE INDEX IF NOT EXISTS "ProviderPayoutRequest_providerId_requestedAt_idx"
  ON "ProviderPayoutRequest"("providerId", "requestedAt");
