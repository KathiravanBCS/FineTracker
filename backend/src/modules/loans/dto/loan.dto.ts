import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  loanDirections,
  loanPaymentKinds,
  loanStatuses,
  loanTypes,
  type LoanDirection,
  type LoanPaymentKind,
  type LoanStatus,
  type LoanType,
} from '../../../common/constants/life-data';
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import { IsAmount } from '../../../common/utils/money';
import { trim, trimToNull } from '../../../common/utils/transforms';

/** Yearly interest in percent, 0 to 100 with at most 2 decimals ("8.5"). */
const ratePattern = /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)$/;

export class LoanDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: loanDirections })
  direction!: string;

  @ApiProperty({ example: 'Home loan' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: 'SBI' })
  lender!: string | null;

  @ApiProperty({ enum: loanTypes })
  loanType!: string;

  @ApiProperty({ example: '1500000.00' })
  principal!: string;

  @ApiProperty({ example: '8.50', description: 'Yearly interest in percent' })
  interestRate!: string;

  @ApiProperty({ example: 240 })
  tenureMonths!: number;

  @ApiProperty({ example: '12500.00' })
  emiAmount!: string;

  @ApiProperty({ example: 5, description: 'Day of the month the EMI is due' })
  emiDay!: number;

  @ApiProperty({ example: '2022-03-05' })
  startDate!: string;

  @ApiProperty({ enum: loanStatuses })
  status!: string;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class LoanFieldsDto {
  @ApiPropertyOptional({ enum: loanDirections, default: 'BORROWED' })
  @IsOptional()
  @IsIn(loanDirections)
  direction?: LoanDirection;

  @ApiProperty({ example: 'Home loan', maxLength: 120 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(120)
  lender?: string | null;

  @ApiPropertyOptional({ enum: loanTypes, default: 'PERSONAL' })
  @IsOptional()
  @IsIn(loanTypes)
  loanType?: LoanType;

  @ApiProperty({ example: '1500000.00' })
  @IsAmount()
  principal!: string;

  @ApiPropertyOptional({ example: '8.5', default: '0' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : value,
  )
  @IsString()
  @Matches(ratePattern, {
    message: 'interestRate must be a percentage from 0 to 100',
  })
  interestRate?: string;

  @ApiProperty({ example: 240, minimum: 1, maximum: 600 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(600)
  tenureMonths!: number;

  @ApiProperty({ example: '12500.00' })
  @IsAmount()
  emiAmount!: string;

  @ApiPropertyOptional({ example: 5, minimum: 1, maximum: 31, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(31)
  emiDay?: number;

  @ApiProperty({ example: '2022-03-05' })
  @IsDateOnly()
  startDate!: string;

  @ApiPropertyOptional({ enum: loanStatuses, default: 'ACTIVE' })
  @IsOptional()
  @IsIn(loanStatuses)
  status?: LoanStatus;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class CreateLoanDto extends LoanFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateLoanDto extends PartialType(LoanFieldsDto) {}

export class SyncLoanDto extends LoanFieldsDto {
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

export class LoanPaymentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  loanId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    description: 'The expense recorded for this payment, if any',
  })
  expenseId!: string | null;

  @ApiProperty({ enum: loanPaymentKinds })
  kind!: string;

  @ApiProperty({ example: '2027-01-05' })
  paidOn!: string;

  @ApiProperty({ example: '12500.00' })
  amount!: string;

  @ApiProperty({ type: String, nullable: true, example: '7392.00' })
  principalPart!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '5108.00' })
  interestPart!: string | null;

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

/** Payment fields other than the loan it belongs to. */
export class LoanPaymentFieldsDto {
  @ApiPropertyOptional({ enum: loanPaymentKinds, default: 'EMI' })
  @IsOptional()
  @IsIn(loanPaymentKinds)
  kind?: LoanPaymentKind;

  @ApiProperty({ example: '2027-01-05' })
  @IsDateOnly()
  paidOn!: string;

  @ApiProperty({ example: '12500.00' })
  @IsAmount()
  amount!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '7392.00' })
  @IsOptional()
  @IsAmount()
  principalPart?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '5108.00' })
  @IsOptional()
  @IsAmount()
  interestPart?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class CreateLoanPaymentDto extends LoanPaymentFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({
    default: true,
    description:
      'For a loan you BORROWED: also record the payment as an expense in the "EMI" category, so monthly totals include it',
  })
  @IsOptional()
  @IsBoolean()
  addExpense?: boolean;
}

export class SyncLoanPaymentDto extends LoanPaymentFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  loanId!: string;

  @ApiPropertyOptional({ type: String, nullable: true, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  expenseId?: string | null;

  @ApiProperty()
  @IsBoolean()
  isDeleted!: boolean;

  @ApiProperty()
  @IsDateString()
  modifiedAt!: string;
}

export class ListLoansQueryDto {
  @ApiPropertyOptional({ enum: loanDirections })
  @IsOptional()
  @IsIn(loanDirections)
  direction?: LoanDirection;

  @ApiPropertyOptional({ enum: loanStatuses })
  @IsOptional()
  @IsIn(loanStatuses)
  status?: LoanStatus;
}
