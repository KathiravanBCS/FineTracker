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
  CreateHabitDto,
  CreateHabitLogDto,
  HabitDto,
  HabitLogDto,
  ListHabitLogsQueryDto,
  ListHabitsQueryDto,
  UpdateHabitDto,
} from './dto/habit.dto';
import {
  toHabitData,
  toHabitDto,
  toHabitLogData,
  toHabitLogDto,
} from './habits.mapper';

@Injectable()
export class HabitsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number, query: ListHabitsQueryDto): Promise<HabitDto[]> {
    const habits = await this.prisma.habit.findMany({
      where: {
        userId,
        isDeleted: false,
        ...(query.includeArchived ? {} : { isArchived: false }),
      },
      orderBy: { createdAt: 'asc' },
    });

    return habits.map(toHabitDto);
  }

  async get(userId: number, id: string): Promise<HabitDto> {
    return toHabitDto(await this.findOwn(userId, id));
  }

  async create(userId: number, dto: CreateHabitDto): Promise<HabitDto> {
    const now = new Date();

    try {
      const habit = await this.prisma.habit.create({
        data: {
          ...toHabitData(dto),
          name: dto.name,
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });

      return toHabitDto(habit);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A habit with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdateHabitDto,
  ): Promise<HabitDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const habit = await this.prisma.habit.update({
      where: { id },
      data: { ...toHabitData(dto), modifiedAt: now, updatedAt: now },
    });

    return toHabitDto(habit);
  }

  async remove(userId: number, id: string): Promise<void> {
    await this.findOwn(userId, id);
    const now = new Date();
    await this.prisma.habit.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: now,
        modifiedAt: now,
        updatedAt: now,
      },
    });
  }

  async listLogs(
    userId: number,
    habitId: string,
    query: ListHabitLogsQueryDto,
  ): Promise<HabitLogDto[]> {
    await this.findOwn(userId, habitId);
    const logs = await this.prisma.habitLog.findMany({
      where: {
        userId,
        habitId,
        isDeleted: false,
        logDate: {
          ...(query.from ? { gte: parseDateOnly(query.from) } : {}),
          ...(query.to ? { lte: parseDateOnly(query.to) } : {}),
        },
      },
      orderBy: { logDate: 'desc' },
    });

    return logs.map(toHabitLogDto);
  }

  async addLog(
    userId: number,
    habitId: string,
    dto: CreateHabitLogDto,
  ): Promise<HabitLogDto> {
    await this.findOwn(userId, habitId);
    const now = new Date();

    try {
      const log = await this.prisma.habitLog.create({
        data: {
          ...toHabitLogData(dto),
          id: dto.id ?? randomUUID(),
          userId,
          habitId,
          modifiedAt: now,
          updatedAt: now,
        },
      });

      return toHabitLogDto(log);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A check-in with this id already exists');
      }
      throw error;
    }
  }

  async removeLog(userId: number, logId: string): Promise<void> {
    const log = await this.prisma.habitLog.findFirst({
      where: { id: logId, userId, isDeleted: false },
      select: { id: true },
    });

    if (!log) {
      throw new NotFoundException('Check-in not found');
    }

    const now = new Date();
    await this.prisma.habitLog.update({
      where: { id: logId },
      data: {
        isDeleted: true,
        deletedAt: now,
        modifiedAt: now,
        updatedAt: now,
      },
    });
  }

  private async findOwn(userId: number, id: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id, userId, isDeleted: false },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    return habit;
  }
}
