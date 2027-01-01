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
  CreateTaskDto,
  ListTasksQueryDto,
  TaskDto,
  UpdateTaskDto,
} from './dto/task.dto';
import { toTaskData, toTaskDto } from './tasks.mapper';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number, query: ListTasksQueryDto): Promise<TaskDto[]> {
    const tasks = await this.prisma.task.findMany({
      where: {
        userId,
        isDeleted: false,
        ...(query.status ? { status: query.status } : {}),
        ...(query.dueBefore
          ? { dueDate: { lte: parseDateOnly(query.dueBefore) } }
          : {}),
      },
      orderBy: [
        { dueDate: { sort: 'asc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
    });

    return tasks.map(toTaskDto);
  }

  async get(userId: number, id: string): Promise<TaskDto> {
    return toTaskDto(await this.findOwn(userId, id));
  }

  async create(userId: number, dto: CreateTaskDto): Promise<TaskDto> {
    const now = new Date();

    try {
      const task = await this.prisma.task.create({
        data: {
          ...toTaskData(dto, now),
          title: dto.title,
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });

      return toTaskDto(task);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A task with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdateTaskDto,
  ): Promise<TaskDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const task = await this.prisma.task.update({
      where: { id },
      data: { ...toTaskData(dto, now), modifiedAt: now, updatedAt: now },
    });

    return toTaskDto(task);
  }

  /** Soft delete, so the user's other devices learn about it at their next sync. */
  async remove(userId: number, id: string): Promise<void> {
    await this.findOwn(userId, id);
    const now = new Date();
    await this.prisma.task.update({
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
    const task = await this.prisma.task.findFirst({
      where: { id, userId, isDeleted: false },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }
}
