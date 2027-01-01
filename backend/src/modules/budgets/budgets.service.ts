import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  isPrismaError,
  PrismaErrorCode,
} from '../../common/utils/prisma-errors';
import { PrismaService } from '../../prisma/prisma.service';
import { toBudgetData, toBudgetDto } from './budgets.mapper';
import type {
  BudgetDto,
  CreateBudgetDto,
  UpdateBudgetDto,
} from './dto/budget.dto';

@Injectable()
export class BudgetsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number): Promise<BudgetDto[]> {
    const budgets = await this.prisma.budget.findMany({
      where: { userId, isDeleted: false },
      orderBy: { category: 'asc' },
    });
    return budgets.map(toBudgetDto);
  }

  async create(userId: number, dto: CreateBudgetDto): Promise<BudgetDto> {
    const now = new Date();
    try {
      const budget = await this.prisma.budget.create({
        data: {
          category: dto.category,
          monthlyLimit: dto.monthlyLimit,
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });
      return toBudgetDto(budget);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A budget with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdateBudgetDto,
  ): Promise<BudgetDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const budget = await this.prisma.budget.update({
      where: { id },
      data: { ...toBudgetData(dto), modifiedAt: now, updatedAt: now },
    });
    return toBudgetDto(budget);
  }

  async remove(userId: number, id: string): Promise<void> {
    await this.findOwn(userId, id);
    const now = new Date();
    await this.prisma.budget.update({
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
    const budget = await this.prisma.budget.findFirst({
      where: { id, userId, isDeleted: false },
    });
    if (!budget) {
      throw new NotFoundException('Budget not found');
    }
    return budget;
  }
}
