import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';

export class SendMessageDto {
  @IsOptional()
  @IsString()
  bookingId?: string;

  @IsOptional()
  @IsString()
  recipientId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  content!: string;
}

export interface ChatMessageItem {
  id: string;
  bookingId?: string;
  senderId: string;
  recipientId: string;
  content: string;
  isRead: boolean;
  createdAt: Date | string;
}

@Injectable()
export class ChatService {
  private messagesStore: ChatMessageItem[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  async sendMessage(senderId: string, dto: SendMessageDto): Promise<ChatMessageItem> {
    const trimmed = dto.content?.trim();
    if (!trimmed) {
      throw new BadRequestException('Message content cannot be empty');
    }

    let resolvedRecipientId = dto.recipientId?.trim() || undefined;
    let actorRole = 'USER';

    // Validate booking membership and auto-resolve recipient when bookingId is passed
    if (dto.bookingId && (this.prisma as any).booking?.findUnique) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: dto.bookingId },
        include: { service: { include: { provider: true } } },
      });
      if (booking) {
        const providerUserId = booking.service?.provider?.userId;
        if (booking.customerId !== senderId && providerUserId !== senderId) {
          throw new ForbiddenException('You are not a participant in this booking');
        }
        actorRole = booking.customerId === senderId ? 'CUSTOMER' : 'PROVIDER';
        if (!resolvedRecipientId) {
          resolvedRecipientId =
            booking.customerId === senderId ? providerUserId : booking.customerId;
        }
      }
    }

    if (!resolvedRecipientId && !dto.bookingId) {
      throw new BadRequestException('recipientId or bookingId is required');
    }

    let message: ChatMessageItem = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bookingId: dto.bookingId,
      senderId,
      recipientId: resolvedRecipientId || '',
      content: trimmed,
      isRead: false,
      createdAt: new Date(),
    };

    if (dto.bookingId && (this.prisma as any).bookingEvent?.create) {
      try {
        const persisted = await this.prisma.bookingEvent.create({
          data: {
            bookingId: dto.bookingId,
            actorUserId: senderId,
            actorRole,
            eventType: 'CHAT_MESSAGE',
            metadata: {
              recipientId: resolvedRecipientId || null,
              content: trimmed,
            },
          },
        });
        message = {
          id: persisted.id,
          bookingId: dto.bookingId,
          senderId,
          recipientId: resolvedRecipientId || '',
          content: trimmed,
          isRead: false,
          createdAt: persisted.createdAt,
        };
      } catch {
        // Fallback cleanly to in-memory broadcast if DB insert unavailable
      }
    }

    this.messagesStore.push(message);
    this.eventsGateway.emitChatMessage(message);
    return message;
  }

  async getConversationHistory(
    userId: string,
    otherUserId?: string,
    limit = 50,
    bookingId?: string,
  ): Promise<ChatMessageItem[]> {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);

    if (bookingId && (this.prisma as any).bookingEvent?.findMany) {
      try {
        if ((this.prisma as any).booking?.findUnique) {
          const booking = await this.prisma.booking.findUnique({
            where: { id: bookingId },
            include: { service: { include: { provider: true } } },
          });
          if (
            booking &&
            booking.customerId !== userId &&
            booking.service?.provider?.userId !== userId
          ) {
            throw new ForbiddenException('You are not a participant in this booking');
          }
        }

        const events = await this.prisma.bookingEvent.findMany({
          where: { bookingId, eventType: 'CHAT_MESSAGE' },
          orderBy: { createdAt: 'asc' },
          take: safeLimit,
        });

        if (events.length > 0) {
          return events.map((ev) => {
            const meta = (ev.metadata as Record<string, any>) || {};
            return {
              id: ev.id,
              bookingId: ev.bookingId || bookingId,
              senderId: ev.actorUserId || '',
              recipientId: String(meta.recipientId || ''),
              content: String(meta.content || ''),
              isRead: false,
              createdAt: ev.createdAt,
            };
          });
        }
      } catch (err) {
        if (err instanceof ForbiddenException) {
          throw err;
        }
      }
    }

    if (bookingId) {
      return this.messagesStore
        .filter((m) => m.bookingId === bookingId)
        .slice(-safeLimit);
    }

    return this.messagesStore
      .filter(
        (m) =>
          (m.senderId === userId && m.recipientId === otherUserId) ||
          (m.senderId === otherUserId && m.recipientId === userId),
      )
      .slice(-safeLimit);
  }
}
