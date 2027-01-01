import type { Habit, HabitLog } from '../../generated/prisma/client';
import { formatDateOnly, parseDateOnly } from '../../common/utils/date-only';
import type {
  HabitDto,
  HabitFieldsDto,
  HabitLogDto,
  HabitLogFieldsDto,
} from './dto/habit.dto';

export function toHabitDto(habit: Habit): HabitDto {
  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    frequency: habit.frequency,
    targetPerPeriod: habit.targetPerPeriod,
    color: habit.color,
    isArchived: habit.isArchived,
    isDeleted: habit.isDeleted,
    modifiedAt: habit.modifiedAt,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  };
}

export function toHabitData(fields: Partial<HabitFieldsDto>) {
  return {
    ...(fields.name !== undefined ? { name: fields.name } : {}),
    ...(fields.description !== undefined
      ? { description: fields.description }
      : {}),
    ...(fields.frequency !== undefined ? { frequency: fields.frequency } : {}),
    ...(fields.targetPerPeriod !== undefined
      ? { targetPerPeriod: fields.targetPerPeriod }
      : {}),
    ...(fields.color !== undefined ? { color: fields.color } : {}),
    ...(fields.isArchived !== undefined
      ? { isArchived: fields.isArchived }
      : {}),
  };
}

export function toHabitLogDto(log: HabitLog): HabitLogDto {
  return {
    id: log.id,
    habitId: log.habitId,
    logDate: formatDateOnly(log.logDate),
    count: log.count,
    note: log.note,
    isDeleted: log.isDeleted,
    modifiedAt: log.modifiedAt,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
}

export function toHabitLogData(fields: HabitLogFieldsDto) {
  return {
    logDate: parseDateOnly(fields.logDate),
    count: fields.count ?? 1,
    note: fields.note ?? null,
  };
}
