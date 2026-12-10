import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import { PushConfigService } from './push.config';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  android?: {
    channelId?: string;
    sound?: string;
    priority?: 'high' | 'normal';
    vibrationPattern?: number[];
  };
  apns?: {
    sound?: string;
    interruptionLevel?: 'time-sensitive' | 'active';
  };
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private userDeviceTokens = new Map<string, Set<{ token: string; platform: string }>>();

  constructor(
    private prisma: PrismaService,
    private pushConfigService: PushConfigService,
  ) {}

  async registerDevice(userId: string, dto: RegisterDeviceDto) {
    if (!this.userDeviceTokens.has(userId)) {
      this.userDeviceTokens.set(userId, new Set());
    }

    const userTokens = this.userDeviceTokens.get(userId)!;
    userTokens.add({ token: dto.token, platform: dto.platform });

    if (typeof (this.prisma as any)?.devicePushToken?.upsert === 'function') {
      await this.prisma.devicePushToken.upsert({
        where: { token: dto.token },
        create: {
          userId,
          token: dto.token,
          platform: dto.platform,
          isActive: true,
        },
        update: {
          userId,
          platform: dto.platform,
          isActive: true,
          lastSeenAt: new Date(),
        },
      });
    }

    this.logger.log(`Registered FCM device token for user ${userId} on ${dto.platform}`);

    return {
      success: true,
      userId,
      registeredTokensCount: userTokens.size,
    };
  }

  async unregisterDevice(userId: string, token: string) {
    const userTokens = this.userDeviceTokens.get(userId);
    if (userTokens) {
      for (const item of userTokens) {
        if (item.token === token) {
          userTokens.delete(item);
          break;
        }
      }
    }

    if (typeof (this.prisma as any)?.devicePushToken?.updateMany === 'function') {
      await this.prisma.devicePushToken.updateMany({
        where: { userId, token },
        data: { isActive: false },
      });
    }

    return { success: true };
  }

  async getUserDeviceTokens(userId: string) {
    if (typeof (this.prisma as any)?.devicePushToken?.findMany === 'function') {
      const dbTokens = await this.prisma.devicePushToken.findMany({
        where: { userId, isActive: true },
        select: { token: true, platform: true },
      });
      if (dbTokens.length > 0) {
        return dbTokens;
      }
    }
    const tokens = this.userDeviceTokens.get(userId);
    return Array.from(tokens || []);
  }
}
