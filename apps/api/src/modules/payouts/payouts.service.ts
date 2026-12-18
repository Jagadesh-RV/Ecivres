import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RequestPayoutDto } from './dto/request-payout.dto';

export interface PayoutRecord {
  id: string;
  providerId?: string;
  providerUserId: string;
  amount: number;
  bankAccountName: string;
  accountLast4: string;
  routingLast4?: string | null;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
  requestedAt: Date;
  processedAt?: Date | null;
}

@Injectable()
export class PayoutsService {
  constructor(private prisma: PrismaService) {}

  private payoutsStore: PayoutRecord[] = [];

  private async calculateRealEarnedNet(providerId: string): Promise<number> {
    if (!(this.prisma as any).payment?.findMany) {
      return 0;
    }
    const payments = await this.prisma.payment.findMany({
      where: {
        status: 'SUCCESS',
        booking: {
          status: 'COMPLETED',
          service: { providerId },
        },
      },
      select: { amount: true },
    });
    const grossCompleted = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return Number((grossCompleted * 0.9).toFixed(2));
  }

  private async listProviderPayouts(userId: string): Promise<PayoutRecord[]> {
    if ((this.prisma as any).providerPayoutRequest?.findMany) {
      const rows = await this.prisma.providerPayoutRequest.findMany({
        where: { providerUserId: userId },
        orderBy: { requestedAt: 'desc' },
      });
      return rows.map((r) => ({
        ...r,
        status: r.status as PayoutRecord['status'],
      }));
    }
    return this.payoutsStore.filter((p) => p.providerUserId === userId);
  }

  async getPayoutSummary(userId: string) {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });

    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    const [netEarned, userPayouts] = await Promise.all([
      this.calculateRealEarnedNet(provider.id),
      this.listProviderPayouts(userId),
    ]);

    const pendingAmount = userPayouts
      .filter((p) => p.status === 'PENDING')
      .reduce((sum, p) => sum + p.amount, 0);

    const paidOutAmount = userPayouts
      .filter((p) => p.status === 'APPROVED' || p.status === 'COMPLETED')
      .reduce((sum, p) => sum + p.amount, 0);

    const availableBalance = Math.max(0, netEarned - paidOutAmount - pendingAmount);

    return {
      grossCompletedNet: Number(netEarned.toFixed(2)),
      availableBalance: Number(availableBalance.toFixed(2)),
      pendingAmount: Number(pendingAmount.toFixed(2)),
      paidOutAmount: Number(paidOutAmount.toFixed(2)),
      history: userPayouts,
    };
  }

  async requestPayout(userId: string, dto: RequestPayoutDto): Promise<PayoutRecord> {
    const provider = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });
    if (!provider) {
      throw new NotFoundException('Provider profile not found');
    }

    const summary = await this.getPayoutSummary(userId);
    if (dto.amount > summary.availableBalance) {
      throw new BadRequestException(
        `Requested payout amount ($${dto.amount}) exceeds available balance ($${summary.availableBalance})`,
      );
    }

    const accountLast4 = dto.accountNumber.slice(-4) || '0000';
    const routingLast4 = dto.routingNumber.slice(-4) || null;

    if ((this.prisma as any).providerPayoutRequest?.create) {
      const created = await this.prisma.providerPayoutRequest.create({
        data: {
          providerId: provider.id,
          providerUserId: userId,
          amount: dto.amount,
          bankAccountName: dto.bankAccountName.trim(),
          accountLast4,
          routingLast4,
          status: 'PENDING',
        },
      });
      return { ...created, status: created.status as PayoutRecord['status'] };
    }

    const newPayout: PayoutRecord = {
      id: `payout-${Date.now()}`,
      providerId: provider.id,
      providerUserId: userId,
      amount: dto.amount,
      bankAccountName: dto.bankAccountName.trim(),
      accountLast4,
      routingLast4,
      status: 'PENDING',
      requestedAt: new Date(),
    };
    this.payoutsStore.push(newPayout);
    return newPayout;
  }

  async getPendingPayouts(): Promise<PayoutRecord[]> {
    if ((this.prisma as any).providerPayoutRequest?.findMany) {
      const rows = await this.prisma.providerPayoutRequest.findMany({
        where: { status: 'PENDING' },
        orderBy: { requestedAt: 'asc' },
      });
      return rows.map((r) => ({ ...r, status: r.status as PayoutRecord['status'] }));
    }
    return this.payoutsStore.filter((p) => p.status === 'PENDING');
  }

  async approvePayout(payoutId: string): Promise<PayoutRecord> {
    if ((this.prisma as any).providerPayoutRequest?.findUnique) {
      const existing = await this.prisma.providerPayoutRequest.findUnique({
        where: { id: payoutId },
      });
      if (!existing) {
        throw new NotFoundException(`Payout request '${payoutId}' not found`);
      }
      const updated = await this.prisma.providerPayoutRequest.update({
        where: { id: payoutId },
        data: { status: 'APPROVED', processedAt: new Date() },
      });
      return { ...updated, status: updated.status as PayoutRecord['status'] };
    }

    const payout = this.payoutsStore.find((p) => p.id === payoutId);
    if (!payout) {
      throw new NotFoundException(`Payout request '${payoutId}' not found`);
    }

    payout.status = 'APPROVED';
    payout.processedAt = new Date();
    return payout;
  }
}
