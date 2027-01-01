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
import { formatPaise } from '../../common/utils/money';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  CreatePersonDto,
  CreatePersonEntryDto,
  PersonDto,
  PersonEntryDto,
  PersonWithBalanceDto,
  UpdatePersonDto,
} from './dto/person.dto';
import {
  toPersonData,
  toPersonDto,
  toPersonEntryData,
  toPersonEntryDto,
} from './people.mapper';

@Injectable()
export class PeopleService {
  constructor(private readonly prisma: PrismaService) {}

  /** People with what each owes you (positive) or you owe them (negative). */
  async list(userId: number): Promise<PersonWithBalanceDto[]> {
    const [people, sums] = await Promise.all([
      this.prisma.person.findMany({
        where: { userId, isDeleted: false },
        orderBy: { name: 'asc' },
      }),
      this.prisma.personEntry.groupBy({
        by: ['personId', 'direction'],
        where: { userId, isDeleted: false },
        _sum: { amount: true },
      }),
    ]);

    // Sum in paise so no float error creeps in.
    const paise = new Map<string, bigint>();
    for (const row of sums) {
      const value = BigInt(
        (row._sum.amount?.toFixed(2) ?? '0.00').replace('.', ''),
      );
      const signed = row.direction === 'GAVE' ? value : -value;
      paise.set(row.personId, (paise.get(row.personId) ?? 0n) + signed);
    }

    return people.map((person) => ({
      ...toPersonDto(person),
      balance: formatPaise(paise.get(person.id) ?? 0n),
    }));
  }

  async create(userId: number, dto: CreatePersonDto): Promise<PersonDto> {
    const now = new Date();
    try {
      const person = await this.prisma.person.create({
        data: {
          ...toPersonData(dto),
          name: dto.name,
          id: dto.id ?? randomUUID(),
          userId,
          modifiedAt: now,
          updatedAt: now,
        },
      });
      return toPersonDto(person);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('A person with this id already exists');
      }
      throw error;
    }
  }

  async update(
    userId: number,
    id: string,
    dto: UpdatePersonDto,
  ): Promise<PersonDto> {
    await this.findOwn(userId, id);
    const now = new Date();
    const person = await this.prisma.person.update({
      where: { id },
      data: { ...toPersonData(dto), modifiedAt: now, updatedAt: now },
    });
    return toPersonDto(person);
  }

  /** Soft-deletes the person and their entries together. */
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
      this.prisma.personEntry.updateMany({
        where: { personId: id, userId, isDeleted: false },
        data: deleted,
      }),
      this.prisma.person.update({ where: { id }, data: deleted }),
    ]);
  }

  async listEntries(
    userId: number,
    personId: string,
  ): Promise<PersonEntryDto[]> {
    await this.findOwn(userId, personId);
    const entries = await this.prisma.personEntry.findMany({
      where: { userId, personId, isDeleted: false },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
    });
    return entries.map(toPersonEntryDto);
  }

  async addEntry(
    userId: number,
    personId: string,
    dto: CreatePersonEntryDto,
  ): Promise<PersonEntryDto> {
    await this.findOwn(userId, personId);
    const now = new Date();
    try {
      const entry = await this.prisma.personEntry.create({
        data: {
          ...toPersonEntryData(dto),
          direction: dto.direction,
          amount: dto.amount,
          entryDate: parseDateOnly(dto.entryDate),
          id: dto.id ?? randomUUID(),
          userId,
          personId,
          modifiedAt: now,
          updatedAt: now,
        },
      });
      return toPersonEntryDto(entry);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueConstraintViolation)) {
        throw new ConflictException('An entry with this id already exists');
      }
      throw error;
    }
  }

  async removeEntry(userId: number, entryId: string): Promise<void> {
    const entry = await this.prisma.personEntry.findFirst({
      where: { id: entryId, userId, isDeleted: false },
      select: { id: true },
    });
    if (!entry) {
      throw new NotFoundException('Entry not found');
    }
    const now = new Date();
    await this.prisma.personEntry.update({
      where: { id: entryId },
      data: {
        isDeleted: true,
        deletedAt: now,
        modifiedAt: now,
        updatedAt: now,
      },
    });
  }

  private async findOwn(userId: number, id: string) {
    const person = await this.prisma.person.findFirst({
      where: { id, userId, isDeleted: false },
    });
    if (!person) {
      throw new NotFoundException('Person not found');
    }
    return person;
  }
}
