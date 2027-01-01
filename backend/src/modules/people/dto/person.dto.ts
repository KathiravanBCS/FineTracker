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
import {
  paymentMethods,
  personEntryDirections,
  type PaymentMethod,
  type PersonEntryDirection,
} from '../../../common/constants/life-data';
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import { IsAmount } from '../../../common/utils/money';
import { trim, trimToNull } from '../../../common/utils/transforms';

export class PersonDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Meena' })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: '+919876543210' })
  phone!: string | null;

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

export class PersonWithBalanceDto extends PersonDto {
  @ApiProperty({
    example: '4500.00',
    description:
      'What you gave minus what you got back. Positive: they owe you. Negative: you owe them.',
  })
  balance!: string;
}

export class PersonFieldsDto {
  @ApiProperty({ example: 'Meena', maxLength: 120 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 20 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @Matches(/^\+?[0-9 ]{6,19}$/, {
    message: 'phone must contain only digits, spaces and an optional +',
  })
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class CreatePersonDto extends PersonFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdatePersonDto extends PartialType(PersonFieldsDto) {}

export class SyncPersonDto extends PersonFieldsDto {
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

export class PersonEntryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  personId!: string;

  @ApiProperty({
    enum: personEntryDirections,
    description: 'GAVE: you gave them money. GOT: you got money from them.',
  })
  direction!: string;

  @ApiProperty({ example: '5000.00' })
  amount!: string;

  @ApiProperty({ example: '2026-12-20' })
  entryDate!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2027-01-15',
    description: 'When it was promised back',
  })
  dueDate!: string | null;

  @ApiProperty({ enum: paymentMethods, nullable: true })
  paymentMethod!: string | null;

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

export class PersonEntryFieldsDto {
  @ApiProperty({ enum: personEntryDirections })
  @IsIn(personEntryDirections)
  direction!: PersonEntryDirection;

  @ApiProperty({ example: '5000.00' })
  @IsAmount()
  amount!: string;

  @ApiProperty({ example: '2026-12-20' })
  @IsDateOnly()
  entryDate!: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-01-15' })
  @IsOptional()
  @IsDateOnly()
  dueDate?: string | null;

  @ApiPropertyOptional({ enum: paymentMethods, nullable: true })
  @IsOptional()
  @IsIn(paymentMethods)
  paymentMethod?: PaymentMethod | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class CreatePersonEntryDto extends PersonEntryFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class SyncPersonEntryDto extends PersonEntryFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  personId!: string;

  @ApiProperty()
  @IsBoolean()
  isDeleted!: boolean;

  @ApiProperty()
  @IsDateString()
  modifiedAt!: string;
}
