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
  taskCategories,
  taskPriorities,
  taskStatuses,
  taskWorkspaces,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
  type TaskWorkspace,
} from '../../../common/constants/life-data';
import { trim, trimToNull } from '../../../common/utils/transforms';

export class TaskDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Pay electricity bill' })
  title!: string;

  @ApiProperty({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty({ enum: taskStatuses })
  status!: string;

  @ApiProperty({ enum: taskPriorities })
  priority!: string;

  @ApiProperty({ type: String, nullable: true, example: '2027-01-31' })
  dueDate!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '18:30' })
  dueTime!: string | null;

  @ApiProperty({ enum: taskCategories, nullable: true })
  category!: string | null;

  @ApiProperty({ enum: taskWorkspaces, example: 'PERSONAL' })
  workspace!: string;

  @ApiProperty({ type: Date, nullable: true })
  completedAt!: Date | null;

  @ApiProperty()
  isDeleted!: boolean;

  @ApiProperty({ description: 'When the user last changed it (device time)' })
  modifiedAt!: Date;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ description: 'When the server last stored it' })
  updatedAt!: Date;
}

/** The fields a user edits. */
export class TaskFieldsDto {
  @ApiProperty({ maxLength: 200, example: 'Pay electricity bill' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 5000 })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @ApiPropertyOptional({ enum: taskStatuses, default: 'TODO' })
  @IsOptional()
  @IsIn(taskStatuses)
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: taskPriorities, default: 'MEDIUM' })
  @IsOptional()
  @IsIn(taskPriorities)
  priority?: TaskPriority;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-01-31' })
  @IsOptional()
  @IsDateOnly()
  dueDate?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '18:30' })
  @IsOptional()
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'dueTime must be a time written as HH:MM',
  })
  dueTime?: string | null;

  @ApiPropertyOptional({ enum: taskCategories, nullable: true })
  @IsOptional()
  @IsIn(taskCategories)
  category?: TaskCategory | null;

  @ApiPropertyOptional({
    enum: taskWorkspaces,
    default: 'PERSONAL',
    description: 'Which app mode the task belongs to',
  })
  @IsOptional()
  @IsIn(taskWorkspaces)
  workspace?: TaskWorkspace;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'Set automatically when status becomes DONE and cleared when it changes back',
  })
  @IsOptional()
  @IsDateString()
  completedAt?: string | null;
}

export class CreateTaskDto extends TaskFieldsDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Made by the device when the task is created offline; otherwise left out',
  })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdateTaskDto extends PartialType(TaskFieldsDto) {}

/** A task as the phone sends it during sync. */
export class SyncTaskDto extends TaskFieldsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsBoolean()
  isDeleted!: boolean;

  @ApiProperty({ description: 'When the user changed it on the device' })
  @IsDateString()
  modifiedAt!: string;
}

export class ListTasksQueryDto {
  @ApiPropertyOptional({ enum: taskStatuses })
  @IsOptional()
  @IsIn(taskStatuses)
  status?: TaskStatus;

  @ApiPropertyOptional({
    description: 'Tasks due on or before this date',
    example: '2027-01-31',
  })
  @IsOptional()
  @IsDateOnly()
  dueBefore?: string;
}
