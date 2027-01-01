import { clampModifiedAt } from './modified-at';

describe('clampModifiedAt', () => {
  const now = new Date('2027-01-01T10:00:00.000Z');

  it('keeps times in the past', () => {
    expect(clampModifiedAt('2027-01-01T09:00:00.000Z', now).toISOString()).toBe(
      '2027-01-01T09:00:00.000Z',
    );
  });

  it('allows a few minutes of clock difference', () => {
    expect(clampModifiedAt('2027-01-01T10:04:00.000Z', now).toISOString()).toBe(
      '2027-01-01T10:04:00.000Z',
    );
  });

  it('caps times far in the future at now', () => {
    expect(clampModifiedAt('2099-01-01T00:00:00.000Z', now)).toBe(now);
  });
});
