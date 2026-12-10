-- CreateEnum
CREATE TYPE "InstantDispatchStatus" AS ENUM ('CREATED', 'MATCHING', 'OFFERED', 'ACCEPTED', 'PROVIDER_EN_ROUTE', 'ARRIVED', 'SERVICE_IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_PROVIDER_FOUND', 'PAYMENT_FAILED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "ProviderOnlineStatus" AS ENUM ('ONLINE', 'OFFLINE', 'BUSY', 'PAUSED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "pendingCancelFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "postAcceptCancelCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ProviderProfile" ADD COLUMN     "acceptanceRate" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
ADD COLUMN     "avgArrivalMinutes" DOUBLE PRECISION NOT NULL DEFAULT 12.0,
ADD COLUMN     "cancellationCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "completedInstantJobs" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "ratingAverage" DOUBLE PRECISION NOT NULL DEFAULT 4.8,
ADD COLUMN     "ratingCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "dispatchStrategy" TEXT NOT NULL DEFAULT 'CONTROLLED_SIMULTANEOUS',
ADD COLUMN     "instantBookingEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "matchDeadlineSeconds" INTEGER NOT NULL DEFAULT 300,
ADD COLUMN     "maxOfferBatchSize" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "offerTimeoutSeconds" INTEGER NOT NULL DEFAULT 25,
ADD COLUMN     "radiusStepsKm" JSONB NOT NULL DEFAULT '[1,3,5,10,20,40]',
ADD COLUMN     "urgentFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 50.0;

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "baseUrgentFee" DOUBLE PRECISION,
ADD COLUMN     "instantBookingEnabled" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "bookingType" TEXT NOT NULL DEFAULT 'SCHEDULED',
ADD COLUMN     "cancellationFeeApplied" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "customerLat" DOUBLE PRECISION,
ADD COLUMN     "customerLng" DOUBLE PRECISION,
ADD COLUMN     "landmark" TEXT,
ADD COLUMN     "paymentMethod" TEXT NOT NULL DEFAULT 'ONLINE',
ADD COLUMN     "serviceAddress" TEXT,
ADD COLUMN     "urgentFee" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Home',
    "addressLine" TEXT NOT NULL,
    "landmark" TEXT,
    "city" TEXT,
    "postalCode" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderAvailability" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "onlineStatus" "ProviderOnlineStatus" NOT NULL DEFAULT 'OFFLINE',
    "instantBookingEnabled" BOOLEAN NOT NULL DEFAULT true,
    "available24x7" BOOLEAN NOT NULL DEFAULT false,
    "serviceRadiusKm" DOUBLE PRECISION NOT NULL DEFAULT 10.0,
    "maxConcurrentJobs" INTEGER NOT NULL DEFAULT 3,
    "activeJobCount" INTEGER NOT NULL DEFAULT 0,
    "weeklySchedule" JSONB,
    "breakWindows" JSONB,
    "pausedUntil" TIMESTAMP(3),
    "supportedCategoryIds" JSONB,
    "autoDeclineEnabled" BOOLEAN NOT NULL DEFAULT false,
    "notificationPrefs" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderLocation" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "geohash" TEXT NOT NULL,
    "accuracyMeters" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "speedKmh" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderLocationHistory" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "bookingRequestId" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "speedKmh" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProviderLocationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstantBookingRequest" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "customerId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "bookingId" TEXT,
    "requirements" JSONB,
    "issueDescription" TEXT NOT NULL,
    "photoUrls" JSONB,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "customerAddress" TEXT NOT NULL,
    "landmark" TEXT,
    "instructions" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "basePrice" DOUBLE PRECISION NOT NULL,
    "urgentFee" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "cancellationSurcharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "estimatedTotal" DOUBLE PRECISION NOT NULL,
    "paymentMethod" TEXT NOT NULL DEFAULT 'CASH',
    "status" "InstantDispatchStatus" NOT NULL DEFAULT 'CREATED',
    "dispatchStrategy" TEXT NOT NULL DEFAULT 'CONTROLLED_SIMULTANEOUS',
    "currentRadiusKm" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "radiusWaveIndex" INTEGER NOT NULL DEFAULT 0,
    "maxRadiusKm" DOUBLE PRECISION NOT NULL DEFAULT 40.0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "nextWaveAt" TIMESTAMP(3),
    "correlationId" TEXT NOT NULL,
    "assignedProviderId" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "estimatedWaitMinutes" INTEGER NOT NULL DEFAULT 0,
    "estimatedArrivalMinutes" INTEGER,
    "enRouteAt" TIMESTAMP(3),
    "arrivedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "cancelledBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstantBookingRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderDispatchOffer" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "waveIndex" INTEGER NOT NULL DEFAULT 0,
    "radiusKm" DOUBLE PRECISION NOT NULL,
    "distanceKm" DOUBLE PRECISION NOT NULL,
    "estimatedTravelMinutes" INTEGER NOT NULL,
    "estimatedWaitMinutes" INTEGER NOT NULL DEFAULT 0,
    "indicativePayout" DOUBLE PRECISION NOT NULL,
    "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),
    "declineReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProviderDispatchOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingEvent" (
    "id" TEXT NOT NULL,
    "instantRequestId" TEXT,
    "bookingId" TEXT,
    "actorUserId" TEXT,
    "actorRole" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "fromStatus" TEXT,
    "toStatus" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DevicePushToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DevicePushToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationDeliveryLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bookingRequestId" TEXT,
    "offerId" TEXT,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "idempotencyKey" TEXT,
    "errorMessage" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationDeliveryLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispatchOutboxJob" (
    "id" TEXT NOT NULL,
    "jobType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DispatchOutboxJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispatchPolicyConfig" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT,
    "instantEnabled" BOOLEAN NOT NULL DEFAULT true,
    "dispatchStrategy" TEXT NOT NULL DEFAULT 'CONTROLLED_SIMULTANEOUS',
    "radiusStepsKm" JSONB NOT NULL DEFAULT '[1,3,5,10,20,40]',
    "offerTimeoutSeconds" INTEGER NOT NULL DEFAULT 25,
    "maxOfferBatchSize" INTEGER NOT NULL DEFAULT 5,
    "matchDeadlineSeconds" INTEGER NOT NULL DEFAULT 300,
    "urgentFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "distanceWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.65,
    "ratingWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.35,
    "staleLocationMaxSeconds" INTEGER NOT NULL DEFAULT 300,
    "maxConcurrentJobs" INTEGER NOT NULL DEFAULT 3,
    "cancelPenaltyThreshold" INTEGER NOT NULL DEFAULT 3,
    "cancelPenaltyFee" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DispatchPolicyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomerAddress_userId_idx" ON "CustomerAddress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderAvailability_providerId_key" ON "ProviderAvailability"("providerId");

-- CreateIndex
CREATE INDEX "ProviderAvailability_onlineStatus_instantBookingEnabled_idx" ON "ProviderAvailability"("onlineStatus", "instantBookingEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderLocation_providerId_key" ON "ProviderLocation"("providerId");

-- CreateIndex
CREATE INDEX "ProviderLocation_latitude_longitude_idx" ON "ProviderLocation"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "ProviderLocation_geohash_idx" ON "ProviderLocation"("geohash");

-- CreateIndex
CREATE INDEX "ProviderLocation_updatedAt_idx" ON "ProviderLocation"("updatedAt");

-- CreateIndex
CREATE INDEX "ProviderLocationHistory_bookingRequestId_recordedAt_idx" ON "ProviderLocationHistory"("bookingRequestId", "recordedAt");

-- CreateIndex
CREATE INDEX "ProviderLocationHistory_providerId_recordedAt_idx" ON "ProviderLocationHistory"("providerId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InstantBookingRequest_idempotencyKey_key" ON "InstantBookingRequest"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "InstantBookingRequest_bookingId_key" ON "InstantBookingRequest"("bookingId");

-- CreateIndex
CREATE INDEX "InstantBookingRequest_status_nextWaveAt_idx" ON "InstantBookingRequest"("status", "nextWaveAt");

-- CreateIndex
CREATE INDEX "InstantBookingRequest_status_expiresAt_idx" ON "InstantBookingRequest"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "InstantBookingRequest_customerId_createdAt_idx" ON "InstantBookingRequest"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "InstantBookingRequest_assignedProviderId_status_idx" ON "InstantBookingRequest"("assignedProviderId", "status");

-- CreateIndex
CREATE INDEX "InstantBookingRequest_categoryId_status_idx" ON "InstantBookingRequest"("categoryId", "status");

-- CreateIndex
CREATE INDEX "ProviderDispatchOffer_providerId_status_expiresAt_idx" ON "ProviderDispatchOffer"("providerId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "ProviderDispatchOffer_requestId_status_idx" ON "ProviderDispatchOffer"("requestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderDispatchOffer_requestId_providerId_key" ON "ProviderDispatchOffer"("requestId", "providerId");

-- CreateIndex
CREATE INDEX "BookingEvent_instantRequestId_createdAt_idx" ON "BookingEvent"("instantRequestId", "createdAt");

-- CreateIndex
CREATE INDEX "BookingEvent_bookingId_createdAt_idx" ON "BookingEvent"("bookingId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DevicePushToken_token_key" ON "DevicePushToken"("token");

-- CreateIndex
CREATE INDEX "DevicePushToken_userId_isActive_idx" ON "DevicePushToken"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDeliveryLog_idempotencyKey_key" ON "NotificationDeliveryLog"("idempotencyKey");

-- CreateIndex
CREATE INDEX "NotificationDeliveryLog_userId_createdAt_idx" ON "NotificationDeliveryLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "NotificationDeliveryLog_bookingRequestId_status_idx" ON "NotificationDeliveryLog"("bookingRequestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DispatchOutboxJob_idempotencyKey_key" ON "DispatchOutboxJob"("idempotencyKey");

-- CreateIndex
CREATE INDEX "DispatchOutboxJob_status_runAt_idx" ON "DispatchOutboxJob"("status", "runAt");

-- CreateIndex
CREATE UNIQUE INDEX "DispatchPolicyConfig_categoryId_key" ON "DispatchPolicyConfig"("categoryId");

-- AddForeignKey
ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderAvailability" ADD CONSTRAINT "ProviderAvailability_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderLocation" ADD CONSTRAINT "ProviderLocation_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderLocationHistory" ADD CONSTRAINT "ProviderLocationHistory_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantBookingRequest" ADD CONSTRAINT "InstantBookingRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantBookingRequest" ADD CONSTRAINT "InstantBookingRequest_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantBookingRequest" ADD CONSTRAINT "InstantBookingRequest_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantBookingRequest" ADD CONSTRAINT "InstantBookingRequest_assignedProviderId_fkey" FOREIGN KEY ("assignedProviderId") REFERENCES "ProviderProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderDispatchOffer" ADD CONSTRAINT "ProviderDispatchOffer_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "InstantBookingRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderDispatchOffer" ADD CONSTRAINT "ProviderDispatchOffer_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "ProviderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingEvent" ADD CONSTRAINT "BookingEvent_instantRequestId_fkey" FOREIGN KEY ("instantRequestId") REFERENCES "InstantBookingRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingEvent" ADD CONSTRAINT "BookingEvent_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingEvent" ADD CONSTRAINT "BookingEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DevicePushToken" ADD CONSTRAINT "DevicePushToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
