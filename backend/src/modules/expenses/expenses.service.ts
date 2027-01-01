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
  CreateExpenseDto,
  ExpenseDto,
  ExpenseSummaryDto,
  ListExpensesQueryDto,
  UpdateExpenseDto,
} from './dto/expense.dto';
import { toExpenseData, toExpenseDto } from './expenses.mapper';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  private where(userId: number, query: ListExpensesQueryDto) {
    return {
      userId,
      isDeleted: false,
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.category ? { category: query.category } : {}),
      spentOn: {
        ...(query.from ? { gte: parseDateOnly(query.from) } : {}),
        ...(query.to ? { lte: parseDateOnly(query.to) } : {}),
      },
    };
  }

  async list(
    userId: number,
    query: ListExpensesQueryDto,
  ): Promise<ExpenseDto[]> {
    const expenses = await this.prisma.expense.findMany({
      where: this.where(userId, query),
      orderBy: [{ spentOn: 'desc' }, { createdAt: 'desc' }],
    });

    return expenses.map(toExpenseDto);
  }

  async summary(
    userId: number,
    query: ListExpensesQueryDto,
  ): Promise<ExpenseSummaryDto> {
    const groups = await this.prisma.expense.groupBy({
      by: ['category', 'currency'],
      where: this.where(userId, query),
      _sum: { amount: true },
      _count: { _all: true },
    });

    const byCategory = groups
      .map((group) => ({
        category: group.category,
        currency: group.currency,
        total: group._sum.amount?.toFixed(2) ?? '0.00',
        count: group._count._all,
      }))
      .sort((a, b) => Number(b.total) - Number(a.total));

    return { from: query.from ?? null, to: query.to ?? null, byCategory };
  }

  async get(userId: number, id: string): Promise<ExpenseDto> {
    return toExpenseDto(await this.findOwn(userId, id));
  }

  async create(userId: number, dto: CreateExpenseDto): Promise<ExpenseDto> {
    const now = new Date();

    try {
      const expense = await this.prisma.expense.create({
        data: {
          ...toExpenseData(dto),
          amount: dto.amount,
          category: dto.category,
          spentOn: parseDateOnly(dto.spentOn),
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });

      return toExpenseDto(expense);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('An expense with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdateExpenseDto,
  ): Promise<ExpenseDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const expense = await this.prisma.expense.update({
      where: { id },
      data: { ...toExpenseData(dto), modifiedAt: now, updatedAt: now },
    });

    return toExpenseDto(expense);
  }

  async remove(userId: number, id: string): Promise<void> {
    await this.findOwn(userId, id);
    const now = new Date();
    await this.prisma.expense.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: now,
        modifiedAt: now,
        updatedAt: now,
      },
    });
  }

  private async findOwn(userId: number, id: string) {
    const expense = await this.prisma.expense.findFirst({
      where: { id, userId, isDeleted: false },
    });

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }
}
