-- Phase 32: Scheduled Booking Details (Problem Description, Photo Attachments, Access Instructions)
ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "instructions" TEXT,
  ADD COLUMN IF NOT EXISTS "problemDescription" TEXT,
  ADD COLUMN IF NOT EXISTS "photoUrls" JSONB;
