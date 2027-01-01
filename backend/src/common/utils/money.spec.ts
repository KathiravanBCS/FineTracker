import { amountPattern, formatPaise } from './money';

describe('formatPaise', () => {
  it.each([
    [0n, '0.00'],
    [5n, '0.05'],
    [450000n, '4500.00'],
    [-5000n, '-50.00'],
    [-1n, '-0.01'],
    [123456789n, '1234567.89'],
  ])('%s paise is %s', (paise, text) => {
    expect(formatPaise(paise)).toBe(text);
  });
});

describe('amountPattern', () => {
  it.each(['1', '0.5', '249.50', '123456789012.99'])('accepts %s', (v) => {
    expect(amountPattern.test(v)).toBe(true);
  });
  it.each(['', '-1', '1.234', '1e3', ' 1', '1,000', '1234567890123'])(
    'rejects %j',
    (v) => {
      expect(amountPattern.test(v)).toBe(false);
    },
  );
});
