import { todayKey } from './dates';
import { fromPaise, toPaise } from './money';
import type { Loan, LoanPayment } from './types';

/**
 * Loan maths for the reducing-balance EMIs Indian banks use. Amounts are in paise (integers) so
 * no rounding error piles up over hundreds of EMIs. The EMI schedule is worked out here, never
 * stored.
 */

/** Monthly rate as a fraction, from a yearly percentage ("8.5" → 0.0070833…). */
export function monthlyRate(interestRate: string | number): number {
  return Number(interestRate) / 12 / 100;
}

/** EMI in paise for a principal in paise. */
export function calculateEmi(principalPaise: number, interestRate: string | number, months: number): number {
  if (months <= 0 || principalPaise <= 0) return 0;
  const r = monthlyRate(interestRate);
  if (r === 0) return Math.round(principalPaise / months);
  const growth = (1 + r) ** months;
  return Math.round((principalPaise * r * growth) / (growth - 1));
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** The EMI due date in a given month (the day is clamped to the month's length: 31 → 28 Feb). */
export function dueDateIn(year: number, monthIndex: number, emiDay: number): string {
  const normalized = new Date(year, monthIndex, 1);
  const y = normalized.getFullYear();
  const m = normalized.getMonth();
  return todayKey(new Date(y, m, Math.min(emiDay, daysInMonth(y, m))));
}

function monthIndexOf(key: string) {
  const [y, m] = key.split('-').map(Number);
  return { year: y, monthIndex: m - 1 };
}

export interface ScheduleRow {
  /** 1-based EMI number */
  number: number;
  dueDate: string;
  emi: number;
  principal: number;
  interest: number;
  /** Balance after this EMI */
  balance: number;
}

export interface LoanSummary {
  principal: number;
  emi: number;
  /** Principal still to repay, in paise */
  remaining: number;
  interestPaid: number;
  principalPaid: number;
  emisPaid: number;
  /** 0 to 1 */
  progress: number;
  firstDueDate: string;
  lastDueDate: string;
  /** Next EMI date, or null when the loan is repaid or closed */
  nextDueDate: string | null;
  /** The EMI of the current month is paid */
  paidThisMonth: boolean;
  overdue: boolean;
  /** Split of the next EMI */
  next: { principal: number; interest: number } | null;
  /** Payments, oldest first, with the principal and interest of each worked out */
  payments: (LoanPayment & { principalPaise: number; interestPaise: number })[];
}

export function summarizeLoan(loan: Loan, allPayments: LoanPayment[], today = todayKey()): LoanSummary {
  const principal = toPaise(loan.principal);
  const emi = toPaise(loan.emiAmount) || calculateEmi(principal, loan.interestRate, loan.tenureMonths);
  const r = monthlyRate(loan.interestRate);
  const sorted = allPayments
    .filter((p) => p.loanId === loan.id && !p.isDeleted)
    .sort((a, b) => a.paidOn.localeCompare(b.paidOn) || a.modifiedAt.localeCompare(b.modifiedAt));

  let balance = principal;
  let interestPaid = 0;
  let emisPaid = 0;
  const payments: LoanSummary['payments'] = [];

  for (const payment of sorted) {
    const amount = toPaise(payment.amount);
    let interest: number;
    let principalPart: number;

    if (payment.principalPart !== null || payment.interestPart !== null) {
      principalPart = toPaise(payment.principalPart);
      interest = payment.interestPart !== null ? toPaise(payment.interestPart) : amount - principalPart;
    } else if (payment.kind === 'PREPAYMENT') {
      interest = 0;
      principalPart = amount;
    } else {
      interest = Math.min(amount, Math.round(balance * r));
      principalPart = amount - interest;
    }

    principalPart = Math.max(0, Math.min(principalPart, balance));
    balance -= principalPart;
    interestPaid += Math.max(0, interest);
    if (payment.kind === 'EMI') emisPaid += 1;
    payments.push({ ...payment, principalPaise: principalPart, interestPaise: Math.max(0, interest) });
  }

  const start = monthIndexOf(loan.startDate);
  const firstDueDate = dueDateIn(start.year, start.monthIndex + 1, loan.emiDay);
  const first = monthIndexOf(firstDueDate);
  const lastDueDate = dueDateIn(first.year, first.monthIndex + loan.tenureMonths - 1, loan.emiDay);

  const now = monthIndexOf(today);
  const thisMonth = today.slice(0, 7);
  const paidThisMonth = sorted.some((p) => p.kind === 'EMI' && p.paidOn.slice(0, 7) === thisMonth);
  const done = balance <= 0 || loan.status === 'CLOSED';

  let nextDueDate: string | null = null;
  if (!done) {
    const dueThisMonth = dueDateIn(now.year, now.monthIndex, loan.emiDay);
    if (dueThisMonth < firstDueDate) nextDueDate = firstDueDate;
    else nextDueDate = paidThisMonth ? dueDateIn(now.year, now.monthIndex + 1, loan.emiDay) : dueThisMonth;
  }

  const nextInterest = Math.round(balance * r);
  return {
    principal,
    emi,
    remaining: Math.max(0, balance),
    interestPaid,
    principalPaid: principal - Math.max(0, balance),
    emisPaid,
    progress: principal > 0 ? Math.min(1, (principal - Math.max(0, balance)) / principal) : 0,
    firstDueDate,
    lastDueDate,
    nextDueDate,
    paidThisMonth,
    overdue: nextDueDate !== null && nextDueDate < today,
    next: done ? null : { interest: nextInterest, principal: Math.max(0, Math.min(emi - nextInterest, balance)) },
    payments,
  };
}

/** The coming EMIs from the current balance. */
export function upcomingSchedule(loan: Loan, summary: LoanSummary, count: number): ScheduleRow[] {
  if (!summary.nextDueDate) return [];
  const r = monthlyRate(loan.interestRate);
  const rows: ScheduleRow[] = [];
  let balance = summary.remaining;
  const start = monthIndexOf(summary.nextDueDate);

  for (let i = 0; i < count && balance > 0; i++) {
    const interest = Math.round(balance * r);
    const principal = Math.min(Math.max(0, summary.emi - interest), balance);
    balance -= principal;
    rows.push({
      number: summary.emisPaid + i + 1,
      dueDate: dueDateIn(start.year, start.monthIndex + i, loan.emiDay),
      emi: principal + interest,
      principal,
      interest,
      balance,
    });
  }
  return rows;
}

/** Amount strings for a payment of the next EMI. */
export function nextEmiPayment(summary: LoanSummary) {
  const next = summary.next ?? { principal: 0, interest: 0 };
  return {
    amount: fromPaise(next.principal + next.interest),
    principalPart: fromPaise(next.principal),
    interestPart: fromPaise(next.interest),
  };
}
