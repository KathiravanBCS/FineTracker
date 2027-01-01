import type { Expense } from '../../generated/prisma/client';
import { formatDateOnly, parseDateOnly } from '../../common/utils/date-only';
import type { ExpenseDto, ExpenseFieldsDto } from './dto/expense.dto';

export function toExpenseDto(expense: Expense): ExpenseDto {
  return {
    id: expense.id,
    kind: expense.kind,
    amount: expense.amount.toFixed(2),
    currency: expense.currency,
    category: expense.category,
    note: expense.note,
    paymentMethod: expense.paymentMethod,
    spentOn: formatDateOnly(expense.spentOn),
    isDeleted: expense.isDeleted,
    modifiedAt: expense.modifiedAt,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
  };
}

export function toExpenseData(fields: Partial<ExpenseFieldsDto>) {
  return {
    ...(fields.kind !== undefined ? { kind: fields.kind } : {}),
    ...(fields.amount !== undefined ? { amount: fields.amount } : {}),
    ...(fields.currency !== undefined ? { currency: fields.currency } : {}),
    ...(fields.category !== undefined ? { category: fields.category } : {}),
    ...(fields.note !== undefined ? { note: fields.note } : {}),
    ...(fields.paymentMethod !== undefined
      ? { paymentMethod: fields.paymentMethod }
      : {}),
    ...(fields.spentOn !== undefined
      ? { spentOn: parseDateOnly(fields.spentOn) }
      : {}),
  };
}
