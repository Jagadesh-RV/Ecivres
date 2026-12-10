import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { GeoMatchingService } from './geo-matching.service';
import { EventsGateway } from '../events/events.gateway';
import { PushDispatcherService } from '../push/push-dispatcher.service';
import { NotificationsService } from '../notifications/notifications.service';
import { jitterApproximateCoordinates } from './utils/geospatial.util';

export const DEFAULT_RADIUS_STEPS_KM = [1, 3, 5, 10, 20, 40];

export interface EffectiveDispatchPolicy {
  instantEnabled: boolean;
  dispatchStrategy: 'CONTROLLED_SIMULTANEOUS' | 'SEQUENTIAL';
  radiusStepsKm: number[];
  offerTimeoutSeconds: number;
  maxOfferBatchSize: number;
  matchDeadlineSeconds: number;
  urgentFeeAmount: number;
  distanceWeight: number;
  ratingWeight: number;
  staleLocationMaxSeconds: number;
  maxConcurrentJobs: number;
  cancelPenaltyThreshold: number;
  cancelPenaltyFee: number;
}

@Injectable()
export class DispatchEngineService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DispatchEngineService.name);
  private outboxTimer: NodeJS.Timeout | null = null;
  private isPolling = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly geoMatching: GeoMatchingService,
    private readonly eventsGateway: EventsGateway,
    private readonly pushDispatcher: PushDispatcherService,
    private readonly notificationsService: NotificationsService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_DISPATCH_POLLER === 'true') {
      return;
    }
    this.outboxTimer = setInterval(() => {
      void this.processDueOutboxJobs();
    }, 3000);
    if (typeof this.outboxTimer.unref === 'function') {
      this.outboxTimer.unref();
    }
    this.logger.log('Durable Instant Dispatch Outbox Poller initialized (3s interval)');
  }

  onModuleDestroy() {
    if (this.outboxTimer) {
      clearInterval(this.outboxTimer);
      this.outboxTimer = null;
    }
  }

  async getEffectivePolicy(categoryId?: string): Promise<EffectiveDispatchPolicy> {
    let globalPolicy: any = null;
    let catPolicy: any = null;
    let category: any = null;

    if (typeof (this.prisma as any)?.dispatchPolicyConfig?.findUnique === 'function') {
      globalPolicy = await this.prisma.dispatchPolicyConfig.findFirst({
        where: { categoryId: null },
      });
      if (categoryId) {
        catPolicy = await this.prisma.dispatchPolicyConfig.findUnique({
          where: { categoryId },
        });
      }
    }

    if (categoryId && typeof (this.prisma as any)?.category?.findUnique === 'function') {
      category = await this.prisma.category.findUnique({ where: { id: categoryId } });
    }

    const rawSteps =
      catPolicy?.radiusStepsKm ||
      category?.radiusStepsKm ||
      globalPolicy?.radiusStepsKm ||
      DEFAULT_RADIUS_STEPS_KM;

    const radiusStepsKm = Array.isArray(rawSteps) && rawSteps.length > 0
      ? rawSteps.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      : DEFAULT_RADIUS_STEPS_KM;

    const strategyRaw =
      catPolicy?.dispatchStrategy ||
      category?.dispatchStrategy ||
      globalPolicy?.dispatchStrategy ||
      'CONTROLLED_SIMULTANEOUS';

    return {
      instantEnabled:
        catPolicy?.instantEnabled ??
        category?.instantBookingEnabled ??
        globalPolicy?.instantEnabled ??
        true,
      dispatchStrategy:
        strategyRaw === 'SEQUENTIAL' ? 'SEQUENTIAL' : 'CONTROLLED_SIMULTANEOUS',
      radiusStepsKm,
      offerTimeoutSeconds:
        catPolicy?.offerTimeoutSeconds ??
        category?.offerTimeoutSeconds ??
        globalPolicy?.offerTimeoutSeconds ??
        25,
      maxOfferBatchSize:
        catPolicy?.maxOfferBatchSize ??
        category?.maxOfferBatchSize ??
        globalPolicy?.maxOfferBatchSize ??
        5,
      matchDeadlineSeconds:
        catPolicy?.matchDeadlineSeconds ??
        category?.matchDeadlineSeconds ??
        globalPolicy?.matchDeadlineSeconds ??
        300,
      urgentFeeAmount:
        catPolicy?.urgentFeeAmount ??
        category?.urgentFeeAmount ??
        globalPolicy?.urgentFeeAmount ??
        50.0,
      distanceWeight: catPolicy?.distanceWeight ?? globalPolicy?.distanceWeight ?? 0.65,
      ratingWeight: catPolicy?.ratingWeight ?? globalPolicy?.ratingWeight ?? 0.35,
      staleLocationMaxSeconds:
        catPolicy?.staleLocationMaxSeconds ?? globalPolicy?.staleLocationMaxSeconds ?? 300,
      maxConcurrentJobs: Math.min(
        3,
        catPolicy?.maxConcurrentJobs ?? globalPolicy?.maxConcurrentJobs ?? 3,
      ),
      cancelPenaltyThreshold:
        catPolicy?.cancelPenaltyThreshold ?? globalPolicy?.cancelPenaltyThreshold ?? 3,
      cancelPenaltyFee: catPolicy?.cancelPenaltyFee ?? globalPolicy?.cancelPenaltyFee ?? 50.0,
    };
  }

  /**
   * Executes one radius-expansion dispatch wave for an active instant booking request.
   */
  async dispatchWave(requestId: string) {
    const request = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
      include: {
        service: { include: { category: true } },
        offers: true,
      },
    });

    if (!request) {
      return { status: 'NOT_FOUND' };
    }

    if (request.assignedProviderId || !['CREATED', 'MATCHING', 'OFFERED'].includes(request.status)) {
      return { status: 'SKIPPED', currentStatus: request.status };
    }

    const now = new Date();
    if (request.expiresAt <= now) {
      await this.markRequestExpired(request.id);
      return { status: 'EXPIRED' };
    }

    // Expire any stale pending offers from prior wave
    await this.prisma.providerDispatchOffer.updateMany({
      where: {
        requestId: request.id,
        status: 'PENDING',
        expiresAt: { lte: now },
      },
      data: { status: 'EXPIRED' },
    });

    const policy = await this.getEffectivePolicy(request.categoryId);
    const steps = policy.radiusStepsKm.length > 0 ? policy.radiusStepsKm : DEFAULT_RADIUS_STEPS_KM;
    const alreadyOfferedProviderIds = request.offers.map((o) => o.providerId);

    const batchSize =
      policy.dispatchStrategy === 'SEQUENTIAL' ? 1 : policy.maxOfferBatchSize;

    let selectedWaveIndex = request.radiusWaveIndex;
    let selectedRadius = steps[Math.min(selectedWaveIndex, steps.length - 1)] || 40;
    let candidates: any[] = [];

    for (let idx = selectedWaveIndex; idx < steps.length; idx++) {
      selectedWaveIndex = idx;
      selectedRadius = steps[idx];
      candidates = await this.geoMatching.findNearbyEligibleProviders(
        {
          latitude: request.latitude,
          longitude: request.longitude,
          categoryId: request.categoryId,
        },
        {
          radiusKm: selectedRadius,
          staleLocationMaxSeconds: policy.staleLocationMaxSeconds,
          maxConcurrentJobs: policy.maxConcurrentJobs,
          distanceWeight: policy.distanceWeight,
          ratingWeight: policy.ratingWeight,
          excludeProviderIds: alreadyOfferedProviderIds,
          limit: batchSize,
        },
      );
      if (candidates.length > 0) {
        break;
      }
    }

    if (candidates.length === 0) {
      // Check if any still-pending offers exist from earlier wave
      const pendingOffersCount = await this.prisma.providerDispatchOffer.count({
        where: { requestId: request.id, status: 'PENDING', expiresAt: { gt: now } },
      });

      if (pendingOffersCount === 0 && selectedWaveIndex >= steps.length - 1) {
        await this.prisma.instantBookingRequest.update({
          where: { id: request.id },
          data: {
            status: 'NO_PROVIDER_FOUND',
            currentRadiusKm: selectedRadius,
            radiusWaveIndex: selectedWaveIndex,
            nextWaveAt: null,
          },
        });
        await this.recordEvent(request.id, null, null, 'SYSTEM', 'NO_PROVIDER_FOUND', request.status, 'NO_PROVIDER_FOUND', {
          maxRadiusSearchedKm: selectedRadius,
        });
        const updated = await this.prisma.instantBookingRequest.findUnique({ where: { id: request.id } });
        this.eventsGateway.emitInstantBookingUpdated(updated);
        await this.notificationsService
          .create(
            request.customerId,
            'No Nearby Providers Available',
            `We searched up to ${selectedRadius} km for "${request.service.name}", but no eligible provider accepted in time.`,
          )
          .catch(() => undefined);
        return { status: 'NO_PROVIDER_FOUND', searchedRadiusKm: selectedRadius };
      }

      // Advance wave index for retry before deadline
      const nextWaveAt = new Date(Math.min(request.expiresAt.getTime(), now.getTime() + 10000));
      await this.prisma.instantBookingRequest.update({
        where: { id: request.id },
        data: {
          status: 'MATCHING',
          currentRadiusKm: selectedRadius,
          radiusWaveIndex: Math.min(selectedWaveIndex + 1, steps.length - 1),
          nextWaveAt,
        },
      });
      await this.enqueueOutboxJob(
        'DISPATCH_WAVE',
        { requestId: request.id, waveIndex: selectedWaveIndex + 1 },
        `wave:${request.id}:${selectedWaveIndex + 1}:${nextWaveAt.getTime()}`,
        nextWaveAt,
      );
      return { status: 'SEARCH_EXPANDING', searchedRadiusKm: selectedRadius };
    }

    const offerExpiry = new Date(
      Math.min(request.expiresAt.getTime(), now.getTime() + policy.offerTimeoutSeconds * 1000),
    );
    const createdOffers: any[] = [];
    const approxCustomer = jitterApproximateCoordinates(
      request.latitude,
      request.longitude,
      request.id,
      350,
    );

    const indicativePayout = Number(
      ((request.basePrice + request.urgentFee) * 0.9).toFixed(2),
    );

    for (const candidate of candidates) {
      try {
        const offer = await this.prisma.providerDispatchOffer.create({
          data: {
            requestId: request.id,
            providerId: candidate.providerId,
            waveIndex: selectedWaveIndex,
            radiusKm: selectedRadius,
            distanceKm: candidate.distanceKm,
            estimatedTravelMinutes: candidate.estimatedTravelMinutes,
            estimatedWaitMinutes: candidate.estimatedWaitMinutes,
            indicativePayout,
            status: 'PENDING',
            expiresAt: offerExpiry,
          },
        });
        createdOffers.push({ offer, candidate });
      } catch (err: any) {
        // Unique constraint [requestId, providerId] prevents duplicate active offers
        if (err?.code !== 'P2002') {
          this.logger.warn(`Failed creating offer for ${candidate.providerId}: ${err?.message}`);
        }
      }
    }

    const nextWaveIdx = Math.min(selectedWaveIndex + 1, steps.length - 1);
    const nextWaveAt = offerExpiry < request.expiresAt ? offerExpiry : null;

    const updatedReq = await this.prisma.instantBookingRequest.update({
      where: { id: request.id },
      data: {
        status: 'OFFERED',
        currentRadiusKm: selectedRadius,
        radiusWaveIndex: nextWaveIdx,
        nextWaveAt,
      },
      include: { service: { include: { category: true } } },
    });

    await this.recordEvent(
      request.id,
      null,
      null,
      'SYSTEM',
      'DISPATCH_WAVE_SENT',
      request.status,
      'OFFERED',
      {
        waveIndex: selectedWaveIndex,
        radiusKm: selectedRadius,
        strategy: policy.dispatchStrategy,
        offersCount: createdOffers.length,
      },
    );

    if (nextWaveAt) {
      await this.enqueueOutboxJob(
        'DISPATCH_WAVE',
        { requestId: request.id, waveIndex: nextWaveIdx },
        `wave:${request.id}:${nextWaveIdx}:${nextWaveAt.getTime()}`,
        nextWaveAt,
      );
    }

    // Notify matched providers with urgent offer payload (approximate customer area only!)
    for (const { offer, candidate } of createdOffers) {
      const offerPayload = {
        offerId: offer.id,
        requestId: request.id,
        categoryName: request.service?.category?.name || 'On-Demand Service',
        serviceName: request.service?.name || 'Instant Service',
        issueDescription: request.issueDescription,
        instructions: request.instructions,
        distanceKm: candidate.distanceKm,
        estimatedTravelMinutes: candidate.estimatedTravelMinutes,
        estimatedWaitMinutes: candidate.estimatedWaitMinutes,
        indicativePayout,
        estimatedDurationMinutes: request.service?.duration || 60,
        expiresAt: offerExpiry.toISOString(),
        expiresInSeconds: Math.max(
          5,
          Math.round((offerExpiry.getTime() - Date.now()) / 1000),
        ),
        approximateCustomerLocation: {
          areaSummary: request.customerAddress.split(',').slice(-2).join(',').trim() || 'Nearby Area',
          landmark: request.landmark || undefined,
          latitude: approxCustomer.latitude,
          longitude: approxCustomer.longitude,
        },
      };

      this.eventsGateway.emitDispatchOffer(candidate.userId, offerPayload);
      void this.notificationsService
        .create(
          candidate.userId,
          `URGENT: ${offerPayload.categoryName} Request`,
          `${offerPayload.serviceName} (${offerPayload.distanceKm} km away, Est. ₹${indicativePayout}) — Respond before expiry.`,
        )
        .catch(() => undefined);
      void this.pushDispatcher
        .sendUrgentInstantRequestPush(candidate.userId, {
          bookingRequestId: request.id,
          offerId: offer.id,
          categoryName: offerPayload.categoryName,
          serviceName: offerPayload.serviceName,
          distanceKm: candidate.distanceKm,
          travelMinutes: candidate.estimatedTravelMinutes,
          payout: indicativePayout,
          expiresInSeconds: offerPayload.expiresInSeconds,
        })
        .catch(() => undefined);
    }

    this.eventsGateway.emitInstantBookingUpdated({
      ...updatedReq,
      notifiedProvidersCount: createdOffers.length,
    });

    return {
      status: 'OFFERED',
      waveIndex: selectedWaveIndex,
      radiusKm: selectedRadius,
      offersDispatched: createdOffers.length,
    };
  }

  /**
   * Server-authoritative atomic acceptance inside a PostgreSQL transaction.
   * Ensures only ONE provider can ever win even under simultaneous concurrent taps.
   */
  async acceptOffer(offerId: string, providerUserId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
      include: { availability: true },
    });

    if (!provider) {
      throw new ForbiddenException('Only verified providers can accept instant dispatch offers.');
    }
    if (!provider.isVerified) {
      throw new ForbiddenException('Provider account must be verified before accepting instant jobs.');
    }

    const now = new Date();

    const txResult = await this.prisma.$transaction(async (tx) => {
      const offer = await tx.providerDispatchOffer.findUnique({
        where: { id: offerId },
        include: {
          request: {
            include: {
              service: { include: { category: true } },
              customer: { select: { id: true, email: true, pendingCancelFeeAmount: true } },
              booking: { include: { payment: true } },
            },
          },
        },
      });

      if (!offer) {
        throw new NotFoundException('Dispatch offer not found.');
      }

      if (offer.providerId !== provider.id) {
        throw new ForbiddenException('You are not authorized to accept this offer.');
      }

      if (offer.status === 'ACCEPTED' && offer.request.assignedProviderId === provider.id) {
        // Idempotent retry by the same winning provider
        return {
          alreadyWonByCaller: true,
          request: offer.request,
          offer,
          withdrawnOffers: [],
        };
      }

      if (offer.status !== 'PENDING') {
        throw new ConflictException(`Offer is no longer pending (status: ${offer.status}).`);
      }

      if (offer.expiresAt <= now || offer.request.expiresAt <= now) {
        await tx.providerDispatchOffer.update({
          where: { id: offer.id },
          data: { status: 'EXPIRED' },
        });
        throw new ConflictException('Offer has already expired.');
      }

      const maxJobs = Math.min(3, provider.availability?.maxConcurrentJobs ?? 3);
      const currentActive = provider.availability?.activeJobCount ?? 0;
      if (currentActive >= maxJobs) {
        throw new ConflictException(
          `Maximum queued job limit (${maxJobs}) reached. Complete an active job first.`,
        );
      }

      // Atomic conditional assignment: only succeeds if request is unassigned & active
      const claim = await tx.instantBookingRequest.updateMany({
        where: {
          id: offer.requestId,
          assignedProviderId: null,
          status: { in: ['MATCHING', 'OFFERED'] },
        },
        data: {
          assignedProviderId: provider.id,
          status: 'ACCEPTED',
          acceptedAt: now,
          estimatedWaitMinutes: offer.estimatedWaitMinutes,
          estimatedArrivalMinutes: offer.estimatedTravelMinutes + offer.estimatedWaitMinutes,
          nextWaveAt: null,
        },
      });

      if (claim.count === 0) {
        await tx.providerDispatchOffer.update({
          where: { id: offer.id },
          data: { status: 'WITHDRAWN', respondedAt: now },
        });
        throw new ConflictException(
          'Another provider already accepted this booking request.',
        );
      }

      await tx.providerDispatchOffer.update({
        where: { id: offer.id },
        data: { status: 'ACCEPTED', respondedAt: now },
      });

      const losingOffers = await tx.providerDispatchOffer.findMany({
        where: {
          requestId: offer.requestId,
          id: { not: offer.id },
          status: 'PENDING',
        },
        include: { provider: { select: { userId: true } } },
      });

      if (losingOffers.length > 0) {
        await tx.providerDispatchOffer.updateMany({
          where: {
            requestId: offer.requestId,
            id: { not: offer.id },
            status: 'PENDING',
          },
          data: { status: 'WITHDRAWN' },
        });
      }

      // Increment provider queued/active job counter (up to max 3)
      const nextActiveCount = currentActive + 1;
      await tx.providerAvailability.upsert({
        where: { providerId: provider.id },
        create: {
          providerId: provider.id,
          onlineStatus: nextActiveCount >= maxJobs ? 'BUSY' : 'ONLINE',
          activeJobCount: nextActiveCount,
        },
        update: {
          activeJobCount: nextActiveCount,
          onlineStatus: nextActiveCount >= maxJobs ? 'BUSY' : 'ONLINE',
        },
      });

      // Create linked durable Booking & Pending Payment record
      const scheduledArrival = new Date(
        now.getTime() + (offer.estimatedTravelMinutes + offer.estimatedWaitMinutes) * 60000,
      );
      const booking = await tx.booking.create({
        data: {
          customerId: offer.request.customerId,
          serviceId: offer.request.serviceId,
          status: 'CONFIRMED',
          bookingType: 'INSTANT',
          paymentMethod: offer.request.paymentMethod,
          urgentFee: offer.request.urgentFee,
          cancellationFeeApplied: offer.request.cancellationSurcharge,
          customerLat: offer.request.latitude,
          customerLng: offer.request.longitude,
          serviceAddress: offer.request.customerAddress,
          landmark: offer.request.landmark,
          scheduledAt: scheduledArrival,
          payment: {
            create: {
              amount: offer.request.estimatedTotal,
              status: 'PENDING',
            },
          },
        },
      });

      const updatedRequest = await tx.instantBookingRequest.update({
        where: { id: offer.requestId },
        data: { bookingId: booking.id },
        include: {
          service: { include: { category: true } },
          assignedProvider: {
            select: {
              id: true,
              userId: true,
              businessName: true,
              phone: true,
              ratingAverage: true,
              ratingCount: true,
              isVerified: true,
              avgArrivalMinutes: true,
            },
          },
          booking: { include: { payment: true } },
        },
      });

      // Clear pending cancellation fee once applied to an accepted booking
      if (offer.request.cancellationSurcharge > 0) {
        await tx.user.update({
          where: { id: offer.request.customerId },
          data: {
            pendingCancelFeeAmount: 0,
            postAcceptCancelCount: 0,
          },
        });
      }

      await tx.bookingEvent.create({
        data: {
          instantRequestId: offer.requestId,
          bookingId: booking.id,
          actorUserId: providerUserId,
          actorRole: 'PROVIDER',
          eventType: 'OFFER_ACCEPTED',
          fromStatus: offer.request.status,
          toStatus: 'ACCEPTED',
          metadata: {
            offerId: offer.id,
            providerId: provider.id,
            estimatedArrivalMinutes:
              offer.estimatedTravelMinutes + offer.estimatedWaitMinutes,
            estimatedWaitMinutes: offer.estimatedWaitMinutes,
          },
        },
      });

      return {
        alreadyWonByCaller: false,
        request: updatedRequest,
        offer,
        withdrawnOffers: losingOffers,
      };
    });

    if (!txResult.alreadyWonByCaller) {
      // Withdraw losing offers over real-time socket
      for (const lost of txResult.withdrawnOffers) {
        if (lost.provider?.userId) {
          this.eventsGateway.emitOfferWithdrawn(lost.provider.userId, {
            requestId: txResult.request.id,
            offerId: lost.id,
            reason: 'Assigned to another provider',
          });
        }
      }

      this.eventsGateway.emitInstantBookingUpdated(txResult.request);
      if ('booking' in txResult.request && txResult.request.booking) {
        this.eventsGateway.emitBookingAccepted(txResult.request.booking);
      }

      await this.pushDispatcher
        .acknowledgeDeliveryStatus(offerId, providerUserId, 'ACCEPTED')
        .catch(() => undefined);

      await this.notificationsService
        .create(
          txResult.request.customerId,
          'Provider Assigned to Your Instant Booking!',
          `${provider.businessName} accepted your request. Estimated arrival: ${txResult.request.estimatedArrivalMinutes} mins.`,
        )
        .catch(() => undefined);

      await this.pushDispatcher
        .sendBookingAcceptancePush(
          txResult.request.customerId,
          txResult.request.bookingId || txResult.request.id,
          txResult.request.service?.name || 'Instant Service',
        )
        .catch(() => undefined);
    }

    return txResult.request;
  }

  async declineOffer(offerId: string, providerUserId: string, reason?: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
    });
    if (!provider) {
      throw new ForbiddenException('Provider profile required.');
    }

    const offer = await this.prisma.providerDispatchOffer.findUnique({
      where: { id: offerId },
      include: { request: true },
    });
    if (!offer) {
      throw new NotFoundException('Dispatch offer not found.');
    }
    if (offer.providerId !== provider.id) {
      throw new ForbiddenException('Unauthorized to decline this offer.');
    }

    if (offer.status !== 'PENDING') {
      return { status: offer.status, offerId: offer.id };
    }

    await this.prisma.providerDispatchOffer.update({
      where: { id: offer.id },
      data: {
        status: 'DECLINED',
        respondedAt: new Date(),
        declineReason: reason || 'Provider declined',
      },
    });

    await this.recordEvent(
      offer.requestId,
      null,
      providerUserId,
      'PROVIDER',
      'OFFER_DECLINED',
      'OFFERED',
      offer.request.status,
      { offerId: offer.id, reason },
    );

    await this.pushDispatcher
      .acknowledgeDeliveryStatus(offer.id, providerUserId, 'DECLINED')
      .catch(() => undefined);

    const remainingPending = await this.prisma.providerDispatchOffer.count({
      where: {
        requestId: offer.requestId,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
    });

    if (remainingPending === 0 && !offer.request.assignedProviderId) {
      void this.dispatchWave(offer.requestId).catch((err) =>
        this.logger.warn(`Failed immediate re-dispatch after decline: ${err?.message}`),
      );
    }

    return { status: 'DECLINED', offerId: offer.id };
  }

  async markRequestExpired(requestId: string) {
    const now = new Date();
    const request = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
    });
    if (!request || request.assignedProviderId) return;
    if (!['CREATED', 'MATCHING', 'OFFERED'].includes(request.status)) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.providerDispatchOffer.updateMany({
        where: { requestId, status: 'PENDING' },
        data: { status: 'EXPIRED' },
      });

      await tx.instantBookingRequest.update({
        where: { id: requestId },
        data: { status: 'EXPIRED', nextWaveAt: null },
      });

      await tx.bookingEvent.create({
        data: {
          instantRequestId: requestId,
          actorRole: 'SYSTEM',
          eventType: 'REQUEST_EXPIRED',
          fromStatus: request.status,
          toStatus: 'EXPIRED',
          metadata: { expiredAt: now.toISOString() },
        },
      });
    });

    const updated = await this.prisma.instantBookingRequest.findUnique({ where: { id: requestId } });
    this.eventsGateway.emitInstantBookingUpdated(updated);
    await this.notificationsService
      .create(
        request.customerId,
        'Instant Booking Request Expired',
        'No provider confirmed before the matching deadline. You can retry with an expanded search.',
      )
      .catch(() => undefined);
  }

  async enqueueOutboxJob(
    jobType: string,
    payload: Record<string, any>,
    idempotencyKey: string,
    runAt: Date = new Date(),
  ) {
    if (typeof (this.prisma as any)?.dispatchOutboxJob?.upsert !== 'function') {
      return null;
    }
    return this.prisma.dispatchOutboxJob.upsert({
      where: { idempotencyKey },
      create: {
        jobType,
        payload,
        idempotencyKey,
        status: 'PENDING',
        runAt,
      },
      update: {},
    });
  }

  async processDueOutboxJobs() {
    if (this.isPolling) return;
    this.isPolling = true;
    try {
      if (typeof (this.prisma as any)?.dispatchOutboxJob?.findMany !== 'function') {
        return;
      }

      const now = new Date();
      const dueJobs = await this.prisma.dispatchOutboxJob.findMany({
        where: {
          status: { in: ['PENDING', 'FAILED'] },
          runAt: { lte: now },
        },
        orderBy: { runAt: 'asc' },
        take: 10,
      });

      for (const job of dueJobs) {
        const claimed = await this.prisma.dispatchOutboxJob.updateMany({
          where: { id: job.id, status: job.status },
          data: { status: 'PROCESSING', lockedAt: new Date(), attempts: { increment: 1 } },
        });
        if (claimed.count === 0) continue;

        try {
          const payload = (job.payload || {}) as Record<string, any>;
          if (job.jobType === 'DISPATCH_WAVE' && payload.requestId) {
            await this.dispatchWave(payload.requestId);
          } else if (job.jobType === 'EXPIRE_REQUEST' && payload.requestId) {
            await this.markRequestExpired(payload.requestId);
          } else if (job.jobType === 'LOCATION_PRUNE') {
            const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            await this.prisma.providerLocationHistory.deleteMany({
              where: { recordedAt: { lt: cutoff } },
            });
          }

          await this.prisma.dispatchOutboxJob.update({
            where: { id: job.id },
            data: { status: 'COMPLETED' },
          });
        } catch (err: any) {
          const nextAttempts = job.attempts + 1;
          const nextStatus = nextAttempts >= job.maxAttempts ? 'DLQ' : 'FAILED';
          const backoffMs = Math.min(60000, Math.pow(2, nextAttempts) * 1000);
          await this.prisma.dispatchOutboxJob.update({
            where: { id: job.id },
            data: {
              status: nextStatus,
              lastError: err?.message || String(err),
              runAt: new Date(Date.now() + backoffMs),
            },
          });
        }
      }
    } catch (err: any) {
      this.logger.warn(`Outbox poller error: ${err?.message || err}`);
    } finally {
      this.isPolling = false;
    }
  }

  async recordEvent(
    instantRequestId: string | null,
    bookingId: string | null,
    actorUserId: string | null,
    actorRole: string,
    eventType: string,
    fromStatus: string | null,
    toStatus: string | null,
    metadata?: Record<string, any>,
  ) {
    if (typeof (this.prisma as any)?.bookingEvent?.create !== 'function') {
      return null;
    }
    return this.prisma.bookingEvent.create({
      data: {
        instantRequestId,
        bookingId,
        actorUserId,
        actorRole,
        eventType,
        fromStatus,
        toStatus,
        metadata,
      },
    });
  }
}
