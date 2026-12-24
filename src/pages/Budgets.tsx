import { useMemo, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Skeleton } from '@/components/ui/Skeleton';
import { CURRENCIES, formatCurrency, formatFullMonthLabel, getMonthKey } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Budget, BudgetInput, Category, CurrencyCode, Transaction } from '@/types/database';

interface BudgetsPageProps {
  loading: boolean;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  currency: CurrencyCode;
  monthlyBudgetFallback: number;
  onSaveBudget: (input: BudgetInput) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}

function barColor(pct: number): string {
  if (pct >= 95) return '#E11D48'; // Muted Rose
  if (pct >= 75) return '#D97706'; // Amber warning
  return '#059669'; // Forest Emerald
}

export function BudgetsPage({
  loading,
  categories,
  transactions,
  budgets,
  currency,
  monthlyBudgetFallback,
  onSaveBudget,
  onDeleteBudget,
}: BudgetsPageProps) {
  const monthKey = getMonthKey();
  const currencySymbol = CURRENCIES[currency]?.symbol ?? '₹';

  const [editingGlobal, setEditingGlobal] = useState(false);
  const [globalDraft, setGlobalDraft] = useState('');

  const [addingCat, setAddingCat] = useState(false);
  const [newCatId, setNewCatId] = useState('');
  const [newCatAmount, setNewCatAmount] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const monthSpend = useMemo(() => {
    const byCat = new Map<string, number>();
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.transaction_date.startsWith(monthKey)) continue;
      total += tx.amount;
      if (tx.category_id) {
        byCat.set(tx.category_id, (byCat.get(tx.category_id) ?? 0) + tx.amount);
      }
    }
    return { total, byCat };
  }, [transactions, monthKey]);

  const globalBudgetRow = useMemo(
    () =>
      budgets.find((b) => b.category_id === null && b.month === monthKey) ??
      budgets.find((b) => b.category_id === null && b.month === 'default'),
    [budgets, monthKey]
  );

  const globalLimit = globalBudgetRow?.amount ?? monthlyBudgetFallback ?? 50000;
  const globalPct = globalLimit > 0 ? (monthSpend.total / globalLimit) * 100 : 0;

  const categoryBudgets = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    return budgets
      .filter((b) => b.category_id !== null && b.month === 'default')
      .map((b) => {
        const cat = b.category_id ? catMap.get(b.category_id) : undefined;
        const spent = b.category_id ? monthSpend.byCat.get(b.category_id) ?? 0 : 0;
        const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
        return { budget: b, category: cat, spent, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, categories, monthSpend]);

  const unbudgetedCategories = useMemo(() => {
    const used = new Set(categoryBudgets.map((cb) => cb.budget.category_id));
    return expenseCategories.filter((c) => !used.has(c.id));
  }, [expenseCategories, categoryBudgets]);

  const handleSaveGlobal = async (e: FormEvent) => {
    e.preventDefault();
    const val = parseFloat(globalDraft);
    if (!Number.isFinite(val) || val < 0) return;
    await onSaveBudget({ category_id: null, month: 'default', amount: val });
    setEditingGlobal(false);
  };

  const handleAddCategoryBudget = async (e: FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newCatAmount);
    if (!newCatId || !Number.isFinite(val) || val <= 0) return;
    await onSaveBudget({ category_id: newCatId, month: 'default', amount: val });
    setAddingCat(false);
    setNewCatId('');
    setNewCatAmount('');
  };

  const handleSaveRow = async (categoryId: string) => {
    const val = parseFloat(editDraft);
    if (!Number.isFinite(val) || val < 0) return;
    await onSaveBudget({ category_id: categoryId, month: 'default', amount: val });
    setEditingId(null);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
            Budgets &amp; limits
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Tracking spending for {formatFullMonthLabel(monthKey)}. Bars shift at 75% and 95%.
          </p>
        </div>

        {unbudgetedCategories.length > 0 && !addingCat && (
          <button
            type="button"
            onClick={() => {
              setNewCatId(unbudgetedCategories[0]?.id ?? '');
              setNewCatAmount('');
              setAddingCat(true);
            }}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Add category limit
          </button>
        )}
      </div>

      {/* Global Monthly Limit Card */}
      <section className="card-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Global monthly limit
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
              <span className="font-money text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
                {formatCurrency(monthSpend.total, currency)}
              </span>
              <span className="text-[13.5px] text-[var(--text-muted)]">
                of{' '}
                <span className="font-money font-medium text-[var(--text-secondary)]">
                  {formatCurrency(globalLimit, currency, { decimals: 0 })}
                </span>
              </span>
            </div>
          </div>

          {!editingGlobal ? (
            <button
              type="button"
              onClick={() => {
                setGlobalDraft(String(globalLimit));
                setEditingGlobal(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
              Edit limit
            </button>
          ) : (
            <form onSubmit={handleSaveGlobal} className="flex items-center gap-2">
              <div className="flex h-8.5 items-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5">
                <span className="font-money mr-1 text-[13px] text-[var(--text-muted)]">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="100"
                  autoFocus
                  value={globalDraft}
                  onChange={(e) => setGlobalDraft(e.target.value)}
                  className="font-money w-28 bg-transparent text-[13px] font-medium text-[var(--text-primary)] outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex h-8.5 w-8.5 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-fg)]"
                aria-label="Save global budget"
              >
                <Check className="h-4 w-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => setEditingGlobal(false)}
                className="flex h-8.5 w-8.5 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-muted)]"
                aria-label="Cancel"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </form>
          )}
        </div>

        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, Math.max(0, globalPct))}%`,
              backgroundColor: barColor(globalPct),
            }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[12px]">
          <span
            className={cn(
              'font-medium',
              globalPct >= 95
                ? 'text-[var(--expense-text)]'
                : globalPct >= 75
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-[var(--income-text)]'
            )}
          >
            {globalPct >= 100
              ? `Exceeded by ${formatCurrency(monthSpend.total - globalLimit, currency, { decimals: 0 })}`
              : `${formatCurrency(globalLimit - monthSpend.total, currency, { decimals: 0 })} remaining`}
          </span>
          <span className="font-money text-[var(--text-muted)]">
            {globalPct.toFixed(1)}% utilized
          </span>
        </div>
      </section>

      {/* Inline Add Category Budget Form */}
      {addingCat && (
        <form
          onSubmit={handleAddCategoryBudget}
          className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
              Category
            </label>
            <select
              value={newCatId}
              onChange={(e) => setNewCatId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            >
              {unbudgetedCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:w-44">
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
              Monthly limit ({currencySymbol})
            </label>
            <input
              type="number"
              min="1"
              step="100"
              required
              placeholder="e.g. 5000"
              value={newCatAmount}
              onChange={(e) => setNewCatAmount(e.target.value)}
              className="font-money h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 rounded-lg bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setAddingCat(false)}
              className="h-9 rounded-lg border border-[var(--border)] px-3 text-[13px] text-[var(--text-secondary)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Per-Category Budget Cards */}
      <div>
        <h3 className="mb-3 text-[13px] font-semibold text-[var(--text-primary)]">
          Category budgets ({categoryBudgets.length})
        </h3>
        {categoryBudgets.length === 0 ? (
          <div className="card-surface flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
              No category budgets yet
            </p>
            <p className="mt-1 text-[12.5px] text-[var(--text-muted)]">
              Set limits on dining, groceries, or shopping to spot overspending early.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {categoryBudgets.map(({ budget, category, spent, pct }) => {
              const isEditing = editingId === budget.id;
              return (
                <div key={budget.id} className="card-surface p-4.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                        <CategoryIcon
                          name={category?.icon}
                          className="h-4 w-4"
                          style={category?.color ? { color: category.color } : undefined}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                          {category?.name ?? 'Category'}
                        </p>
                        <p className="text-[11.5px] text-[var(--text-muted)]">
                          {pct >= 100
                            ? `Over by ${formatCurrency(spent - budget.amount, currency, { decimals: 0 })}`
                            : `${formatCurrency(budget.amount - spent, currency, { decimals: 0 })} left`}
                        </p>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          step="100"
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && budget.category_id) {
                              void handleSaveRow(budget.category_id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          className="font-money h-7.5 w-24 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[12.5px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            budget.category_id && void handleSaveRow(budget.category_id)
                          }
                          className="flex h-7.5 w-7.5 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-fg)]"
                          aria-label="Save"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(budget.id);
                            setEditDraft(String(budget.amount));
                          }}
                          className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                          aria-label="Edit category budget"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteBudget(budget.id)}
                          className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors duration-150 hover:bg-rose-50 hover:text-[var(--expense-text)] dark:hover:bg-rose-950/40"
                          aria-label="Remove category budget"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, pct))}%`,
                        backgroundColor: barColor(pct),
                      }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="font-money font-medium text-[var(--text-primary)]">
                      {formatCurrency(spent, currency, { decimals: 0 })}
                      <span className="font-normal text-[var(--text-muted)]">
                        {' '}
                        / {formatCurrency(budget.amount, currency, { decimals: 0 })}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'font-money font-medium',
                        pct >= 95
                          ? 'text-[var(--expense-text)]'
                          : pct >= 75
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[var(--text-muted)]'
                      )}
                    >
                      {Math.round(pct)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
