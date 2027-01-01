import type { Budget } from '../../generated/prisma/client';
import { formatAmount } from '../../common/utils/money';
import type { BudgetDto, BudgetFieldsDto } from './dto/budget.dto';

export function toBudgetDto(budget: Budget): BudgetDto {
  return {
    id: budget.id,
    category: budget.category,
    monthlyLimit: formatAmount(budget.monthlyLimit),
    isDeleted: budget.isDeleted,
    modifiedAt: budget.modifiedAt,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  };
}

export function toBudgetData(fields: Partial<BudgetFieldsDto>) {
  return {
    ...(fields.category !== undefined ? { category: fields.category } : {}),
    ...(fields.monthlyLimit !== undefined
      ? { monthlyLimit: fields.monthlyLimit }
      : {}),
  };
}
