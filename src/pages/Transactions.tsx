import { useMemo } from 'react';
import { Download, Plus } from 'lucide-react';
import { FilterBar } from '@/components/transactions/FilterBar';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { TransactionListSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatDateHeading } from '@/lib/format';
import { exportTransactionsToCsv } from '@/lib/utils';
import type { Category, CurrencyCode, Transaction, TransactionFilters } from '@/types/database';
import { toast } from 'sonner';

interface TransactionsPageProps {
  loading: boolean;
  transactions: Transaction[];
  categories: Category[];
  currency: CurrencyCode;
  filters: TransactionFilters;
  onFiltersChange: (patch: Partial<TransactionFilters>) => void;
  onResetFilters: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onOpenQuickAdd: () => void;
}

export function TransactionsPage({
  loading,
  transactions,
  categories,
  currency,
  filters,
  onFiltersChange,
  onResetFilters,
  onEditTransaction,
  onDeleteTransaction,
  onOpenQuickAdd,
}: TransactionsPageProps) {
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filters.datePreset !== 'all') {
        if (filters.startDate && tx.transaction_date < filters.startDate) return false;
        if (filters.endDate && tx.transaction_date > filters.endDate) return false;
      }
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      if (filters.categoryId !== 'all' && tx.category_id !== filters.categoryId) return false;
      if (filters.paymentMethod !== 'all' && tx.payment_method !== filters.paymentMethod) {
        return false;
      }
      if (query) {
        const catName = tx.category_id ? categoryMap.get(tx.category_id)?.name ?? '' : '';
        const haystack = `${tx.merchant ?? ''} ${tx.note ?? ''} ${catName} ${tx.payment_method}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [transactions, filters, categoryMap]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ date: string; items: Transaction[]; dayNet: number }> = [];
    const indexMap = new Map<string, number>();

    for (const tx of filtered) {
      let idx = indexMap.get(tx.transaction_date);
      if (idx === undefined) {
        idx = groups.length;
        indexMap.set(tx.transaction_date, idx);
        groups.push({ date: tx.transaction_date, items: [], dayNet: 0 });
      }
      groups[idx].items.push(tx);
      groups[idx].dayNet += tx.type === 'income' ? tx.amount : -tx.amount;
    }

    return groups;
  }, [filtered]);

  const handleExport = () => {
    exportTransactionsToCsv(filtered, categories, currency);
    toast.success(`Exported ${filtered.length} filtered transaction${filtered.length === 1 ? '' : 's'}`);
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
            Ledger
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            {filtered.length} matching entr{filtered.length === 1 ? 'y' : 'ies'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add entry
          </button>
        </div>
      </div>

      {/* Filters */}
      <FilterBar
        filters={filters}
        categories={categories}
        onChange={onFiltersChange}
        onReset={onResetFilters}
      />

      {/* Compact totals bar */}
      <div className="grid grid-cols-3 divide-x divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Inflow</p>
          <p className="font-money mt-0.5 text-[14.5px] font-semibold text-[var(--income-text)]">
            {formatCurrency(totals.income, currency)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Outflow</p>
          <p className="font-money mt-0.5 text-[14.5px] font-semibold text-[var(--expense-text)]">
            {formatCurrency(totals.expense, currency)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">Net</p>
          <p className="font-money mt-0.5 text-[14.5px] font-semibold text-[var(--text-primary)]">
            {formatCurrency(totals.net, currency, { signed: true })}
          </p>
        </div>
      </div>

      {/* Grouped ledger */}
      <div className="card-surface overflow-hidden">
        {loading ? (
          <TransactionListSkeleton rows={8} />
        ) : groupedByDate.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-[14px] font-medium text-[var(--text-primary)]">
              No transactions match these filters
            </p>
            <p className="mt-1 text-[12.5px] text-[var(--text-muted)]">
              Adjust your date range or search query, or record a new entry.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="h-8.5 rounded-lg border border-[var(--border)] px-3.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="h-8.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                Add entry
              </button>
            </div>
          </div>
        ) : (
          <div>
            {groupedByDate.map((group) => (
              <div key={group.date}>
                <div className="flex items-center justify-between border-y border-[var(--border)] bg-[var(--surface-subtle)]/55 px-4 py-2 first:border-t-0 sm:px-5">
                  <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                    {formatDateHeading(group.date)}
                  </span>
                  <span className="font-money text-[11.5px] font-medium text-[var(--text-muted)]">
                    {formatCurrency(group.dayNet, currency, { signed: true, decimals: 0 })}
                  </span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {group.items.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      transaction={tx}
                      category={tx.category_id ? categoryMap.get(tx.category_id) : undefined}
                      currency={currency}
                      showDate={false}
                      onEdit={onEditTransaction}
                      onDelete={onDeleteTransaction}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
