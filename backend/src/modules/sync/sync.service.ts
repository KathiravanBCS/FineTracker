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
import { toBudgetData, toBudgetDto } from '../budgets/budgets.mapper';
import {
  toLoanData,
  toLoanDto,
  toLoanPaymentData,
  toLoanPaymentDto,
} from '../loans/loans.mapper';
import {
  toPersonData,
  toPersonDto,
  toPersonEntryData,
  toPersonEntryDto,
} from '../people/people.mapper';
import {
  toAttendanceData,
  toAttendanceDto,
  toWorkLogData,
  toWorkLogDto,
} from '../office/office.mapper';
import { toTaskData, toTaskDto } from '../tasks/tasks.mapper';
import type {
  SyncRejectedDto,
  SyncRequestDto,
  SyncResponseDto,
} from './dto/sync.dto';

/** Records newer than this, changed in a commit still in flight, are pulled again next time. */
const pullOverlapMs = 2000;

type Table =
  | 'tasks'
  | 'habits'
  | 'habitLogs'
  | 'expenses'
  | 'budgets'
  | 'loans'
  | 'loanPayments'
  | 'people'
  | 'personEntries'
  | 'attendance'
  | 'workLogs';

type Changes = NonNullable<SyncRequestDto['changes']>;

/** A pushed record as every synced table receives it. */
interface PushedRecord {
  id: string;
  isDeleted: boolean;
  modifiedAt: string;
}

