import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GoogleMapsModule } from '../google-maps/google-maps.module';
import { PaymentsModule } from '../payments/payments.module';
import { GeoMatchingService } from './geo-matching.service';
import { DispatchEngineService } from './dispatch-engine.service';
import { InstantBookingService } from './instant-booking.service';
import { InstantBookingController } from './instant-booking.controller';

@Module({
  imports: [PrismaModule, NotificationsModule, GoogleMapsModule, PaymentsModule],
  controllers: [InstantBookingController],
  providers: [GeoMatchingService, DispatchEngineService, InstantBookingService],
  exports: [GeoMatchingService, DispatchEngineService, InstantBookingService],
})
export class InstantBookingModule {}
