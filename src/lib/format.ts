import type { CurrencyCode } from '@/types/database';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)', locale: 'en-IN' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar (USD)', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (EUR)', locale: 'de-DE' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', locale: 'en-GB' },
  AED: { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham (AED)', locale: 'en-AE' },
  SGD: { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar (SGD)', locale: 'en-SG' },
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCIES);

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: {
    decimals?: number;
    compact?: boolean;
    signed?: boolean;
  }
): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const decimals = options?.decimals ?? 2;
  const absVal = Math.abs(Number.isFinite(amount) ? amount : 0);

  if (options?.compact) {
    if (currency === 'INR') {
      if (absVal >= 10000000) return `${cfg.symbol}${(absVal / 10000000).toFixed(2)}Cr`;
      if (absVal >= 100000) return `${cfg.symbol}${(absVal / 100000).toFixed(1)}L`;
      if (absVal >= 1000) return `${cfg.symbol}${(absVal / 1000).toFixed(absVal >= 10000 ? 0 : 1)}k`;
    } else {
      if (absVal >= 1000000) return `${cfg.symbol}${(absVal / 1000000).toFixed(1)}M`;
      if (absVal >= 1000) return `${cfg.symbol}${(absVal / 1000).toFixed(absVal >= 10000 ? 0 : 1)}k`;
    }
    return `${cfg.symbol}${absVal.toFixed(0)}`;
  }

  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(absVal);

  const prefix = options?.signed
    ? amount > 0
      ? '+'
      : amount < 0
        ? '-'
        : ''
    : amount < 0
      ? '-'
      : '';

  return `${prefix}${cfg.symbol}${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getDateRangeForPreset(preset: 'this_week' | 'this_month' | 'last_month'): {
  startDate: string;
  endDate: string;
} {
  const now = new Date();
  const toISO = (dt: Date) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  if (preset === 'this_week') {
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday start
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    return { startDate: toISO(monday), endDate: toISO(now) };
  }

  if (preset === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { startDate: toISO(start), endDate: toISO(end) };
  }

  // this_month
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { startDate: toISO(start), endDate: toISO(end) };
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatDateHeading(isoDate: string): string {
  const today = getTodayISO();
  const yesterdayDt = new Date();
  yesterdayDt.setDate(yesterdayDt.getDate() - 1);
  const yesterday = `${yesterdayDt.getFullYear()}-${String(yesterdayDt.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDt.getDate()).padStart(2, '0')}`;

  if (isoDate === today) return 'Today';
  if (isoDate === yesterday) return 'Yesterday';

  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const currentYear = new Date().getFullYear();
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(y !== currentYear ? { year: 'numeric' } : {}),
  }).format(date);
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' }).format(
    new Date(y, m - 1, 1)
  );
}

export function formatFullMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, 1)
  );
}

export function getRecentMonthKeys(count: number = 6): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(getMonthKey(dt));
  }
  return keys;
}

export function getDaysElapsedInMonth(monthKey: string): number {
  const now = new Date();
  const currentKey = getMonthKey(now);
  if (monthKey === currentKey) {
    return Math.max(1, now.getDate());
  }
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
