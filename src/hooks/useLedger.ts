import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import {
  createCategory,
  createTransaction,
  deleteBudget,
  deleteCategory,
  deleteTransaction,
  fetchBudgets,
  fetchCategories,
  fetchProfile,
  fetchTransactions,
  restoreTransaction,
  updateProfile,
  updateTransaction,
  upsertBudget,
} from '@/lib/storage';
import { useAuth } from '@/contexts/AuthContext';
import type {
  BudgetInput,
  CategoryInput,
  Profile,
  Transaction,
  TransactionInput,
} from '@/types/database';

export function useLedgerKeys() {
  const { ledgerContext } = useAuth();
  const scope = ledgerContext ? `${ledgerContext.mode}:${ledgerContext.userId}` : 'none';
  return {
    scope,
    profile: ['profile', scope] as const,
    categories: ['categories', scope] as const,
    transactions: ['transactions', scope] as const,
    budgets: ['budgets', scope] as const,
  };
}

export function useRealtimeSync() {
  const { ledgerContext } = useAuth();
  const queryClient = useQueryClient();
  const keys = useLedgerKeys();

  useEffect(() => {
    if (!ledgerContext || ledgerContext.mode !== 'cloud' || !supabase) return;

    const channel = supabase
      .channel(`ledgr-sync-${ledgerContext.userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${ledgerContext.userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: keys.transactions });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'categories',
          filter: `user_id=eq.${ledgerContext.userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: keys.categories });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'budgets',
          filter: `user_id=eq.${ledgerContext.userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: keys.budgets });
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [ledgerContext, queryClient, keys.transactions, keys.categories, keys.budgets]);
}

export function useProfileQuery() {
  const { ledgerContext } = useAuth();
  const keys = useLedgerKeys();
  return useQuery({
    queryKey: keys.profile,
    queryFn: () => fetchProfile(ledgerContext!),
    enabled: Boolean(ledgerContext),
    staleTime: 60_000,
  });
}

export function useCategoriesQuery() {
  const { ledgerContext } = useAuth();
  const keys = useLedgerKeys();
  return useQuery({
    queryKey: keys.categories,
    queryFn: () => fetchCategories(ledgerContext!),
    enabled: Boolean(ledgerContext),
    staleTime: 60_000,
  });
}

export function useTransactionsQuery() {
  const { ledgerContext } = useAuth();
  const keys = useLedgerKeys();
  return useQuery({
    queryKey: keys.transactions,
    queryFn: () => fetchTransactions(ledgerContext!),
    enabled: Boolean(ledgerContext),
    staleTime: 15_000,
  });
}

export function useBudgetsQuery() {
  const { ledgerContext } = useAuth();
  const keys = useLedgerKeys();
  return useQuery({
    queryKey: keys.budgets,
    queryFn: () => fetchBudgets(ledgerContext!),
    enabled: Boolean(ledgerContext),
    staleTime: 30_000,
  });
}

export function useLedgerMutations() {
  const { ledgerContext } = useAuth();
  const queryClient = useQueryClient();
  const keys = useLedgerKeys();

  const addTransaction = useMutation({
    mutationFn: (input: TransactionInput) => createTransaction(ledgerContext!, input),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: keys.transactions });
      toast.success(
        created.type === 'income' ? 'Income recorded' : 'Expense added',
        { description: created.merchant ?? undefined }
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not save transaction');
    },
  });

  const editTransaction = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TransactionInput> }) =>
      updateTransaction(ledgerContext!, id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.transactions });
      toast.success('Transaction updated');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not update transaction');
    },
  });

  const removeTransaction = useMutation({
    mutationFn: async (tx: Transaction) => {
      await deleteTransaction(ledgerContext!, tx.id);
      return tx;
    },
    onSuccess: (deleted) => {
      queryClient.invalidateQueries({ queryKey: keys.transactions });
      toast('Transaction deleted', {
        description: deleted.merchant ?? (deleted.type === 'income' ? 'Income entry' : 'Expense entry'),
        duration: 6000,
        action: {
          label: 'Undo',
          onClick: () => {
            if (!ledgerContext) return;
            restoreTransaction(ledgerContext, deleted)
              .then(() => {
                queryClient.invalidateQueries({ queryKey: keys.transactions });
                toast.success('Transaction restored');
              })
              .catch(() => {
                toast.error('Could not restore transaction');
              });
          },
        },
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not delete transaction');
    },
  });

  const addCategory = useMutation({
    mutationFn: (input: CategoryInput) => createCategory(ledgerContext!, input),
    onSuccess: (cat) => {
      queryClient.invalidateQueries({ queryKey: keys.categories });
      toast.success(`Category "${cat.name}" created`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not create category');
    },
  });

  const removeCategory = useMutation({
    mutationFn: (id: string) => deleteCategory(ledgerContext!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.categories });
      queryClient.invalidateQueries({ queryKey: keys.transactions });
      queryClient.invalidateQueries({ queryKey: keys.budgets });
      toast.success('Category deleted');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not delete category');
    },
  });

  const saveBudget = useMutation({
    mutationFn: (input: BudgetInput) => upsertBudget(ledgerContext!, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.budgets });
      queryClient.invalidateQueries({ queryKey: keys.profile });
      toast.success('Budget saved');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not save budget');
    },
  });

  const removeBudget = useMutation({
    mutationFn: (id: string) => deleteBudget(ledgerContext!, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.budgets });
      toast.success('Category budget removed');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not remove budget');
    },
  });

  const saveProfile = useMutation({
    mutationFn: (patch: Partial<Pick<Profile, 'display_name' | 'currency' | 'monthly_budget'>>) =>
      updateProfile(ledgerContext!, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.profile });
      toast.success('Preferences saved');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not update profile');
    },
  });

  return {
    addTransaction,
    editTransaction,
    removeTransaction,
    addCategory,
    removeCategory,
    saveBudget,
    removeBudget,
    saveProfile,
  };
}
