import { useCallback, useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { Sidebar } from '@/components/layout/Sidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Header } from '@/components/layout/Header';
import { AccountDrawer } from '@/components/layout/AccountDrawer';
import { QuickAddModal } from '@/components/transactions/QuickAddModal';
import { Skeleton } from '@/components/ui/Skeleton';
import { AuthPage } from '@/pages/Auth';
import { OverviewPage } from '@/pages/Overview';
import { TransactionsPage } from '@/pages/Transactions';
import { BudgetsPage } from '@/pages/Budgets';
import { SettingsPage } from '@/pages/Settings';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import {
  useBudgetsQuery,
  useCategoriesQuery,
  useLedgerMutations,
  useProfileQuery,
  useRealtimeSync,
  useTransactionsQuery,
} from '@/hooks/useLedger';
import { getDateRangeForPreset } from '@/lib/format';
import type {
  AppRoute,
  Transaction,
  TransactionFilters,
  TransactionInput,
} from '@/types/database';

function createInitialFilters(): TransactionFilters {
  const { startDate, endDate } = getDateRangeForPreset('this_month');
  return {
    datePreset: 'this_month',
    startDate,
    endDate,
    categoryId: 'all',
    paymentMethod: 'all',
    type: 'all',
    search: '',
  };
}

function AuthenticatedWorkspace() {
  const { authModalOpen, closeAuthModal, openAuthModal } = useAuth();
  const [route, setRoute] = useState<AppRoute>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [filters, setFilters] = useState<TransactionFilters>(createInitialFilters);
  const { canInstall, isInstalled, isIOS, promptInstall } = useInstallPrompt();

  const handleInstallApp = useCallback(async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      toast.success('Ledgr installed on your device');
    }
  }, [promptInstall]);

  // Handle PWA home-screen shortcuts (?action=add, ?route=transactions|budgets|settings)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const targetRoute = params.get('route');

    if (
      targetRoute === 'overview' ||
      targetRoute === 'transactions' ||
      targetRoute === 'budgets' ||
      targetRoute === 'settings'
    ) {
      setRoute(targetRoute);
    }
    if (action === 'add') {
      setEditingTx(null);
      setQuickAddOpen(true);
    }
    if (action || targetRoute) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Live cross-device sync via Supabase Realtime channels
  useRealtimeSync();

  const profileQuery = useProfileQuery();
  const categoriesQuery = useCategoriesQuery();
  const transactionsQuery = useTransactionsQuery();
  const budgetsQuery = useBudgetsQuery();
  const mutations = useLedgerMutations();

  const profile = profileQuery.data;
  const categories = categoriesQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const budgets = budgetsQuery.data ?? [];
  const currency = profile?.currency ?? 'INR';

  const loading =
    profileQuery.isLoading ||
    categoriesQuery.isLoading ||
    transactionsQuery.isLoading ||
    budgetsQuery.isLoading;

  // Cmd/Ctrl + K global shortcut for Quick Add
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setEditingTx(null);
        setQuickAddOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenQuickAdd = useCallback(() => {
    setEditingTx(null);
    setQuickAddOpen(true);
  }, []);

  const handleEditTransaction = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setQuickAddOpen(true);
  }, []);

  const handleSubmitTransaction = useCallback(
    async (input: TransactionInput, editingId?: string) => {
      if (editingId) {
        await mutations.editTransaction.mutateAsync({ id: editingId, input });
      } else {
        await mutations.addTransaction.mutateAsync(input);
      }
    },
    [mutations.addTransaction, mutations.editTransaction]
  );

  const handleFiltersChange = useCallback((patch: Partial<TransactionFilters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (
        patch.datePreset &&
        patch.datePreset !== 'all' &&
        patch.datePreset !== 'custom'
      ) {
        const range = getDateRangeForPreset(patch.datePreset);
        next.startDate = range.startDate;
        next.endDate = range.endDate;
      }
      return next;
    });
  }, []);

  const handleNavigateToTransactions = useCallback((categoryId?: string) => {
    if (categoryId) {
      const range = getDateRangeForPreset('this_month');
      setFilters({
        ...createInitialFilters(),
        ...range,
        categoryId,
      });
    }
    setRoute('transactions');
  }, []);

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      <Sidebar
        activeRoute={route}
        onNavigate={setRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onOpenQuickAdd={handleOpenQuickAdd}
        onOpenAccountDrawer={() => setAccountDrawerOpen(true)}
        canInstall={canInstall}
        onInstallApp={handleInstallApp}
        profile={profile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeRoute={route}
          onOpenQuickAdd={handleOpenQuickAdd}
          onOpenAccountDrawer={() => setAccountDrawerOpen(true)}
          onUpgradeGuest={openAuthModal}
        />

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
          {route === 'overview' && (
            <OverviewPage
              loading={loading}
              transactions={transactions}
              categories={categories}
              budgets={budgets}
              currency={currency}
              monthlyBudgetFallback={profile?.monthly_budget ?? 50000}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={(tx) => mutations.removeTransaction.mutate(tx)}
              onOpenQuickAdd={handleOpenQuickAdd}
              onNavigateToTransactions={handleNavigateToTransactions}
              onNavigateToBudgets={() => setRoute('budgets')}
            />
          )}

          {route === 'transactions' && (
            <TransactionsPage
              loading={loading}
              transactions={transactions}
              categories={categories}
              currency={currency}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onResetFilters={() => setFilters(createInitialFilters())}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={(tx) => mutations.removeTransaction.mutate(tx)}
              onOpenQuickAdd={handleOpenQuickAdd}
            />
          )}

          {route === 'budgets' && (
            <BudgetsPage
              loading={loading}
              categories={categories}
              transactions={transactions}
              budgets={budgets}
              currency={currency}
              monthlyBudgetFallback={profile?.monthly_budget ?? 50000}
              onSaveBudget={async (input) => {
                await mutations.saveBudget.mutateAsync(input);
              }}
              onDeleteBudget={async (id) => {
                await mutations.removeBudget.mutateAsync(id);
              }}
            />
          )}

          {route === 'settings' && (
            <SettingsPage
              profile={profile}
              categories={categories}
              transactions={transactions}
              budgets={budgets}
              onSaveProfile={async (patch) => {
                await mutations.saveProfile.mutateAsync(patch);
              }}
              onAddCategory={async (input) => {
                await mutations.addCategory.mutateAsync(input);
              }}
              onDeleteCategory={async (id) => {
                await mutations.removeCategory.mutateAsync(id);
              }}
              onUpgradeGuest={openAuthModal}
              canInstall={canInstall}
              isInstalled={isInstalled}
              isIOS={isIOS}
              onInstallApp={handleInstallApp}
            />
          )}
        </main>
      </div>

      <BottomNav
        activeRoute={route}
        onNavigate={setRoute}
        onOpenQuickAdd={handleOpenQuickAdd}
      />

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
        }}
        categories={categories}
        currency={currency}
        editingTransaction={editingTx}
        onSubmit={handleSubmitTransaction}
        isSubmitting={
          mutations.addTransaction.isPending || mutations.editTransaction.isPending
        }
      />

      <AccountDrawer
        open={accountDrawerOpen}
        onClose={() => setAccountDrawerOpen(false)}
        profile={profile}
        categories={categories}
        transactions={transactions}
        budgets={budgets}
        onUpgradeGuest={openAuthModal}
        canInstall={canInstall}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={handleInstallApp}
      />

      {authModalOpen && <AuthPage isModal onClose={closeAuthModal} />}
    </div>
  );
}

export default function App() {
  const { mode } = useAuth();
  const { theme } = useTheme();

  return (
    <>
      <Toaster
        theme={theme}
        position="bottom-right"
        toastOptions={{
          style: {
            border: '1px solid var(--border)',
            background: 'var(--surface)',
            color: 'var(--text-primary)',
            fontSize: '13px',
          },
        }}
      />

      {mode === 'loading' ? (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-6">
          <div className="w-full max-w-sm space-y-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3.5 w-48" />
          </div>
        </div>
      ) : mode === 'unauthenticated' ? (
        <AuthPage />
      ) : (
        <AuthenticatedWorkspace />
      )}
    </>
  );
}
