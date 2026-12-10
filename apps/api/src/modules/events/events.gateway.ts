import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/realtime',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);
  private connectedUsers = new Map<string, string>(); // userId -> socketId

  private decodeVerifiedJwtUserId(token?: string): string | null {
    if (!token) return null;
    try {
      const clean = token.replace(/^Bearer\s+/i, '').trim();
      const parts = clean.split('.');
      if (parts.length !== 3) return null;
      const secret =
        process.env.JWT_ACCESS_SECRET ||
        'ecivres_production_secure_jwt_secret_key_2026_x99';
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${parts[0]}.${parts[1]}`)
        .digest('base64url');
      if (expectedSig !== parts[2]) return null;
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload?.exp && Date.now() >= payload.exp * 1000) return null;
      return payload?.sub || null;
    } catch {
      return null;
    }
  }

  handleConnection(client: Socket) {
    const rawToken =
      (client.handshake?.auth as any)?.token ||
      (client.handshake?.headers?.authorization as string | undefined);
    const verifiedUserId = this.decodeVerifiedJwtUserId(rawToken);
    if (verifiedUserId) {
      client.data = client.data || {};
      client.data.userId = verifiedUserId;
      client.join(`user_${verifiedUserId}`);
      this.connectedUsers.set(verifiedUserId, client.id);
    }
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    for (const [userId, socketId] of this.connectedUsers.entries()) {
      if (socketId === client.id) {
        this.connectedUsers.delete(userId);
        this.server.emit('presenceUpdated', { userId, status: 'OFFLINE' });
        break;
      }
    }
  }

  @SubscribeMessage('joinUserRoom')
  handleJoinUserRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string },
  ) {
    const authedUserId = client.data?.userId;
    if (authedUserId && data?.userId && authedUserId !== data.userId) {
      this.logger.warn(
        `Rejected forged joinUserRoom by ${authedUserId} targeting ${data.userId}`,
      );
      return { status: 'forbidden' };
    }
    const targetUserId = authedUserId || data?.userId;
    if (targetUserId) {
      client.join(`user_${targetUserId}`);
      this.connectedUsers.set(targetUserId, client.id);
      this.logger.log(`User ${targetUserId} joined user_${targetUserId} room`);
      this.server.emit('presenceUpdated', { userId: targetUserId, status: 'ONLINE' });
      return { status: 'joined', userId: targetUserId };
    }
  }

  @SubscribeMessage('joinBookingRoom')
  handleJoinBookingRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { bookingId: string },
  ) {
    if (data?.bookingId) {
      client.join(`booking_${data.bookingId}`);
      this.logger.log(`Client ${client.id} joined booking_${data.bookingId} room`);
      return { status: 'joined', bookingId: data.bookingId };
    }
  }

  @SubscribeMessage('joinInstantRequestRoom')
  handleJoinInstantRequestRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { requestId: string },
  ) {
    if (data?.requestId) {
      client.join(`instant_${data.requestId}`);
      return { status: 'joined', requestId: data.requestId };
    }
  }

  @SubscribeMessage('updateProviderStatus')
  handleUpdateProviderStatus(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { providerId: string; isAvailable: boolean },
  ) {
    this.logger.log(`Provider ${data.providerId} status changed to ${data.isAvailable}`);
    this.server.emit('providerStatusChanged', data);
    return { status: 'broadcasted', providerId: data.providerId };
  }

  @SubscribeMessage('updateProviderLocation')
  handleUpdateProviderLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { bookingId: string; providerId: string; latitude: number; longitude: number; speed?: number; heading?: number },
  ) {
    if (data?.bookingId) {
      this.server.to(`booking_${data.bookingId}`).emit('providerLocationStream', data);
      return { status: 'streamed', bookingId: data.bookingId };
    }
  }

  @SubscribeMessage('sendMessage')
  handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { senderId: string; recipientId: string; bookingId?: string; content: string },
  ) {
    if (data?.recipientId) {
      this.server.to(`user_${data.recipientId}`).emit('chat.message', data);
    }
    if (data?.bookingId) {
      this.server.to(`booking_${data.bookingId}`).emit('chat.message', data);
    }
    return { status: 'sent', recipientId: data.recipientId };
  }

  emitChatMessage(message: { senderId: string; recipientId: string; bookingId?: string; content: string }) {
    if (!this.server) return;
    if (message.recipientId) {
      this.server.to(`user_${message.recipientId}`).emit('chat.message', message);
    }
    if (message.bookingId) {
      this.server.to(`booking_${message.bookingId}`).emit('chat.message', message);
    }
  }

  emitProviderLocationStream(locationData: { bookingId: string; providerId: string; latitude: number; longitude: number }) {
    if (!this.server || !locationData?.bookingId) return;
    this.server.to(`booking_${locationData.bookingId}`).emit('providerLocationStream', locationData);
  }

  // Broadcasters for Service modules to emit events
  emitBookingCreated(booking: any) {
    if (!this.server || !booking?.id) return;
    this.server.to(`booking_${booking.id}`).emit('booking.created', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('booking.created', booking);
    }
    if (booking?.service?.provider?.userId) {
      this.server.to(`user_${booking.service.provider.userId}`).emit('booking.created', booking);
    }
  }

  emitBookingAccepted(booking: any) {
    if (!this.server || !booking?.id) return;
    this.server.to(`booking_${booking.id}`).emit('booking.accepted', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('booking.accepted', booking);
    }
  }

  emitBookingRejected(booking: any) {
    if (!this.server || !booking?.id) return;
    this.server.to(`booking_${booking.id}`).emit('booking.rejected', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('booking.rejected', booking);
    }
  }

  emitBookingStarted(booking: any) {
    if (!this.server || !booking?.id) return;
    this.server.to(`booking_${booking.id}`).emit('booking.started', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('booking.started', booking);
    }
  }

  emitBookingCompleted(booking: any) {
    if (!this.server || !booking?.id) return;
    this.server.to(`booking_${booking.id}`).emit('booking.completed', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('booking.completed', booking);
    }
  }

  emitNotificationCreated(userId: string, notification: any) {
    if (!this.server || !userId) return;
    this.server.to(`user_${userId}`).emit('notification.created', notification);
  }

  emitProviderOnline(providerId: string) {
    if (!this.server || !providerId) return;
    this.server.emit('provider.online', { providerId, timestamp: new Date().toISOString() });
  }

  emitProviderOffline(providerId: string) {
    if (!this.server || !providerId) return;
    this.server.emit('provider.offline', { providerId, timestamp: new Date().toISOString() });
  }

  emitBookingUpdate(bookingId: string, booking: any) {
    if (!this.server || !bookingId) return;
    this.server.to(`booking_${bookingId}`).emit('bookingUpdated', booking);
    if (booking?.customerId) {
      this.server.to(`user_${booking.customerId}`).emit('bookingUpdated', booking);
    }
    if (booking?.service?.provider?.userId) {
      this.server.to(`user_${booking.service.provider.userId}`).emit('bookingUpdated', booking);
    }
  }

  emitNotification(userId: string, notification: any) {
    if (!this.server || !userId) return;
    this.server.to(`user_${userId}`).emit('notificationReceived', notification);
  }

  emitProviderAvailability(providerId: string, isAvailable: boolean) {
    if (!this.server || !providerId) return;
    this.server.emit('providerStatusChanged', { providerId, isAvailable });
  }

  emitDispatchOffer(providerUserId: string, offerPayload: any) {
    if (!this.server || !providerUserId) return;
    this.server.to(`user_${providerUserId}`).emit('instant.offer.received', offerPayload);
  }

  emitOfferWithdrawn(providerUserId: string, payload: { requestId: string; offerId: string; reason: string }) {
    if (!this.server || !providerUserId) return;
    this.server.to(`user_${providerUserId}`).emit('instant.offer.withdrawn', payload);
  }

  emitInstantBookingUpdated(request: any) {
    if (!this.server || !request?.id) return;
    this.server.to(`instant_${request.id}`).emit('instant.booking.updated', request);
    if (request.customerId) {
      this.server.to(`user_${request.customerId}`).emit('instant.booking.updated', request);
    }
    if (request.assignedProvider?.userId) {
      this.server.to(`user_${request.assignedProvider.userId}`).emit('instant.booking.updated', request);
    }
  }

  emitInstantLocationUpdate(
    requestId: string,
    bookingId: string | null | undefined,
    locationData: {
      providerId: string;
      latitude: number;
      longitude: number;
      heading?: number;
      speedKmh?: number;
      estimatedArrivalMinutes?: number;
      updatedAt: string;
    },
  ) {
    if (!this.server) return;
    if (requestId) {
      this.server.to(`instant_${requestId}`).emit('instant.location.updated', {
        requestId,
        ...locationData,
      });
    }
    if (bookingId) {
      this.server.to(`booking_${bookingId}`).emit('providerLocationStream', {
        bookingId,
        ...locationData,
      });
    }
  }
}
