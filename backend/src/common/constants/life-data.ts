/** Allowed values of the life-data tables (the database has matching CHECK constraints). */
export const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof taskStatuses)[number];

export const taskPriorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof taskPriorities)[number];

export const habitFrequencies = ['DAILY', 'WEEKLY'] as const;
export type HabitFrequency = (typeof habitFrequencies)[number];

export const paymentMethods = ['CASH', 'UPI', 'CARD', 'BANK', 'OTHER'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];
