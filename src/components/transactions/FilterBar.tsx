import { Search, SlidersHorizontal, X } from 'lucide-react';
import { PAYMENT_METHODS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { Category, DatePreset, PaymentMethod, TransactionFilters, TransactionType } from '@/types/database';

interface FilterBarProps {
  filters: TransactionFilters;
  categories: Category[];
  onChange: (patch: Partial<TransactionFilters>) => void;
  onReset: () => void;
}

const DATE_PRESETS: Array<{ id: DatePreset; label: string }> = [
  { id: 'this_week', label: 'This week' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
];

export function FilterBar({ filters, categories, onChange, onReset }: FilterBarProps) {
  const hasActiveFilters =
    filters.categoryId !== 'all' ||
    filters.paymentMethod !== 'all' ||
    filters.type !== 'all' ||
    filters.search.trim() !== '' ||
    filters.datePreset !== 'this_month';

  return (
    <div className="space-y-3">
      {/* Search + quick type toggle row */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search merchants, notes, or categories..."
            className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/75 focus:border-[var(--border-strong)]"
          />
        </div>

        {/* Date preset segmented pills */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
          {DATE_PRESETS.map((preset) => {
            const active = filters.datePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ datePreset: preset.id })}
                className={cn(
                  'shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors duration-150',
                  active
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom date inputs */}
      {filters.datePreset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <span className="text-[12px] font-medium text-[var(--text-secondary)]">Range</span>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ startDate: e.target.value })}
            className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
          />
          <span className="text-[12px] text-[var(--text-muted)]">to</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
            className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
          />
        </div>
      )}

      {/* Secondary facet filters */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 pr-1 text-[12px] text-[var(--text-muted)]">
          <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
          Filters
        </span>

        <select
          aria-label="Filter by type"
          value={filters.type}
          onChange={(e) => onChange({ type: e.target.value as TransactionType | 'all' })}
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
        >
          <option value="all">All types</option>
          <option value="expense">Expenses only</option>
          <option value="income">Income only</option>
        </select>

        <select
          aria-label="Filter by category"
          value={filters.categoryId}
          onChange={(e) => onChange({ categoryId: e.target.value })}
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by payment method"
          value={filters.paymentMethod}
          onChange={(e) =>
            onChange({ paymentMethod: e.target.value as PaymentMethod | 'all' })
          }
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
        >
          <option value="all">All methods</option>
          {PAYMENT_METHODS.map((pm) => (
            <option key={pm} value={pm}>
              {pm}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
