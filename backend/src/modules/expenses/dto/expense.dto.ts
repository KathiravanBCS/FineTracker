import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import {
  paymentMethods,
  transactionKinds,
  type PaymentMethod,
  type TransactionKind,
} from '../../../common/constants/life-data';
import { trim, trimToNull } from '../../../common/utils/transforms';

/** Money is sent and returned as a decimal string ("249.50") so no cents are lost to floats. */
const amountPattern = /^\d{1,10}(\.\d{1,2})?$/;

export class ExpenseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: transactionKinds, description: 'Money out or in' })
  kind!: string;

  @ApiProperty({ example: '249.50' })
  amount!: string;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: 'Food' })
  category!: string;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ enum: paymentMethods, nullable: true })
  paymentMethod!: string | null;

  @ApiProperty({ example: '2027-01-01' })
  spentOn!: string;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class ExpenseFieldsDto {
  @ApiPropertyOptional({ enum: transactionKinds, default: 'EXPENSE' })
  @IsOptional()
  @IsIn(transactionKinds)
  kind?: TransactionKind;

  @ApiProperty({ example: '249.50', description: 'Up to 2 decimals' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : value,
  )
  @IsString()
  @Matches(amountPattern, {
    message: 'amount must be a positive number with at most 2 decimals',
  })
  amount!: string;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z]{3}$/, {
    message: 'currency must be a 3-letter code such as INR',
  })
  currency?: string;

  @ApiProperty({ example: 'Food', maxLength: 50 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @ApiPropertyOptional({ enum: paymentMethods, nullable: true })
  @IsOptional()
  @IsIn(paymentMethods)
  paymentMethod?: PaymentMethod | null;

  @ApiProperty({ example: '2027-01-01' })
  @IsDateOnly()
  spentOn!: string;
}

export class CreateExpenseDto extends ExpenseFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateExpenseDto extends PartialType(ExpenseFieldsDto) {}

export class SyncExpenseDto extends ExpenseFieldsDto {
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

export class ListExpensesQueryDto {
  @ApiPropertyOptional({ enum: transactionKinds })
  @IsOptional()
  @IsIn(transactionKinds)
  kind?: TransactionKind;

  @ApiPropertyOptional({ example: '2027-01-01' })
  @IsOptional()
  @IsDateOnly()
  from?: string;

  @ApiPropertyOptional({ example: '2027-01-31' })
  @IsOptional()
  @IsDateOnly()
  to?: string;

  @ApiPropertyOptional({ example: 'Food' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  category?: string;
}

export class ExpenseCategoryTotalDto {
  @ApiProperty({ example: 'Food' })
  category!: string;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: '1250.00' })
  total!: string;

  @ApiProperty({ example: 7 })
  count!: number;
}

export class ExpenseSummaryDto {
  @ApiProperty({ type: String, nullable: true, example: '2027-01-01' })
  from!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2027-01-31' })
  to!: string | null;

  @ApiProperty({
    type: ExpenseCategoryTotalDto,
    isArray: true,
    description: 'Totals per category and currency, largest first',
  })
  byCategory!: ExpenseCategoryTotalDto[];
}
