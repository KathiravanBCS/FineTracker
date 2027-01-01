/**
 * Calendar dates ("2027-01-31") without a time or time zone, as stored in DATE columns. They are
 * carried as UTC midnight inside the app so no time zone can move them to another day.
 */
const dateOnlyPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateOnly(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const match = dateOnlyPattern.exec(value);

  if (!match) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === Number(match[1]) &&
    date.getUTCMonth() + 1 === Number(match[2]) &&
    date.getUTCDate() === Number(match[3])
  );
}

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatDateOnlyOrNull(date: Date | null): string | null {
  return date ? formatDateOnly(date) : null;
}
