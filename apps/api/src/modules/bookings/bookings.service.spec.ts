import { Test, TestingModule } from '@nestjs/testing';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsGateway } from '../events/events.gateway';
import { PushDispatcherService } from '../push/push-dispatcher.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: PrismaService,
          useValue: {
            booking: {
              create: jest.fn().mockResolvedValue({ id: '1' }),
              findMany: jest.fn().mockResolvedValue([]),
            },
            customerProfile: {
              findUnique: jest
                .fn()
                .mockResolvedValue({ id: 'cust1', user: { id: 'user1' } }),
            },
            service: {
              findUnique: jest.fn().mockResolvedValue({ id: 'srv1', provider: { userId: 'prov1' } }),
            },
          },
        },
        {
          provide: NotificationsService,
          useValue: {
            create: jest.fn().mockResolvedValue({}),
          },
        },
        {
          provide: EventsGateway,
          useValue: {
            emitBookingCreated: jest.fn(),
            emitBookingAccepted: jest.fn(),
            emitBookingRejected: jest.fn(),
            emitBookingStarted: jest.fn(),
            emitBookingCompleted: jest.fn(),
            emitBookingUpdate: jest.fn(),
          },
        },
        {
          provide: PushDispatcherService,
          useValue: {
            sendBookingAcceptancePush: jest.fn().mockResolvedValue({}),
            sendBookingCompletionPush: jest.fn().mockResolvedValue({}),
            sendReviewReminderPush: jest.fn().mockResolvedValue({}),
          },
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw BadRequestException if no customer profile', async () => {
    jest.spyOn(prisma.customerProfile, 'findUnique').mockResolvedValue(null);
    await expect(
      service.create('user1', {
        serviceId: 'srv1',
        scheduledAt: '2026-10-10T10:00:00Z',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should throw NotFoundException if service not found', async () => {
    jest.spyOn(prisma.service, 'findUnique').mockResolvedValue(null);
    await expect(
      service.create('user1', {
        serviceId: 'srv1',
        scheduledAt: '2026-10-10T10:00:00Z',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should create booking with problem details, photo attachments, and location', async () => {
    (prisma.booking as any).findFirst = jest.fn().mockResolvedValue(null);
    await service.create('user1', {
      serviceId: 'srv1',
      scheduledAt: '2026-10-10T10:00:00Z',
      problemDescription: 'Bathroom tap leaking continuously since morning',
      photoUrls: ['https://cdn.ecivres.local/tap-leak.jpg'],
      serviceAddress: '42 MG Road, Bengaluru',
      landmark: 'Opposite Central Park',
      instructions: 'Call on intercom 302',
      latitude: 12.9716,
      longitude: 77.5946,
      paymentMethod: 'CASH',
    });
    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          problemDescription: 'Bathroom tap leaking continuously since morning',
          photoUrls: ['https://cdn.ecivres.local/tap-leak.jpg'],
          serviceAddress: '42 MG Road, Bengaluru',
          landmark: 'Opposite Central Park',
          instructions: 'Call on intercom 302',
          customerLat: 12.9716,
          customerLng: 77.5946,
          paymentMethod: 'CASH',
        }),
      }),
    );
  });

  it('should throw BadRequestException when time slot has booking conflict', async () => {
    (prisma.booking as any).findFirst = jest.fn().mockResolvedValue({ id: 'existing_b' });
    await expect(
      service.create('user1', {
        serviceId: 'srv1',
        scheduledAt: '2026-10-10T10:00:00Z',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should accept booking request', async () => {
    jest.spyOn(service, 'updateStatus').mockResolvedValue({ id: 'b1', status: 'CONFIRMED' } as any);
    const result = await service.acceptBooking('b1', 'prov_user');
    expect(result.status).toBe('CONFIRMED');
    expect(service.updateStatus).toHaveBeenCalledWith('b1', 'prov_user', { status: 'CONFIRMED' });
  });

  it('should reject invalid booking status transitions in updateStatus', async () => {
    (prisma as any).providerProfile = {
      findUnique: jest.fn().mockResolvedValue({ id: 'p1' }),
    };
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b1',
      status: 'PENDING',
      service: { providerId: 'p1' },
    });

    await expect(
      service.updateStatus('b1', 'user_p1', { status: 'COMPLETED' as any }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should allow valid booking status transitions in updateStatus', async () => {
    (prisma as any).providerProfile = {
      findUnique: jest.fn().mockResolvedValue({ id: 'p1' }),
    };
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b1',
      status: 'PENDING',
      service: { providerId: 'p1', name: 'Test' },
    });
    (prisma.booking as any).update = jest.fn().mockResolvedValue({
      id: 'b1',
      status: 'CONFIRMED',
      customerId: 'c1',
      service: { name: 'Test' },
    });

    const result = await service.updateStatus('b1', 'user_p1', { status: 'CONFIRMED' as any });
    expect(result.status).toBe('CONFIRMED');
  });

  it('should complete booking and update payment status', async () => {
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b1',
      status: 'CONFIRMED',
      customerId: 'c1',
      service: { provider: { userId: 'p1' }, name: 'Plumbing' },
      payment: { id: 'pay1', status: 'PENDING' },
    });
    (prisma.booking as any).update = jest.fn().mockResolvedValue({
      id: 'b1',
      status: 'COMPLETED',
      customerId: 'c1',
      service: { name: 'Plumbing' },
      payment: { id: 'pay1', status: 'COMPLETED' },
    });

    const result = await service.completeBooking('b1', 'p1', 'Job well done');
    expect(result.status).toBe('COMPLETED');
    expect(result.payment?.status).toBe('COMPLETED');
  });

  it('should verify 4-digit arrival PIN and move booking to IN_PROGRESS without leaking PIN', async () => {
    (prisma as any).providerProfile = {
      findUnique: jest.fn().mockResolvedValue({ id: 'p1', userId: 'prov_u1' }),
    };
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b_pin_1',
      status: 'CONFIRMED',
      servicePin: '4829',
      customerId: 'c1',
      service: { providerId: 'p1', name: 'Electrical' },
    });
    (prisma.booking as any).update = jest.fn().mockResolvedValue({
      id: 'b_pin_1',
      status: 'IN_PROGRESS',
      servicePin: '4829',
      pinVerifiedAt: new Date('2026-12-18T10:00:00Z'),
      customerId: 'c1',
      service: { providerId: 'p1', name: 'Electrical' },
    });

    const result = await service.verifyPin('b_pin_1', 'prov_u1', '4829');
    expect(result.status).toBe('IN_PROGRESS');
    expect(result.pinVerified).toBe(true);
    expect((result as any).servicePin).toBeUndefined();
  });

  it('should reject wrong arrival PIN', async () => {
    (prisma as any).providerProfile = {
      findUnique: jest.fn().mockResolvedValue({ id: 'p1', userId: 'prov_u1' }),
    };
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b_pin_1',
      status: 'CONFIRMED',
      servicePin: '4829',
      customerId: 'c1',
      service: { providerId: 'p1', name: 'Electrical' },
    });

    await expect(service.verifyPin('b_pin_1', 'prov_u1', '1111')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should compute real itemized tax invoice for authorized booking participant', async () => {
    (prisma.booking as any).findUnique = jest.fn().mockResolvedValue({
      id: 'b_inv_1234',
      customerId: 'cust_1',
      status: 'COMPLETED',
      paymentMethod: 'ONLINE',
      urgentFee: 25,
      cancellationFeeApplied: 0,
      serviceAddress: '42 MG Road',
      scheduledAt: new Date('2026-12-18T10:00:00Z'),
      createdAt: new Date('2026-12-18T09:00:00Z'),
      completedAt: new Date('2026-12-18T11:30:00Z'),
      service: {
        name: 'AC Servicing',
        price: 100,
        provider: { userId: 'prov_1', businessName: 'CoolAir Pros' },
        category: { name: 'HVAC' },
      },
      payment: { amount: 100, status: 'SUCCESS', transactionId: 'pi_test_123' },
      customer: { email: 'cust@example.com', customerProfile: { firstName: 'Rohan', lastName: 'K' } },
    });

    const inv = await service.getInvoice('b_inv_1234', 'cust_1', 'CUSTOMER');
    expect(inv.invoiceNumber).toBe('INV-B_INV_12');
    expect(inv.subtotal).toBe(100);
    expect(inv.urgentFee).toBe(25);
    expect(inv.taxAmount).toBe(10.63);
    expect(inv.totalAmount).toBe(135.63);
    expect(inv.paymentStatus).toBe('SUCCESS');
  });
});


