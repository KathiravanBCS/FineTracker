import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { ExpenseDto, SyncExpenseDto } from '../../expenses/dto/expense.dto';
import {
  HabitDto,
  HabitLogDto,
  SyncHabitDto,
  SyncHabitLogDto,
} from '../../habits/dto/habit.dto';
import { SyncTaskDto, TaskDto } from '../../tasks/dto/task.dto';

/** Most records of one kind a device may push in one request. Larger backlogs go in batches. */
export const maxPushPerTable = 500;

export class SyncChangesDto {
  @ApiPropertyOptional({ type: SyncTaskDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(maxPushPerTable)
  @ValidateNested({ each: true })
  @Type(() => SyncTaskDto)
  tasks?: SyncTaskDto[];

  @ApiPropertyOptional({ type: SyncHabitDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(maxPushPerTable)
  @ValidateNested({ each: true })
  @Type(() => SyncHabitDto)
  habits?: SyncHabitDto[];

  @ApiPropertyOptional({ type: SyncHabitLogDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(maxPushPerTable)
  @ValidateNested({ each: true })
  @Type(() => SyncHabitLogDto)
  habitLogs?: SyncHabitLogDto[];

  @ApiPropertyOptional({ type: SyncExpenseDto, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(maxPushPerTable)
  @ValidateNested({ each: true })
  @Type(() => SyncExpenseDto)
  expenses?: SyncExpenseDto[];
}

export class SyncRequestDto {
  @ApiPropertyOptional({
    description:
      'The serverTime of the previous sync. Leave out on the first sync to get everything.',
  })
  @IsOptional()
  @IsDateString()
  lastPulledAt?: string;

  @ApiPropertyOptional({
    type: SyncChangesDto,
    description:
      'Records created, changed or deleted on the device since the last sync',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SyncChangesDto)
  changes?: SyncChangesDto;
}

export class SyncPulledChangesDto {
  @ApiProperty({ type: TaskDto, isArray: true })
  tasks!: TaskDto[];

  @ApiProperty({ type: HabitDto, isArray: true })
  habits!: HabitDto[];

  @ApiProperty({ type: HabitLogDto, isArray: true })
  habitLogs!: HabitLogDto[];

  @ApiProperty({ type: ExpenseDto, isArray: true })
  expenses!: ExpenseDto[];
}

export class SyncRejectedDto {
  @ApiProperty({ enum: ['tasks', 'habits', 'habitLogs', 'expenses'] })
  table!: string;

  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'The habit of this check-in does not exist' })
  reason!: string;
}

export class SyncResponseDto {
  @ApiProperty({ description: 'Send this as lastPulledAt next time' })
  serverTime!: Date;

  @ApiProperty({
    type: SyncPulledChangesDto,
    description:
      'Records changed on the server (by any device) since lastPulledAt, deleted ones included (isDeleted). Store them, replacing local copies.',
  })
  changes!: SyncPulledChangesDto;

  @ApiProperty({
    type: SyncRejectedDto,
    isArray: true,
    description:
      'Pushed records that were not stored. Their newer server copy, if any, is in changes.',
  })
  rejected!: SyncRejectedDto[];
}
