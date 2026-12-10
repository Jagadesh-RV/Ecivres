import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  boundingBoxForRadius,
  estimateTravelMinutes,
  haversineDistanceKm,
  isWithinOperatingHours,
  jitterApproximateCoordinates,
  rankProviderCandidate,
  validateCoordinates,
} from './utils/geospatial.util';

export interface MatchingPolicyInput {
  radiusKm: number;
  staleLocationMaxSeconds?: number;
  maxConcurrentJobs?: number;
  distanceWeight?: number;
  ratingWeight?: number;
  excludeProviderIds?: string[];
  limit?: number;
}

export interface DiscoveredProviderCandidate {
  providerId: string;
  userId: string;
  businessName: string;
  ratingAverage: number;
  ratingCount: number;
  isVerified: boolean;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  distanceKm: number;
  estimatedTravelMinutes: number;
  estimatedWaitMinutes: number;
  estimatedTotalArrivalMinutes: number;
  activeJobCount: number;
  maxConcurrentJobs: number;
  availabilityStatus: string;
  score: number;
  approximateLocation: {
    latitude: number;
    longitude: number;
    approxRadiusMeters: number;
  };
}

interface RawGeoCandidateRow {
  providerId: string;
  userId: string;
  businessName: string;
  ratingAverage: number;
  ratingCount: number;
  isVerified: boolean;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  latitude: number;
  longitude: number;
  locationUpdatedAt: Date;
  onlineStatus: string;
  available24x7: boolean;
  serviceRadiusKm: number;
  maxConcurrentJobs: number;
  activeJobCount: number;
  weeklySchedule: any;
  distanceKm: number;
}

@Injectable()
export class GeoMatchingService {
  private readonly logger = new Logger(GeoMatchingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Executes a scalable database-side geospatial query using bounding-box B-tree prefiltering
   * and Haversine distance calculation in PostgreSQL.
   */
  async findNearbyEligibleProviders(
    params: {
      latitude: number;
      longitude: number;
      categoryId: string;
      serviceId?: string;
    },
    policy: MatchingPolicyInput,
  ): Promise<DiscoveredProviderCandidate[]> {
    validateCoordinates(params.latitude, params.longitude);

    const radiusKm = Math.max(0.5, Math.min(40, policy.radiusKm));
    const staleMaxSeconds = policy.staleLocationMaxSeconds ?? 300;
    const globalMaxQueue = Math.min(3, policy.maxConcurrentJobs ?? 3);
    const staleCutoff = new Date(Date.now() - staleMaxSeconds * 1000);
    const bbox = boundingBoxForRadius(params.latitude, params.longitude, radiusKm);
    const excludeSet = new Set(policy.excludeProviderIds || []);

    let rows: RawGeoCandidateRow[] = [];

    if (typeof (this.prisma as any).$queryRaw === 'function') {
      try {
        rows = await this.prisma.$queryRaw<RawGeoCandidateRow[]>`
          SELECT
            pp."id" AS "providerId",
            pp."userId" AS "userId",
            pp."businessName" AS "businessName",
            pp."ratingAverage" AS "ratingAverage",
            pp."ratingCount" AS "ratingCount",
            pp."isVerified" AS "isVerified",
            s."id" AS "serviceId",
            s."name" AS "serviceName",
            s."price" AS "servicePrice",
            s."duration" AS "serviceDuration",
            pl."latitude" AS "latitude",
            pl."longitude" AS "longitude",
            pl."updatedAt" AS "locationUpdatedAt",
            pa."onlineStatus"::text AS "onlineStatus",
            pa."available24x7" AS "available24x7",
            pa."serviceRadiusKm" AS "serviceRadiusKm",
            pa."maxConcurrentJobs" AS "maxConcurrentJobs",
            pa."activeJobCount" AS "activeJobCount",
            pa."weeklySchedule" AS "weeklySchedule",
            (
              6371 * acos(
                LEAST(1.0, GREATEST(-1.0,
                  cos(radians(${params.latitude})) * cos(radians(pl."latitude")) *
                  cos(radians(pl."longitude") - radians(${params.longitude})) +
                  sin(radians(${params.latitude})) * sin(radians(pl."latitude"))
                ))
              )
            ) AS "distanceKm"
          FROM "ProviderLocation" pl
          INNER JOIN "ProviderProfile" pp ON pp."id" = pl."providerId"
          INNER JOIN "ProviderAvailability" pa ON pa."providerId" = pp."id"
          INNER JOIN "Service" s ON s."providerId" = pp."id"
          WHERE pp."isVerified" = true
            AND pa."instantBookingEnabled" = true
            AND pa."onlineStatus" IN ('ONLINE', 'BUSY')
            AND (pa."pausedUntil" IS NULL OR pa."pausedUntil" <= NOW())
            AND pa."activeJobCount" < LEAST(pa."maxConcurrentJobs", ${globalMaxQueue})
            AND pl."updatedAt" >= ${staleCutoff}
            AND pl."latitude" BETWEEN ${bbox.minLat} AND ${bbox.maxLat}
            AND pl."longitude" BETWEEN ${bbox.minLng} AND ${bbox.maxLng}
            AND s."categoryId" = ${params.categoryId}
            AND s."instantBookingEnabled" = true
            AND (${params.serviceId ?? null}::text IS NULL OR s."id" = ${params.serviceId ?? null})
          ORDER BY "distanceKm" ASC
          LIMIT 100
        `;
      } catch (err: any) {
        this.logger.warn(
          `Raw geospatial query fell back to Prisma query: ${err?.message || err}`,
        );
        rows = await this.fallbackQueryCandidates(params, bbox, staleCutoff, globalMaxQueue);
      }
    } else {
      rows = await this.fallbackQueryCandidates(params, bbox, staleCutoff, globalMaxQueue);
    }

    const now = new Date();
    const candidates: DiscoveredProviderCandidate[] = [];
    const seenProviders = new Set<string>();

    for (const row of rows) {
      if (excludeSet.has(row.providerId) || seenProviders.has(row.providerId)) {
        continue;
      }

      const distanceKm = Number(
        Number.isFinite(Number(row.distanceKm))
          ? Number(row.distanceKm).toFixed(2)
          : haversineDistanceKm(params.latitude, params.longitude, row.latitude, row.longitude),
      );

      // Must satisfy both search wave radius and provider's configured max radius
      if (distanceKm > radiusKm || distanceKm > Number(row.serviceRadiusKm || 40)) {
        continue;
      }

      if (!isWithinOperatingHours(row.weeklySchedule, Boolean(row.available24x7), now)) {
        continue;
      }

      const activeJobs = Number(row.activeJobCount || 0);
      const maxJobs = Math.min(globalMaxQueue, Number(row.maxConcurrentJobs || 3));
      if (activeJobs >= maxJobs) {
        continue;
      }

      const travelMins = estimateTravelMinutes(distanceKm);
      // Estimate ~35 min remaining wait per active/queued job ahead of this request
      const waitMins = activeJobs > 0 ? activeJobs * 35 : 0;
      const totalArrivalMins = travelMins + waitMins;

      const score = rankProviderCandidate({
        distanceKm,
        maxRadiusKm: radiusKm,
        ratingAverage: Number(row.ratingAverage ?? 4.8),
        activeJobCount: activeJobs,
        distanceWeight: policy.distanceWeight ?? 0.65,
        ratingWeight: policy.ratingWeight ?? 0.35,
      });

      const approx = jitterApproximateCoordinates(
        row.latitude,
        row.longitude,
        row.providerId,
        550,
      );

      seenProviders.add(row.providerId);
      candidates.push({
        providerId: row.providerId,
        userId: row.userId,
        businessName: row.businessName,
        ratingAverage: Number(row.ratingAverage ?? 4.8),
        ratingCount: Number(row.ratingCount ?? 0),
        isVerified: Boolean(row.isVerified),
        serviceId: row.serviceId,
        serviceName: row.serviceName,
        servicePrice: Number(row.servicePrice ?? 0),
        serviceDuration: Number(row.serviceDuration ?? 60),
        distanceKm,
        estimatedTravelMinutes: travelMins,
        estimatedWaitMinutes: waitMins,
        estimatedTotalArrivalMinutes: totalArrivalMins,
        activeJobCount: activeJobs,
        maxConcurrentJobs: maxJobs,
        availabilityStatus: activeJobs > 0 ? 'BUSY_QUEUEABLE' : row.onlineStatus,
        score,
        approximateLocation: {
          latitude: approx.latitude,
          longitude: approx.longitude,
          approxRadiusMeters: 600,
        },
      });
    }

    candidates.sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm);
    return policy.limit ? candidates.slice(0, policy.limit) : candidates;
  }

