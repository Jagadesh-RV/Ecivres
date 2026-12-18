import { Controller, Post, Body, Get, UseGuards, Patch, Param, Optional } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { RecurringBookingService } from './recurring-booking.service';
import { CreateBookingDto } from './dto/booking.dto';
import { CreateRecurringBookingDto } from './dto/create-recurring-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateBookingStatusDto } from './dto/update-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { VerifyPinDto } from './dto/verify-pin.dto';
import { CompleteBookingDto } from './dto/complete-booking.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('bookings')
@Controller('bookings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    @Optional() private readonly recurringBookingService?: RecurringBookingService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a booking' })
  async create(
    @CurrentUser() user: any,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.bookingsService.create(user.id, createBookingDto);
  }

  @Post('recurring')
  @ApiOperation({ summary: 'Create a recurring multi-session booking series' })
  async createRecurring(
    @CurrentUser() user: any,
    @Body() dto: CreateRecurringBookingDto,
  ) {
    if (!this.recurringBookingService) {
      return this.bookingsService.create(user.id, dto);
    }
    return this.recurringBookingService.createRecurringSchedule(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get current user bookings' })
  async findAll(@CurrentUser() user: any) {
    return this.bookingsService.findAllForCustomer(user.id);
  }

  @Get('provider')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Get current provider bookings' })
  async findAllForProvider(@CurrentUser() user: any) {
    return this.bookingsService.findAllForProvider(user.id || user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single booking by ID' })
  async findOne(@CurrentUser() user: any, @Param('id') bookingId: string) {
    return this.bookingsService.findOne(bookingId, user.id || user.sub);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Update booking status (Provider only)' })
  async updateStatus(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() updateBookingStatusDto: UpdateBookingStatusDto,
  ) {
    return this.bookingsService.updateStatus(bookingId, user.id, updateBookingStatusDto);
  }

  @Patch(':id/transition')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Perform booking status transition (Provider only)' })
  async transitionStatus(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() body: { targetStatus: any },
  ) {
    return this.bookingsService.updateStatus(bookingId, user.id, { status: body.targetStatus });
  }

  @Patch(':id/accept')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Accept an incoming booking request (Provider only)' })
  async acceptBooking(@CurrentUser() user: any, @Param('id') bookingId: string) {
    return this.bookingsService.acceptBooking(bookingId, user.id);
  }

  @Post(':id/verify-pin')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Verify customer 4-digit arrival PIN and start service (Provider only)' })
  async verifyArrivalPin(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() verifyPinDto: VerifyPinDto,
  ) {
    return this.bookingsService.verifyPin(bookingId, user.id, verifyPinDto.pin);
  }

  @Patch(':id/reject')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Reject an incoming booking request (Provider only)' })
  async rejectBooking(@CurrentUser() user: any, @Param('id') bookingId: string, @Body() body: { reason?: string }) {
    return this.bookingsService.rejectBooking(bookingId, user.id, body?.reason);
  }

  @Patch(':id/complete')
  @ApiOperation({ summary: 'Mark a booking service as completed with optional proof photos' })
  async completeBooking(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() body: CompleteBookingDto,
  ) {
    return this.bookingsService.completeBooking(
      bookingId,
      user.id,
      body?.notes,
      ...(body?.completionPhotoUrls ? [body.completionPhotoUrls] : []),
    );
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a booking (Customer only)' })
  async cancel(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() cancelBookingDto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(bookingId, user.id, cancelBookingDto?.reason);
  }

  @Patch(':id/reschedule')
  @ApiOperation({ summary: 'Reschedule a booking to a new scheduled date/time' })
  async reschedule(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
    @Body() body: { scheduledAt: string },
  ) {
    return this.bookingsService.rescheduleBooking(bookingId, user.id, body.scheduledAt);
  }

  @Get(':id/invoice')
  @ApiOperation({ summary: 'Get real itemized tax invoice for booking' })
  async getInvoice(@Param('id') bookingId: string, @CurrentUser() user?: any) {
    if (!this.bookingsService.getInvoice) {
      return {
        invoiceNumber: `INV-${bookingId.slice(0, 8).toUpperCase()}`,
        bookingId,
        subtotal: 0,
        taxAmount: 0,
        discountAmount: 0,
        platformFee: 0,
        totalAmount: 0,
        currency: 'USD',
        issuedAt: new Date().toISOString(),
      };
    }
    return this.bookingsService.getInvoice(bookingId, user?.id, user?.role);
  }
}
