import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { CashFlowChart } from '@/components/charts/CashFlowChart';
import { CategoryBreakdown, type CategoryBreakdownItem } from '@/components/charts/CategoryBreakdown';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { OverviewSkeleton } from '@/components/ui/Skeleton';
import {
  formatCurrency,
  formatFullMonthLabel,
  getDaysElapsedInMonth,
  getMonthKey,
  getRecentMonthKeys,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Budget, Category, CurrencyCode, Transaction } from '@/types/database';

interface OverviewPageProps {
  loading: boolean;
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  currency: CurrencyCode;
  monthlyBudgetFallback: number;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onOpenQuickAdd: () => void;
  onNavigateToTransactions: (categoryId?: string) => void;
  onNavigateToBudgets: () => void;
}

export function OverviewPage({
  loading,
  transactions,
  categories,
  budgets,
  currency,
  monthlyBudgetFallback,
  onEditTransaction,
  onDeleteTransaction,
  onOpenQuickAdd,
  onNavigateToTransactions,
  onNavigateToBudgets,
}: OverviewPageProps) {
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month, -1 = previous, etc.

  const selectedMonthKey = useMemo(() => {
    const now = new Date();
    return getMonthKey(new Date(now.getFullYear(), now.getMonth() + monthOffset, 1));
  }, [monthOffset]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.transaction_date.startsWith(selectedMonthKey)),
    [transactions, selectedMonthKey]
  );

  const metrics = useMemo(() => {
    const totalIncome = monthTransactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);

    const totalSpent = monthTransactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    const netBalance = totalIncome - totalSpent;

    const globalBudgetRow =
      budgets.find((b) => b.category_id === null && b.month === selectedMonthKey) ??
      budgets.find((b) => b.category_id === null && b.month === 'default');

    const globalBudget = globalBudgetRow?.amount ?? monthlyBudgetFallback ?? 50000;
    const remainingBudget = globalBudget - totalSpent;
    const budgetPct = globalBudget > 0 ? (totalSpent / globalBudget) * 100 : 0;

    const elapsedDays = getDaysElapsedInMonth(selectedMonthKey);
    const dailyAvg = totalSpent / elapsedDays;

    const recurringTotal = monthTransactions
      .filter((t) => t.type === 'expense' && t.is_recurring)
      .reduce((acc, t) => acc + t.amount, 0);

    return {
      totalIncome,
      totalSpent,
      netBalance,
      globalBudget,
      remainingBudget,
      budgetPct,
      dailyAvg,
      elapsedDays,
      recurringTotal,
    };
  }, [monthTransactions, budgets, selectedMonthKey, monthlyBudgetFallback]);

  const cashFlowData = useMemo(() => {
    const keys = getRecentMonthKeys(6);
    return keys.map((key) => {
      const txs = transactions.filter((t) => t.transaction_date.startsWith(key));
      return {
        monthKey: key,
        income: txs.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0),
        expense: txs.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0),
      };
    });
  }, [transactions]);

  const categoryBreakdown: CategoryBreakdownItem[] = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense') continue;
      const key = tx.category_id ?? '__uncategorized__';
      const prev = map.get(key) ?? { amount: 0, count: 0 };
      map.set(key, { amount: prev.amount + tx.amount, count: prev.count + 1 });
    }

    const items: CategoryBreakdownItem[] = [];
    for (const [key, val] of map.entries()) {
      const cat = key === '__uncategorized__' ? undefined : categoryMap.get(key);
      items.push({
        categoryId: key,
        name: cat?.name ?? 'Uncategorized',
        icon: cat?.icon ?? 'tag',
        color: cat?.color ?? '#71717A',
        amount: val.amount,
        percentage: metrics.totalSpent > 0 ? (val.amount / metrics.totalSpent) * 100 : 0,
        count: val.count,
      });
    }

    return items.sort((a, b) => b.amount - a.amount).slice(0, 6);
  }, [monthTransactions, categoryMap, metrics.totalSpent]);

  const recentTransactions = useMemo(
    () => monthTransactions.slice(0, 7),
    [monthTransactions]
  );

  if (loading) return <OverviewSkeleton />;

  const budgetBarColor =
    metrics.budgetPct >= 95
      ? '#E11D48'
      : metrics.budgetPct >= 75
        ? '#D97706'
        : '#059669';

  return (
    <div className="space-y-6">
      {/* Page Title & Month Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
            {formatFullMonthLabel(selectedMonthKey)}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            {monthTransactions.length} transaction{monthTransactions.length === 1 ? '' : 's'} logged
            {metrics.recurringTotal > 0 && (
              <>
                {' '}
                · <span className="font-money">{formatCurrency(metrics.recurringTotal, currency, { decimals: 0 })}</span> recurring
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m - 1)}
            className="flex h-7.5 w-7.5 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset(0)}
            disabled={monthOffset === 0}
            className="px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            Current
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
            disabled={monthOffset === 0}
            className="flex h-7.5 w-7.5 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-40"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Net Balance */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[var(--text-muted)]">Net balance</span>
            {metrics.netBalance >= 0 ? (
              <TrendingUp className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
            ) : (
              <TrendingDown className="h-4 w-4 text-[#E11D48]" strokeWidth={1.75} />
            )}
          </div>
          <p
            className={cn(
              'font-money mt-2.5 text-[23px] font-semibold tracking-tight',
              metrics.netBalance < 0 ? 'text-[var(--expense-text)]' : 'text-[var(--text-primary)]'
            )}
          >
            {formatCurrency(metrics.netBalance, currency, { signed: metrics.netBalance < 0 })}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
            Income <span className="font-money text-[var(--income-text)]">{formatCurrency(metrics.totalIncome, currency, { decimals: 0 })}</span>
          </p>
        </div>

        {/* Total Spent */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[var(--text-muted)]">Total spent</span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {monthTransactions.filter((t) => t.type === 'expense').length} items
            </span>
          </div>
          <p className="font-money mt-2.5 text-[23px] font-semibold tracking-tight text-[var(--text-primary)]">
            {formatCurrency(metrics.totalSpent, currency)}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
            Of <span className="font-money">{formatCurrency(metrics.globalBudget, currency, { decimals: 0 })}</span> monthly cap
          </p>
        </div>

        {/* Remaining Budget */}
        <button
          type="button"
          onClick={onNavigateToBudgets}
          className="card-surface p-5 text-left transition-colors duration-150 hover:border-[var(--border-strong)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[var(--text-muted)]">
              Remaining budget
            </span>
            <span className="font-money text-[11.5px] font-medium text-[var(--text-muted)]">
              {Math.min(999, Math.round(metrics.budgetPct))}% used
            </span>
          </div>
          <p
            className={cn(
              'font-money mt-2.5 text-[23px] font-semibold tracking-tight',
              metrics.remainingBudget < 0
                ? 'text-[var(--expense-text)]'
                : 'text-[var(--text-primary)]'
            )}
          >
            {formatCurrency(metrics.remainingBudget, currency)}
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, metrics.budgetPct))}%`,
                backgroundColor: budgetBarColor,
              }}
            />
          </div>
        </button>

        {/* Daily Average Spend */}
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[var(--text-muted)]">Daily average</span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {metrics.elapsedDays}d window
            </span>
          </div>
          <p className="font-money mt-2.5 text-[23px] font-semibold tracking-tight text-[var(--text-primary)]">
            {formatCurrency(metrics.dailyAvg, currency)}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
            Avg expense per day this month
          </p>
        </div>
      </div>

      {/* Charts Grid — Asymmetric 7 / 5 split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="card-surface p-5 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Cash flow</h3>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Income vs. expenses over the last 6 months
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#10B981]" />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#E11D48]" />
                Expenses
              </span>
            </div>
          </div>
          <CashFlowChart data={cashFlowData} currency={currency} />
        </section>

        <section className="card-surface p-5 lg:col-span-5">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Spending by category
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Top categories in {formatFullMonthLabel(selectedMonthKey).split(' ')[0]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTransactions()}
              className="text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
            >
              View ledger
            </button>
          </div>
          <CategoryBreakdown
            items={categoryBreakdown}
            totalSpent={metrics.totalSpent}
            currency={currency}
            onSelectCategory={(catId) => {
              if (catId !== '__uncategorized__') onNavigateToTransactions(catId);
            }}
          />
        </section>
      </div>

      {/* Recent Transactions */}
      <section className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Recent transactions
            </h3>
            <p className="text-[12px] text-[var(--text-muted)]">
              Latest activity for {formatFullMonthLabel(selectedMonthKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTransactions()}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            All entries
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-[var(--text-primary)]">
              No entries in {formatFullMonthLabel(selectedMonthKey)}
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] text-[var(--text-muted)]">
              Record your first expense or income to start tracking cash flow and budgets.
            </p>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              Add first entry
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {recentTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                category={tx.category_id ? categoryMap.get(tx.category_id) : undefined}
                currency={currency}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