/** The few Prisma model methods the generic push needs. */
interface SyncDelegate {
  findMany(args: {
    where: { id: { in: string[] } };
    select: { id: true; userId: true; modifiedAt: true };
  }): Promise<Existing[]>;
  create(args: { data: Record<string, unknown> }): Promise<unknown>;
  update(args: {
    where: { id: string };
    data: Record<string, unknown>;
  }): Promise<unknown>;
}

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
      budgets: [],
      loans: [],
      loanPayments: [],
      people: [],
      personEntries: [],
      attendance: [],
      workLogs: [],
    };
    const changes = dto.changes ?? {};

    // Habits before their check-ins, so a habit and its first check-in can arrive together.
    await this.pushTasks(userId, changes.tasks ?? [], rejected, kept);
    await this.pushHabits(userId, changes.habits ?? [], rejected, kept);
    await this.pushHabitLogs(userId, changes.habitLogs ?? [], rejected, kept);
    await this.pushExpenses(userId, changes.expenses ?? [], rejected, kept);
    // Parents before children again: loans before payments (and expenses before the payments that
    // point at them), people before their entries.
    await this.pushNewTables(userId, changes, rejected, kept);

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

    const [
      tasks,
      habits,
      habitLogs,
      expenses,
      budgets,
      loans,
      loanPayments,
      people,
      personEntries,
      attendance,
      workLogs,
    ] = await Promise.all([
      this.prisma.task.findMany({ where: where('tasks') }),
      this.prisma.habit.findMany({ where: where('habits') }),
      this.prisma.habitLog.findMany({ where: where('habitLogs') }),
      this.prisma.expense.findMany({ where: where('expenses') }),
      this.prisma.budget.findMany({ where: where('budgets') }),
      this.prisma.loan.findMany({ where: where('loans') }),
      this.prisma.loanPayment.findMany({ where: where('loanPayments') }),
      this.prisma.person.findMany({ where: where('people') }),
      this.prisma.personEntry.findMany({ where: where('personEntries') }),
      this.prisma.attendance.findMany({ where: where('attendance') }),
      this.prisma.workLog.findMany({ where: where('workLogs') }),
    ]);

    return {
      serverTime,
      changes: {
        tasks: tasks.map(toTaskDto),
        habits: habits.map(toHabitDto),
        habitLogs: habitLogs.map(toHabitLogDto),
        expenses: expenses.map(toExpenseDto),
        budgets: budgets.map(toBudgetDto),
        loans: loans.map(toLoanDto),
        loanPayments: loanPayments.map(toLoanPaymentDto),
        people: people.map(toPersonDto),
        personEntries: personEntries.map(toPersonEntryDto),
        attendance: attendance.map(toAttendanceDto),
        workLogs: workLogs.map(toWorkLogDto),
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

  private async pushNewTables(
    userId: number,
    changes: Changes,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
  ) {
    await this.pushRecords(
      'budgets',
      this.prisma.budget as unknown as SyncDelegate,
      userId,
      changes.budgets ?? [],
      (r) => ({
        ...toBudgetData(r),
        category: r.category,
        monthlyLimit: r.monthlyLimit,
      }),
      rejected,
      kept,
    );

    await this.pushRecords(
      'loans',
      this.prisma.loan as unknown as SyncDelegate,
      userId,
      changes.loans ?? [],
      (r) => ({
        ...toLoanData(r),
        name: r.name,
        principal: r.principal,
        tenureMonths: r.tenureMonths,
        emiAmount: r.emiAmount,
        startDate: parseDateOnly(r.startDate),
      }),
      rejected,
      kept,
    );

    const payments = changes.loanPayments ?? [];
    if (payments.length) {
      // Deleted loans and expenses count: a payment made offline before a delete still syncs.
      const [loans, expenses] = await Promise.all([
        this.prisma.loan.findMany({
          where: {
            userId,
            id: { in: [...new Set(payments.map((p) => p.loanId))] },
          },
          select: { id: true },
        }),
        this.prisma.expense.findMany({
          where: {
            userId,
            id: {
              in: payments
                .map((p) => p.expenseId)
                .filter((id): id is string => typeof id === 'string'),
            },
          },
          select: { id: true },
        }),
      ]);
      const ownLoans = new Set(loans.map((loan) => loan.id));
      const ownExpenses = new Set(expenses.map((expense) => expense.id));

      await this.pushRecords(
        'loanPayments',
        this.prisma.loanPayment as unknown as SyncDelegate,
        userId,
        payments,
        (r) => ({
          ...toLoanPaymentData(r),
          loanId: r.loanId,
          // A link to an expense that is not (yet) on the server is dropped, not an error.
          expenseId:
            r.expenseId && ownExpenses.has(r.expenseId) ? r.expenseId : null,
          paidOn: parseDateOnly(r.paidOn),
          amount: r.amount,
        }),
        rejected,
        kept,
        (r) =>
          ownLoans.has(r.loanId)
            ? null
            : 'The loan of this payment does not exist',
      );
    }

    await this.pushRecords(
      'people',
      this.prisma.person as unknown as SyncDelegate,
      userId,
      changes.people ?? [],
      (r) => ({ ...toPersonData(r), name: r.name }),
      rejected,
      kept,
    );

    const entries = changes.personEntries ?? [];
    if (entries.length) {
      const people = await this.prisma.person.findMany({
        where: {
          userId,
          id: { in: [...new Set(entries.map((e) => e.personId))] },
        },
        select: { id: true },
      });
      const ownPeople = new Set(people.map((person) => person.id));

      await this.pushRecords(
        'personEntries',
        this.prisma.personEntry as unknown as SyncDelegate,
        userId,
        entries,
        (r) => ({
          ...toPersonEntryData(r),
          personId: r.personId,
          direction: r.direction,
          amount: r.amount,
          entryDate: parseDateOnly(r.entryDate),
        }),
        rejected,
        kept,
        (r) =>
          ownPeople.has(r.personId)
            ? null
            : 'The person of this entry does not exist',
      );
    }

    await this.pushRecords(
      'attendance',
      this.prisma.attendance as unknown as SyncDelegate,
      userId,
      changes.attendance ?? [],
      (r) => toAttendanceData(r),
      rejected,
      kept,
      (r) =>
        r.checkInAt && r.checkOutAt && r.checkOutAt < r.checkInAt
          ? 'Check-out is before check-in'
          : null,
    );

    const logs = changes.workLogs ?? [];
    if (logs.length) {
      // A link to a task that is not the user's (or not on the server yet) is dropped, not an error.
      const taskIds = logs
        .map((l) => l.taskId)
        .filter((id): id is string => typeof id === 'string');
      const tasks = taskIds.length
        ? await this.prisma.task.findMany({
            where: { userId, id: { in: [...new Set(taskIds)] } },
            select: { id: true },
          })
        : [];
      const ownTasks = new Set(tasks.map((task) => task.id));

      await this.pushRecords(
        'workLogs',
        this.prisma.workLog as unknown as SyncDelegate,
        userId,
        logs,
        (r) => ({
          ...toWorkLogData(r),
          ...(r.taskId !== undefined
            ? { taskId: r.taskId && ownTasks.has(r.taskId) ? r.taskId : null }
            : {}),
        }),
        rejected,
        kept,
      );
    }
  }

  /**
   * Stores pushed records of one table with the same rules as the tables above. `check` may reject
   * a record (for example when its parent is not the user's) by returning a reason.
   */
  private async pushRecords<R extends PushedRecord>(
    table: Table,
    delegate: SyncDelegate,
    userId: number,
    records: R[],
    toData: (record: R) => Record<string, unknown>,
    rejected: SyncRejectedDto[],
    kept: Record<Table, string[]>,
    check?: (record: R) => string | null,
  ) {
    if (records.length === 0) return;
    const existing = await delegate.findMany({
      where: { id: { in: records.map((r) => r.id) } },
      select: { id: true, userId: true, modifiedAt: true },
    });
    const byId = new Map(existing.map((row) => [row.id, row]));

    for (const record of records) {
      const reason = check?.(record);
      if (reason) {
        rejected.push({ table, id: record.id, reason });
        continue;
      }

      const now = new Date();
      const modifiedAt = clampModifiedAt(record.modifiedAt, now);
      const action = this.decide(
        table,
        userId,
        { id: record.id, modifiedAt },
        byId.get(record.id),
        rejected,
        kept,
      );
      if (!action) continue;

      const data = {
        ...toData(record),
        ...this.deletion(record.isDeleted, now),
        modifiedAt,
        updatedAt: now,
      };

      if (action === 'create') {
        await delegate.create({ data: { ...data, id: record.id, userId } });
      } else {
        await delegate.update({ where: { id: record.id }, data });
      }
      byId.set(record.id, { id: record.id, userId, modifiedAt });
    }
  }
}
