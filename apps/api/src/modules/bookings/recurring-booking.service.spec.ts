import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { RecurringBookingService } from './recurring-booking.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('RecurringBookingService', () => {
  let service: RecurringBookingService;
  let prisma: any;

  beforeEach(async () => {
    const txBookingCreate = jest.fn().mockImplementation(async ({ data }) => ({
      id: `bk_${Math.random().toString(36).slice(2, 8)}`,
      ...data,
      payment: { status: 'PENDING', amount: 85 },
    }));

    prisma = {
      customerProfile: {
        findUnique: jest.fn().mockResolvedValue({
          userId: 'cust_u1',
          firstName: 'Asha',
          lastName: 'Rao',
          user: { id: 'cust_u1' },
        }),
      },
      service: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'srv_1',
          name: 'Deep Home Cleaning',
          price: 85,
          provider: { userId: 'prov_u1' },
        }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      $transaction: jest.fn().mockImplementation(async (fn) =>
        fn({
          booking: { create: txBookingCreate },
        }),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecurringBookingService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: NotificationsService,
          useValue: { create: jest.fn().mockResolvedValue({}) },
        },
      ],
    }).compile();

    service = module.get<RecurringBookingService>(RecurringBookingService);
  });

  it('creates real sequential weekly booking records with verification PINs', async () => {
    const result = await service.createRecurringSchedule('cust_u1', {
      serviceId: 'srv_1',
      scheduledAt: '2026-12-20T10:00:00.000Z',
      frequency: 'WEEKLY',
      occurrences: 3,
      problemDescription: 'Weekly porcelain floor sanitization',
      serviceAddress: '42 MG Road',
    });

    expect(result.frequency).toBe('WEEKLY');
    expect(result.occurrences).toBe(3);
    expect(result.bookings).toHaveLength(3);
    expect(result.bookings[0].servicePin).toMatch(/^\d{4}$/);
    const d0 = new Date(result.scheduledDates[0]).getTime();
    const d1 = new Date(result.scheduledDates[1]).getTime();
    expect(Math.round((d1 - d0) / (1000 * 60 * 60 * 24))).toBe(7);
  });

  it('rejects series if any occurrence conflicts with an existing booking', async () => {
    prisma.booking.findFirst.mockResolvedValueOnce({
      id: 'bk_conflict',
      scheduledAt: '2026-12-27T10:00:00.000Z',
    });

    await expect(
      service.createRecurringSchedule('cust_u1', {
        serviceId: 'srv_1',
        scheduledAt: '2026-12-20T10:00:00.000Z',
        frequency: 'WEEKLY',
        occurrences: 3,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
