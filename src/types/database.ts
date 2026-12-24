export type TransactionType = 'expense' | 'income';

export type PaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Bank Transfer';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';

export interface Profile {
  id: string;
  display_name: string | null;
  email: string | null;
  phone: string | null;
  currency: CurrencyCode;
  monthly_budget: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  payment_method: PaymentMethod;
  merchant: string | null;
  note: string | null;
  is_recurring: boolean;
  recurring_interval: 'monthly' | null;
  client_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string | null; // null = global monthly budget
  month: string; // 'default' or 'YYYY-MM'
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category_id: string | null;
  transaction_date: string;
  payment_method: PaymentMethod;
  merchant?: string | null;
  note?: string | null;
  is_recurring?: boolean;
  recurring_interval?: 'monthly' | null;
  client_ref?: string | null;
}

export interface CategoryInput {
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}

export interface BudgetInput {
  category_id: string | null;
  month?: string;
  amount: number;
}

export type AppRoute = 'overview' | 'transactions' | 'budgets' | 'settings';

export type DatePreset = 'this_week' | 'this_month' | 'last_month' | 'all' | 'custom';

export interface TransactionFilters {
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
  categoryId: string;
  paymentMethod: PaymentMethod | 'all';
  type: TransactionType | 'all';
  search: string;
}

export interface GuestSnapshot {
  profile: Profile;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  isSampleData: boolean;
}

export interface MigrationResult {
  categoriesMigrated: number;
  transactionsMigrated: number;
  budgetsMigrated: number;
  skipped: number;
}
