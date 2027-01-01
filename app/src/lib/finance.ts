import { fromPaise, toPaise } from './money';
import type { Budget, Expense, Person, PersonEntry } from './types';

export const isIncome = (e: Expense) => e.kind === 'INCOME';

export function inMonth(e: Expense, month: string) {
  return e.spentOn.startsWith(month);
}

export interface MonthTotals {
  income: number;
  spent: number;
  saved: number;
  byCategory: { category: string; paise: number }[];
}

/** Income, spending (EMIs included) and spending per category of one month, in paise. */
export function monthTotals(expenses: Expense[], month: string): MonthTotals {
  let income = 0;
  let spent = 0;
  const categories = new Map<string, number>();
  for (const e of expenses) {
    if (!inMonth(e, month)) continue;
    const paise = toPaise(e.amount);
    if (isIncome(e)) income += paise;
    else {
      spent += paise;
      categories.set(e.category, (categories.get(e.category) ?? 0) + paise);
    }
  }
  return {
    income,
    spent,
    saved: income - spent,
    byCategory: [...categories.entries()]
      .map(([category, paise]) => ({ category, paise }))
      .sort((a, b) => b.paise - a.paise),
  };
}

export interface PersonBalance {
  person: Person;
  /** Positive: they owe you. Negative: you owe them. In paise. */
  balance: number;
  /** Latest promised date of money still owed, if any. */
  dueDate: string | null;
  lastEntryDate: string | null;
  entries: PersonEntry[];
}

export function personBalance(person: Person, allEntries: PersonEntry[]): PersonBalance {
  const entries = allEntries
    .filter((e) => e.personId === person.id && !e.isDeleted)
    .sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.modifiedAt.localeCompare(a.modifiedAt));
  let balance = 0;
  for (const e of entries) balance += e.direction === 'GAVE' ? toPaise(e.amount) : -toPaise(e.amount);
  const owedDirection = balance > 0 ? 'GAVE' : 'GOT';
  const dueDate =
    balance === 0 ? null : (entries.find((e) => e.direction === owedDirection && e.dueDate)?.dueDate ?? null);
  return { person, balance, dueDate, lastEntryDate: entries[0]?.entryDate ?? null, entries };
}

export function peopleTotals(balances: PersonBalance[]) {
  const owedToYou = balances.filter((b) => b.balance > 0);
  const youOwe = balances.filter((b) => b.balance < 0);
  return {
    owedToYou: owedToYou.reduce((n, b) => n + b.balance, 0),
    owedToYouCount: owedToYou.length,
    youOwe: -youOwe.reduce((n, b) => n + b.balance, 0),
    youOweCount: youOwe.length,
  };
}

/** Running balance after each entry, newest first, as amount strings. */
export function runningBalances(entries: PersonEntry[]): Map<string, string> {
  const oldestFirst = [...entries].reverse();
  const result = new Map<string, string>();
  let balance = 0;
  for (const e of oldestFirst) {
    balance += e.direction === 'GAVE' ? toPaise(e.amount) : -toPaise(e.amount);
    result.set(e.id, fromPaise(balance));
  }
  return result;
}

export interface BudgetUsage {
  budget: Budget;
  spent: number;
  limit: number;
  /** 0 to ∞ */
  ratio: number;
  over: boolean;
}

export function budgetUsage(budgets: Budget[], totals: MonthTotals): BudgetUsage[] {
  return budgets
    .map((budget) => {
      const spent = totals.byCategory.find((c) => c.category === budget.category)?.paise ?? 0;
      const limit = toPaise(budget.monthlyLimit);
      return { budget, spent, limit, ratio: limit > 0 ? spent / limit : 0, over: spent > limit };
    })
    .sort((a, b) => b.ratio - a.ratio);
}
