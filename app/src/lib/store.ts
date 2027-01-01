import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { api, NetworkError } from './api';
import { tableNames, type TableName, type Tables } from './types';

/**
 * The device's offline copy of the user's data.
 *
 * Every change is saved here first (so the app works with no network) and marked dirty. `sync()`
 * pushes dirty records to the API and pulls what other devices changed, in one call to
 * POST /api/sync. When the same record was changed on two devices, the later change wins.
 *
 * The copy is kept in AsyncStorage (local storage on the web), which is plenty for one person's
 * tasks, habits, money, loans and people. Move to SQLite if it ever grows to tens of thousands of records.
 */

type LocalRecord<T extends TableName> = Tables[T] & { _dirty?: boolean };

interface State {
  userId: number | null;
  tables: { [T in TableName]: Record<string, LocalRecord<T>> };
  lastPulledAt: string | null;
  lastSyncedAt: string | null;
  syncing: boolean;
  syncError: string | null;
}

const emptyTables = (): State['tables'] =>
  Object.fromEntries(tableNames.map((table) => [table, {}])) as State['tables'];

let state: State = {
  userId: null,
  tables: emptyTables(),
  lastPulledAt: null,
  lastSyncedAt: null,
  syncing: false,
  syncError: null,
};

const listeners = new Set<() => void>();
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;

const storageKey = (userId: number) => `finetracker.db.${userId}`;

function setState(patch: Partial<State>, persist = true) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());

  if (persist && state.userId !== null) {
    const userId = state.userId;
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      const { tables, lastPulledAt, lastSyncedAt } = state;
      void AsyncStorage.setItem(
        storageKey(userId),
        JSON.stringify({ tables, lastPulledAt, lastSyncedAt }),
      );
    }, 300);
  }
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(state));
}

/** Records of a table that are not deleted. */
export function useRecords<T extends TableName>(table: T): Tables[T][] {
  const records = useStore((s) => s.tables[table]);
  // useSyncExternalStore needs a stable result, so filter outside the selector.
  return Object.values(records).filter((r) => !r.isDeleted) as Tables[T][];
}

/** Records of a table that are not deleted, outside React (helpers and event handlers). */
export function getRecords<T extends TableName>(table: T): Tables[T][] {
  return Object.values(state.tables[table]).filter((r) => !r.isDeleted) as Tables[T][];
}

/** Loads the offline copy of a user (after sign-in or on app start). */
export async function openStore(userId: number): Promise<void> {
  const saved = await AsyncStorage.getItem(storageKey(userId));
  const parsed = saved
    ? (JSON.parse(saved) as Pick<State, 'tables' | 'lastPulledAt' | 'lastSyncedAt'>)
    : null;

  setState(
    {
      userId,
      tables: { ...emptyTables(), ...(parsed?.tables ?? {}) },
      lastPulledAt: parsed?.lastPulledAt ?? null,
      lastSyncedAt: parsed?.lastSyncedAt ?? null,
      syncError: null,
    },
    false,
  );
}

/** Forgets the local copy (sign-out). */
export async function closeStore(): Promise<void> {
  const userId = state.userId;
  setState({ userId: null, tables: emptyTables(), lastPulledAt: null, lastSyncedAt: null }, false);
  if (userId !== null) await AsyncStorage.removeItem(storageKey(userId));
}

function scheduleSync() {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => void sync(), 1500);
}

/** Creates a record. Fields not given use the same defaults as the server. */
export function create<T extends TableName>(
  table: T,
  fields: Omit<Tables[T], 'id' | 'isDeleted' | 'modifiedAt'>,
): Tables[T] {
  const record = {
    ...fields,
    id: randomUUID(),
    isDeleted: false,
    modifiedAt: new Date().toISOString(),
    _dirty: true,
  } as unknown as LocalRecord<T>;

  setState({
    tables: { ...state.tables, [table]: { ...state.tables[table], [record.id]: record } },
  });
  scheduleSync();
  return record;
}

export function update<T extends TableName>(
  table: T,
  id: string,
  changes: Partial<Omit<Tables[T], 'id'>>,
): void {
  const existing = state.tables[table][id];
  if (!existing) return;

  const record = {
    ...existing,
    ...changes,
    modifiedAt: new Date().toISOString(),
    _dirty: true,
  } as LocalRecord<T>;

  setState({
    tables: { ...state.tables, [table]: { ...state.tables[table], [id]: record } },
  });
  scheduleSync();
}

/** Deletes a record (a soft delete, so other devices learn about it). */
export function remove(table: TableName, id: string): void {
  update(table, id, { isDeleted: true } as never);
}

interface SyncResponse {
  serverTime: string;
  changes: { [T in TableName]: (Tables[T] & Record<string, unknown>)[] };
  rejected: { table: TableName; id: string; reason: string }[];
}

let running: Promise<void> | null = null;

/** Pushes local changes and pulls remote ones. Safe to call often; calls never overlap. */
export function sync(): Promise<void> {
  running ??= runSync().finally(() => {
    running = null;
  });
  return running;
}

const batchSize = 500;

