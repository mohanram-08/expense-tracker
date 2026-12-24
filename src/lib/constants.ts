import type {
  Budget,
  Category,
  GuestSnapshot,
  PaymentMethod,
  Profile,
  Transaction,
} from '@/types/database';
import { generateId } from '@/lib/utils';

export const GUEST_USER_ID = 'guest-local-user';

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Cash', 'Bank Transfer'];

export const CATEGORY_ICONS = [
  'utensils',
  'shopping-basket',
  'car',
  'home',
  'zap',
  'shopping-bag',
  'repeat',
  'heart-pulse',
  'plane',
  'film',
  'graduation-cap',
  'tag',
  'briefcase',
  'laptop',
  'trending-up',
  'rotate-ccw',
  'plus-circle',
  'coffee',
  'smartphone',
  'gift',
  'wallet',
  'dumbbell',
] as const;

export const CATEGORY_COLORS = [
  '#3F3F46',
  '#52525B',
  '#71717A',
  '#047857',
  '#059669',
  '#0F766E',
  '#0369A1',
  '#1D4ED8',
  '#B45309',
  '#A16207',
  '#9F1239',
  '#6D28D9',
] as const;

export const DEFAULT_CATEGORY_SEEDS: Array<{
  name: string;
  type: 'expense' | 'income';
  icon: string;
  color: string;
}> = [
  { name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#B45309' },
  { name: 'Groceries', type: 'expense', icon: 'shopping-basket', color: '#047857' },
  { name: 'Transport', type: 'expense', icon: 'car', color: '#0369A1' },
  { name: 'Rent & Housing', type: 'expense', icon: 'home', color: '#3F3F46' },
  { name: 'Utilities', type: 'expense', icon: 'zap', color: '#A16207' },
  { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#9F1239' },
  { name: 'Subscriptions', type: 'expense', icon: 'repeat', color: '#52525B' },
  { name: 'Health', type: 'expense', icon: 'heart-pulse', color: '#0F766E' },
  { name: 'Travel', type: 'expense', icon: 'plane', color: '#1D4ED8' },
  { name: 'Entertainment', type: 'expense', icon: 'film', color: '#6D28D9' },
  { name: 'Education', type: 'expense', icon: 'graduation-cap', color: '#475569' },
  { name: 'Other', type: 'expense', icon: 'tag', color: '#71717A' },
  { name: 'Salary', type: 'income', icon: 'briefcase', color: '#059669' },
  { name: 'Freelance', type: 'income', icon: 'laptop', color: '#0D9488' },
  { name: 'Investments', type: 'income', icon: 'trending-up', color: '#15803D' },
  { name: 'Refunds', type: 'income', icon: 'rotate-ccw', color: '#52525B' },
  { name: 'Other Income', type: 'income', icon: 'plus-circle', color: '#71717A' },
];

function dateDaysAgo(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dateInPreviousMonth(monthsBack: number, day: number): string {
  const now = new Date();
  const maxDay = new Date(now.getFullYear(), now.getMonth() - monthsBack + 1, 0).getDate();
  const safeDay = Math.min(day, maxDay);
  const dt = new Date(now.getFullYear(), now.getMonth() - monthsBack, safeDay);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createGuestSeed(): GuestSnapshot {
  const nowIso = new Date().toISOString();

  const profile: Profile = {
    id: GUEST_USER_ID,
    display_name: 'Guest Account',
    email: null,
    phone: null,
    currency: 'INR',
    monthly_budget: 75000,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const categories: Category[] = DEFAULT_CATEGORY_SEEDS.map((c) => ({
    id: generateId(),
    user_id: GUEST_USER_ID,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
    is_default: true,
    created_at: nowIso,
  }));

  const catId = (name: string) => categories.find((c) => c.name === name)?.id ?? null;

  const makeTx = (
    type: 'expense' | 'income',
    amount: number,
    categoryName: string,
    transaction_date: string,
    payment_method: PaymentMethod,
    merchant: string,
    note: string | null = null,
    is_recurring = false
  ): Transaction => {
    const id = generateId();
    return {
      id,
      user_id: GUEST_USER_ID,
      category_id: catId(categoryName),
      type,
      amount,
      transaction_date,
      payment_method,
      merchant,
      note,
      is_recurring,
      recurring_interval: is_recurring ? 'monthly' : null,
      client_ref: `guest:${id}`,
      created_at: `${transaction_date}T10:30:00.000Z`,
      updated_at: nowIso,
    };
  };

  const transactions: Transaction[] = [
    // Current month entries
    makeTx('income', 145000, 'Salary', dateInPreviousMonth(0, 1), 'Bank Transfer', 'Monthly Salary', 'Direct deposit', true),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(0, 2), 'Bank Transfer', 'Apartment Rent', '2BHK Indiranagar', true),
    makeTx('expense', 3450, 'Utilities', dateDaysAgo(Math.min(new Date().getDate() - 1, 6)), 'UPI', 'BESCOM Electricity', 'Monthly power bill', true),
    makeTx('expense', 1299, 'Subscriptions', dateDaysAgo(Math.min(new Date().getDate() - 1, 5)), 'Card', 'Fiber Broadband', 'ACT Fibernet 300 Mbps', true),
    makeTx('expense', 649, 'Subscriptions', dateDaysAgo(Math.min(new Date().getDate() - 1, 4)), 'Card', 'Netflix India', 'Standard plan', true),
    makeTx('expense', 4280, 'Groceries', dateDaysAgo(Math.min(new Date().getDate() - 1, 3)), 'UPI', 'BigBasket Daily', 'Weekly produce & pantry'),
    makeTx('expense', 1180, 'Food & Dining', dateDaysAgo(Math.min(new Date().getDate() - 1, 2)), 'UPI', 'Third Wave Coffee', 'Lunch & pour-over'),
    makeTx('expense', 840, 'Transport', dateDaysAgo(1), 'UPI', 'Uber India', 'Airport & office commute'),
    makeTx('expense', 2499, 'Shopping', dateDaysAgo(1), 'Card', 'Uniqlo', 'Essentials order'),
    makeTx('expense', 1650, 'Health', dateDaysAgo(0), 'UPI', 'Apollo Pharmacy', 'Vitamins & checkup'),
    makeTx('expense', 590, 'Food & Dining', dateDaysAgo(0), 'UPI', 'Swiggy', 'Dinner order'),
    makeTx('income', 22000, 'Freelance', dateDaysAgo(Math.min(new Date().getDate() - 1, 4)), 'Bank Transfer', 'Design Advisory', 'UI audit retainer'),
    // Previous 5 months for clean cash flow chart history
    makeTx('income', 145000, 'Salary', dateInPreviousMonth(1, 1), 'Bank Transfer', 'Monthly Salary', null, true),
    makeTx('income', 18000, 'Investments', dateInPreviousMonth(1, 14), 'Bank Transfer', 'Index Fund Dividend'),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(1, 2), 'Bank Transfer', 'Apartment Rent', null, true),
    makeTx('expense', 14200, 'Groceries', dateInPreviousMonth(1, 11), 'UPI', 'Fresh Produce & Staples'),
    makeTx('expense', 18900, 'Travel', dateInPreviousMonth(1, 19), 'Card', 'IndiGo Airlines', 'Weekend trip'),
    makeTx('expense', 9450, 'Food & Dining', dateInPreviousMonth(1, 24), 'UPI', 'Dining Out'),
    makeTx('income', 145000, 'Salary', dateInPreviousMonth(2, 1), 'Bank Transfer', 'Monthly Salary', null, true),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(2, 2), 'Bank Transfer', 'Apartment Rent', null, true),
    makeTx('expense', 12800, 'Shopping', dateInPreviousMonth(2, 15), 'Card', 'Home Electronics'),
    makeTx('expense', 15300, 'Groceries', dateInPreviousMonth(2, 20), 'UPI', 'Monthly Groceries'),
    makeTx('expense', 7800, 'Utilities', dateInPreviousMonth(2, 9), 'UPI', 'Power & Gas'),
    makeTx('income', 140000, 'Salary', dateInPreviousMonth(3, 1), 'Bank Transfer', 'Monthly Salary', null, true),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(3, 2), 'Bank Transfer', 'Apartment Rent', null, true),
    makeTx('expense', 11200, 'Food & Dining', dateInPreviousMonth(3, 18), 'UPI', 'Restaurants & Cafes'),
    makeTx('expense', 9100, 'Transport', dateInPreviousMonth(3, 22), 'Card', 'Fuel & Cabs'),
    makeTx('expense', 4200, 'Health', dateInPreviousMonth(3, 12), 'UPI', 'Dental Consultation'),
    makeTx('income', 140000, 'Salary', dateInPreviousMonth(4, 1), 'Bank Transfer', 'Monthly Salary', null, true),
    makeTx('income', 15000, 'Freelance', dateInPreviousMonth(4, 21), 'Bank Transfer', 'Landing Page Sprint'),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(4, 2), 'Bank Transfer', 'Apartment Rent', null, true),
    makeTx('expense', 14900, 'Groceries', dateInPreviousMonth(4, 10), 'UPI', 'Monthly Groceries'),
    makeTx('expense', 19400, 'Shopping', dateInPreviousMonth(4, 16), 'Card', 'Work Desk Upgrade'),
    makeTx('income', 140000, 'Salary', dateInPreviousMonth(5, 1), 'Bank Transfer', 'Monthly Salary', null, true),
    makeTx('expense', 26000, 'Rent & Housing', dateInPreviousMonth(5, 2), 'Bank Transfer', 'Apartment Rent', null, true),
    makeTx('expense', 10500, 'Food & Dining', dateInPreviousMonth(5, 12), 'UPI', 'Cafes & Takeout'),
    makeTx('expense', 6400, 'Education', dateInPreviousMonth(5, 17), 'Card', 'Online Course Renewal'),
    makeTx('expense', 8200, 'Utilities', dateInPreviousMonth(5, 7), 'UPI', 'Power & Mobile'),
  ];

  const makeBudget = (categoryName: string | null, amount: number): Budget => ({
    id: generateId(),
    user_id: GUEST_USER_ID,
    category_id: categoryName ? catId(categoryName) : null,
    month: 'default',
    amount,
    created_at: nowIso,
    updated_at: nowIso,
  });

  const budgets: Budget[] = [
    makeBudget(null, 75000),
    makeBudget('Rent & Housing', 28000),
    makeBudget('Groceries', 12000),
    makeBudget('Food & Dining', 8000),
    makeBudget('Shopping', 6000),
    makeBudget('Utilities', 4500),
    makeBudget('Subscriptions', 2000),
    makeBudget('Transport', 4000),
    makeBudget('Health', 2000),
  ];

  return {
    profile,
    categories,
    transactions,
    budgets,
    isSampleData: true,
  };
}
