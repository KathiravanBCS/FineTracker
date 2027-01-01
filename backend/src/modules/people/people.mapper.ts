import type { Person, PersonEntry } from '../../generated/prisma/client';
import {
  formatDateOnly,
  formatDateOnlyOrNull,
  parseDateOnly,
} from '../../common/utils/date-only';
import { formatAmount } from '../../common/utils/money';
import type {
  PersonDto,
  PersonEntryDto,
  PersonEntryFieldsDto,
  PersonFieldsDto,
} from './dto/person.dto';

export function toPersonDto(person: Person): PersonDto {
  return {
    id: person.id,
    name: person.name,
    phone: person.phone,
    note: person.note,
    isDeleted: person.isDeleted,
    modifiedAt: person.modifiedAt,
    createdAt: person.createdAt,
    updatedAt: person.updatedAt,
  };
}

export function toPersonData(fields: Partial<PersonFieldsDto>) {
  return {
    ...(fields.name !== undefined ? { name: fields.name } : {}),
    ...(fields.phone !== undefined ? { phone: fields.phone } : {}),
    ...(fields.note !== undefined ? { note: fields.note } : {}),
  };
}

export function toPersonEntryDto(entry: PersonEntry): PersonEntryDto {
  return {
    id: entry.id,
    personId: entry.personId,
    direction: entry.direction,
    amount: formatAmount(entry.amount),
    entryDate: formatDateOnly(entry.entryDate),
    dueDate: formatDateOnlyOrNull(entry.dueDate),
    paymentMethod: entry.paymentMethod,
    note: entry.note,
    isDeleted: entry.isDeleted,
    modifiedAt: entry.modifiedAt,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

export function toPersonEntryData(fields: Partial<PersonEntryFieldsDto>) {
  return {
    ...(fields.direction !== undefined ? { direction: fields.direction } : {}),
    ...(fields.amount !== undefined ? { amount: fields.amount } : {}),
    ...(fields.entryDate !== undefined
      ? { entryDate: parseDateOnly(fields.entryDate) }
      : {}),
    ...(fields.dueDate !== undefined
      ? {
          dueDate:
            fields.dueDate === null ? null : parseDateOnly(fields.dueDate),
        }
      : {}),
    ...(fields.paymentMethod !== undefined
      ? { paymentMethod: fields.paymentMethod }
      : {}),
    ...(fields.note !== undefined ? { note: fields.note } : {}),
  };
}
