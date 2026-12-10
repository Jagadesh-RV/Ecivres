import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import {
  boundingBoxForRadius,
  haversineDistanceKm,
  isWithinOperatingHours,
  jitterApproximateCoordinates,
  rankProviderCandidate,
  validateCoordinates,
} from './utils/geospatial.util';
import { GeoMatchingService } from './geo-matching.service';
import { DispatchEngineService } from './dispatch-engine.service';
import { InstantBookingService } from './instant-booking.service';
import { EventsGateway } from '../events/events.gateway';

describe('Phase 31 — Instant Booking, Geospatial Matching & Dispatch System', () => {
  describe('Geospatial Utilities & Privacy Jittering', () => {
    it('calculates accurate Haversine distance and bounding box', () => {
      const dist = haversineDistanceKm(12.9716, 77.5946, 12.9916, 77.6146);
      expect(dist).toBeGreaterThan(2.5);
      expect(dist).toBeLessThan(3.5);

      const bbox = boundingBoxForRadius(12.9716, 77.5946, 5);
      expect(bbox.minLat).toBeLessThan(12.9716);
      expect(bbox.maxLat).toBeGreaterThan(12.9716);
      expect(bbox.minLng).toBeLessThan(77.5946);
      expect(bbox.maxLng).toBeGreaterThan(77.5946);
    });

    it('jitters approximate provider coordinates so exact GPS is never leaked pre-accept', () => {
      const approx = jitterApproximateCoordinates(12.9716, 77.5946, 'prov-1', 550);
      expect(approx.latitude).not.toBe(12.9716);
      expect(approx.longitude).not.toBe(77.5946);
    });

    it('rejects out-of-range latitude or longitude coordinates', () => {
      expect(() => validateCoordinates(95, 77.5)).toThrow(BadRequestException);
      expect(() => validateCoordinates(12.9, 190)).toThrow(BadRequestException);
    });

    it('ranks nearer and higher-rated providers above distant or heavily queued ones', () => {
      const closeHigh = rankProviderCandidate({
        distanceKm: 1.2,
        maxRadiusKm: 5,
        ratingAverage: 4.9,
        activeJobCount: 0,
        distanceWeight: 0.65,
        ratingWeight: 0.35,
      });
      const farLow = rankProviderCandidate({
        distanceKm: 4.5,
        maxRadiusKm: 5,
        ratingAverage: 4.0,
        activeJobCount: 2,
        distanceWeight: 0.65,
        ratingWeight: 0.35,
      });
      expect(closeHigh).toBeGreaterThan(farLow);
    });

    it('evaluates weekly operating hours and honors available24x7 override', () => {
      expect(isWithinOperatingHours([], true, new Date())).toBe(true);
      const dayNames = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
      const day = dayNames[new Date().getDay()];
      const closedToday = [
        { day, isOpen: false, openTime: '09:00', closeTime: '18:00' },
      ];
      expect(isWithinOperatingHours(closedToday, false, new Date())).toBe(false);
    });
  });

  describe('GeoMatchingService', () => {
    it('filters stale/full-queue/out-of-hours providers while allowing queued providers under max 3 limit', async () => {
      const now = new Date();
      const prismaMock: any = {
        $queryRaw: jest.fn().mockResolvedValue([
          {
            providerId: 'prov-eligible-queued',
            userId: 'u-p1',
            businessName: 'Spark Pro',
            ratingAverage: 4.9,
            ratingCount: 40,
            isVerified: true,
            serviceId: 'srv-1',
            serviceName: 'MCB Repair',
            servicePrice: 600,
            serviceDuration: 45,
            latitude: 12.975,
            longitude: 77.598,
            locationUpdatedAt: now,
            onlineStatus: 'BUSY',
            available24x7: true,
            serviceRadiusKm: 15,
            maxConcurrentJobs: 3,
            activeJobCount: 1, // Allowed (< 3)
            weeklySchedule: [],
            distanceKm: 0.6,
          },
          {
            providerId: 'prov-full-queue',
            userId: 'u-p2',
            businessName: 'Busy Pro',
            ratingAverage: 5.0,
            ratingCount: 80,
            isVerified: true,
            serviceId: 'srv-1',
            serviceName: 'MCB Repair',
            servicePrice: 650,
            serviceDuration: 45,
            latitude: 12.972,
            longitude: 77.595,
            locationUpdatedAt: now,
            onlineStatus: 'BUSY',
            available24x7: true,
            serviceRadiusKm: 15,
            maxConcurrentJobs: 3,
            activeJobCount: 3, // Blocked (>= 3)
            weeklySchedule: [],
            distanceKm: 0.2,
          },
        ]),
      };

      const geo = new GeoMatchingService(prismaMock);
      const result = await geo.findNearbyEligibleProviders(
        { latitude: 12.9716, longitude: 77.5946, categoryId: 'cat-1' },
        { radiusKm: 5 },
      );

      expect(result).toHaveLength(1);
      expect(result[0].providerId).toBe('prov-eligible-queued');
      expect(result[0].estimatedWaitMinutes).toBe(35);
      expect(result[0].approximateLocation.latitude).not.toBe(12.975);
    });
  });

  describe('DispatchEngineService — Waves, Radius Expansion & Concurrency Lock', () => {
    const buildDeps = () => {
      const prisma: any = {
        dispatchPolicyConfig: {
          findFirst: jest.fn().mockResolvedValue(null),
          findUnique: jest.fn().mockResolvedValue(null),
        },
        category: {
          findUnique: jest.fn().mockResolvedValue({ instantEnabled: true }),
        },
        instantBookingRequest: {
          findUnique: jest.fn(),
          update: jest.fn(),
        },
        providerDispatchOffer: {
          findMany: jest.fn(),
          updateMany: jest.fn(),
          create: jest.fn(),
          upsert: jest.fn(),
          count: jest.fn(),
        },
        bookingEvent: {
          create: jest.fn().mockResolvedValue({}),
        },
        dispatchOutboxJob: {
          create: jest.fn().mockResolvedValue({ id: 'job-1' }),
        },
        providerProfile: {
          findUnique: jest.fn(),
        },
        $transaction: jest.fn(),
      };
      const geo: any = { findNearbyEligibleProviders: jest.fn() };
      const events: any = {
        emitDispatchOffer: jest.fn(),
        emitOfferWithdrawn: jest.fn(),
        emitInstantBookingUpdated: jest.fn(),
      };
      const push: any = {
        sendUrgentInstantRequestPush: jest.fn().mockResolvedValue(undefined),
        acknowledgeDeliveryStatus: jest.fn().mockResolvedValue(undefined),
        sendBookingAcceptancePush: jest.fn().mockResolvedValue(undefined),
      };
      const notifications: any = {
        create: jest.fn().mockResolvedValue(undefined),
      };
      const engine = new DispatchEngineService(prisma, geo, events, push, notifications);
      return { engine, prisma, geo, events, push, notifications };
    };

    it('expands search radius along [1, 3, 5, 10, 20, 40] until candidates match', async () => {
      const { engine, prisma, geo, events } = buildDeps();
      const future = new Date(Date.now() + 180000);
      prisma.instantBookingRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        customerId: 'cust-1',
        categoryId: 'cat-1',
        serviceId: 'srv-1',
        service: { id: 'srv-1', name: 'Electrician', price: 500, category: { name: 'Electrical' } },
        offers: [],
        status: 'MATCHING',
        assignedProviderId: null,
        latitude: 12.97,
        longitude: 77.59,
        customerAddress: 'Indiranagar, Bengaluru',
        issueDescription: 'Short circuit',
        estimatedTotal: 550,
        urgentFee: 50,
        radiusWaveIndex: 0,
        expiresAt: future,
      });

      geo.findNearbyEligibleProviders
        .mockResolvedValueOnce([]) // 1 km -> none
        .mockResolvedValueOnce([]) // 3 km -> none
        .mockResolvedValueOnce([
          {
            providerId: 'prov-1',
            userId: 'user-p1',
            servicePrice: 500,
            distanceKm: 4.2,
            estimatedTravelMinutes: 14,
            estimatedWaitMinutes: 0,
          },
        ]);

      prisma.providerDispatchOffer.create.mockResolvedValue({
        id: 'offer-1',
        expiresAt: new Date(Date.now() + 25000),
      });
      prisma.instantBookingRequest.update.mockResolvedValue({ id: 'req-1', status: 'OFFERED' });

      const res = await engine.dispatchWave('req-1');
      expect(res.status).toBe('OFFERED');
      expect(res.radiusKm).toBe(5);
      expect(geo.findNearbyEligibleProviders).toHaveBeenCalledTimes(3);
      expect(events.emitDispatchOffer).toHaveBeenCalledTimes(1);
    });

    it('enforces atomic first-accept-wins concurrency lock and withdraws competing offers', async () => {
      const { engine, prisma, events } = buildDeps();
      const future = new Date(Date.now() + 60000);

      prisma.providerProfile.findUnique.mockResolvedValue({
        id: 'prov-winner',
        userId: 'u-prov-1',
        isVerified: true,
        availability: { maxConcurrentJobs: 3, activeJobCount: 0 },
      });

      const losingTx = {
        providerDispatchOffer: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'offer-2',
            requestId: 'req-1',
            providerId: 'prov-winner',
            status: 'PENDING',
            expiresAt: future,
            estimatedTravelMinutes: 10,
            estimatedWaitMinutes: 0,
            request: {
              id: 'req-1',
              status: 'OFFERED',
              assignedProviderId: 'prov-other',
              expiresAt: future,
              customerId: 'cust-1',
              serviceId: 'srv-1',
              service: { category: { name: 'Electrical' } },
              customer: { id: 'cust-1', email: 'c@test.com', pendingCancelFeeAmount: 0 },
            },
          }),
          update: jest.fn().mockResolvedValue({}),
        },
        instantBookingRequest: {
          updateMany: jest.fn().mockResolvedValue({ count: 0 }), // Race lost!
        },
      };

      prisma.$transaction.mockImplementationOnce(async (cb: any) => cb(losingTx));

      await expect(engine.acceptOffer('offer-2', 'u-prov-1')).rejects.toThrow(ConflictException);

      // Winning attempt succeeds
      const winningTx: any = {
        providerDispatchOffer: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'offer-1',
            requestId: 'req-1',
            providerId: 'prov-winner',
            status: 'PENDING',
            expiresAt: future,
            estimatedTravelMinutes: 8,
            estimatedWaitMinutes: 0,
            request: {
              id: 'req-1',
              status: 'OFFERED',
              assignedProviderId: null,
              expiresAt: future,
              customerId: 'cust-1',
              serviceId: 'srv-1',
              estimatedTotal: 550,
              urgentFee: 50,
              cancellationSurcharge: 0,
              paymentMethod: 'CASH',
              latitude: 12.97,
              longitude: 77.59,
              customerAddress: 'MG Road',
              service: { name: 'MCB Fix', category: { name: 'Electrical' } },
              customer: { id: 'cust-1', email: 'c@test.com', pendingCancelFeeAmount: 0 },
            },
          }),
          update: jest.fn().mockResolvedValue({}),
          findMany: jest.fn().mockResolvedValue([{ id: 'offer-2', provider: { userId: 'u-prov-2' } }]),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        instantBookingRequest: {
          updateMany: jest.fn().mockResolvedValue({ count: 1 }), // Race won!
          update: jest.fn().mockResolvedValue({
            id: 'req-1',
            status: 'ACCEPTED',
            assignedProviderId: 'prov-winner',
            customerId: 'cust-1',
            bookingId: 'bk-inst-1',
            service: { name: 'MCB Fix' },
          }),
        },
        providerAvailability: { upsert: jest.fn().mockResolvedValue({}) },
        booking: { create: jest.fn().mockResolvedValue({ id: 'bk-inst-1' }) },
        bookingEvent: { create: jest.fn().mockResolvedValue({}) },
      };

      prisma.$transaction.mockImplementationOnce(async (cb: any) => cb(winningTx));

      const accepted = await engine.acceptOffer('offer-1', 'u-prov-1');
      expect(accepted.status).toBe('ACCEPTED');
      expect(events.emitOfferWithdrawn).toHaveBeenCalledWith('u-prov-2', {
        offerId: 'offer-2',
        requestId: 'req-1',
        reason: 'Assigned to another provider',
      });
    });

    it('rejects accepting a 4th concurrent job when activeJobCount >= 3', async () => {
      const { engine, prisma } = buildDeps();
      const future = new Date(Date.now() + 60000);
      prisma.providerProfile.findUnique.mockResolvedValue({
        id: 'prov-full',
        userId: 'u-prov-full',
        isVerified: true,
        availability: { maxConcurrentJobs: 3, activeJobCount: 3 },
      });
      prisma.$transaction.mockImplementationOnce(async (cb: any) =>
        cb({
          providerDispatchOffer: {
            findUnique: jest.fn().mockResolvedValue({
              id: 'offer-9',
              requestId: 'req-9',
              providerId: 'prov-full',
              status: 'PENDING',
              expiresAt: future,
              request: { expiresAt: future, assignedProviderId: null },
            }),
          },
        }),
      );

      await expect(engine.acceptOffer('offer-9', 'u-prov-full')).rejects.toThrow(ConflictException);
    });
  });

  describe('InstantBookingService — Privacy, Lifecycle, Anti-Spoofing & Cancel Penalty', () => {
    const buildService = () => {
      const prisma: any = {
        service: { findUnique: jest.fn() },
        user: { findUnique: jest.fn(), update: jest.fn() },
        instantBookingRequest: {
          findUnique: jest.fn(),
          findMany: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
        },
        providerProfile: { findUnique: jest.fn(), update: jest.fn() },
        providerLocation: { upsert: jest.fn() },
        providerAvailability: { updateMany: jest.fn() },
        providerDispatchOffer: { updateMany: jest.fn() },
        booking: { update: jest.fn() },
        payment: { update: jest.fn(), create: jest.fn() },
        bookingEvent: { create: jest.fn().mockResolvedValue({}) },
        $transaction: jest.fn(),
      };
      const dispatchEngine: any = {
        getEffectivePolicy: jest.fn().mockResolvedValue({
          instantEnabled: true,
          dispatchStrategy: 'CONTROLLED_SIMULTANEOUS',
          radiusStepsKm: [1, 3, 5, 10, 20, 40],
          offerTimeoutSeconds: 25,
          maxOfferBatchSize: 6,
          matchDeadlineSeconds: 180,
          urgentFeeAmount: 50,
          distanceWeight: 0.65,
          ratingWeight: 0.35,
          staleLocationMaxSeconds: 300,
          maxConcurrentJobs: 3,
          cancelPenaltyThreshold: 3,
          cancelPenaltyFee: 50,
        }),
        recordEvent: jest.fn().mockResolvedValue({}),
        dispatchWave: jest.fn().mockResolvedValue({ status: 'OFFERED' }),
      };
      const geo: any = {};
      const events: any = {
        emitInstantBookingUpdated: jest.fn(),
        emitInstantLocationUpdate: jest.fn(),
      };
      const push: any = {};
      const notifications: any = { create: jest.fn().mockResolvedValue(undefined) };
      const maps: any = { recalculateEta: jest.fn().mockResolvedValue({ updatedEtaMinutes: 7 }) };
      const payments: any = {
        createPaymentIntent: jest.fn().mockResolvedValue({ clientSecret: 'sec_1', id: 'pi_1' }),
      };

      const service = new InstantBookingService(
        prisma,
        dispatchEngine,
        geo,
        events,
        push,
        notifications,
        maps,
        payments,
      );
      return { service, prisma, dispatchEngine, events };
    };

    it('hides exact provider coordinates & phone in COMPLETED/pre-accept states and reveals ONLY during active travel/work', async () => {
      const { service, prisma } = buildService();
      prisma.instantBookingRequest.findUnique.mockResolvedValueOnce({
        id: 'req-active',
        customerId: 'cust-1',
        status: 'PROVIDER_EN_ROUTE',
        latitude: 12.9716,
        longitude: 77.5946,
        customerAddress: 'Indiranagar',
        estimatedWaitMinutes: 0,
        assignedProvider: {
          id: 'prov-1',
          userId: 'u-p1',
          businessName: 'Volt Fixers',
          phone: '+919999999999',
          ratingAverage: 4.9,
          ratingCount: 12,
          isVerified: true,
          avgArrivalMinutes: 10,
          location: { latitude: 12.975, longitude: 77.598, heading: 90, speedKmh: 24, updatedAt: new Date() },
        },
        offers: [],
        events: [],
      });

      const activeView = await service.getInstantRequestDetails('req-active', 'cust-1', ['CUSTOMER']);
      expect(activeView.liveTracking).not.toBeNull();
      expect(activeView.liveTracking.latitude).toBe(12.975);
      expect(activeView.assignedProvider?.phone).toBe('+919999999999');

      // Now COMPLETED -> exact location & phone MUST stop leaking
      prisma.instantBookingRequest.findUnique.mockResolvedValueOnce({
        id: 'req-done',
        customerId: 'cust-1',
        status: 'COMPLETED',
        latitude: 12.9716,
        longitude: 77.5946,
        customerAddress: 'Indiranagar',
        assignedProvider: {
          id: 'prov-1',
          userId: 'u-p1',
          businessName: 'Volt Fixers',
          phone: '+919999999999',
          location: { latitude: 12.975, longitude: 77.598, updatedAt: new Date() },
        },
        offers: [],
        events: [],
      });

      const doneView = await service.getInstantRequestDetails('req-done', 'cust-1', ['CUSTOMER']);
      expect(doneView.liveTracking).toBeNull();
      expect(doneView.assignedProvider?.phone).toBeNull();

      // Unauthorized user gets ForbiddenException
      prisma.instantBookingRequest.findUnique.mockResolvedValueOnce({
        id: 'req-done',
        customerId: 'cust-1',
        status: 'ACCEPTED',
        assignedProvider: { userId: 'u-p1' },
      });
      await expect(service.getInstantRequestDetails('req-done', 'stranger', ['CUSTOMER'])).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('rejects implausible GPS velocity spoofing jumps (> 250 km/h)', async () => {
      const { service, prisma } = buildService();
      prisma.providerProfile.findUnique.mockResolvedValue({
        id: 'prov-1',
        userId: 'u-p1',
        location: {
          latitude: 12.9716,
          longitude: 77.5946,
          updatedAt: new Date(Date.now() - 5000), // 5 seconds ago
        },
      });

      await expect(
        service.updateProviderLocation('u-p1', { latitude: 13.5, longitude: 78.2 }), // ~90km jump in 5s
      ).rejects.toThrow(BadRequestException);
    });

    it('charges free cancel before acceptance and applies ₹50 penalty after 3rd unexcused post-accept cancel', async () => {
      const { service, prisma } = buildService();

      // 1) Pre-accept cancel -> Free
      prisma.instantBookingRequest.findUnique.mockResolvedValueOnce({
        id: 'req-pre',
        customerId: 'cust-1',
        categoryId: 'cat-1',
        status: 'MATCHING',
        assignedProviderId: null,
      });
      prisma.$transaction.mockImplementationOnce(async (cb: any) =>
        cb({
          providerDispatchOffer: { updateMany: jest.fn().mockResolvedValue({}) },
          instantBookingRequest: { update: jest.fn().mockResolvedValue({ id: 'req-pre', status: 'CANCELLED' }) },
          bookingEvent: { create: jest.fn().mockResolvedValue({}) },
        }),
      );
      const freeCancel: any = await service.cancelInstantRequest('req-pre', 'cust-1', { reason: 'Found locally' });
      expect(freeCancel.cancellationFeeCharged).toBe(0);

      // 2) 3rd unexcused post-accept cancel -> ₹50 surcharge queued for next booking
      prisma.instantBookingRequest.findUnique.mockResolvedValueOnce({
        id: 'req-post-3',
        customerId: 'cust-1',
        categoryId: 'cat-1',
        status: 'ACCEPTED',
        assignedProviderId: 'prov-1',
        bookingId: 'bk-1',
        assignedProvider: { userId: 'u-p1', availability: { activeJobCount: 1 } },
        service: { name: 'Plumber' },
      });
      const userUpdateMock = jest
        .fn()
        .mockResolvedValueOnce({ postAcceptCancelCount: 3, pendingCancelFeeAmount: 0 })
        .mockResolvedValueOnce({ pendingCancelFeeAmount: 50 });

      prisma.$transaction.mockImplementationOnce(async (cb: any) =>
        cb({
          instantBookingRequest: { update: jest.fn().mockResolvedValue({ id: 'req-post-3', status: 'CANCELLED' }) },
          booking: { update: jest.fn().mockResolvedValue({}) },
          providerAvailability: { updateMany: jest.fn().mockResolvedValue({}) },
          user: { update: userUpdateMock },
          bookingEvent: { create: jest.fn().mockResolvedValue({}) },
        }),
      );

      const penalized: any = await service.cancelInstantRequest('req-post-3', 'cust-1', {
        reason: 'Changed mind',
      });
      expect(penalized.penaltyTriggered).toBe(true);
      expect(penalized.pendingCancelFeeForNextBooking).toBe(50);
    });

    it('rejects invalid state jump ACCEPTED -> COMPLETED', async () => {
      const { service, prisma } = buildService();
      prisma.providerProfile.findUnique.mockResolvedValue({ id: 'prov-1', userId: 'u-p1' });
      prisma.instantBookingRequest.findUnique.mockResolvedValue({
        id: 'req-1',
        assignedProviderId: 'prov-1',
        status: 'ACCEPTED',
      });

      await expect(
        service.transitionProviderBookingStatus('req-1', 'u-p1', { status: 'COMPLETED' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('EventsGateway Socket Authorization Security', () => {
    it('rejects forged room join attempts when authenticated userId does not match', () => {
      const gateway = new EventsGateway();
      const fakeSocket: any = {
        id: 'sock-1',
        data: { userId: 'user-A' },
        join: jest.fn(),
        emit: jest.fn(),
      };

      const res = gateway.handleJoinUserRoom(fakeSocket, { userId: 'user-VICTIM' });
      expect(res?.status).toBe('forbidden');
      expect(fakeSocket.join).not.toHaveBeenCalled();
    });
  });
});
