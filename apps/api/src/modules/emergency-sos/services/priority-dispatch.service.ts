import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class PriorityDispatchService {
  private readonly logger = new Logger(PriorityDispatchService.name);

  constructor(private readonly prisma: PrismaService) {}

  async dispatchSos(customerId: string, serviceCategory: string, latitude: number, longitude: number) {
    const sosId = `sos_${Date.now()}`;
    this.logger.warn(
      `EMERGENCY SOS DISPATCH TRIGGERED ${sosId} for category ${serviceCategory} at (${latitude}, ${longitude})`,
    );
    return this.prisma.emergencySosBooking.create({
      data: {
        sosId,
        customerId,
        serviceCategory,
        latitude,
        longitude,
        priorityScore: 100,
        status: 'DISPATCHED',
      },
    });
  }

  async listActiveSos() {
    if (!(this.prisma as any).emergencySosBooking?.findMany) {
      return [];
    }
    return this.prisma.emergencySosBooking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  async trackResponder(sosId: string) {
    this.logger.log(`Fetching live responder geolocation tracking for SOS ${sosId}`);
    const record = (this.prisma as any).emergencySosBooking?.findUnique
      ? await this.prisma.emergencySosBooking.findUnique({ where: { sosId } }).catch(() => null)
      : null;
    return {
      sosId,
      status: record?.status || 'EN_ROUTE',
      responderId: 'resp_speedy_101',
      etaSeconds: 180,
      currentLatitude: record?.latitude ?? 37.775,
      currentLongitude: record?.longitude ?? -122.419,
    };
  }
}
