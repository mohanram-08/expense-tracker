import { Pencil, Repeat, Trash2 } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { formatCurrency, formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Category, CurrencyCode, Transaction } from '@/types/database';

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  currency: CurrencyCode;
  showDate?: boolean;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

export function TransactionRow({
  transaction,
  category,
  currency,
  showDate = true,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const isIncome = transaction.type === 'income';
  const title = transaction.merchant || category?.name || (isIncome ? 'Income' : 'Expense');

  return (
    <div className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[var(--surface-subtle)]/50 sm:px-5">
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
          style={category?.color ? { borderColor: `${category.color}28` } : undefined}
        >
          <CategoryIcon
            name={category?.icon}
            className="h-4 w-4"
            style={category?.color ? { color: category.color } : undefined}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
              {title}
            </p>
            {transaction.is_recurring && (
              <span
                className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                title="Recurring monthly"
              >
                <Repeat className="h-2.5 w-2.5" strokeWidth={2} />
                Monthly
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-[var(--text-muted)]">
            <span className="truncate">{category?.name ?? 'Uncategorized'}</span>
            <span aria-hidden="true">·</span>
            <span>{transaction.payment_method}</span>
            {showDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatShortDate(transaction.transaction_date)}</span>
              </>
            )}
            {transaction.note && (
              <>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden max-w-[180px] truncate sm:inline">{transaction.note}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span
          className={cn(
            'font-money text-[13.5px] font-semibold',
            isIncome ? 'text-[var(--income-text)]' : 'text-[var(--text-primary)]'
          )}
        >
          {formatCurrency(isIncome ? transaction.amount : -transaction.amount, currency, {
            signed: true,
          })}
        </span>

        <div className="flex items-center gap-0.5 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(transaction)}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Edit transaction"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(transaction)}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors duration-150 hover:bg-rose-50 hover:text-[var(--expense-text)] dark:hover:bg-rose-950/40"
            aria-label="Delete transaction"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}