async function runSync(): Promise<void> {
  if (state.userId === null) return;
  const userId = state.userId;
  setState({ syncing: true }, false);

  try {
    let more = true;

    // Pushes at most 500 records per table per call; loops until nothing is left.
    while (more) {
      const pushed = Object.fromEntries(tableNames.map((table) => [table, {}])) as {
        [T in TableName]: Record<string, string>;
      };
      const changes: Record<string, unknown[]> = {};
      more = false;

      for (const table of tableNames) {
        const dirty = Object.values(state.tables[table]).filter((r) => r._dirty);
        if (dirty.length > batchSize) more = true;
        // Tables with nothing to push are left out, so an older server that lacks a table still syncs.
        if (dirty.length === 0) continue;
        changes[table] = dirty.slice(0, batchSize).map((record) => {
          pushed[table][record.id] = record.modifiedAt;
          return toPushRecord(table, record);
        });
      }

      const response = await api<SyncResponse>('/sync', {
        method: 'POST',
        body: { lastPulledAt: state.lastPulledAt ?? undefined, changes },
      });

      // The user may have signed out or switched account while the request ran.
      if (state.userId !== userId) return;

      const tables = { ...state.tables };

      for (const table of tableNames) {
        const rows = { ...tables[table] } as Record<string, LocalRecord<TableName>>;

        // Pushed and unchanged since: no longer dirty. (Edited meanwhile: stays dirty.)
        for (const [id, modifiedAt] of Object.entries(pushed[table])) {
          if (rows[id]?.modifiedAt === modifiedAt) rows[id] = { ...rows[id], _dirty: false };
        }

        // An older server (before an update) may not send every table yet.
        for (const serverRecord of response.changes[table] ?? []) {
          const local = rows[serverRecord.id];
          const localIsNewer =
            local?._dirty && new Date(local.modifiedAt) > new Date(serverRecord.modifiedAt);

          if (!localIsNewer) rows[serverRecord.id] = toLocalRecord(serverRecord);
        }

        tables[table] = rows as never;
      }

      // A record the server refused will never be accepted: stop retrying it.
      for (const { table, id } of response.rejected) {
        const rows = { ...tables[table] } as Record<string, LocalRecord<TableName>>;
        delete rows[id];
        tables[table] = rows as never;
      }

      setState({
        tables,
        lastPulledAt: response.serverTime,
        lastSyncedAt: new Date().toISOString(),
        syncError: null,
      });
    }
    failures = 0;
  } catch (error) {
    // Offline or the free server is waking up: try again soon (5 s, 10 s, 20 s ... at most 60 s).
    if (error instanceof NetworkError) {
      failures += 1;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => void sync(), Math.min(5000 * 2 ** (failures - 1), 60_000));
    }
    setState(
      {
        syncError:
          error instanceof NetworkError
            ? 'Offline. Changes are saved on this device and will sync later.'
            : error instanceof Error
              ? error.message
              : 'Sync failed',
      },
      false,
    );
  } finally {
    setState({ syncing: false }, false);
  }
}

/** Only the fields the API accepts for each table. */
function toPushRecord(table: TableName, record: Record<string, unknown>) {
  const fields: Record<TableName, string[]> = {
    tasks: ['title', 'notes', 'status', 'priority', 'dueDate', 'dueTime', 'category', 'workspace', 'completedAt'],
    habits: ['name', 'description', 'frequency', 'targetPerPeriod', 'color', 'isArchived'],
    habitLogs: ['habitId', 'logDate', 'count', 'note'],
    expenses: ['kind', 'amount', 'currency', 'category', 'note', 'paymentMethod', 'spentOn'],
    budgets: ['category', 'monthlyLimit'],
    loans: [
      'direction',
      'name',
      'lender',
      'loanType',
      'principal',
      'interestRate',
      'tenureMonths',
      'emiAmount',
      'emiDay',
      'startDate',
      'status',
      'note',
    ],
    loanPayments: ['loanId', 'expenseId', 'kind', 'paidOn', 'amount', 'principalPart', 'interestPart', 'note'],
    people: ['name', 'phone', 'note'],
    personEntries: ['personId', 'direction', 'amount', 'entryDate', 'dueDate', 'paymentMethod', 'note'],
    attendance: ['workDate', 'status', 'checkInAt', 'checkOutAt', 'note'],
    workLogs: ['logDate', 'content', 'taskId', 'minutes', 'source'],
  };
  const out: Record<string, unknown> = {
    id: record.id,
    isDeleted: record.isDeleted,
    modifiedAt: record.modifiedAt,
  };

  for (const key of fields[table]) {
    if (record[key] !== undefined) out[key] = record[key];
  }

  return out;
}

function toLocalRecord(serverRecord: Record<string, unknown>) {
  const { createdAt: _c, updatedAt: _u, ...rest } = serverRecord;
  return { ...rest, _dirty: false } as unknown as LocalRecord<TableName>;
}

/** One record by id, or undefined when missing or deleted. */
export function useRecord<T extends TableName>(table: T, id: string | undefined): Tables[T] | undefined {
  const record = useStore((s) => (id ? s.tables[table][id] : undefined));
  return record && !record.isDeleted ? (record as Tables[T]) : undefined;
}
