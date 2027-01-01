import { formatDateOnly, isDateOnly, parseDateOnly } from './date-only';

describe('date-only', () => {
  it('accepts real calendar dates', () => {
    expect(isDateOnly('2027-01-31')).toBe(true);
    expect(isDateOnly('2028-02-29')).toBe(true);
  });

  it('rejects impossible dates and other shapes', () => {
    for (const value of [
      '2027-02-29',
      '2027-13-01',
      '2027-1-1',
      '2027-01-01T00:00:00Z',
      '',
      20270101,
      null,
    ]) {
      expect(isDateOnly(value)).toBe(false);
    }
  });

  it('round-trips without moving the day', () => {
    expect(formatDateOnly(parseDateOnly('2027-12-31'))).toBe('2027-12-31');
  });
});
