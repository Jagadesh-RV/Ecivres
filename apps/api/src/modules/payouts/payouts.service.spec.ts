import { Test, TestingModule } from '@nestjs/testing';
import { PayoutsService } from './payouts.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('PayoutsService', () => {
  let service: PayoutsService;
  let prismaService: any;
  let storedPayouts: any[];

  beforeEach(async () => {
    storedPayouts = [
      {
        id: 'payout-101',
        providerId: 'p-1',
        providerUserId: 'provider-1',
        amount: 45,
        bankAccountName: 'Test Bank',
        accountLast4: '7890',
        status: 'PENDING',
        requestedAt: new Date('2026-12-18T08:00:00Z'),
        processedAt: null,
      },
    ];

    prismaService = {
      providerProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: 'p-1', userId: 'provider-1' }),
      },
      payment: {
        findMany: jest.fn().mockResolvedValue([
          { amount: 400 },
          { amount: 200 },
        ]), // 600 gross -> 540 net (10% fee)
      },
      providerPayoutRequest: {
        findMany: jest.fn().mockImplementation(async ({ where }) =>
          storedPayouts.filter((r) => !where?.providerUserId || r.providerUserId === where.providerUserId),
        ),
        create: jest.fn().mockImplementation(async ({ data }) => {
          const rec = {
            id: `payout-${storedPayouts.length + 102}`,
            ...data,
            requestedAt: new Date(),
            processedAt: null,
          };
          storedPayouts.push(rec);
          return rec;
        }),
        findUnique: jest.fn().mockImplementation(async ({ where }) =>
          storedPayouts.find((r) => r.id === where.id) || null,
        ),
        update: jest.fn().mockImplementation(async ({ where, data }) => {
          const rec = storedPayouts.find((r) => r.id === where.id);
          Object.assign(rec, data);
          return rec;
        }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayoutsService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<PayoutsService>(PayoutsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should calculate real payout summary from completed payments minus pending/paid payouts', async () => {
    const summary = await service.getPayoutSummary('provider-1');
    expect(summary.grossCompletedNet).toBe(540);
    expect(summary.pendingAmount).toBe(45);
    expect(summary.availableBalance).toBe(495);
  });

  it('should persist payout request when balance is sufficient', async () => {
    const payout = await service.requestPayout('provider-1', {
      amount: 100,
      bankAccountName: 'Test Bank',
      accountNumber: '1234567890',
      routingNumber: '987654321',
    });

    expect(payout.id).toBeDefined();
    expect(payout.amount).toBe(100);
    expect(payout.status).toBe('PENDING');
  });

  it('should throw BadRequestException when requested payout exceeds real available balance', async () => {
    await expect(
      service.requestPayout('provider-1', {
        amount: 99999,
        bankAccountName: 'Test Bank',
        accountNumber: '1234567890',
        routingNumber: '987654321',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should approve payout request', async () => {
    const approved = await service.approvePayout('payout-101');
    expect(approved.status).toBe('APPROVED');
    expect(approved.processedAt).toBeDefined();
  });
});
