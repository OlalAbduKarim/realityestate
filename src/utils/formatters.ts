import { CurrencyCode, PricePeriod, TransactionType } from '../types/property';

/**
 * Configurable UGX per 1 USD exchange rate for diaspora & local buyer conversion.
 * Can be overridden via VITE_UGX_PER_USD_RATE in environment configuration.
 */
const parsedEnvRate = Number(
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_UGX_PER_USD_RATE) || ''
);
export const UGX_PER_USD_RATE =
  Number.isFinite(parsedEnvRate) && parsedEnvRate > 0 ? parsedEnvRate : 3700;

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: CurrencyCode = 'UGX',
  toCurrency: CurrencyCode = 'UGX',
  ugxPerUsdRate: number = UGX_PER_USD_RATE
): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (fromCurrency === toCurrency) return safeAmount;

  if (fromCurrency === 'UGX' && toCurrency === 'USD') {
    return Math.round(safeAmount / ugxPerUsdRate);
  }
  if (fromCurrency === 'USD' && toCurrency === 'UGX') {
    return Math.round(safeAmount * ugxPerUsdRate);
  }
  return safeAmount;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'UGX',
  short = false
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  if (currency === 'USD') {
    if (short) {
      if (safeAmount >= 1_000_000) {
        const millions = safeAmount / 1_000_000;
        return `$${millions % 1 === 0 ? millions : millions.toFixed(2)}M`;
      }
      if (safeAmount >= 1_000) {
        const thousands = safeAmount / 1_000;
        return `$${thousands % 1 === 0 ? thousands : thousands.toFixed(1)}k`;
      }
    }
    return `$${safeAmount.toLocaleString('en-US')}`;
  }

  if (short) {
    if (safeAmount >= 1_000_000_000) {
      const billions = safeAmount / 1_000_000_000;
      return `UGX ${billions % 1 === 0 ? billions : billions.toFixed(1)}B`;
    }
    if (safeAmount >= 1_000_000) {
      const millions = safeAmount / 1_000_000;
      return `UGX ${millions % 1 === 0 ? millions : millions.toFixed(0)}M`;
    }
    if (safeAmount >= 1_000) {
      return `UGX ${(safeAmount / 1_000).toFixed(0)}k`;
    }
  }

  return `UGX ${safeAmount.toLocaleString('en-US')}`;
}

export function formatUGX(amount: number, short = false): string {
  return formatCurrency(amount, 'UGX', short);
}

export function formatPriceDisplay(
  price: number,
  transaction: TransactionType,
  period?: PricePeriod,
  currency: CurrencyCode = 'UGX',
  short = true
): string {
  const formatted = formatCurrency(price, currency, short);
  if (period === 'year') {
    return `${formatted} / yr`;
  }
  if (period === 'month' || (transaction === 'rent' && period !== 'total')) {
    return `${formatted} / mo`;
  }
  return formatted;
}

export function formatConvertedPriceDisplay(
  price: number,
  sourceCurrency: CurrencyCode = 'UGX',
  displayCurrency: CurrencyCode = 'UGX',
  transaction: TransactionType = 'buy',
  period?: PricePeriod,
  short = true
): string {
  const converted = convertCurrencyAmount(price, sourceCurrency, displayCurrency);
  return formatPriceDisplay(converted, transaction, period, displayCurrency, short);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    (value || '').trim()
  );
}

/**
 * Validates whether a string is a valid ISO YYYY-MM-DD date or parseable ISO timestamp.
 */
export function isValidIsoDateString(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(trimmed)) return false;
  const parsed = new Date(trimmed);
  return !Number.isNaN(parsed.getTime());
}
