import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UploadMediaDto {
  @ApiProperty({ example: 'issue-photo.jpg' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  filename: string;

  @ApiProperty({ enum: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] })
  @IsIn(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
  contentType: string;

  @ApiProperty({ enum: ['profile', 'service', 'verification', 'attachment'] })
  @IsIn(['profile', 'service', 'verification', 'attachment'])
  category: 'profile' | 'service' | 'verification' | 'attachment';

  @ApiProperty({ description: 'Base64 or data URL encoded image payload' })
  @IsString()
  @IsNotEmpty()
  dataUrl: string;
}
