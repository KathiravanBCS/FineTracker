import { todayKey } from './dates';
import { getPrefs } from './prefs';
import { create, getRecords, remove, update } from './store';
import type { Attendance, Task, WorkLog } from './types';

/** Tasks of the current app mode. Tasks made before office mode existed are personal. */
export function inMode(task: Task, mode: 'PERSONAL' | 'OFFICE'): boolean {
  return (task.workspace ?? 'PERSONAL') === mode;
}

/** The attendance record of a day (the newest, if a second one slipped in from another device). */
export function dayRecord(records: Attendance[], day: string): Attendance | undefined {
  return records
    .filter((r) => r.workDate === day)
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))[0];
}

/** Time from a "HH:MM" said by voice, on today's date; now when not given. */
function atTime(time?: string | null): string {
  const date = new Date();
  if (time && /^\d{2}:\d{2}$/.test(time)) {
    const [h, m] = time.split(':').map(Number);
    date.setHours(h, m, 0, 0);
  }
  return date.toISOString();
}

export function checkIn(time?: string | null): void {
  const day = todayKey();
  const existing = dayRecord(getRecords('attendance'), day);
  const at = atTime(time);
  if (!existing) {
    create('attendance', { workDate: day, status: 'PRESENT', checkInAt: at, checkOutAt: null, note: null });
  } else if (existing.checkOutAt) {
    // Back after checking out: the day reopens and keeps its first check-in.
    update('attendance', existing.id, { checkOutAt: null, status: existing.status === 'LEAVE' || existing.status === 'HOLIDAY' ? 'PRESENT' : existing.status });
  } else if (!existing.checkInAt) {
    update('attendance', existing.id, { checkInAt: at, status: 'PRESENT' });
  }
}

export function checkOut(time?: string | null): void {
  const day = todayKey();
  const existing = dayRecord(getRecords('attendance'), day);
  let at = atTime(time);
  if (!existing) {
    // Forgot to check in: record the check-out, and the check-in as the usual start time.
    const [h, m] = getPrefs().officeStart.split(':').map(Number);
    const start = new Date();
    start.setHours(h, m, 0, 0);
    if (start.toISOString() > at) start.setTime(new Date(at).getTime());
    create('attendance', { workDate: day, status: 'PRESENT', checkInAt: start.toISOString(), checkOutAt: at, note: null });
    return;
  }
  if (existing.checkInAt && at < existing.checkInAt) at = existing.checkInAt;
  update('attendance', existing.id, { checkOutAt: at });
}

export function markDay(day: string, status: Attendance['status']): void {
  const existing = dayRecord(getRecords('attendance'), day);
  const times = status === 'LEAVE' || status === 'HOLIDAY' ? { checkInAt: null, checkOutAt: null } : {};
  if (existing) update('attendance', existing.id, { status, ...times });
  else create('attendance', { workDate: day, status, checkInAt: null, checkOutAt: null, note: null });
}

/** Minutes at work on a day (until now while still checked in). */
export function minutesWorked(record: Attendance | undefined, now = new Date()): number {
  if (!record?.checkInAt) return 0;
  const end = record.checkOutAt ? new Date(record.checkOutAt) : now;
  return Math.max(0, Math.round((end.getTime() - new Date(record.checkInAt).getTime()) / 60000));
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export function formatClock(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function addWorkLog(content: string, source: WorkLog['source'], day = todayKey(), taskId: string | null = null): void {
  const text = content.trim();
  if (!text) return;
  create('workLogs', { logDate: day, content: text.slice(0, 1000), taskId, minutes: null, source });
}

/**
 * Ticks a task done or open. Finishing an office task also writes it in today's work log;
 * opening it again takes that line back out.
 */
export function setTaskDone(task: Task, done: boolean): void {
  update('tasks', task.id, { status: done ? 'DONE' : 'TODO', completedAt: done ? new Date().toISOString() : null });
  if ((task.workspace ?? 'PERSONAL') !== 'OFFICE') return;

  const linked = getRecords('workLogs').filter((l) => l.taskId === task.id && l.source === 'TASK');
  if (done && !linked.some((l) => l.logDate === todayKey())) addWorkLog(task.title, 'TASK', todayKey(), task.id);
  if (!done) linked.filter((l) => l.logDate === todayKey()).forEach((l) => remove('workLogs', l.id));
}

/** A day's log as plain text, to paste in a timesheet or message. */
export function workLogText(day: string, logs: WorkLog[], record?: Attendance): string {
  const lines = logs.map((l) => `- ${l.content}`);
  const head = new Date(`${day}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const hours = record?.checkInAt
    ? `\nAt work ${formatClock(record.checkInAt)} to ${record.checkOutAt ? formatClock(record.checkOutAt) : 'now'} (${formatDuration(minutesWorked(record))})`
    : '';
  return `Work log: ${head}${hours}\n\n${lines.join('\n') || '- Nothing logged'}`;
}
