import { Injectable } from '@nestjs/common';
import { parseDateOnly } from '../../common/utils/date-only';
import { clampModifiedAt } from '../../common/utils/modified-at';
import { PrismaService } from '../../prisma/prisma.service';
import { toExpenseData, toExpenseDto } from '../expenses/expenses.mapper';
import {
  toHabitData,
  toHabitDto,
  toHabitLogData,
  toHabitLogDto,
} from '../habits/habits.mapper';
import { toTaskData, toTaskDto } from '../tasks/tasks.mapper';
import type {
  SyncRejectedDto,
  SyncRequestDto,
  SyncResponseDto,
} from './dto/sync.dto';

/** Records newer than this, changed in a commit still in flight, are pulled again next time. */
const pullOverlapMs = 2000;

type Table = 'tasks' | 'habits' | 'habitLogs' | 'expenses';

interface Existing {
  id: string;
  userId: number;
  modifiedAt: Date;
}

/**
 * Two-way sync between a device's offline copy and the database.
 *
 * Push: each record the device sends is stored unless the server already has a NEWER change of it
 * (by `modifiedAt`, the time of the user's edit): the newer edit wins, whichever device made it.
 * Deletes are records with `isDeleted: true`, so they win or lose like any edit.
 *
 * Pull: every record whose server `updatedAt` is after `lastPulledAt` (minus a small overlap, so a
 * write committed during the previous pull is not missed; duplicates are harmless).
 */
@Injectable()
export class SyncService {
  constructor(private readonly prisma: PrismaService) {}

  async sync(userId: number, dto: SyncRequestDto): Promise<SyncResponseDto> {
    const rejected: SyncRejectedDto[] = [];
    const kept: Record<Table, string[]> = {
      tasks: [],
      habits: [],
      habitLogs: [],
      expenses: [],
    };
    const changes = dto.changes ?? {};

    // Habits before their check-ins, so a habit and its first check-in can arrive together.
    await this.pushTasks(userId, changes.tasks ?? [], rejected, kept);
    await this.pushHabits(userId, changes.habits ?? [], rejected, kept);
    await this.pushHabitLogs(userId, changes.habitLogs ?? [], rejected, kept);
    await this.pushExpenses(userId, changes.expenses ?? [], rejected, kept);

    const serverTime = new Date();
    const since = dto.lastPulledAt
      ? new Date(new Date(dto.lastPulledAt).getTime() - pullOverlapMs)
      : undefined;
    // Changed since the last pull, plus every pushed record the server kept its own (newer) copy
    // of, so the device replaces its older version. The first sync skips deleted records: the
    // device has nothing to remove yet.
    const where = (table: Table) =>
      since
        ? {
            userId,
            OR: [
              { updatedAt: { gt: since } },
              ...(kept[table].length ? [{ id: { in: kept[table] } }] : []),
            ],
          }
        : { userId, isDeleted: false };

    const [tasks, habits, habitLogs, expenses] = await Promise.all([
      this.prisma.task.findMany({ where: where('tasks') }),
      this.prisma.habit.findMany({ where: where('habits') }),
      this.prisma.habitLog.findMany({ where: where('habitLogs') }),
      this.prisma.expense.findMany({ where: where('expenses') }),
    ]);

    return {
      serverTime,
      changes: {
        tasks: tasks.map(toTaskDto),
        habits: habits.map(toHabitDto),
        habitLogs: habitLogs.map(toHabitLogDto),
        expenses: expenses.map(toExpenseDto),
      },
      rejected,
    };
  }

  /**
   * Decides what to do with one pushed record: 'create', 'update' or null (skip). Records of
   * another user are rejected without saying whose they are.
   */
  private decide(
    table: Table,
    userId: number,
    incoming: { id: string; modifiedAt: Date },
    existing: Existing | undefined,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ): 'create' | 'update' | null {
    if (!existing) {
      return 'create';
    }

    if (existing.userId !== userId) {
      rejected.push({
        table,
        id: incoming.id,
        reason: 'This id is already in use',
      });
      return null;
    }

    if (incoming.modifiedAt > existing.modifiedAt) {
      return 'update';
    }

    // The server's copy is as new or newer: keep it, and send it back in the pull.
    kept[table].push(incoming.id);
    return null;
  }

  private deletion(isDeleted: boolean, now: Date) {
    return { isDeleted, deletedAt: isDeleted ? now : null };
  }

