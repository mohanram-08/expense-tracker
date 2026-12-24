import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Category, Transaction, Budget, Profile } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  categories: Category[],
  currency: string
): void {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const headers = [
    'Date',
    'Type',
    'Merchant / Title',
    'Category',
    `Amount (${currency})`,
    'Payment Method',
    'Recurring',
    'Note',
  ];

  const rows = transactions.map((tx) => [
    tx.transaction_date,
    tx.type,
    tx.merchant ?? '',
    tx.category_id ? categoryMap.get(tx.category_id) ?? 'Uncategorized' : 'Uncategorized',
    tx.type === 'expense' ? -Math.abs(tx.amount) : Math.abs(tx.amount),
    tx.payment_method,
    tx.is_recurring ? 'Monthly' : 'No',
    tx.note ?? '',
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  triggerDownload(csv, `ledgr-transactions-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
}

export function exportAllDataToJson(payload: {
  profile: Profile | null;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
}): void {
  const json = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      app: 'Ledgr',
      version: 1,
      ...payload,
    },
    null,
    2
  );
  triggerDownload(json, `ledgr-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
