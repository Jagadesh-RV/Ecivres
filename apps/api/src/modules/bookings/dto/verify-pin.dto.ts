import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class VerifyPinDto {
  @ApiProperty({ example: '4829', description: '4-digit customer arrival verification PIN' })
  @IsString()
  @Matches(/^\d{4}$/, { message: 'PIN must be a 4-digit numeric code' })
  pin: string;
}