  private async pushTasks(
    userId: number,
    records: NonNullable<NonNullable<SyncRequestDto['changes']>['tasks']>,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ) {
    if (records.length === 0) return;
    const existing = await this.prisma.task.findMany({
      where: { id: { in: records.map((r) => r.id) } },
      select: { id: true, userId: true, modifiedAt: true },
    });
    const byId = new Map(existing.map((row) => [row.id, row]));

    for (const record of records) {
      const now = new Date();
      const modifiedAt = clampModifiedAt(record.modifiedAt, now);
      const action = this.decide(
        'tasks',
        userId,
        { id: record.id, modifiedAt },
        byId.get(record.id),
        rejected,
        kept,
      );
      if (!action) continue;

      const data = {
        ...toTaskData(record, now),
        title: record.title,
        ...this.deletion(record.isDeleted, now),
        modifiedAt,
        updatedAt: now,
      };

      if (action === 'create') {
        await this.prisma.task.create({
          data: { ...data, id: record.id, userId },
        });
      } else {
        await this.prisma.task.update({ where: { id: record.id }, data });
      }
      byId.set(record.id, { id: record.id, userId, modifiedAt });
    }
  }

  private async pushHabits(
    userId: number,
    records: NonNullable<NonNullable<SyncRequestDto['changes']>['habits']>,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ) {
    if (records.length === 0) return;
    const existing = await this.prisma.habit.findMany({
      where: { id: { in: records.map((r) => r.id) } },
      select: { id: true, userId: true, modifiedAt: true },
    });
    const byId = new Map(existing.map((row) => [row.id, row]));

    for (const record of records) {
      const now = new Date();
      const modifiedAt = clampModifiedAt(record.modifiedAt, now);
      const action = this.decide(
        'habits',
        userId,
        { id: record.id, modifiedAt },
        byId.get(record.id),
        rejected,
        kept,
      );
      if (!action) continue;

      const data = {
        ...toHabitData(record),
        name: record.name,
        ...this.deletion(record.isDeleted, now),
        modifiedAt,
        updatedAt: now,
      };

      if (action === 'create') {
        await this.prisma.habit.create({
          data: { ...data, id: record.id, userId },
        });
      } else {
        await this.prisma.habit.update({ where: { id: record.id }, data });
      }
      byId.set(record.id, { id: record.id, userId, modifiedAt });
    }
  }

  private async pushHabitLogs(
    userId: number,
    records: NonNullable<NonNullable<SyncRequestDto['changes']>['habitLogs']>,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ) {
    if (records.length === 0) return;
    const [existing, habits] = await Promise.all([
      this.prisma.habitLog.findMany({
        where: { id: { in: records.map((r) => r.id) } },
        select: { id: true, userId: true, modifiedAt: true },
      }),
      // Deleted habits count: a check-in made offline before the habit was deleted still syncs.
      this.prisma.habit.findMany({
        where: {
          userId,
          id: { in: [...new Set(records.map((r) => r.habitId))] },
        },
        select: { id: true },
      }),
    ]);
    const byId = new Map(existing.map((row) => [row.id, row]));
    const ownHabits = new Set(habits.map((habit) => habit.id));

    for (const record of records) {
      if (!ownHabits.has(record.habitId)) {
        rejected.push({
          table: 'habitLogs',
          id: record.id,
          reason: 'The habit of this check-in does not exist',
        });
        continue;
      }

      const now = new Date();
      const modifiedAt = clampModifiedAt(record.modifiedAt, now);
      const action = this.decide(
        'habitLogs',
        userId,
        { id: record.id, modifiedAt },
        byId.get(record.id),
        rejected,
        kept,
      );
      if (!action) continue;

      const data = {
        ...toHabitLogData(record),
        habitId: record.habitId,
        ...this.deletion(record.isDeleted, now),
        modifiedAt,
        updatedAt: now,
      };

      if (action === 'create') {
        await this.prisma.habitLog.create({
          data: { ...data, id: record.id, userId },
        });
      } else {
        await this.prisma.habitLog.update({ where: { id: record.id }, data });
      }
      byId.set(record.id, { id: record.id, userId, modifiedAt });
    }
  }

  private async pushExpenses(
    userId: number,
    records: NonNullable<NonNullable<SyncRequestDto['changes']>['expenses']>,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ) {
    if (records.length === 0) return;
    const existing = await this.prisma.expense.findMany({
      where: { id: { in: records.map((r) => r.id) } },
      select: { id: true, userId: true, modifiedAt: true },
    });
    const byId = new Map(existing.map((row) => [row.id, row]));

    for (const record of records) {
      const now = new Date();
      const modifiedAt = clampModifiedAt(record.modifiedAt, now);
      const action = this.decide(
        'expenses',
        userId,
        { id: record.id, modifiedAt },
        byId.get(record.id),
        rejected,
        kept,
      );
      if (!action) continue;

      const data = {
        ...toExpenseData(record),
        amount: record.amount,
        category: record.category,
        spentOn: parseDateOnly(record.spentOn),
        ...this.deletion(record.isDeleted, now),
        modifiedAt,
        updatedAt: now,
      };

      if (action === 'create') {
        await this.prisma.expense.create({
          data: { ...data, id: record.id, userId },
        });
      } else {
        await this.prisma.expense.update({ where: { id: record.id }, data });
      }
      byId.set(record.id, { id: record.id, userId, modifiedAt });
    }
  }
}
