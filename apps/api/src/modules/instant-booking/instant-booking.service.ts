import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { DispatchEngineService } from './dispatch-engine.service';
import { GeoMatchingService } from './geo-matching.service';
import { EventsGateway } from '../events/events.gateway';
import { PushDispatcherService } from '../push/push-dispatcher.service';
import { NotificationsService } from '../notifications/notifications.service';
import { GoogleMapsService } from '../google-maps/services/google-maps.service';
import { PaymentsService } from '../payments/payments.service';
import {
  CancelInstantBookingDto,
  CreateCustomerAddressDto,
  CreateInstantBookingDto,
  DiscoverProvidersQueryDto,
  SettleInstantBookingDto,
  TransitionInstantBookingDto,
  UpdateDispatchPolicyDto,
  UpdateProviderAvailabilityDto,
  UpdateProviderLocationDto,
} from './dto/instant-booking.dto';
import {
  encodeGeohash,
  estimateTravelMinutes,
  haversineDistanceKm,
  validateCoordinates,
} from './utils/geospatial.util';

const LIVE_TRACKING_ALLOWED_STATUSES = new Set([
  'ACCEPTED',
  'PROVIDER_EN_ROUTE',
  'ARRIVED',
  'SERVICE_IN_PROGRESS',
]);

const VALID_PROVIDER_TRANSITIONS: Record<string, string[]> = {
  ACCEPTED: ['PROVIDER_EN_ROUTE', 'SERVICE_IN_PROGRESS'],
  PROVIDER_EN_ROUTE: ['ARRIVED', 'SERVICE_IN_PROGRESS'],
  ARRIVED: ['SERVICE_IN_PROGRESS'],
  SERVICE_IN_PROGRESS: ['COMPLETED'],
};

@Injectable()
export class InstantBookingService {
  private readonly logger = new Logger(InstantBookingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly dispatchEngine: DispatchEngineService,
    private readonly geoMatching: GeoMatchingService,
    private readonly eventsGateway: EventsGateway,
    private readonly pushDispatcher: PushDispatcherService,
    private readonly notificationsService: NotificationsService,
    private readonly mapsService: GoogleMapsService,
    private readonly paymentsService: PaymentsService,
  ) {}

  // =========================================================================
  // 1. CUSTOMER SAVED ADDRESSES & LOCATION SEARCH
  // =========================================================================

  async getCustomerAddresses(userId: string) {
    return this.prisma.customerAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async addCustomerAddress(userId: string, dto: CreateCustomerAddressDto) {
    validateCoordinates(dto.latitude, dto.longitude);

    if (dto.isDefault) {
      await this.prisma.customerAddress.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return this.prisma.customerAddress.create({
      data: {
        userId,
        label: dto.label?.trim() || 'Home',
        addressLine: dto.addressLine.trim(),
        landmark: dto.landmark?.trim(),
        city: dto.city?.trim(),
        postalCode: dto.postalCode?.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        isDefault: Boolean(dto.isDefault),
      },
    });
  }

  async deleteCustomerAddress(userId: string, addressId: string) {
    const existing = await this.prisma.customerAddress.findUnique({
      where: { id: addressId },
    });
    if (!existing) throw new NotFoundException('Address not found');
    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only delete your own saved addresses.');
    }
    await this.prisma.customerAddress.delete({ where: { id: addressId } });
    return { deleted: true, id: addressId };
  }

  // =========================================================================
  // 2. CUSTOMER PROVIDER DISCOVERY & INSTANT BOOKING CREATION
  // =========================================================================

  async discoverProviders(userId: string, query: DiscoverProvidersQueryDto) {
    validateCoordinates(query.latitude, query.longitude);

    let categoryId = query.categoryId;
    if (query.serviceId && !categoryId) {
      const svc = await this.prisma.service.findUnique({
        where: { id: query.serviceId },
        select: { categoryId: true },
      });
      if (!svc) throw new NotFoundException('Service not found');
      categoryId = svc.categoryId;
    }

    if (!categoryId) {
      throw new BadRequestException('Either categoryId or serviceId is required.');
    }

    const policy = await this.dispatchEngine.getEffectivePolicy(categoryId);
    const searchRadii = query.radiusKm
      ? [query.radiusKm]
      : policy.radiusStepsKm;

    let providers: any[] = [];
    let matchedRadiusKm = searchRadii[0];

    for (const radius of searchRadii) {
      matchedRadiusKm = radius;
      providers = await this.geoMatching.findNearbyEligibleProviders(
        {
          latitude: query.latitude,
          longitude: query.longitude,
          categoryId,
          serviceId: query.serviceId,
        },
        {
          radiusKm: radius,
          staleLocationMaxSeconds: policy.staleLocationMaxSeconds,
          maxConcurrentJobs: policy.maxConcurrentJobs,
          distanceWeight: policy.distanceWeight,
          ratingWeight: policy.ratingWeight,
          limit: 20,
        },
      );
      if (providers.length > 0 || query.radiusKm) break;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { postAcceptCancelCount: true, pendingCancelFeeAmount: true },
    });

    return {
      searchRadiusKm: matchedRadiusKm,
      radiusLadderKm: policy.radiusStepsKm,
      dispatchStrategy: policy.dispatchStrategy,
      urgentFeeAmount: policy.urgentFeeAmount,
      pendingCancellationPenalty: user?.pendingCancelFeeAmount || 0,
      postAcceptCancelCount: user?.postAcceptCancelCount || 0,
      providersCount: providers.length,
      providers,
    };
  }

