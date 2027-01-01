import type { Attendance, WorkLog } from '../../generated/prisma/client';
import { formatDateOnly, parseDateOnly } from '../../common/utils/date-only';
import type {
  AttendanceDto,
  SyncAttendanceDto,
  SyncWorkLogDto,
  WorkLogDto,
} from './dto/office.dto';

export function toAttendanceDto(row: Attendance): AttendanceDto {
  return {
    id: row.id,
    workDate: formatDateOnly(row.workDate),
    status: row.status,
    checkInAt: row.checkInAt,
    checkOutAt: row.checkOutAt,
    note: row.note,
    isDeleted: row.isDeleted,
    modifiedAt: row.modifiedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const timeOrNull = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);

export function toAttendanceData(fields: SyncAttendanceDto) {
  const data: Record<string, unknown> = {
    workDate: parseDateOnly(fields.workDate),
  };
  if (fields.status !== undefined) data.status = fields.status;
  if (fields.checkInAt !== undefined)
    data.checkInAt = timeOrNull(fields.checkInAt);
  if (fields.checkOutAt !== undefined)
    data.checkOutAt = timeOrNull(fields.checkOutAt);
  if (fields.note !== undefined) data.note = fields.note;
  return data;
}

export function toWorkLogDto(row: WorkLog): WorkLogDto {
  return {
    id: row.id,
    logDate: formatDateOnly(row.logDate),
    content: row.content,
    taskId: row.taskId,
    minutes: row.minutes,
    source: row.source,
    isDeleted: row.isDeleted,
    modifiedAt: row.modifiedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toWorkLogData(fields: SyncWorkLogDto) {
  const data: Record<string, unknown> = {
    logDate: parseDateOnly(fields.logDate),
    content: fields.content,
  };
  if (fields.taskId !== undefined) data.taskId = fields.taskId;
  if (fields.minutes !== undefined) data.minutes = fields.minutes;
  if (fields.source !== undefined) data.source = fields.source;
  return data;
}
