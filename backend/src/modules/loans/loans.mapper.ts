import type { Loan, LoanPayment } from '../../generated/prisma/client';
import { formatDateOnly, parseDateOnly } from '../../common/utils/date-only';
import { formatAmount, formatAmountOrNull } from '../../common/utils/money';
import type {
  LoanDto,
  LoanFieldsDto,
  LoanPaymentDto,
  LoanPaymentFieldsDto,
} from './dto/loan.dto';

export function toLoanDto(loan: Loan): LoanDto {
  return {
    id: loan.id,
    direction: loan.direction,
    name: loan.name,
    lender: loan.lender,
    loanType: loan.loanType,
    principal: formatAmount(loan.principal),
    interestRate: formatAmount(loan.interestRate),
    tenureMonths: loan.tenureMonths,
    emiAmount: formatAmount(loan.emiAmount),
    emiDay: loan.emiDay,
    startDate: formatDateOnly(loan.startDate),
    status: loan.status,
    note: loan.note,
    isDeleted: loan.isDeleted,
    modifiedAt: loan.modifiedAt,
    createdAt: loan.createdAt,
    updatedAt: loan.updatedAt,
  };
}

export function toLoanData(fields: Partial<LoanFieldsDto>) {
  return {
    ...(fields.direction !== undefined ? { direction: fields.direction } : {}),
    ...(fields.name !== undefined ? { name: fields.name } : {}),
    ...(fields.lender !== undefined ? { lender: fields.lender } : {}),
    ...(fields.loanType !== undefined ? { loanType: fields.loanType } : {}),
    ...(fields.principal !== undefined ? { principal: fields.principal } : {}),
    ...(fields.interestRate !== undefined
      ? { interestRate: fields.interestRate }
      : {}),
    ...(fields.tenureMonths !== undefined
      ? { tenureMonths: fields.tenureMonths }
      : {}),
    ...(fields.emiAmount !== undefined ? { emiAmount: fields.emiAmount } : {}),
    ...(fields.emiDay !== undefined ? { emiDay: fields.emiDay } : {}),
    ...(fields.startDate !== undefined
      ? { startDate: parseDateOnly(fields.startDate) }
      : {}),
    ...(fields.status !== undefined ? { status: fields.status } : {}),
    ...(fields.note !== undefined ? { note: fields.note } : {}),
  };
}

export function toLoanPaymentDto(payment: LoanPayment): LoanPaymentDto {
  return {
    id: payment.id,
    loanId: payment.loanId,
    expenseId: payment.expenseId,
    kind: payment.kind,
    paidOn: formatDateOnly(payment.paidOn),
    amount: formatAmount(payment.amount),
    principalPart: formatAmountOrNull(payment.principalPart),
    interestPart: formatAmountOrNull(payment.interestPart),
    note: payment.note,
    isDeleted: payment.isDeleted,
    modifiedAt: payment.modifiedAt,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}

export function toLoanPaymentData(fields: Partial<LoanPaymentFieldsDto>) {
  return {
    ...(fields.kind !== undefined ? { kind: fields.kind } : {}),
    ...(fields.paidOn !== undefined
      ? { paidOn: parseDateOnly(fields.paidOn) }
      : {}),
    ...(fields.amount !== undefined ? { amount: fields.amount } : {}),
    ...(fields.principalPart !== undefined
      ? { principalPart: fields.principalPart }
      : {}),
    ...(fields.interestPart !== undefined
      ? { interestPart: fields.interestPart }
      : {}),
    ...(fields.note !== undefined ? { note: fields.note } : {}),
  };
}
