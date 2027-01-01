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
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import {
  habitFrequencies,
  type HabitFrequency,
} from '../../../common/constants/life-data';
import { trim, trimToNull } from '../../../common/utils/transforms';

export class HabitDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Morning walk' })
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: habitFrequencies })
  frequency!: string;

  @ApiProperty({ example: 1, description: 'Check-ins needed per day or week' })
  targetPerPeriod!: number;

  @ApiProperty({ type: String, nullable: true, example: '#22C55E' })
  color!: string | null;

  @ApiProperty()
  isArchived!: boolean;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class HabitFieldsDto {
  @ApiProperty({ maxLength: 120, example: 'Morning walk' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 2000 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional({ enum: habitFrequencies, default: 'DAILY' })
  @IsOptional()
  @IsIn(habitFrequencies)
  frequency?: HabitFrequency;

  @ApiPropertyOptional({ default: 1, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  targetPerPeriod?: number;

  @ApiPropertyOptional({ type: String, nullable: true, example: '#22C55E' })
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/, {
    message: 'color must be a hex colour such as #22C55E',
  })
  color?: string | null;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;
}

export class CreateHabitDto extends HabitFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateHabitDto extends PartialType(HabitFieldsDto) {}

export class SyncHabitDto extends HabitFieldsDto {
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

export class HabitLogDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  habitId!: string;

  @ApiProperty({ example: '2027-01-01' })
  logDate!: string;

  @ApiProperty({ example: 1 })
  count!: number;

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

export class HabitLogFieldsDto {
  @ApiProperty({ example: '2027-01-01' })
  @IsDateOnly()
  logDate!: string;

  @ApiPropertyOptional({ default: 1, minimum: 0, maximum: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  count?: number;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class CreateHabitLogDto extends HabitLogFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class SyncHabitLogDto extends HabitLogFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  habitId!: string;

  @ApiProperty()
  @IsBoolean()
  isDeleted!: boolean;

  @ApiProperty()
  @IsDateString()
  modifiedAt!: string;
}

export class ListHabitLogsQueryDto {
  @ApiPropertyOptional({ example: '2027-01-01' })
  @IsOptional()
  @IsDateOnly()
  from?: string;

  @ApiPropertyOptional({ example: '2027-01-31' })
  @IsOptional()
  @IsDateOnly()
  to?: string;
}

export class ListHabitsQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(
    ({ value }: { value: unknown }) => value === 'true' || value === true,
  )
  @IsBoolean()
  includeArchived?: boolean;
}
