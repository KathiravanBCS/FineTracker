/** Allowed values of the life-data tables (the database has matching CHECK constraints). */
export const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof taskStatuses)[number];

export const taskPriorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export const habitFrequencies = ['DAILY', 'WEEKLY'] as const;
export type HabitFrequency = (typeof habitFrequencies)[number];

export const paymentMethods = ['CASH', 'UPI', 'CARD', 'BANK', 'OTHER'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const transactionKinds = ['EXPENSE', 'INCOME'] as const;
export type TransactionKind = (typeof transactionKinds)[number];

export const taskCategories = ['PERSONAL', 'HOME', 'WORK', 'MONEY'] as const;
export type TaskCategory = (typeof taskCategories)[number];

export const loanDirections = ['BORROWED', 'LENT'] as const;
export type LoanDirection = (typeof loanDirections)[number];

export const loanTypes = [
  'HOME',
  'VEHICLE',
  'PERSONAL',
  'GOLD',
  'EDUCATION',
  'CARD',
  'OTHER',
] as const;
export type LoanType = (typeof loanTypes)[number];

export const loanStatuses = ['ACTIVE', 'CLOSED'] as const;
export type LoanStatus = (typeof loanStatuses)[number];

export const loanPaymentKinds = ['EMI', 'PREPAYMENT'] as const;
export type LoanPaymentKind = (typeof loanPaymentKinds)[number];

export const personEntryDirections = ['GAVE', 'GOT'] as const;
export type PersonEntryDirection = (typeof personEntryDirections)[number];

export const taskWorkspaces = ['PERSONAL', 'OFFICE'] as const;
export type TaskWorkspace = (typeof taskWorkspaces)[number];

export const attendanceStatuses = [
  'PRESENT',
  'WFH',
  'LEAVE',
  'HOLIDAY',
] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];

export const workLogSources = ['TYPED', 'VOICE', 'TASK'] as const;
export type WorkLogSource = (typeof workLogSources)[number];
