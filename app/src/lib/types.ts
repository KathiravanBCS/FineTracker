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

export type TaskCategory = 'PERSONAL' | 'HOME' | 'WORK' | 'MONEY';

export interface Task extends SyncedRecord {
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** YYYY-MM-DD */
  dueDate: string | null;
  /** HH:MM, or null for no time */
  dueTime?: string | null;
  category?: TaskCategory | null;
  /** Which app mode it belongs to. Older tasks have none: they are PERSONAL. */
  workspace?: TaskWorkspace;
  completedAt: string | null;
}

export type TaskWorkspace = 'PERSONAL' | 'OFFICE';

export type AttendanceStatus = 'PRESENT' | 'WFH' | 'LEAVE' | 'HOLIDAY';

/** One office day. */
export interface Attendance extends SyncedRecord {
  /** YYYY-MM-DD */
  workDate: string;
  status: AttendanceStatus;
  /** ISO time */
  checkInAt: string | null;
  checkOutAt: string | null;
  note: string | null;
}

/** One thing done at the office on a day. */
export interface WorkLog extends SyncedRecord {
  /** YYYY-MM-DD */
  logDate: string;
  content: string;
  taskId: string | null;
  minutes: number | null;
  source: 'TYPED' | 'VOICE' | 'TASK';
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

export type TransactionKind = 'EXPENSE' | 'INCOME';

/** Money out (EXPENSE) or in (INCOME). Older records have no kind: they are expenses. */
export interface Expense extends SyncedRecord {
  kind?: TransactionKind;
  /** Decimal string, e.g. "249.50" */
  amount: string;
  currency: string;
  category: string;
  note: string | null;
  paymentMethod: PaymentMethod | null;
  /** YYYY-MM-DD */
  spentOn: string;
}

export interface Budget extends SyncedRecord {
  category: string;
  /** Decimal string, the limit for every month */
  monthlyLimit: string;
}

export type LoanDirection = 'BORROWED' | 'LENT';
export type LoanType = 'HOME' | 'VEHICLE' | 'PERSONAL' | 'GOLD' | 'EDUCATION' | 'CARD' | 'OTHER';

export interface Loan extends SyncedRecord {
  direction: LoanDirection;
  name: string;
  lender: string | null;
  loanType: LoanType;
  /** Decimal strings */
  principal: string;
  /** Yearly interest in percent, e.g. "8.50" */
  interestRate: string;
  tenureMonths: number;
  emiAmount: string;
  /** Day of the month the EMI is due (1 to 31) */
  emiDay: number;
  /** YYYY-MM-DD */
  startDate: string;
  status: 'ACTIVE' | 'CLOSED';
  note: string | null;
}

export interface LoanPayment extends SyncedRecord {
  loanId: string;
  /** The expense recorded for this payment, if any */
  expenseId: string | null;
  kind: 'EMI' | 'PREPAYMENT';
  /** YYYY-MM-DD */
  paidOn: string;
  amount: string;
  principalPart: string | null;
  interestPart: string | null;
  note: string | null;
}

export interface Person extends SyncedRecord {
  name: string;
  phone: string | null;
  note: string | null;
}

export interface PersonEntry extends SyncedRecord {
  personId: string;
  /** GAVE: you gave them money. GOT: you got money from them. */
  direction: 'GAVE' | 'GOT';
  amount: string;
  /** YYYY-MM-DD */
  entryDate: string;
  /** When it was promised back */
  dueDate: string | null;
  paymentMethod: PaymentMethod | null;
  note: string | null;
}

export interface Tables {
  tasks: Task;
  habits: Habit;
  habitLogs: HabitLog;
  expenses: Expense;
  budgets: Budget;
  loans: Loan;
  loanPayments: LoanPayment;
  people: Person;
  personEntries: PersonEntry;
  attendance: Attendance;
  workLogs: WorkLog;
}

export type TableName = keyof Tables;

/** Parents before children, so a push never sends a child before its parent. */
export const tableNames: TableName[] = [
  'tasks',
  'habits',
  'habitLogs',
  'expenses',
  'budgets',
  'loans',
  'loanPayments',
  'people',
  'personEntries',
  'attendance',
  'workLogs',
];
