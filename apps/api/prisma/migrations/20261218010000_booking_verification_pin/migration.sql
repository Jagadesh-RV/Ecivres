-- Part 1 Feature: 4-Digit Arrival Verification PIN
ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "servicePin" TEXT,
  ADD COLUMN IF NOT EXISTS "pinVerifiedAt" TIMESTAMP(3);