  async createInstantBooking(customerId: string, dto: CreateInstantBookingDto) {
    validateCoordinates(dto.latitude, dto.longitude);

    if (dto.idempotencyKey) {
      const existing = await this.prisma.instantBookingRequest.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
        include: { service: { include: { category: true } } },
      });
      if (existing) {
        if (existing.customerId !== customerId) {
          throw new ForbiddenException('Idempotency key belongs to another user.');
        }
        return existing;
      }
    }

    const service = await this.prisma.service.findUnique({
      where: { id: dto.serviceId },
      include: { category: true },
    });
    if (!service) {
      throw new NotFoundException('Service not found.');
    }

    const policy = await this.dispatchEngine.getEffectivePolicy(service.categoryId);
    if (!policy.instantEnabled || !service.instantBookingEnabled) {
      throw new BadRequestException('Instant booking is disabled for this service or category.');
    }

    const customer = await this.prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true, pendingCancelFeeAmount: true, customerProfile: true },
    });
    if (!customer) {
      throw new NotFoundException('Customer user not found.');
    }

    const quantity = Math.max(1, dto.quantity ?? 1);
    const basePrice = Number((service.price * quantity).toFixed(2));
    const urgentFee = Number((service.baseUrgentFee ?? policy.urgentFeeAmount ?? 50).toFixed(2));
    const cancellationSurcharge = Number((customer.pendingCancelFeeAmount || 0).toFixed(2));
    const estimatedTotal = Number((basePrice + urgentFee + cancellationSurcharge).toFixed(2));
    const maxRadiusKm = Math.max(...policy.radiusStepsKm, 40);
    const expiresAt = new Date(Date.now() + policy.matchDeadlineSeconds * 1000);
    const correlationId = `inst-${crypto.randomUUID()}`;

    const created = await this.prisma.instantBookingRequest.create({
      data: {
        idempotencyKey: dto.idempotencyKey,
        customerId,
        serviceId: service.id,
        categoryId: service.categoryId,
        requirements: dto.requirements,
        issueDescription: dto.issueDescription.trim(),
        photoUrls: dto.photoUrls || [],
        quantity,
        customerAddress: dto.customerAddress.trim(),
        landmark: dto.landmark?.trim(),
        instructions: dto.instructions?.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        basePrice,
        urgentFee,
        cancellationSurcharge,
        estimatedTotal,
        paymentMethod: dto.paymentMethod || 'CASH',
        status: 'MATCHING',
        dispatchStrategy: policy.dispatchStrategy,
        currentRadiusKm: policy.radiusStepsKm[0] || 1,
        radiusWaveIndex: 0,
        maxRadiusKm,
        expiresAt,
        correlationId,
      },
      include: {
        service: { include: { category: true } },
      },
    });

    await this.dispatchEngine.recordEvent(
      created.id,
      null,
      customerId,
      'CUSTOMER',
      'INSTANT_REQUEST_CREATED',
      'CREATED',
      'MATCHING',
      {
        serviceId: service.id,
        basePrice,
        urgentFee,
        cancellationSurcharge,
        estimatedTotal,
        paymentMethod: created.paymentMethod,
      },
    );

    await this.dispatchEngine.enqueueOutboxJob(
      'EXPIRE_REQUEST',
      { requestId: created.id },
      `expire:${created.id}`,
      expiresAt,
    );

    // Immediately kick off Wave 0 (1km radius)
    const dispatchResult = await this.dispatchEngine.dispatchWave(created.id);

    const refreshed = await this.prisma.instantBookingRequest.findUnique({
      where: { id: created.id },
      include: {
        service: { include: { category: true } },
        offers: {
          select: {
            id: true,
            waveIndex: true,
            radiusKm: true,
            distanceKm: true,
            estimatedTravelMinutes: true,
            estimatedWaitMinutes: true,
            status: true,
            expiresAt: true,
          },
        },
        events: { orderBy: { createdAt: 'asc' } },
      },
    });

    return {
      ...refreshed,
      dispatchResult,
    };
  }

  async retryInstantBooking(requestId: string, customerId: string) {
    const req = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
    });
    if (!req) throw new NotFoundException('Instant booking request not found');
    if (req.customerId !== customerId) {
      throw new ForbiddenException('Only the booking customer can retry matching.');
    }
    if (!['EXPIRED', 'NO_PROVIDER_FOUND'].includes(req.status)) {
      throw new BadRequestException(`Cannot retry request in status ${req.status}`);
    }

    const policy = await this.dispatchEngine.getEffectivePolicy(req.categoryId);
    const expiresAt = new Date(Date.now() + policy.matchDeadlineSeconds * 1000);

    await this.prisma.instantBookingRequest.update({
      where: { id: requestId },
      data: {
        status: 'MATCHING',
        radiusWaveIndex: 0,
        currentRadiusKm: policy.radiusStepsKm[0] || 1,
        expiresAt,
        nextWaveAt: new Date(),
      },
    });

    await this.dispatchEngine.recordEvent(
      requestId,
      null,
      customerId,
      'CUSTOMER',
      'INSTANT_REQUEST_RETRIED',
      req.status,
      'MATCHING',
    );

    await this.dispatchEngine.dispatchWave(requestId);
    return this.getInstantRequestDetails(requestId, customerId, ['CUSTOMER']);
  }

  async getCustomerInstantRequests(customerId: string) {
    return this.prisma.instantBookingRequest.findMany({
      where: { customerId },
      include: {
        service: { include: { category: true } },
        assignedProvider: {
          select: {
            id: true,
            businessName: true,
            ratingAverage: true,
            ratingCount: true,
            isVerified: true,
          },
        },
        booking: { include: { payment: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  /**
   * Returns complete details + privacy-enforced live tracking location ONLY
   * after acceptance and before terminal state.
   */
  async getInstantRequestDetails(
    requestId: string,
    actorUserId: string,
    actorRoles: string[] = [],
  ) {
    const req = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
      include: {
        service: { include: { category: true } },
        assignedProvider: {
          include: {
            location: true,
            availability: { select: { onlineStatus: true, activeJobCount: true } },
          },
        },
        booking: { include: { payment: true } },
        offers: {
          select: {
            id: true,
            waveIndex: true,
            radiusKm: true,
            distanceKm: true,
            estimatedTravelMinutes: true,
            estimatedWaitMinutes: true,
            status: true,
            expiresAt: true,
          },
        },
        events: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!req) {
      throw new NotFoundException('Instant booking request not found');
    }

    const isCustomer = req.customerId === actorUserId;
    const isAssignedProvider = req.assignedProvider?.userId === actorUserId;
    const isAdmin = actorRoles.includes('ADMIN');

    if (!isCustomer && !isAssignedProvider && !isAdmin) {
      throw new ForbiddenException('You are not authorized to access this instant booking.');
    }

    const allowExactLocation = LIVE_TRACKING_ALLOWED_STATUSES.has(req.status);
    let liveTracking: any = null;

    if (allowExactLocation && req.assignedProvider?.location) {
      const pLoc = req.assignedProvider.location;
      const distKm = haversineDistanceKm(
        pLoc.latitude,
        pLoc.longitude,
        req.latitude,
        req.longitude,
      );
      liveTracking = {
        active: true,
        latitude: pLoc.latitude,
        longitude: pLoc.longitude,
        heading: pLoc.heading,
        speedKmh: pLoc.speedKmh,
        distanceRemainingKm: distKm,
        estimatedArrivalMinutes:
          estimateTravelMinutes(distKm) + (req.estimatedWaitMinutes || 0),
        lastUpdatedAt: pLoc.updatedAt,
      };
    }

    // Never leak private provider coordinates outside allowed states
    const sanitizedAssignedProvider = req.assignedProvider
      ? {
          id: req.assignedProvider.id,
          userId: req.assignedProvider.userId,
          businessName: req.assignedProvider.businessName,
          phone: allowExactLocation ? req.assignedProvider.phone : null,
          ratingAverage: req.assignedProvider.ratingAverage,
          ratingCount: req.assignedProvider.ratingCount,
          isVerified: req.assignedProvider.isVerified,
          avgArrivalMinutes: req.assignedProvider.avgArrivalMinutes,
        }
      : null;

    return {
      ...req,
      assignedProvider: sanitizedAssignedProvider,
      liveTracking,
      // Mask exact street address if unaccepted & somehow viewed
      customerAddress:
        isCustomer || isAssignedProvider || isAdmin ? req.customerAddress : 'Protected',
    };
  }

  // =========================================================================
  // 3. PROVIDER AVAILABILITY, LOCATION UPDATES, OFFERS & JOB LIFECYCLE
  // =========================================================================

  async getProviderInstantDashboard(providerUserId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
      include: { availability: true, location: true },
    });
    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    const now = new Date();
    const [pendingOffers, activeJobs, completedJobs, offerStats, payments] =
      await Promise.all([
        this.prisma.providerDispatchOffer.findMany({
          where: {
            providerId: provider.id,
            status: 'PENDING',
            expiresAt: { gt: now },
          },
          include: {
            request: {
              include: { service: { include: { category: true } } },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.instantBookingRequest.findMany({
          where: {
            assignedProviderId: provider.id,
            status: {
              in: ['ACCEPTED', 'PROVIDER_EN_ROUTE', 'ARRIVED', 'SERVICE_IN_PROGRESS'],
            },
          },
          include: {
            service: { include: { category: true } },
            customer: { select: { id: true, email: true, customerProfile: true } },
            booking: { include: { payment: true } },
          },
          orderBy: { acceptedAt: 'asc' },
        }),
        this.prisma.instantBookingRequest.findMany({
          where: {
            assignedProviderId: provider.id,
            status: 'COMPLETED',
          },
          include: {
            service: true,
            booking: { include: { payment: true } },
          },
          orderBy: { completedAt: 'desc' },
          take: 20,
        }),
        this.prisma.providerDispatchOffer.groupBy({
          by: ['status'],
          where: { providerId: provider.id },
          _count: { _all: true },
        }),
        this.prisma.payment.findMany({
          where: {
            status: 'SUCCESS',
            booking: {
              service: { providerId: provider.id },
              bookingType: 'INSTANT',
            },
          },
        }),
      ]);

    const counts: Record<string, number> = {};
    for (const row of offerStats) {
      counts[row.status] = row._count._all;
    }

    const grossInstantRevenue = payments.reduce((sum, p) => sum + p.amount, 0);

    return {
      provider: {
        id: provider.id,
        businessName: provider.businessName,
        isVerified: provider.isVerified,
        ratingAverage: provider.ratingAverage,
        ratingCount: provider.ratingCount,
        acceptanceRate: provider.acceptanceRate,
        cancellationCount: provider.cancellationCount,
        completedInstantJobs: provider.completedInstantJobs,
        avgArrivalMinutes: provider.avgArrivalMinutes,
      },
      availability: provider.availability || {
        onlineStatus: 'OFFLINE',
        instantBookingEnabled: true,
        available24x7: false,
        serviceRadiusKm: 10,
        maxConcurrentJobs: 3,
        activeJobCount: activeJobs.length,
      },
      location: provider.location,
      pendingOffers: pendingOffers.map((o) => ({
        offerId: o.id,
        requestId: o.requestId,
        categoryName: o.request.service?.category?.name || 'Service',
        serviceName: o.request.service?.name || 'Instant Service',
        issueDescription: o.request.issueDescription,
        instructions: o.request.instructions,
        distanceKm: o.distanceKm,
        estimatedTravelMinutes: o.estimatedTravelMinutes,
        estimatedWaitMinutes: o.estimatedWaitMinutes,
        indicativePayout: o.indicativePayout,
        estimatedDurationMinutes: o.request.service?.duration || 60,
        expiresAt: o.expiresAt,
        expiresInSeconds: Math.max(0, Math.round((o.expiresAt.getTime() - now.getTime()) / 1000)),
        approximateArea: o.request.customerAddress.split(',').slice(-2).join(',').trim(),
        landmark: o.request.landmark,
      })),
      activeJobs,
      completedJobs,
      metrics: {
        acceptedOffers: counts['ACCEPTED'] || 0,
        declinedOffers: counts['DECLINED'] || 0,
        expiredOffers: counts['EXPIRED'] || 0,
        withdrawnOffers: counts['WITHDRAWN'] || 0,
        activeQueueCount: activeJobs.length,
        maxConcurrentJobs: Math.min(3, provider.availability?.maxConcurrentJobs ?? 3),
        grossInstantRevenue,
        netInstantEarnings: Number((grossInstantRevenue * 0.9).toFixed(2)),
      },
    };
  }

  async updateProviderAvailability(
    providerUserId: string,
    dto: UpdateProviderAvailabilityDto,
  ) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
      include: { availability: true },
    });
    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    const activeCount = provider.availability?.activeJobCount ?? 0;
    const maxConcurrent = Math.min(
      3,
      dto.maxConcurrentJobs ?? provider.availability?.maxConcurrentJobs ?? 3,
    );

    const updated = await this.prisma.providerAvailability.upsert({
      where: { providerId: provider.id },
      create: {
        providerId: provider.id,
        onlineStatus: dto.onlineStatus || 'ONLINE',
        instantBookingEnabled: dto.instantBookingEnabled ?? true,
        available24x7: dto.available24x7 ?? false,
        serviceRadiusKm: dto.serviceRadiusKm ?? 10,
        maxConcurrentJobs: maxConcurrent,
        activeJobCount: activeCount,
        weeklySchedule: dto.weeklySchedule,
        breakWindows: dto.breakWindows,
        pausedUntil: dto.pausedUntil ? new Date(dto.pausedUntil) : null,
        supportedCategoryIds: dto.supportedCategoryIds,
        autoDeclineEnabled: dto.autoDeclineEnabled ?? false,
        notificationPrefs: dto.notificationPrefs,
      },
      update: {
        ...(dto.onlineStatus !== undefined ? { onlineStatus: dto.onlineStatus } : {}),
        ...(dto.instantBookingEnabled !== undefined
          ? { instantBookingEnabled: dto.instantBookingEnabled }
          : {}),
        ...(dto.available24x7 !== undefined ? { available24x7: dto.available24x7 } : {}),
        ...(dto.serviceRadiusKm !== undefined
          ? { serviceRadiusKm: dto.serviceRadiusKm }
          : {}),
        ...(dto.maxConcurrentJobs !== undefined ? { maxConcurrentJobs: maxConcurrent } : {}),
        ...(dto.weeklySchedule !== undefined ? { weeklySchedule: dto.weeklySchedule } : {}),
        ...(dto.breakWindows !== undefined ? { breakWindows: dto.breakWindows } : {}),
        ...(dto.pausedUntil !== undefined
          ? { pausedUntil: dto.pausedUntil ? new Date(dto.pausedUntil) : null }
          : {}),
        ...(dto.supportedCategoryIds !== undefined
          ? { supportedCategoryIds: dto.supportedCategoryIds }
          : {}),
        ...(dto.autoDeclineEnabled !== undefined
          ? { autoDeclineEnabled: dto.autoDeclineEnabled }
          : {}),
        ...(dto.notificationPrefs !== undefined
          ? { notificationPrefs: dto.notificationPrefs }
          : {}),
      },
    });

    const isAvailable =
      updated.onlineStatus === 'ONLINE' || updated.onlineStatus === 'BUSY';
    this.eventsGateway.emitProviderAvailability(provider.id, isAvailable);
    return updated;
  }

  async updateProviderLocation(providerUserId: string, dto: UpdateProviderLocationDto) {
    validateCoordinates(dto.latitude, dto.longitude);

    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
      include: { location: true },
    });
    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    // Simple anti-spoofing velocity check
    if (provider.location) {
      const elapsedHours = Math.max(
        0.0005,
        (Date.now() - provider.location.updatedAt.getTime()) / 3600000,
      );
      const jumpKm = haversineDistanceKm(
        provider.location.latitude,
        provider.location.longitude,
        dto.latitude,
        dto.longitude,
      );
      if (jumpKm > 5 && jumpKm / elapsedHours > 250) {
        throw new BadRequestException(
          'Location update rejected due to implausible movement speed.',
        );
      }
    }

    const geohash = encodeGeohash(dto.latitude, dto.longitude, 6);
    const savedLoc = await this.prisma.providerLocation.upsert({
      where: { providerId: provider.id },
      create: {
        providerId: provider.id,
        latitude: dto.latitude,
        longitude: dto.longitude,
        geohash,
        accuracyMeters: dto.accuracyMeters,
        heading: dto.heading,
        speedKmh: dto.speedKmh,
      },
      update: {
        latitude: dto.latitude,
        longitude: dto.longitude,
        geohash,
        accuracyMeters: dto.accuracyMeters,
        heading: dto.heading,
        speedKmh: dto.speedKmh,
      },
    });

    // Broadcast live location ONLY for active en-route / in-progress bookings
    const activeRequests = await this.prisma.instantBookingRequest.findMany({
      where: {
        assignedProviderId: provider.id,
        status: { in: ['ACCEPTED', 'PROVIDER_EN_ROUTE', 'ARRIVED', 'SERVICE_IN_PROGRESS'] },
      },
      select: {
        id: true,
        bookingId: true,
        latitude: true,
        longitude: true,
        estimatedWaitMinutes: true,
      },
    });

    for (const req of activeRequests) {
      await this.prisma.providerLocationHistory.create({
        data: {
          providerId: provider.id,
          bookingRequestId: req.id,
          latitude: dto.latitude,
          longitude: dto.longitude,
          heading: dto.heading,
          speedKmh: dto.speedKmh,
        },
      });

      const etaInfo = await this.mapsService.recalculateEta(
        req.bookingId || req.id,
        dto.latitude,
        dto.longitude,
        req.latitude,
        req.longitude,
      );

      this.eventsGateway.emitInstantLocationUpdate(req.id, req.bookingId, {
        providerId: provider.id,
        latitude: dto.latitude,
        longitude: dto.longitude,
        heading: dto.heading,
        speedKmh: dto.speedKmh,
        estimatedArrivalMinutes:
          etaInfo.updatedEtaMinutes + (req.estimatedWaitMinutes || 0),
        updatedAt: savedLoc.updatedAt.toISOString(),
      });
    }

    return {
      providerId: provider.id,
      latitude: savedLoc.latitude,
      longitude: savedLoc.longitude,
      geohash: savedLoc.geohash,
      activeBroadcasts: activeRequests.length,
      updatedAt: savedLoc.updatedAt,
    };
  }

  async transitionProviderBookingStatus(
    requestId: string,
    providerUserId: string,
    dto: TransitionInstantBookingDto,
  ) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId: providerUserId },
      include: { availability: true },
    });
    if (!provider) {
      throw new ForbiddenException('Provider profile required.');
    }

    const req = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
      include: { service: true, booking: true },
    });
    if (!req) {
      throw new NotFoundException('Instant booking request not found');
    }
    if (req.assignedProviderId !== provider.id) {
      throw new ForbiddenException('Only the assigned provider can update this booking.');
    }

    const allowed = VALID_PROVIDER_TRANSITIONS[req.status] || [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid transition from ${req.status} to ${dto.status}`,
      );
    }

    const now = new Date();
    const timestampField: Record<string, any> = {};
    if (dto.status === 'PROVIDER_EN_ROUTE') timestampField.enRouteAt = now;
    if (dto.status === 'ARRIVED') timestampField.arrivedAt = now;
    if (dto.status === 'SERVICE_IN_PROGRESS') timestampField.startedAt = now;
    if (dto.status === 'COMPLETED') timestampField.completedAt = now;

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedReq = await tx.instantBookingRequest.update({
        where: { id: req.id },
        data: {
          status: dto.status,
          ...timestampField,
        },
        include: {
          service: { include: { category: true } },
          assignedProvider: {
            select: { id: true, userId: true, businessName: true, ratingAverage: true },
          },
          booking: { include: { payment: true } },
        },
      });

      if (req.bookingId) {
        const mappedBookingStatus =
          dto.status === 'SERVICE_IN_PROGRESS'
            ? 'IN_PROGRESS'
            : dto.status === 'COMPLETED'
              ? 'COMPLETED'
              : undefined;
        if (mappedBookingStatus) {
          await tx.booking.update({
            where: { id: req.bookingId },
            data: {
              status: mappedBookingStatus,
              ...(mappedBookingStatus === 'COMPLETED' ? { completedAt: now } : {}),
            },
          });
        }
      }

      if (dto.status === 'COMPLETED') {
        const currentActive = provider.availability?.activeJobCount ?? 1;
        const nextActive = Math.max(0, currentActive - 1);
        await tx.providerAvailability.updateMany({
          where: { providerId: provider.id },
          data: {
            activeJobCount: nextActive,
            onlineStatus: nextActive === 0 ? 'ONLINE' : 'BUSY',
          },
        });
        await tx.providerProfile.update({
          where: { id: provider.id },
          data: { completedInstantJobs: { increment: 1 } },
        });
      }

      await tx.bookingEvent.create({
        data: {
          instantRequestId: req.id,
          bookingId: req.bookingId,
          actorUserId: providerUserId,
          actorRole: 'PROVIDER',
          eventType: `STATUS_${dto.status}`,
          fromStatus: req.status,
          toStatus: dto.status,
          metadata: dto.notes ? { notes: dto.notes } : undefined,
        },
      });

      return updatedReq;
    });

    this.eventsGateway.emitInstantBookingUpdated(updated);
    if (updated.booking) {
      if (dto.status === 'SERVICE_IN_PROGRESS') {
        this.eventsGateway.emitBookingStarted(updated.booking);
      } else if (dto.status === 'COMPLETED') {
        this.eventsGateway.emitBookingCompleted(updated.booking);
      }
      this.eventsGateway.emitBookingUpdate(updated.booking.id, updated.booking);
    }

    const statusLabels: Record<string, string> = {
      PROVIDER_EN_ROUTE: `${provider.businessName} is on the way to your location.`,
      ARRIVED: `${provider.businessName} has arrived at your location.`,
      SERVICE_IN_PROGRESS: `Your "${req.service?.name}" service has started.`,
      COMPLETED: `Your "${req.service?.name}" service is complete! Please choose Cash or Online payment to settle ₹${req.estimatedTotal}.`,
    };

    await this.notificationsService
      .create(
        req.customerId,
        `Booking Update: ${dto.status.replace(/_/g, ' ')}`,
        statusLabels[dto.status] || `Status updated to ${dto.status}`,
      )
      .catch(() => undefined);

    return updated;
  }

  // =========================================================================
  // 4. POST-SERVICE PAYMENT SETTLEMENT (CASH OR ONLINE AFTER SERVICE)
  // =========================================================================

  async settleAfterService(
    requestId: string,
    actorUserId: string,
    dto: SettleInstantBookingDto,
  ) {
    const req = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
      include: {
        booking: { include: { payment: true } },
        assignedProvider: true,
      },
    });
    if (!req) throw new NotFoundException('Instant booking request not found');

    const isCustomer = req.customerId === actorUserId;
    const isProvider = req.assignedProvider?.userId === actorUserId;
    if (!isCustomer && !isProvider) {
      throw new ForbiddenException('Unauthorized to settle payment for this booking.');
    }

    if (req.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Payment settlement is allowed after service completion.',
      );
    }

    if (!req.bookingId) {
      throw new BadRequestException('No linked booking record found for settlement.');
    }

    if (dto.paymentMethod === 'ONLINE') {
      if (dto.transactionId) {
        const payment = await this.paymentsService.processPayment(
          req.bookingId,
          dto.transactionId,
        );
        await this.prisma.booking.update({
          where: { id: req.bookingId },
          data: { paymentMethod: 'ONLINE' },
        });
        return { settled: true, method: 'ONLINE', payment };
      }

      const intent = await this.paymentsService.createPaymentIntent(req.bookingId);
      await this.prisma.booking.update({
        where: { id: req.bookingId },
        data: { paymentMethod: 'ONLINE' },
      });
      return { settled: false, method: 'ONLINE', requiresConfirmation: true, intent };
    }

    // CASH: Either provider confirms cash collected, or customer submits cash confirmation
    const cashTxnId = `CASH-${req.bookingId.substring(0, 8)}-${Date.now()}`;
    const payment = await this.paymentsService.processPayment(req.bookingId, cashTxnId);
    await this.prisma.booking.update({
      where: { id: req.bookingId },
      data: { paymentMethod: 'CASH' },
    });
    await this.prisma.instantBookingRequest.update({
      where: { id: req.id },
      data: { paymentMethod: 'CASH' },
    });
    await this.dispatchEngine.recordEvent(
      req.id,
      req.bookingId,
      actorUserId,
      isProvider ? 'PROVIDER' : 'CUSTOMER',
      'PAYMENT_SETTLED_CASH',
      'COMPLETED',
      'COMPLETED',
      { amount: req.estimatedTotal, transactionId: cashTxnId },
    );

    return { settled: true, method: 'CASH', payment };
  }

  // =========================================================================
  // 5. CUSTOMER & PROVIDER CANCELLATION (WITH 3x -> ₹50 PENALTY & RE-DISPATCH)
  // =========================================================================

  async cancelInstantRequest(
    requestId: string,
    actorUserId: string,
    dto: CancelInstantBookingDto,
  ) {
    const req = await this.prisma.instantBookingRequest.findUnique({
      where: { id: requestId },
      include: {
        assignedProvider: { include: { availability: true } },
        service: true,
      },
    });
    if (!req) {
      throw new NotFoundException('Instant booking request not found');
    }

    const isCustomer = req.customerId === actorUserId;
    const isProvider = req.assignedProvider?.userId === actorUserId;

    if (!isCustomer && !isProvider) {
      throw new ForbiddenException('You are not authorized to cancel this booking.');
    }

    if (['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(req.status)) {
      throw new BadRequestException(
        `Cannot cancel an instant request in terminal status ${req.status}`,
      );
    }

    const policy = await this.dispatchEngine.getEffectivePolicy(req.categoryId);
    const now = new Date();

    // Case A: Customer cancels BEFORE provider acceptance -> Always FREE
    if (isCustomer && ['CREATED', 'MATCHING', 'OFFERED', 'NO_PROVIDER_FOUND'].includes(req.status)) {
      const cancelled = await this.prisma.$transaction(async (tx) => {
        await tx.providerDispatchOffer.updateMany({
          where: { requestId: req.id, status: 'PENDING' },
          data: { status: 'WITHDRAWN' },
        });
        const upd = await tx.instantBookingRequest.update({
          where: { id: req.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: now,
            cancelledBy: 'CUSTOMER',
            cancellationReason: dto.reason || 'Cancelled before provider acceptance',
            nextWaveAt: null,
          },
        });
        await tx.bookingEvent.create({
          data: {
            instantRequestId: req.id,
            actorUserId,
            actorRole: 'CUSTOMER',
            eventType: 'CUSTOMER_CANCELLED_FREE',
            fromStatus: req.status,
            toStatus: 'CANCELLED',
            metadata: { fee: 0, reason: dto.reason },
          },
        });
        return upd;
      });

      this.eventsGateway.emitInstantBookingUpdated(cancelled);
      return {
        ...cancelled,
        cancellationFeeCharged: 0,
        nextBookingPenaltyApplied: false,
      };
    }

    // Case B: Customer cancels AFTER provider acceptance -> track 3x unexcused -> ₹50 next-booking penalty
    if (isCustomer && req.assignedProviderId) {
      const normalizedReason = (dto.reason || '').toLowerCase();
      const excusedKeywords = ['provider delayed', 'provider asked', 'emergency', 'provider no-show'];
      const isExcused =
        Boolean(dto.isExcused) ||
        excusedKeywords.some((kw) => normalizedReason.includes(kw));

      const result = await this.prisma.$transaction(async (tx) => {
        const upd = await tx.instantBookingRequest.update({
          where: { id: req.id },
          data: {
            status: 'CANCELLED',
            cancelledAt: now,
            cancelledBy: 'CUSTOMER',
            cancellationReason: dto.reason || 'Customer cancelled after acceptance',
          },
        });

        if (req.bookingId) {
          await tx.booking.update({
            where: { id: req.bookingId },
            data: { status: 'CANCELLED' },
          });
        }

        const currentActive = req.assignedProvider?.availability?.activeJobCount ?? 1;
        const nextActive = Math.max(0, currentActive - 1);
        await tx.providerAvailability.updateMany({
          where: { providerId: req.assignedProviderId! },
          data: {
            activeJobCount: nextActive,
            onlineStatus: nextActive === 0 ? 'ONLINE' : 'BUSY',
          },
        });

        let penaltyAppliedNow = false;
        let nextCancelCount = 0;
        let nextPendingFee = 0;

        if (!isExcused) {
          const updatedUser = await tx.user.update({
            where: { id: req.customerId },
            data: { postAcceptCancelCount: { increment: 1 } },
            select: { postAcceptCancelCount: true, pendingCancelFeeAmount: true },
          });
          nextCancelCount = updatedUser.postAcceptCancelCount;
          nextPendingFee = updatedUser.pendingCancelFeeAmount;

          if (nextCancelCount >= policy.cancelPenaltyThreshold) {
            await tx.user.update({
              where: { id: req.customerId },
              data: { pendingCancelFeeAmount: policy.cancelPenaltyFee },
            });
            penaltyAppliedNow = true;
            nextPendingFee = policy.cancelPenaltyFee;
          }
        }

        await tx.bookingEvent.create({
          data: {
            instantRequestId: req.id,
            bookingId: req.bookingId,
            actorUserId,
            actorRole: 'CUSTOMER',
            eventType: 'CUSTOMER_CANCELLED_POST_ACCEPT',
            fromStatus: req.status,
            toStatus: 'CANCELLED',
            metadata: {
              reason: dto.reason,
              isExcused,
              postAcceptCancelCount: nextCancelCount,
              nextBookingPenaltyAmount: nextPendingFee,
            },
          },
        });

        return { upd, penaltyAppliedNow, nextCancelCount, nextPendingFee };
      });

      this.eventsGateway.emitInstantBookingUpdated(result.upd);
      if (req.assignedProvider?.userId) {
        await this.notificationsService
          .create(
            req.assignedProvider.userId,
            'Booking Cancelled by Customer',
            `Customer cancelled "${req.service?.name || 'Instant Job'}". Your queue slot is now free.`,
          )
          .catch(() => undefined);
      }

      return {
        ...result.upd,
        postAcceptCancelCount: result.nextCancelCount,
        pendingCancelFeeForNextBooking: result.nextPendingFee,
        penaltyTriggered: result.penaltyAppliedNow,
      };
    }

    // Case C: Provider cancels AFTER accepting -> track reliability & re-dispatch automatically
    if (isProvider && req.assignedProviderId) {
      const canReDispatch = req.expiresAt > now;

      const updated = await this.prisma.$transaction(async (tx) => {
        const currentActive = req.assignedProvider?.availability?.activeJobCount ?? 1;
        const nextActive = Math.max(0, currentActive - 1);
        await tx.providerAvailability.updateMany({
          where: { providerId: req.assignedProviderId! },
          data: {
            activeJobCount: nextActive,
            onlineStatus: nextActive === 0 ? 'ONLINE' : 'BUSY',
          },
        });

        await tx.providerProfile.update({
          where: { id: req.assignedProviderId! },
          data: {
            cancellationCount: { increment: 1 },
            acceptanceRate: Math.max(
              0,
              Number(((req.assignedProvider?.acceptanceRate ?? 100) - 5).toFixed(1)),
            ),
          },
        });

        if (req.bookingId) {
          await tx.booking.update({
            where: { id: req.bookingId },
            data: { status: 'CANCELLED' },
          });
        }

        const upd = await tx.instantBookingRequest.update({
          where: { id: req.id },
          data: {
            assignedProviderId: null,
            bookingId: null,
            status: canReDispatch ? 'MATCHING' : 'CANCELLED',
            acceptedAt: null,
            enRouteAt: null,
            arrivedAt: null,
            cancellationReason: dto.reason || 'Provider cancelled after acceptance',
            cancelledBy: canReDispatch ? null : 'PROVIDER',
            ...(canReDispatch ? { radiusWaveIndex: 0 } : { cancelledAt: now }),
          },
        });

        await tx.bookingEvent.create({
          data: {
            instantRequestId: req.id,
            bookingId: req.bookingId,
            actorUserId,
            actorRole: 'PROVIDER',
            eventType: canReDispatch ? 'PROVIDER_CANCELLED_REDISPATCHING' : 'PROVIDER_CANCELLED',
            fromStatus: req.status,
            toStatus: upd.status,
            metadata: { reason: dto.reason, providerId: req.assignedProviderId },
          },
        });

        return upd;
      });

      this.eventsGateway.emitInstantBookingUpdated(updated);
      await this.notificationsService
        .create(
          req.customerId,
          canReDispatch ? 'Re-matching Your Service Provider' : 'Booking Cancelled by Provider',
          canReDispatch
            ? 'Your assigned provider had an emergency. We are immediately matching another nearby provider.'
            : 'The provider cancelled your request due to an emergency.',
        )
        .catch(() => undefined);

      if (canReDispatch) {
        void this.dispatchEngine.dispatchWave(req.id).catch(() => undefined);
      }

      return { ...updated, reDispatched: canReDispatch };
    }

    throw new BadRequestException('Unsupported cancellation state.');
  }

  // =========================================================================
  // 6. ADMIN DISPATCH MONITORING & POLICY GOVERNANCE
  // =========================================================================

  async getAdminDispatchOverview() {
    const [
      activeRequests,
      recentFailures,
      onlineProviders,
      policies,
      outboxMetrics,
      deliveryLogs,
    ] = await Promise.all([
      this.prisma.instantBookingRequest.findMany({
        where: {
          status: {
            in: ['CREATED', 'MATCHING', 'OFFERED', 'ACCEPTED', 'PROVIDER_EN_ROUTE', 'ARRIVED', 'SERVICE_IN_PROGRESS'],
          },
        },
        include: {
          service: { include: { category: true } },
          customer: { select: { id: true, email: true } },
          assignedProvider: { select: { id: true, businessName: true, ratingAverage: true } },
          offers: { select: { id: true, status: true, radiusKm: true, distanceKm: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.instantBookingRequest.findMany({
        where: { status: { in: ['EXPIRED', 'NO_PROVIDER_FOUND', 'CANCELLED'] } },
        include: {
          service: { include: { category: true } },
          customer: { select: { id: true, email: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 25,
      }),
      this.prisma.providerAvailability.findMany({
        where: { onlineStatus: { in: ['ONLINE', 'BUSY'] } },
        include: {
          provider: {
            select: {
              id: true,
              businessName: true,
              isVerified: true,
              ratingAverage: true,
              acceptanceRate: true,
              location: { select: { geohash: true, updatedAt: true } },
            },
          },
        },
      }),
      this.prisma.dispatchPolicyConfig.findMany(),
      this.prisma.dispatchOutboxJob.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.notificationDeliveryLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    const globalPolicy = await this.dispatchEngine.getEffectivePolicy();

    return {
      effectiveDefaultPolicy: globalPolicy,
      policies,
      activeRequests,
      recentFailures,
      onlineProvidersCount: onlineProviders.length,
      onlineProviders,
      outboxMetrics,
      recentNotificationLogs: deliveryLogs,
    };
  }

  async updateDispatchPolicy(dto: UpdateDispatchPolicyDto) {
    const existing = dto.categoryId
      ? await this.prisma.dispatchPolicyConfig.findUnique({
          where: { categoryId: dto.categoryId },
        })
      : await this.prisma.dispatchPolicyConfig.findFirst({
          where: { categoryId: null },
        });

    const data: Record<string, any> = {
      ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
      ...(dto.instantEnabled !== undefined ? { instantEnabled: dto.instantEnabled } : {}),
      ...(dto.dispatchStrategy !== undefined ? { dispatchStrategy: dto.dispatchStrategy } : {}),
      ...(dto.radiusStepsKm !== undefined ? { radiusStepsKm: dto.radiusStepsKm } : {}),
      ...(dto.offerTimeoutSeconds !== undefined
        ? { offerTimeoutSeconds: dto.offerTimeoutSeconds }
        : {}),
      ...(dto.maxOfferBatchSize !== undefined
        ? { maxOfferBatchSize: dto.maxOfferBatchSize }
        : {}),
      ...(dto.matchDeadlineSeconds !== undefined
        ? { matchDeadlineSeconds: dto.matchDeadlineSeconds }
        : {}),
      ...(dto.urgentFeeAmount !== undefined ? { urgentFeeAmount: dto.urgentFeeAmount } : {}),
      ...(dto.distanceWeight !== undefined ? { distanceWeight: dto.distanceWeight } : {}),
      ...(dto.ratingWeight !== undefined ? { ratingWeight: dto.ratingWeight } : {}),
      ...(dto.staleLocationMaxSeconds !== undefined
        ? { staleLocationMaxSeconds: dto.staleLocationMaxSeconds }
        : {}),
      ...(dto.maxConcurrentJobs !== undefined
        ? { maxConcurrentJobs: Math.min(3, dto.maxConcurrentJobs) }
        : {}),
      ...(dto.cancelPenaltyThreshold !== undefined
        ? { cancelPenaltyThreshold: dto.cancelPenaltyThreshold }
        : {}),
      ...(dto.cancelPenaltyFee !== undefined ? { cancelPenaltyFee: dto.cancelPenaltyFee } : {}),
    };

    const saved = existing
      ? await this.prisma.dispatchPolicyConfig.update({ where: { id: existing.id }, data })
      : await this.prisma.dispatchPolicyConfig.create({ data });

    if (dto.categoryId) {
      await this.prisma.category.update({
        where: { id: dto.categoryId },
        data: {
          ...(dto.instantEnabled !== undefined ? { instantBookingEnabled: dto.instantEnabled } : {}),
          ...(dto.dispatchStrategy !== undefined ? { dispatchStrategy: dto.dispatchStrategy } : {}),
          ...(dto.radiusStepsKm !== undefined ? { radiusStepsKm: dto.radiusStepsKm } : {}),
          ...(dto.urgentFeeAmount !== undefined ? { urgentFeeAmount: dto.urgentFeeAmount } : {}),
        },
      });
    }

    return saved;
  }
}
