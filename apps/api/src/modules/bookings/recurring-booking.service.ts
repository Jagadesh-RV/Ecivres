import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateRecurringBookingDto } from './dto/create-recurring-booking.dto';

@Injectable()
export class RecurringBookingService {
  private readonly logger = new Logger(RecurringBookingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private buildOccurrenceDates(
    startIso: string,
    frequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY',
    occurrences: number,
  ): Date[] {
    const base = new Date(startIso);
    if (Number.isNaN(base.getTime())) {
      throw new BadRequestException('Invalid starting scheduledAt timestamp');
    }

    const dates: Date[] = [];
    for (let i = 0; i < occurrences; i += 1) {
      const next = new Date(base.getTime());
      if (frequency === 'WEEKLY') {
        next.setDate(next.getDate() + i * 7);
      } else if (frequency === 'BIWEEKLY') {
        next.setDate(next.getDate() + i * 14);
      } else {
        next.setMonth(next.getMonth() + i);
      }
      dates.push(next);
    }
    return dates;
  }

  async createRecurringSchedule(userId: string, dto: CreateRecurringBookingDto) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: true },
    });
    if (!customer) {
      throw new BadRequestException('User does not have a customer profile');
    }

    const service = await this.prisma.service.findUnique({
      where: { id: dto.serviceId },
      include: { provider: true },
    });
    if (!service) {
      throw new NotFoundException('Service not found');
    }

    const scheduledDates = this.buildOccurrenceDates(
      dto.scheduledAt,
      dto.frequency,
      dto.occurrences,
    );

    const existingConflict = await this.prisma.booking.findFirst({
      where: {
        serviceId: service.id,
        scheduledAt: { in: scheduledDates },
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
      },
    });
    if (existingConflict) {
      throw new BadRequestException(
        `Time slot conflict on ${new Date(existingConflict.scheduledAt).toLocaleString()}`,
      );
    }

    let resolvedAddress = dto.serviceAddress?.trim() || null;
    let resolvedLandmark = dto.landmark?.trim() || null;
    let resolvedLat =
      typeof dto.latitude === 'number' && Number.isFinite(dto.latitude) ? dto.latitude : null;
    let resolvedLng =
      typeof dto.longitude === 'number' && Number.isFinite(dto.longitude) ? dto.longitude : null;

    if (dto.addressId && (this.prisma as any).customerAddress?.findFirst) {
      const saved = await this.prisma.customerAddress.findFirst({
        where: { id: dto.addressId, userId },
      });
      if (saved) {
        if (!resolvedAddress) resolvedAddress = saved.addressLine;
        if (!resolvedLandmark && saved.landmark) resolvedLandmark = saved.landmark;
        if (resolvedLat === null && saved.latitude !== 0) resolvedLat = saved.latitude;
        if (resolvedLng === null && saved.longitude !== 0) resolvedLng = saved.longitude;
      }
    }

    const resolvedProblem =
      dto.problemDescription?.trim() || dto.notes?.trim() || null;
    const resolvedPhotos = Array.isArray(dto.photoUrls)
      ? dto.photoUrls.filter((p) => typeof p === 'string' && p.trim().length > 0).slice(0, 5)
      : [];

    const createdBookings = await this.prisma.$transaction(async (tx) => {
      const created = [];
      for (const date of scheduledDates) {
        const booking = await tx.booking.create({
          data: {
            customerId: customer.user.id,
            serviceId: service.id,
            scheduledAt: date,
            bookingType: 'SCHEDULED',
            paymentMethod: dto.paymentMethod || 'ONLINE',
            problemDescription: resolvedProblem,
            photoUrls: resolvedPhotos.length > 0 ? resolvedPhotos : undefined,
            serviceAddress: resolvedAddress,
            landmark: resolvedLandmark,
            instructions: dto.instructions?.trim() || null,
            customerLat: resolvedLat,
            customerLng: resolvedLng,
            servicePin: crypto.randomInt(1000, 10000).toString(),
            payment: {
              create: {
                amount: service.price,
                status: 'PENDING',
              },
            },
          },
          include: { payment: true },
        });
        created.push(booking);
      }
      return created;
    });

    try {
      const clientName = customer.firstName
        ? `${customer.firstName} ${customer.lastName || ''}`.trim()
        : 'A customer';
      await this.notificationsService.create(
        service.provider.userId,
        'New Recurring Booking Series',
        `${clientName} scheduled ${createdBookings.length} ${dto.frequency.toLowerCase()} sessions for "${service.name}" starting ${scheduledDates[0].toLocaleDateString()}.`,
      );
    } catch (err) {
      this.logger.warn(`Failed to notify provider for recurring series: ${err}`);
    }

    return {
      frequency: dto.frequency,
      occurrences: createdBookings.length,
      scheduledDates: scheduledDates.map((d) => d.toISOString()),
      bookings: createdBookings,
    };
  }
}
