import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { InstantBookingService } from './instant-booking.service';
import { DispatchEngineService } from './dispatch-engine.service';
import { PushService } from '../push/push.service';
import { PushDispatcherService } from '../push/push-dispatcher.service';
import { GoogleMapsService } from '../google-maps/services/google-maps.service';
import {
  CancelInstantBookingDto,
  CreateCustomerAddressDto,
  CreateInstantBookingDto,
  DeclineOfferDto,
  DiscoverProvidersQueryDto,
  RegisterPushTokenDto,
  SettleInstantBookingDto,
  TransitionInstantBookingDto,
  UpdateDispatchPolicyDto,
  UpdateProviderAvailabilityDto,
  UpdateProviderLocationDto,
} from './dto/instant-booking.dto';

@ApiTags('instant-booking')
@Controller('instant-booking')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InstantBookingController {
  constructor(
    private readonly instantBookingService: InstantBookingService,
    private readonly dispatchEngine: DispatchEngineService,
    private readonly pushService: PushService,
    private readonly pushDispatcher: PushDispatcherService,
    private readonly mapsService: GoogleMapsService,
  ) {}

  // =========================================================================
  // CUSTOMER SAVED ADDRESSES & GEOLOCATION HELPERS
  // =========================================================================

  @Get('addresses')
  @ApiOperation({ summary: 'List saved customer service addresses' })
  getAddresses(@CurrentUser() user: any) {
    return this.instantBookingService.getCustomerAddresses(user.id || user.sub);
  }

  @Post('addresses')
  @ApiOperation({ summary: 'Save a customer service address with coordinates' })
  addAddress(@CurrentUser() user: any, @Body() dto: CreateCustomerAddressDto) {
    return this.instantBookingService.addCustomerAddress(user.id || user.sub, dto);
  }

  @Delete('addresses/:id')
  @ApiOperation({ summary: 'Delete a saved customer address' })
  deleteAddress(@CurrentUser() user: any, @Param('id') addressId: string) {
    return this.instantBookingService.deleteCustomerAddress(user.id || user.sub, addressId);
  }

  @Get('geocode')
  @ApiOperation({ summary: 'Geocode address text or autocomplete query' })
  geocode(@Query('query') query: string) {
    return this.mapsService.autocompletePlaces(query || '');
  }

  @Get('reverse-geocode')
  @ApiOperation({ summary: 'Reverse geocode latitude and longitude into readable address' })
  reverseGeocode(
    @Query('latitude') latitude: string,
    @Query('longitude') longitude: string,
  ) {
    return this.mapsService.reverseGeocode(Number(latitude), Number(longitude));
  }

  // =========================================================================
  // CUSTOMER DISCOVERY & INSTANT BOOKING WORKFLOW
  // =========================================================================

  @Get('discover')
  @ApiOperation({ summary: 'Discover nearby verified providers (privacy-safe approximate pins)' })
  discoverProviders(@CurrentUser() user: any, @Query() query: DiscoverProvidersQueryDto) {
    return this.instantBookingService.discoverProviders(user.id || user.sub, query);
  }

  @Post('requests')
  @ApiOperation({ summary: 'Create durable instant booking request and launch dispatch wave' })
  createInstantRequest(
    @CurrentUser() user: any,
    @Body() dto: CreateInstantBookingDto,
  ) {
    return this.instantBookingService.createInstantBooking(user.id || user.sub, dto);
  }

  @Get('requests')
  @ApiOperation({ summary: 'List current customer instant booking requests' })
  getMyInstantRequests(@CurrentUser() user: any) {
    return this.instantBookingService.getCustomerInstantRequests(user.id || user.sub);
  }

  @Post('requests/:id/retry')
  @ApiOperation({ summary: 'Retry matching for an expired or unmatched instant booking' })
  retryInstantRequest(@CurrentUser() user: any, @Param('id') requestId: string) {
    return this.instantBookingService.retryInstantBooking(requestId, user.id || user.sub);
  }

  @Post('requests/:id/cancel')
  @ApiOperation({ summary: 'Cancel an instant booking request (Customer or Assigned Provider)' })
  cancelInstantRequest(
    @CurrentUser() user: any,
    @Param('id') requestId: string,
    @Body() dto: CancelInstantBookingDto,
  ) {
    return this.instantBookingService.cancelInstantRequest(requestId, user.id || user.sub, dto);
  }

  @Post('requests/:id/settle')
  @ApiOperation({ summary: 'Settle instant booking after completion via Cash or Online' })
  settleInstantRequest(
    @CurrentUser() user: any,
    @Param('id') requestId: string,
    @Body() dto: SettleInstantBookingDto,
  ) {
    return this.instantBookingService.settleAfterService(requestId, user.id || user.sub, dto);
  }

  // =========================================================================
  // PROVIDER DISPATCH DASHBOARD, AVAILABILITY, LOCATION & OFFER RESPONSES
  // =========================================================================

  @Get('provider/dashboard')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Get provider availability, pending offers, active queue (max 3), and metrics' })
  getProviderDashboard(@CurrentUser() user: any) {
    return this.instantBookingService.getProviderInstantDashboard(user.id || user.sub);
  }

  @Patch('provider/availability')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Update provider online status, radius, hours, and instant booking settings' })
  updateProviderAvailability(
    @CurrentUser() user: any,
    @Body() dto: UpdateProviderAvailabilityDto,
  ) {
    return this.instantBookingService.updateProviderAvailability(user.id || user.sub, dto);
  }

  @Post('provider/location')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Update authenticated provider GPS location with anti-spoofing validation' })
  updateProviderLocation(
    @CurrentUser() user: any,
    @Body() dto: UpdateProviderLocationDto,
  ) {
    return this.instantBookingService.updateProviderLocation(user.id || user.sub, dto);
  }

  @Post('offers/:offerId/accept')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Atomically accept an incoming instant dispatch offer (first-accept-wins)' })
  acceptOffer(@CurrentUser() user: any, @Param('offerId') offerId: string) {
    return this.dispatchEngine.acceptOffer(offerId, user.id || user.sub);
  }

  @Post('offers/:offerId/decline')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Decline an incoming instant dispatch offer and trigger fallback dispatch' })
  declineOffer(
    @CurrentUser() user: any,
    @Param('offerId') offerId: string,
    @Body() dto: DeclineOfferDto,
  ) {
    return this.dispatchEngine.declineOffer(offerId, user.id || user.sub, dto?.reason);
  }

  @Patch('requests/:id/status')
  @UseGuards(RolesGuard)
  @Roles('PROVIDER')
  @ApiOperation({ summary: 'Advance instant booking lifecycle (EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED)' })
  transitionStatus(
    @CurrentUser() user: any,
    @Param('id') requestId: string,
    @Body() dto: TransitionInstantBookingDto,
  ) {
    return this.instantBookingService.transitionProviderBookingStatus(
      requestId,
      user.id || user.sub,
      dto,
    );
  }

  // =========================================================================
  // PUSH DEVICE REGISTRATION & DELIVERY TRACKING
  // =========================================================================

  @Post('push/register')
  @ApiOperation({ summary: 'Register persistent FCM/APNs/Web push token for incoming dispatch alerts' })
  registerPushToken(@CurrentUser() user: any, @Body() dto: RegisterPushTokenDto) {
    return this.pushService.registerDevice(user.id || user.sub, dto as any);
  }

  @Post('push/ack/:offerId')
  @ApiOperation({ summary: 'Track notification delivery or open acknowledgement' })
  acknowledgePush(
    @CurrentUser() user: any,
    @Param('offerId') offerId: string,
    @Body('status') status: 'DELIVERED' | 'OPENED' = 'DELIVERED',
  ) {
    return this.pushDispatcher.acknowledgeDeliveryStatus(
      offerId,
      user.id || user.sub,
      status,
    );
  }

  // =========================================================================
  // ADMIN DISPATCH POLICY & MONITORING
  // =========================================================================

  @Get('admin/overview')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Monitor active instant requests, failures, outbox queue, and online providers' })
  getAdminOverview() {
    return this.instantBookingService.getAdminDispatchOverview();
  }

  @Patch('admin/policies')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update global or category-level dispatch policies, radius ladder, and fees' })
  updatePolicy(@Body() dto: UpdateDispatchPolicyDto) {
    return this.instantBookingService.updateDispatchPolicy(dto);
  }

  // =========================================================================
  // PARAMETERIZED REQUEST LOOKUP (KEEP LAST TO PREVENT ROUTE SHADOWING!)
  // =========================================================================

  @Get('requests/:id')
  @ApiOperation({ summary: 'Get instant booking request details and conditional live tracking location' })
  getInstantRequest(@CurrentUser() user: any, @Param('id') requestId: string) {
    return this.instantBookingService.getInstantRequestDetails(
      requestId,
      user.id || user.sub,
      user.roles || [],
    );
  }
}
