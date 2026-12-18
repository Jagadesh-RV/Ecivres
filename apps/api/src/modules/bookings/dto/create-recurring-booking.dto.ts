import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { CreateBookingDto } from './booking.dto';

export class CreateRecurringBookingDto extends CreateBookingDto {
  @ApiProperty({ enum: ['WEEKLY', 'BIWEEKLY', 'MONTHLY'], example: 'WEEKLY' })
  @IsIn(['WEEKLY', 'BIWEEKLY', 'MONTHLY'])
  frequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

  @ApiProperty({ example: 4, minimum: 2, maximum: 12 })
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(12)
  occurrences: number;
}
