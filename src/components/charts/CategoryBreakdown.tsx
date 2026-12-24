import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { formatCurrency } from '@/lib/format';
import type { CurrencyCode } from '@/types/database';

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  amount: number;
  percentage: number;
  count: number;
}

interface CategoryBreakdownProps {
  items: CategoryBreakdownItem[];
  totalSpent: number;
  currency: CurrencyCode;
  onSelectCategory?: (categoryId: string) => void;
}

export function CategoryBreakdown({
  items,
  totalSpent,
  currency,
  onSelectCategory,
}: CategoryBreakdownProps) {
  if (items.length === 0 || totalSpent <= 0) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border)] px-4 text-center">
        <p className="text-[13px] font-medium text-[var(--text-secondary)]">
          No expenses recorded in this period
        </p>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
          Add an expense to see category share here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {items.map((item) => (
        <button
          key={item.categoryId}
          type="button"
          onClick={() => onSelectCategory?.(item.categoryId)}
          className="group block w-full text-left"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
              >
                <CategoryIcon name={item.icon} className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[13px] font-medium text-[var(--text-primary)] group-hover:underline">
                {item.name}
              </span>
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
                {item.count}
              </span>
            </div>
            <div className="flex shrink-0 items-baseline gap-2.5">
              <span className="font-money text-[13px] font-medium text-[var(--text-primary)]">
                {formatCurrency(item.amount, currency, { decimals: 0 })}
              </span>
              <span className="font-money w-10 text-right text-[11.5px] text-[var(--text-muted)]">
                {item.percentage.toFixed(0)}%
              </span>
            </div>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(2, Math.min(100, item.percentage))}%`,
                backgroundColor: item.color || '#3F3F46',
              }}
            />
          </div>
        </button>
      ))}
    </div>
  );
}
