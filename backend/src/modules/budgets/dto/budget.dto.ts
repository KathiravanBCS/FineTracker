import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { IsAmount } from '../../../common/utils/money';
import { trim } from '../../../common/utils/transforms';

export class BudgetDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Food' })
  category!: string;

  @ApiProperty({ example: '6000.00' })
  monthlyLimit!: string;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class BudgetFieldsDto {
  @ApiProperty({ example: 'Food', maxLength: 50 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @ApiProperty({ example: '6000.00', description: 'Limit for every month' })
  @IsAmount()
  monthlyLimit!: string;
}

export class CreateBudgetDto extends BudgetFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateBudgetDto extends PartialType(BudgetFieldsDto) {}

export class SyncBudgetDto extends BudgetFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsBoolean()
  isDeleted!: boolean;

  @ApiProperty()
  @IsDateString()
  modifiedAt!: string;
}
