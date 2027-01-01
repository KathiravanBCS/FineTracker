import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { parseDateOnly } from '../../common/utils/date-only';
import {
  isPrismaError,
  PrismaErrorCode,
} from '../../common/utils/prisma-errors';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  CreateLoanDto,
  CreateLoanPaymentDto,
  ListLoansQueryDto,
  LoanDto,
  LoanPaymentDto,
  UpdateLoanDto,
} from './dto/loan.dto';
import {
  toLoanData,
  toLoanDto,
  toLoanPaymentData,
  toLoanPaymentDto,
} from './loans.mapper';

/** Category of the expense recorded for a paid EMI. The app uses the same name. */
export const emiExpenseCategory = 'EMI';

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number, query: ListLoansQueryDto): Promise<LoanDto[]> {
    const loans = await this.prisma.loan.findMany({
      where: {
        userId,
        isDeleted: false,
        ...(query.direction ? { direction: query.direction } : {}),
        ...(query.status ? { status: query.status } : {}),
      },
      orderBy: [{ status: 'asc' }, { startDate: 'desc' }],
    });
    return loans.map(toLoanDto);
  }

  async get(userId: number, id: string): Promise<LoanDto> {
    return toLoanDto(await this.findOwn(userId, id));
  }

  async create(userId: number, dto: CreateLoanDto): Promise<LoanDto> {
    const now = new Date();
    try {
      const loan = await this.prisma.loan.create({
        data: {
          ...toLoanData(dto),
          name: dto.name,
          principal: dto.principal,
          tenureMonths: dto.tenureMonths,
          emiAmount: dto.emiAmount,
          startDate: parseDateOnly(dto.startDate),
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });
      return toLoanDto(loan);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A loan with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdateLoanDto,
  ): Promise<LoanDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const loan = await this.prisma.loan.update({
      where: { id },
      data: { ...toLoanData(dto), modifiedAt: now, updatedAt: now },
    });
    return toLoanDto(loan);
  }

  /**
   * Soft-deletes the loan and its payments together. Expenses recorded for past EMIs stay: that
   * money was really spent.
   */
  async remove(userId: number, id: string): Promise<void> {
    await this.findOwn(userId, id);
    const now = new Date();
    const deleted = {
      isDeleted: true,
      deletedAt: now,
      modifiedAt: now,
      updatedAt: now,
    };
    await this.prisma.$transaction([
      this.prisma.loanPayment.updateMany({
        where: { loanId: id, userId, isDeleted: false },
        data: deleted,
      }),
      this.prisma.loan.update({ where: { id }, data: deleted }),
    ]);
  }

  async listPayments(
    userId: number,
    loanId: string,
  ): Promise<LoanPaymentDto[]> {
    await this.findOwn(userId, loanId);
    const payments = await this.prisma.loanPayment.findMany({
      where: { userId, loanId, isDeleted: false },
      orderBy: [{ paidOn: 'desc' }, { createdAt: 'desc' }],
    });
    return payments.map(toLoanPaymentDto);
  }

  /**
   * Records an EMI or prepayment. For a loan the user BORROWED it also records an expense in the
   * "EMI" category (unless addExpense is false), in the same transaction.
   */
  async addPayment(
    userId: number,
    loanId: string,
    dto: CreateLoanPaymentDto,
  ): Promise<LoanPaymentDto> {
    const loan = await this.findOwn(userId, loanId);
    const now = new Date();
    const addExpense = dto.addExpense ?? loan.direction === 'BORROWED';
    const expenseId = addExpense ? randomUUID() : null;

    try {
      const payment = await this.prisma.$transaction(async (tx) => {
        if (expenseId) {
          await tx.expense.create({
            data: {
              id: expenseId,
              userId,
              kind: 'EXPENSE',
              amount: dto.amount,
              category: emiExpenseCategory,
              note: loan.name,
              paymentMethod: 'BANK',
              spentOn: parseDateOnly(dto.paidOn),
              modifiedAt: now,
              updatedAt: now,
            },
          });
        }
        return tx.loanPayment.create({
          data: {
            ...toLoanPaymentData(dto),
            paidOn: parseDateOnly(dto.paidOn),
            amount: dto.amount,
            id: dto.id ?? randomUUID(),
            userId,
            loanId,
            expenseId,
            modifiedAt: now,
            updatedAt: now,
          },
        });
      });
      return toLoanPaymentDto(payment);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A payment with this id already exists');
      }
      throw error;
    }
  }

  /** Soft-deletes a payment and the expense recorded for it. */
  async removePayment(userId: number, paymentId: string): Promise<void> {
    const payment = await this.prisma.loanPayment.findFirst({
      where: { id: paymentId, userId, isDeleted: false },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    const now = new Date();
    const deleted = {
      isDeleted: true,
      deletedAt: now,
      modifiedAt: now,
      updatedAt: now,
    };
    await this.prisma.$transaction([
      this.prisma.loanPayment.update({
        where: { id: paymentId },
        data: deleted,
      }),
      ...(payment.expenseId
        ? [
            this.prisma.expense.updateMany({
              where: { id: payment.expenseId, userId, isDeleted: false },
              data: deleted,
            }),
          ]
        : []),
    ]);
  }

  private async findOwn(userId: number, id: string) {
    const loan = await this.prisma.loan.findFirst({
      where: { id, userId, isDeleted: false },
    });
    if (!loan) {
      throw new NotFoundException('Loan not found');
    }
    return loan;
  }
}
