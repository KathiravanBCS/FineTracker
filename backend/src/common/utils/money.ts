import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

/** Money is sent and returned as a decimal string ("249.50") so no paise are lost to floats. */
export const amountPattern = /^\d{1,12}(\.\d{1,2})?$/;

/** A positive amount with at most 2 decimals; numbers are accepted and turned into strings. */
export function IsAmount(): PropertyDecorator {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'number' ? String(value) : value,
    ),
    IsString(),
    Matches(amountPattern, {
      message: '$property must be a positive number with at most 2 decimals',
    }),
  );
}

/** A Prisma Decimal, or anything else with toFixed. */
interface DecimalLike {
  toFixed(digits: number): string;
}

export function formatAmount(value: DecimalLike): string {
  return value.toFixed(2);
}

export function formatAmountOrNull(value: DecimalLike | null): string | null {
  return value === null ? null : value.toFixed(2);
}

/** 450000n → "4500.00", -5000n → "-50.00". */
export function formatPaise(value: bigint): string {
  const sign = value < 0n ? '-' : '';
  const abs = value < 0n ? -value : value;
  const rupees = abs / 100n;
  const rest = (abs % 100n).toString().padStart(2, '0');
  return `${sign}${rupees}.${rest}`;
}
