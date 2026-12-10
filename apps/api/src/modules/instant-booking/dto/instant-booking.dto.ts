import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCustomerAddressDto {
  @IsString()
  @IsOptional()
  @MaxLength(40)
  label?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  addressLine: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  landmark?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  postalCode?: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;
}

export class DiscoverProvidersQueryDto {
  @IsUUID()
  @IsOptional()
  serviceId?: string;

  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(40)
  @IsOptional()
  radiusKm?: number;
}

export class CreateInstantBookingDto {
  @IsUUID()
  @IsNotEmpty()
  serviceId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  issueDescription: string;

  @IsOptional()
  requirements?: Record<string, any>;

  @IsArray()
  @IsOptional()
  photoUrls?: string[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  quantity?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  customerAddress: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  landmark?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  instructions?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsIn(['CASH', 'ONLINE'])
  @IsOptional()
  paymentMethod?: 'CASH' | 'ONLINE';

  @IsString()
  @IsOptional()
  @MaxLength(120)
  idempotencyKey?: string;
}

export class UpdateProviderAvailabilityDto {
  @IsIn(['ONLINE', 'OFFLINE', 'BUSY', 'PAUSED'])
  @IsOptional()
  onlineStatus?: 'ONLINE' | 'OFFLINE' | 'BUSY' | 'PAUSED';

  @IsBoolean()
  @IsOptional()
  instantBookingEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  available24x7?: boolean;

  @IsNumber()
  @Min(1)
  @Max(40)
  @IsOptional()
  serviceRadiusKm?: number;

  @IsInt()
  @Min(1)
  @Max(3)
  @IsOptional()
  maxConcurrentJobs?: number;

  @IsOptional()
  weeklySchedule?: any[];

  @IsOptional()
  breakWindows?: any[];

  @IsString()
  @IsOptional()
  pausedUntil?: string | null;

  @IsArray()
  @IsOptional()
  supportedCategoryIds?: string[];

  @IsBoolean()
  @IsOptional()
  autoDeclineEnabled?: boolean;

  @IsOptional()
  notificationPrefs?: Record<string, any>;
}

export class UpdateProviderLocationDto {
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @IsOptional()
  accuracyMeters?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(360)
  @IsOptional()
  heading?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(300)
  @IsOptional()
  speedKmh?: number;
}

export class DeclineOfferDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  reason?: string;
}

export class TransitionInstantBookingDto {
  @IsIn(['PROVIDER_EN_ROUTE', 'ARRIVED', 'SERVICE_IN_PROGRESS', 'COMPLETED'])
  status: 'PROVIDER_EN_ROUTE' | 'ARRIVED' | 'SERVICE_IN_PROGRESS' | 'COMPLETED';

  @IsString()
  @IsOptional()
  @MaxLength(300)
  notes?: string;
}

export class CancelInstantBookingDto {
  @IsString()
  @IsOptional()
  @MaxLength(250)
  reason?: string;

  @IsBoolean()
  @IsOptional()
  isExcused?: boolean;
}

export class SettleInstantBookingDto {
  @IsIn(['CASH', 'ONLINE'])
  paymentMethod: 'CASH' | 'ONLINE';

  @IsString()
  @IsOptional()
  transactionId?: string;
}

export class UpdateDispatchPolicyDto {
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @IsBoolean()
  @IsOptional()
  instantEnabled?: boolean;

  @IsIn(['CONTROLLED_SIMULTANEOUS', 'SEQUENTIAL'])
  @IsOptional()
  dispatchStrategy?: 'CONTROLLED_SIMULTANEOUS' | 'SEQUENTIAL';

  @IsArray()
  @IsOptional()
  radiusStepsKm?: number[];

  @IsInt()
  @Min(5)
  @Max(120)
  @IsOptional()
  offerTimeoutSeconds?: number;

  @IsInt()
  @Min(1)
  @Max(20)
  @IsOptional()
  maxOfferBatchSize?: number;

  @IsInt()
  @Min(60)
  @Max(1800)
  @IsOptional()
  matchDeadlineSeconds?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  urgentFeeAmount?: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  distanceWeight?: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @IsOptional()
  ratingWeight?: number;

  @IsInt()
  @Min(30)
  @Max(3600)
  @IsOptional()
  staleLocationMaxSeconds?: number;

  @IsInt()
  @Min(1)
  @Max(5)
  @IsOptional()
  maxConcurrentJobs?: number;

  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  cancelPenaltyThreshold?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  cancelPenaltyFee?: number;
}

export class RegisterPushTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  token: string;

  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform: 'ANDROID' | 'IOS' | 'WEB';
}

export class GeocodeQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  query: string;
}