  private async fallbackQueryCandidates(
    params: { latitude: number; longitude: number; categoryId: string; serviceId?: string },
    bbox: { minLat: number; maxLat: number; minLng: number; maxLng: number },
    staleCutoff: Date,
    globalMaxQueue: number,
  ): Promise<RawGeoCandidateRow[]> {
    const locations = await this.prisma.providerLocation.findMany({
      where: {
        updatedAt: { gte: staleCutoff },
        latitude: { gte: bbox.minLat, lte: bbox.maxLat },
        longitude: { gte: bbox.minLng, lte: bbox.maxLng },
        provider: {
          isVerified: true,
          availability: {
            instantBookingEnabled: true,
            onlineStatus: { in: ['ONLINE', 'BUSY'] },
          },
          services: {
            some: {
              categoryId: params.categoryId,
              instantBookingEnabled: true,
              ...(params.serviceId ? { id: params.serviceId } : {}),
            },
          },
        },
      },
      include: {
        provider: {
          include: {
            availability: true,
            services: {
              where: {
                categoryId: params.categoryId,
                instantBookingEnabled: true,
                ...(params.serviceId ? { id: params.serviceId } : {}),
              },
              take: 1,
            },
          },
        },
      },
      take: 100,
    });

    const mapped: RawGeoCandidateRow[] = [];
    for (const loc of locations) {
      const pp: any = (loc as any).provider;
      const pa: any = pp?.availability;
      const svc: any = pp?.services?.[0];
      if (!pp || !pa || !svc) continue;
      if (Number(pa.activeJobCount || 0) >= Math.min(globalMaxQueue, Number(pa.maxConcurrentJobs || 3))) {
        continue;
      }
      mapped.push({
        providerId: pp.id,
        userId: pp.userId,
        businessName: pp.businessName,
        ratingAverage: pp.ratingAverage ?? 4.8,
        ratingCount: pp.ratingCount ?? 0,
        isVerified: pp.isVerified,
        serviceId: svc.id,
        serviceName: svc.name,
        servicePrice: svc.price,
        serviceDuration: svc.duration,
        latitude: loc.latitude,
        longitude: loc.longitude,
        locationUpdatedAt: loc.updatedAt,
        onlineStatus: pa.onlineStatus,
        available24x7: Boolean(pa.available24x7),
        serviceRadiusKm: pa.serviceRadiusKm ?? 10,
        maxConcurrentJobs: pa.maxConcurrentJobs ?? 3,
        activeJobCount: pa.activeJobCount ?? 0,
        weeklySchedule: pa.weeklySchedule,
        distanceKm: haversineDistanceKm(params.latitude, params.longitude, loc.latitude, loc.longitude),
      });
    }
    return mapped;
  }
}
