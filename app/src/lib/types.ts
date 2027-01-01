export interface AuthUser {
  id: number;
  email: string | null;
  phoneNumber: string | null;
  name: string | null;
  role: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: AuthUser;
}

/** Fields every synced record has. `modifiedAt` is when the user changed it on a device. */
export interface SyncedRecord {
  id: string;
  isDeleted: boolean;
  modifiedAt: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Task extends SyncedRecord {
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** YYYY-MM-DD */
  dueDate: string | null;
  completedAt: string | null;
}

export interface Habit extends SyncedRecord {
  name: string;
  description: string | null;
  frequency: 'DAILY' | 'WEEKLY';
  targetPerPeriod: number;
  color: string | null;
  isArchived: boolean;
}

export interface HabitLog extends SyncedRecord {
  habitId: string;
  /** YYYY-MM-DD */
  logDate: string;
  count: number;
  note: string | null;
}

export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'BANK' | 'OTHER';

export interface Expense extends SyncedRecord {
  /** Decimal string, e.g. "249.50" */
  amount: string;
  currency: string;
  category: string;
  note: string | null;
  paymentMethod: PaymentMethod | null;
  /** YYYY-MM-DD */
  spentOn: string;
}

export interface Tables {
  tasks: Task;
  habits: Habit;
  habitLogs: HabitLog;
  expenses: Expense;
}

export type TableName = keyof Tables;

export const tableNames: TableName[] = ['tasks', 'habits', 'habitLogs', 'expenses'];
