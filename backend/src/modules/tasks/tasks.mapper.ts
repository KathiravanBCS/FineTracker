import type { Task } from '../../generated/prisma/client';
import {
  formatDateOnlyOrNull,
  parseDateOnly,
} from '../../common/utils/date-only';
import type { TaskDto, TaskFieldsDto } from './dto/task.dto';

export function toTaskDto(task: Task): TaskDto {
  return {
    id: task.id,
    title: task.title,
    notes: task.notes,
    status: task.status,
    priority: task.priority,
    dueDate: formatDateOnlyOrNull(task.dueDate),
    dueTime: task.dueTime,
    category: task.category,
    workspace: task.workspace,
    completedAt: task.completedAt,
    isDeleted: task.isDeleted,
    modifiedAt: task.modifiedAt,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

/**
 * Turns edited fields into columns. Only fields that were sent are written. `completedAt` follows
 * the status unless the device sent its own value.
 */
export function toTaskData(
  fields: Partial<TaskFieldsDto>,
  now: Date,
): {
  title?: string;
  notes?: string | null;
  status?: string;
  priority?: string;
  dueDate?: Date | null;
  dueTime?: string | null;
  category?: string | null;
  workspace?: string;
  completedAt?: Date | null;
} {
  const data: ReturnType<typeof toTaskData> = {};

  if (fields.title !== undefined) data.title = fields.title;
  if (fields.notes !== undefined) data.notes = fields.notes;
  if (fields.priority !== undefined) data.priority = fields.priority;
  if (fields.dueTime !== undefined) data.dueTime = fields.dueTime;
  if (fields.category !== undefined) data.category = fields.category;
  if (fields.workspace !== undefined) data.workspace = fields.workspace;
  if (fields.dueDate !== undefined) {
    data.dueDate =
      fields.dueDate === null ? null : parseDateOnly(fields.dueDate);
  }

  if (fields.status !== undefined) {
    data.status = fields.status;

    if (fields.completedAt === undefined) {
      data.completedAt = fields.status === 'DONE' ? now : null;
    }
  }

  if (fields.completedAt !== undefined) {
    data.completedAt =
      fields.completedAt === null ? null : new Date(fields.completedAt);
  }

  return data;
}
