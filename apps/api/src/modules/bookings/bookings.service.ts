import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBookingDto } from './dto/booking.dto';
import { UpdateBookingStatusDto, BookingStatus } from './dto/update-booking.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsGateway } from '../events/events.gateway';
import { PushDispatcherService } from '../push/push-dispatcher.service';

@Injectable()
export class BookingsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private eventsGateway: EventsGateway,
    private pushDispatcherService: PushDispatcherService,
  ) {}

  private generateServicePin(): string {
    return crypto.randomInt(1000, 10000).toString();
  }

  async create(userId: string, createBookingDto: CreateBookingDto) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!customer) {
      throw new BadRequestException('User does not have a customer profile');
    }

    const service = await this.prisma.service.findUnique({
      where: { id: createBookingDto.serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    const scheduledDate = new Date(createBookingDto.scheduledAt);
    const existingConflict = await this.prisma.booking.findFirst({
      where: {
        serviceId: service.id,
        scheduledAt: scheduledDate,
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
      },
    });

    if (existingConflict) {
      throw new BadRequestException('The selected time slot is already booked for this service');
    }

    let resolvedAddress = createBookingDto.serviceAddress?.trim() || null;
    let resolvedLandmark = createBookingDto.landmark?.trim() || null;
    let resolvedLat =
      typeof createBookingDto.latitude === 'number' && Number.isFinite(createBookingDto.latitude)
        ? createBookingDto.latitude
        : null;
    let resolvedLng =
      typeof createBookingDto.longitude === 'number' && Number.isFinite(createBookingDto.longitude)
        ? createBookingDto.longitude
        : null;

    if (createBookingDto.addressId && (this.prisma as any).customerAddress?.findFirst) {
      const saved = await this.prisma.customerAddress.findFirst({
        where: { id: createBookingDto.addressId, userId },
      });
      if (saved) {
        if (!resolvedAddress) resolvedAddress = saved.addressLine;
        if (!resolvedLandmark && saved.landmark) resolvedLandmark = saved.landmark;
        if (resolvedLat === null && saved.latitude !== 0) resolvedLat = saved.latitude;
        if (resolvedLng === null && saved.longitude !== 0) resolvedLng = saved.longitude;
      }
    }

    const resolvedProblem =
      createBookingDto.problemDescription?.trim() || createBookingDto.notes?.trim() || null;
    const resolvedPhotos = Array.isArray(createBookingDto.photoUrls)
      ? createBookingDto.photoUrls.filter((p) => typeof p === 'string' && p.trim().length > 0).slice(0, 5)
      : [];

    const newBooking = await this.prisma.booking.create({
      data: {
        customerId: customer.user.id,
        serviceId: service.id,
        scheduledAt: new Date(createBookingDto.scheduledAt),
        bookingType: 'SCHEDULED',
        paymentMethod: createBookingDto.paymentMethod || 'ONLINE',
        problemDescription: resolvedProblem,
        photoUrls: resolvedPhotos.length > 0 ? resolvedPhotos : undefined,
        serviceAddress: resolvedAddress,
        landmark: resolvedLandmark,
        instructions: createBookingDto.instructions?.trim() || null,
        customerLat: resolvedLat,
        customerLng: resolvedLng,
        servicePin: this.generateServicePin(),
        payment: {
          create: {
            amount: service.price,
            status: 'PENDING',
          },
        },
      },
      include: {
        payment: true,
        service: {
          include: {
            provider: true,
          },
        },
      },
    });

    // Notify provider of a new booking request
    try {
      const providerUserId = service.provider.userId;
      const clientName = customer.firstName ? `${customer.firstName} ${customer.lastName || ''}` : 'A customer';
      const dateStr = newBooking.scheduledAt ? new Date(newBooking.scheduledAt).toLocaleString() : '';
      const locationNote = resolvedAddress ? ` at ${resolvedAddress}` : '';
      await this.notificationsService.create(
        providerUserId,
        'New Booking Request',
        `${clientName} has booked your service "${service.name}"${dateStr ? ' for ' + dateStr : ''}${locationNote}`,
      );
    } catch (err) {
      console.error('Failed to send booking notification', err);
    }

    try {
      this.eventsGateway.emitBookingCreated(newBooking);
      this.eventsGateway.emitBookingUpdate(newBooking.id, newBooking);
    } catch (err) {
      console.error('Failed to emit realtime booking update', err);
    }

    return newBooking;
  }

  async findOne(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        review: true,
        payment: true,
        customer: {
          include: {
            customerProfile: true,
          },
        },
        service: {
          include: {
            provider: true,
            category: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.customerId !== userId && booking.service.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to view this booking');
    }

    const isCustomer = booking.customerId === userId;
    let completionProof: { notes?: string; photoUrls: string[]; completedAt?: Date } | null = null;
    if ((this.prisma as any).bookingEvent?.findFirst) {
      try {
        const proofEvent = await this.prisma.bookingEvent.findFirst({
          where: { bookingId: booking.id, eventType: 'COMPLETION_PROOF' },
          orderBy: { createdAt: 'desc' },
        });
        if (proofEvent) {
          const meta = (proofEvent.metadata as Record<string, any>) || {};
          completionProof = {
            notes: meta.notes || undefined,
            photoUrls: Array.isArray(meta.completionPhotoUrls) ? meta.completionPhotoUrls : [],
            completedAt: proofEvent.createdAt,
          };
        }
      } catch {
        // Optional proof lookup failure must not block booking details
      }
    }

    return {
      ...booking,
      servicePin: isCustomer ? booking.servicePin : undefined,
      pinVerified: Boolean(booking.pinVerifiedAt),
      completionProof,
    };
  }

  async findAllForCustomer(userId: string) {
    return this.prisma.booking.findMany({
      where: { customerId: userId },
      include: {
        review: true,
        payment: true,
        service: {
          include: {
            provider: true,
            category: true,
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }
  async findAllForProvider(userId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new BadRequestException('User does not have a provider profile');
    }

    const bookings = await this.prisma.booking.findMany({
      where: {
        service: {
          providerId: provider.id,
        },
      },
      include: {
        payment: true,
        customer: {
          include: {
            customerProfile: true,
          }
        },
        service: {
          include: {
            category: true,
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return bookings.map(({ servicePin: _pin, ...rest }) => ({
      ...rest,
      pinVerified: Boolean(rest.pinVerifiedAt),
    }));
  }

  async updateStatus(bookingId: string, userId: string, updateDto: UpdateBookingStatusDto) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new BadRequestException('User does not have a provider profile');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.service.providerId !== provider.id) {
      throw new BadRequestException('You do not have permission to update this booking');
    }

    const validTransitions: Record<string, string[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
    };

    const currentStatus = booking.status as string;
    const targetStatus = updateDto.status as string;

    if (currentStatus !== targetStatus) {
      const allowed = validTransitions[currentStatus] || [];
      if (!allowed.includes(targetStatus)) {
        throw new BadRequestException(`Invalid booking status transition from ${currentStatus} to ${targetStatus}`);
      }
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: updateDto.status },
      include: {
        payment: true,
        customer: {
          include: {
            customerProfile: true,
          }
        },
        service: true,
      },
    });

    // Notify customer of status change
    try {
      await this.notificationsService.create(
        updatedBooking.customerId,
        'Booking Status Updated',
        `Your booking for "${updatedBooking.service.name}" has been updated to ${updatedBooking.status}`,
      );
    } catch (err) {
      console.error('Failed to send status update notification', err);
    }

    try {
      if (updatedBooking.status === 'CONFIRMED') {
        this.eventsGateway.emitBookingAccepted(updatedBooking);
        this.pushDispatcherService
          .sendBookingAcceptancePush(updatedBooking.customerId, updatedBooking.id, updatedBooking.service.name)
          .catch((err) => console.error('Push error:', err));
      } else if (updatedBooking.status === 'CANCELLED') {
        this.eventsGateway.emitBookingRejected(updatedBooking);
      } else if (updatedBooking.status === 'IN_PROGRESS') {
        this.eventsGateway.emitBookingStarted(updatedBooking);
      } else if (updatedBooking.status === 'COMPLETED') {
        this.eventsGateway.emitBookingCompleted(updatedBooking);
        this.pushDispatcherService
          .sendBookingCompletionPush(updatedBooking.customerId, updatedBooking.id, updatedBooking.service.name)
          .catch((err) => console.error('Push error:', err));
        this.pushDispatcherService
          .sendReviewReminderPush(updatedBooking.customerId, updatedBooking.id, updatedBooking.service.name)
          .catch((err) => console.error('Push error:', err));
      }
      this.eventsGateway.emitBookingUpdate(updatedBooking.id, updatedBooking);
    } catch (err) {
      console.error('Failed to emit realtime booking update', err);
    }

    return updatedBooking;
  }

  async acceptBooking(bookingId: string, userId: string) {
    return this.updateStatus(bookingId, userId, { status: 'CONFIRMED' as any });
  }

  async verifyPin(bookingId: string, userId: string, pin: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new BadRequestException('User does not have a provider profile');
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.service.providerId !== provider.id) {
      throw new ForbiddenException('You do not have permission to verify PIN for this booking');
    }

    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException(
        `Cannot verify arrival PIN when booking status is ${booking.status}`,
      );
    }

    if (!booking.servicePin || booking.servicePin !== pin.trim()) {
      throw new BadRequestException('Invalid 4-digit customer verification PIN');
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'IN_PROGRESS',
        pinVerifiedAt: new Date(),
      },
      include: {
        payment: true,
        customer: {
          include: {
            customerProfile: true,
          },
        },
        service: true,
      },
    });

    try {
      await this.notificationsService.create(
        updated.customerId,
        'Service Started',
        `Arrival verified for "${updated.service.name}". Your specialist has begun work.`,
      );
    } catch (err) {
      console.error('Failed to send PIN verification notification', err);
    }

    try {
      this.eventsGateway.emitBookingStarted(updated);
      this.eventsGateway.emitBookingUpdate(updated.id, updated);
    } catch (err) {
      console.error('Failed to emit realtime booking start event', err);
    }

    const { servicePin: _pin, ...sanitized } = updated;
    return { ...sanitized, pinVerified: true };
  }

  async rejectBooking(bookingId: string, userId: string, reason?: string) {
    const updated = await this.updateStatus(bookingId, userId, { status: 'CANCELLED' as any });
    if (reason) {
      try {
        await this.notificationsService.create(
          updated.customerId,
          'Booking Declined',
          `Your booking for "${updated.service.name}" was declined by provider: ${reason}`,
        );
      } catch (err) {
        console.error('Failed to send rejection notification', err);
      }
    }
    return updated;
  }

  async cancelBooking(bookingId: string, userId: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customer: true, service: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.customerId !== userId) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
      throw new BadRequestException(`Cannot cancel a booking that is already ${booking.status.toLowerCase()}`);
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
      include: { service: { include: { provider: true } } },
    });

    try {
      await this.notificationsService.create(
        updated.service.provider.userId,
        'Booking Cancelled',
        `A booking for "${updated.service.name}" was cancelled${reason ? ': ' + reason : '.'}`,
      );
    } catch (err) {
      console.error('Failed to send cancellation notification', err);
    }

    return updated;
  }

  async rescheduleBooking(bookingId: string, userId: string, newScheduledAt: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: { include: { provider: true } } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.customerId !== userId && booking.service.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to reschedule this booking');
    }

    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
      throw new BadRequestException(`Cannot reschedule a booking that is already ${booking.status.toLowerCase()}`);
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        scheduledAt: new Date(newScheduledAt),
        status: 'CONFIRMED',
      },
      include: {
        service: { include: { provider: true } },
        payment: true,
      },
    });

    try {
      const recipientId = booking.customerId === userId ? updated.service.provider.userId : updated.customerId;
      await this.notificationsService.create(
        recipientId,
        'Booking Rescheduled',
        `Booking for "${updated.service.name}" was rescheduled to ${new Date(newScheduledAt).toLocaleString()}`,
      );
    } catch (err) {
      console.error('Failed to send reschedule notification', err);
    }

    return updated;
  }

  async completeBooking(
    bookingId: string,
    userId: string,
    notes?: string,
    completionPhotoUrls?: string[],
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        service: { include: { provider: true } },
        payment: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.customerId !== userId && booking.service.provider.userId !== userId) {
      throw new ForbiddenException('You do not have permission to mark this booking as completed');
    }

    if (booking.status === 'COMPLETED') {
      return booking;
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Cannot complete a cancelled booking');
    }

    const sanitizedPhotos = Array.isArray(completionPhotoUrls)
      ? completionPhotoUrls.filter((u) => typeof u === 'string' && u.trim().length > 0).slice(0, 4)
      : [];

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        payment: booking.payment
          ? {
              update: {
                status: 'SUCCESS',
              },
            }
          : undefined,
      },
      include: {
        service: { include: { provider: true } },
        payment: true,
      },
    });

    if (
      (sanitizedPhotos.length > 0 || notes?.trim()) &&
      (this.prisma as any).bookingEvent?.create
    ) {
      try {
        await this.prisma.bookingEvent.create({
          data: {
            bookingId,
            actorUserId: userId,
            actorRole: booking.customerId === userId ? 'CUSTOMER' : 'PROVIDER',
            eventType: 'COMPLETION_PROOF',
            fromStatus: booking.status,
            toStatus: 'COMPLETED',
            metadata: {
              notes: notes?.trim() || null,
              completionPhotoUrls: sanitizedPhotos,
            },
          },
        });
      } catch (err) {
        console.error('Failed to persist completion proof event', err);
      }
    }

    try {
      await this.notificationsService.create(
        updated.customerId,
        'Service Completed',
        `Your service "${updated.service?.name || 'Service'}" has been marked as completed.${notes ? ' Note: ' + notes : ''}`,
      );
    } catch (err) {
      console.error('Failed to send completion notification', err);
    }

    return updated;
  }

  async getInvoice(bookingId: string, userId?: string, role?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        payment: true,
        customer: {
          include: {
            customerProfile: true,
          },
        },
        service: {
          include: {
            provider: true,
            category: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const privilegedRoles = ['ADMIN', 'SUPER_ADMIN', 'OPERATIONS', 'SUPPORT'];
    if (
      userId &&
      booking.customerId !== userId &&
      booking.service?.provider?.userId !== userId &&
      !privilegedRoles.includes(String(role || '').toUpperCase())
    ) {
      throw new ForbiddenException('You do not have permission to access this invoice');
    }

    const subtotal = Number((booking.service?.price || 0).toFixed(2));
    const urgentFee = Number((booking.urgentFee || 0).toFixed(2));
    const cancellationFeeApplied = Number((booking.cancellationFeeApplied || 0).toFixed(2));
    const taxRate = Number(process.env.MARKETPLACE_TAX_RATE || 0.085);
    const taxableAmount = subtotal + urgentFee + cancellationFeeApplied;
    const taxAmount = Number((taxableAmount * taxRate).toFixed(2));
    const billedAmount = booking.payment?.amount ?? subtotal;
    const discountAmount = Math.max(0, Number((subtotal - billedAmount).toFixed(2)));
    const platformFee = Number((subtotal * 0.1).toFixed(2));
    const totalAmount = Number(
      (subtotal + urgentFee + cancellationFeeApplied + taxAmount - discountAmount).toFixed(2),
    );

    const customerName = booking.customer?.customerProfile
      ? `${booking.customer.customerProfile.firstName || ''} ${booking.customer.customerProfile.lastName || ''}`.trim()
      : booking.customer?.email || 'Customer';

    return {
      invoiceNumber: `INV-${booking.id.slice(0, 8).toUpperCase()}`,
      bookingId: booking.id,
      bookingStatus: booking.status,
      serviceName: booking.service?.name || 'Service',
      categoryName: booking.service?.category?.name || null,
      providerName: booking.service?.provider?.businessName || 'Verified Provider',
      customerName,
      serviceAddress: booking.serviceAddress || null,
      scheduledAt: booking.scheduledAt,
      paymentMethod: booking.paymentMethod || 'ONLINE',
      paymentStatus: booking.payment?.status || 'PENDING',
      transactionId: booking.payment?.transactionId || null,
      subtotal,
      urgentFee,
      cancellationFeeApplied,
      taxRatePercent: Number((taxRate * 100).toFixed(2)),
      taxAmount,
      discountAmount,
      platformFee,
      totalAmount,
      currency: process.env.MARKETPLACE_CURRENCY || 'USD',
      issuedAt: booking.completedAt || booking.createdAt || new Date(),
    };
  }
}

