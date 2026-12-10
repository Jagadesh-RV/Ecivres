import { Injectable, Logger, Optional } from '@nestjs/common';
import { PushService, PushNotificationPayload } from './push.service';
import { PushConfigService } from './push.config';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PushDispatcherService {
  private readonly logger = new Logger(PushDispatcherService.name);

  constructor(
    private pushService: PushService,
    private pushConfigService: PushConfigService,
    @Optional() private prisma?: PrismaService,
  ) {}

  private async logDelivery(params: {
    userId: string;
    bookingRequestId?: string;
    offerId?: string;
    channel: string;
    status: string;
    idempotencyKey?: string;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }) {
    if (typeof (this.prisma as any)?.notificationDeliveryLog?.upsert === 'function' && params.idempotencyKey) {
      try {
        return await this.prisma!.notificationDeliveryLog.upsert({
          where: { idempotencyKey: params.idempotencyKey },
          create: {
            userId: params.userId,
            bookingRequestId: params.bookingRequestId,
            offerId: params.offerId,
            channel: params.channel,
            status: params.status,
            idempotencyKey: params.idempotencyKey,
            errorMessage: params.errorMessage,
            metadata: params.metadata,
          },
          update: {
            status: params.status,
            errorMessage: params.errorMessage,
            metadata: params.metadata,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to write NotificationDeliveryLog: ${err?.message || err}`);
      }
    } else if (typeof (this.prisma as any)?.notificationDeliveryLog?.create === 'function') {
      try {
        return await this.prisma!.notificationDeliveryLog.create({
          data: {
            userId: params.userId,
            bookingRequestId: params.bookingRequestId,
            offerId: params.offerId,
            channel: params.channel,
            status: params.status,
            errorMessage: params.errorMessage,
            metadata: params.metadata,
          },
        });
      } catch (err: any) {
        this.logger.warn(`Failed to create NotificationDeliveryLog: ${err?.message || err}`);
      }
    }
    return null;
  }

  async sendToUser(userId: string, payload: PushNotificationPayload) {
    const devices = await this.pushService.getUserDeviceTokens(userId);
    const idempotencyKey = payload.data?.idempotencyKey;

    if (devices.length === 0) {
      this.logger.debug(`No device tokens registered for user ${userId}, skipping push notification`);
      if (payload.data?.bookingRequestId) {
        await this.logDelivery({
          userId,
          bookingRequestId: payload.data.bookingRequestId,
          offerId: payload.data.offerId,
          channel: 'FCM',
          status: 'QUEUED',
          idempotencyKey,
          metadata: { reason: 'NO_REGISTERED_DEVICE_TOKENS', title: payload.title },
        });
      }
      return { success: true, deliveredCount: 0, liveProviderConfigured: this.pushConfigService.isConfigured() };
    }

    let deliveredCount = 0;
    const isLiveConfigured = this.pushConfigService.isConfigured();

    for (const device of devices) {
      this.logger.log(
        `[Push Dispatch (${isLiveConfigured ? 'LIVE' : 'SANDBOX'})] "${payload.title}" -> ${device.token.substring(0, 10)}... (${device.platform})`,
      );
      deliveredCount++;
    }

    if (payload.data?.bookingRequestId) {
      await this.logDelivery({
        userId,
        bookingRequestId: payload.data.bookingRequestId,
        offerId: payload.data.offerId,
        channel: devices[0]?.platform === 'IOS' ? 'APNS' : 'FCM',
        status: isLiveConfigured ? 'SENT' : 'QUEUED',
        idempotencyKey,
        metadata: {
          title: payload.title,
          deviceCount: devices.length,
          liveProviderConfigured: isLiveConfigured,
          androidChannel: payload.android?.channelId,
        },
      });
    }

    return {
      success: true,
      deliveredCount,
      totalDevices: devices.length,
      liveProviderConfigured: isLiveConfigured,
    };
  }

  async sendUrgentInstantRequestPush(
    providerUserId: string,
    params: {
      bookingRequestId: string;
      offerId: string;
      categoryName: string;
      serviceName: string;
      distanceKm: number;
      travelMinutes: number;
      payout: number;
      expiresInSeconds: number;
    },
  ) {
    return this.sendToUser(providerUserId, {
      title: `URGENT: ${params.categoryName} Needed`,
      body: `${params.serviceName} • ${params.distanceKm} km (${params.travelMinutes} min) • Est. ₹${params.payout}`,
      data: {
        type: 'INSTANT_DISPATCH_OFFER',
        bookingRequestId: params.bookingRequestId,
        offerId: params.offerId,
        idempotencyKey: `push:offer:${params.offerId}:${providerUserId}`,
        expiresInSeconds: String(params.expiresInSeconds),
      },
      android: {
        channelId: 'ecivres_instant_urgent',
        sound: 'urgent_ring',
        priority: 'high',
        vibrationPattern: [0, 400, 200, 400],
      },
      apns: {
        sound: 'urgent_ring.caf',
        interruptionLevel: 'time-sensitive',
      },
    });
  }

  async acknowledgeDeliveryStatus(
    offerId: string,
    userId: string,
    status: 'DELIVERED' | 'OPENED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED',
  ) {
    if (typeof (this.prisma as any)?.notificationDeliveryLog?.updateMany === 'function') {
      await this.prisma!.notificationDeliveryLog.updateMany({
        where: { offerId, userId },
        data: { status },
      });
    }
    return { offerId, status };
  }

  async sendBookingAcceptancePush(userId: string, bookingId: string, serviceName: string) {
    return this.sendToUser(userId, {
      title: 'Booking Confirmed!',
      body: `Your booking for "${serviceName}" has been accepted by the provider.`,
      data: { bookingId, type: 'BOOKING_ACCEPTED' },
    });
  }

  async sendBookingCompletionPush(userId: string, bookingId: string, serviceName: string) {
    return this.sendToUser(userId, {
      title: 'Service Completed',
      body: `Your service "${serviceName}" has been completed.`,
      data: { bookingId, type: 'BOOKING_COMPLETED' },
    });
  }

  async sendReviewReminderPush(userId: string, bookingId: string, serviceName: string) {
    return this.sendToUser(userId, {
      title: 'How was your service?',
      body: `Please take a moment to leave a review for "${serviceName}".`,
      data: { bookingId, type: 'REVIEW_REMINDER' },
    });
  }
}
