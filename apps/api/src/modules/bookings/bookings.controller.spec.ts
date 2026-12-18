import { Test, TestingModule } from '@nestjs/testing';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PrismaService } from '../../prisma/prisma.service';

describe('BookingsController', () => {
  let controller: BookingsController;
  let service: BookingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookingsController],
      providers: [
        {
          provide: BookingsService,
          useValue: {
            create: jest.fn().mockResolvedValue({ id: '1' }),
            findAllForCustomer: jest.fn().mockResolvedValue([]),
            findAllForProvider: jest.fn().mockResolvedValue([{ id: 'b-prov-1' }]),
            updateStatus: jest.fn().mockResolvedValue({ id: 'b-100', status: 'CONFIRMED' }),
            acceptBooking: jest.fn().mockResolvedValue({ id: 'b-100', status: 'CONFIRMED' }),
            rejectBooking: jest.fn().mockResolvedValue({ id: 'b-100', status: 'CANCELLED' }),
            completeBooking: jest.fn().mockResolvedValue({ id: 'b-100', status: 'COMPLETED' }),
            getInvoice: jest.fn().mockResolvedValue({
              invoiceNumber: 'INV-B-100',
              bookingId: 'b-100',
              totalAmount: 135.63,
            }),
          },
        },
        {
          provide: PrismaService,
          useValue: {},
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<BookingsController>(BookingsController);
    service = module.get<BookingsService>(BookingsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a booking', async () => {
    await controller.create(
      { id: 'user1' },
      { serviceId: '1', scheduledAt: '2026-10-10T10:00:00Z' },
    );
    expect(service.create).toHaveBeenCalled();
  });

  it('should list bookings', async () => {
    await controller.findAll({ id: 'user1' });
    expect(service.findAllForCustomer).toHaveBeenCalled();
  });

  it('should transition booking status via transition endpoint', async () => {
    (service.updateStatus as jest.Mock).mockResolvedValue({ id: 'b-100', status: 'IN_PROGRESS' });
    const result = await controller.transitionStatus({ id: 'p-1' }, 'b-100', { targetStatus: 'IN_PROGRESS' });
    expect(result.status).toBe('IN_PROGRESS');
    expect(service.updateStatus).toHaveBeenCalledWith('b-100', 'p-1', { status: 'IN_PROGRESS' });
  });

  it('should accept a booking', async () => {
    const result = await controller.acceptBooking({ id: 'p-1' }, 'b-100');
    expect(result.status).toBe('CONFIRMED');
    expect(service.acceptBooking).toHaveBeenCalledWith('b-100', 'p-1');
  });

  it('should reject a booking', async () => {
    const result = await controller.rejectBooking({ id: 'p-1' }, 'b-100', { reason: 'Busy' });
    expect(result.status).toBe('CANCELLED');
    expect(service.rejectBooking).toHaveBeenCalledWith('b-100', 'p-1', 'Busy');
  });

  it('should mark booking completed', async () => {
    const result = await controller.completeBooking({ id: 'p-1' }, 'b-100', { notes: 'Finished' });
    expect(result.status).toBe('COMPLETED');
    expect(service.completeBooking).toHaveBeenCalledWith('b-100', 'p-1', 'Finished');
  });

  it('should reschedule a booking', async () => {
    (service as any).rescheduleBooking = jest.fn().mockResolvedValue({ id: 'b-100', scheduledAt: '2026-12-01T10:00:00Z' });
    const result = await controller.reschedule({ id: 'user1' }, 'b-100', { scheduledAt: '2026-12-01T10:00:00Z' });
    expect(result.id).toEqual('b-100');
    expect(service.rescheduleBooking).toHaveBeenCalledWith('b-100', 'user1', '2026-12-01T10:00:00Z');
  });

  it('should return itemized invoice breakdown', async () => {
    const res = await controller.getInvoice('b-100');
    expect(res.bookingId).toBe('b-100');
    expect(res.totalAmount).toBeGreaterThan(0);
  });

  it('should return booking details on findOne endpoint', async () => {
    (service as any).findOne = jest.fn().mockResolvedValue({ id: 'b-100' });
    await controller.findOne({ id: 'user1' }, 'b-100');
    expect(service.findOne).toHaveBeenCalledWith('b-100', 'user1');
  });

  it('should list provider bookings on findAllForProvider endpoint', async () => {
    const res = await controller.findAllForProvider({ id: 'prov-user-1' });
    expect(res).toEqual([{ id: 'b-prov-1' }]);
    expect(service.findAllForProvider).toHaveBeenCalledWith('prov-user-1');
  });
});

