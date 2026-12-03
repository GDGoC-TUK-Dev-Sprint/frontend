// 서버가 표시 통화로 환산해 준 금액을 화면 문자열로 바꾼다 (spec F7-3). 앱이 직접 계산하는 것은 지출 입력의 합계·기준 환산뿐이다
export type Money = { amount: number; currency: string };
export type MoneyRange = { min: number; max: number; currency: string };

const SYMBOLS: Record<string, string> = {
  KRW: '₩',
  JPY: '¥',
  USD: '$',
  EUR: '€',
};

// KRW·JPY는 정수, USD·EUR는 소수 둘째 자리까지 (서버 반올림 규칙과 같다)
export const decimalsOf = (currency: string) =>
  currency === 'USD' || currency === 'EUR' ? 2 : 0;

export const currencySymbol = (currency: string) =>
  SYMBOLS[currency] ?? currency;

export const roundTo = (n: number, decimals: number) =>
  Math.round(n * 10 ** decimals) / 10 ** decimals;

// 사용자가 입력한 금액. 쉼표·공백을 빼고 숫자로. 비었거나 숫자가 아니거나 음수면 null
export function parseAmount(text: string) {
  const n = Number(text.replace(/[,\s]/g, ''));
  return text.trim() && Number.isFinite(n) && n >= 0 ? n : null;
}

export function formatMoney({ amount, currency }: Money) {
  const decimals = decimalsOf(currency);
  const number = amount.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${SYMBOLS[currency] ?? `${currency} `}${number}`;
}

// 경비는 범위로 보여준다. 최소와 최대가 같으면 한 값만
export function formatRange({ min, max, currency }: MoneyRange) {
  const low = formatMoney({ amount: min, currency });
  return min === max
    ? low
    : `${low} ~ ${formatMoney({ amount: max, currency })}`;
}
