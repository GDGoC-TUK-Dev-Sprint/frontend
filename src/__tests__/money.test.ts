import {
  currencySymbol,
  decimalsOf,
  formatMoney,
  formatRange,
  parseAmount,
  roundTo,
} from '../utils/money';

const krw = (amount: number) => ({ amount, currency: 'KRW' });

test('통화 기호와 천 단위 쉼표', () => {
  expect(formatMoney(krw(1240000))).toBe('₩1,240,000');
  expect(formatMoney({ amount: 12.5, currency: 'USD' })).toBe('$12.50');
});

test('범위는 최소~최대, 같으면 한 값', () => {
  expect(formatRange({ min: 37000, max: 63000, currency: 'KRW' })).toBe(
    '₩37,000 ~ ₩63,000',
  );
  expect(formatRange({ min: 5000, max: 5000, currency: 'KRW' })).toBe('₩5,000');
});

test('통화별 소수 자릿수와 기호', () => {
  expect(decimalsOf('KRW')).toBe(0);
  expect(decimalsOf('EUR')).toBe(2);
  expect(currencySymbol('JPY')).toBe('¥');
  expect(currencySymbol('XYZ')).toBe('XYZ');
});

test('입력 금액 읽기: 쉼표·공백 허용, 빈 값·음수·문자는 null', () => {
  expect(parseAmount('12,000')).toBe(12000);
  expect(parseAmount(' 3.5 ')).toBe(3.5);
  expect(parseAmount('0')).toBe(0);
  expect(parseAmount('')).toBeNull();
  expect(parseAmount('  ')).toBeNull();
  expect(parseAmount('-1')).toBeNull();
  expect(parseAmount('abc')).toBeNull();
});

test('반올림', () => {
  expect(roundTo(10 / 3, 2)).toBe(3.33);
  expect(roundTo(10 / 3, 0)).toBe(3);
});
