import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  attendanceStatuses,
  workLogSources,
  type AttendanceStatus,
  type WorkLogSource,
} from '../../../common/constants/life-data';
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import { trim, trimToNull } from '../../../common/utils/transforms';

/** Sync columns every pushed record carries. */
class SyncColumns {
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

export class AttendanceDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '2027-01-01' })
  workDate!: string;

  @ApiProperty({ enum: attendanceStatuses })
  status!: string;

  @ApiProperty({ type: Date, nullable: true })
  checkInAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  checkOutAt!: Date | null;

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

export class SyncAttendanceDto extends SyncColumns {
  @ApiProperty({ example: '2027-01-01' })
  @IsDateOnly()
  workDate!: string;

  @ApiPropertyOptional({ enum: attendanceStatuses, default: 'PRESENT' })
  @IsOptional()
  @IsIn(attendanceStatuses)
  status?: AttendanceStatus;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsDateString()
  checkInAt?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsDateString()
  checkOutAt?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class WorkLogDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: '2027-01-01' })
  logDate!: string;

  @ApiProperty({ example: 'Fixed the date filter bug in the reports page' })
  content!: string;

  @ApiProperty({ type: String, nullable: true, format: 'uuid' })
  taskId!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  minutes!: number | null;

  @ApiProperty({ enum: workLogSources })
  source!: string;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty()
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class SyncWorkLogDto extends SyncColumns {
  @ApiProperty({ example: '2027-01-01' })
  @IsDateOnly()
  logDate!: string;

  @ApiProperty({ maxLength: 1000 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  content!: string;

  @ApiPropertyOptional({ type: String, nullable: true, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  taskId?: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  minutes?: number | null;

  @ApiPropertyOptional({ enum: workLogSources, default: 'TYPED' })
  @IsOptional()
  @IsIn(workLogSources)
  source?: WorkLogSource;
}
