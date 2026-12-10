import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateServiceDto {
  @ValidateIf((o) => !o.customCategoryName)
  @IsUUID()
  @IsNotEmpty()
  categoryId?: string;

  @ValidateIf((o) => !o.categoryId)
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(80)
  customCategoryName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  customCategoryDescription?: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(1)
  duration: number; // Duration in minutes
}
