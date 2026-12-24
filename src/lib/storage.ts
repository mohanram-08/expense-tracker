import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  createGuestSeed,
  DEFAULT_CATEGORY_SEEDS,
  GUEST_USER_ID,
} from '@/lib/constants';
import { generateId } from '@/lib/utils';
import type {
  Budget,
  BudgetInput,
  Category,
  CategoryInput,
  CurrencyCode,
  GuestSnapshot,
  MigrationResult,
  Profile,
  Transaction,
  TransactionInput,
} from '@/types/database';

const GUEST_STORAGE_KEY = 'ledgr_guest_data_v1';
const GUEST_FLAG_KEY = 'ledgr_guest_mode';

// -----------------------------------------------------------------------------
// Guest Mode Helpers (localStorage with identical schema to Supabase)
// -----------------------------------------------------------------------------

export function isGuestModeFlagSet(): boolean {
  try {
    return localStorage.getItem(GUEST_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setGuestModeFlag(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(GUEST_FLAG_KEY, 'true');
    } else {
      localStorage.removeItem(GUEST_FLAG_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function readGuestSnapshot(): GuestSnapshot | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestSnapshot;
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeGuestSnapshot(snapshot: GuestSnapshot): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snapshot));
  } catch (err) {
    console.error('Failed to persist guest data to localStorage:', err);
  }
}

export function ensureGuestSnapshot(): GuestSnapshot {
  const existing = readGuestSnapshot();
  if (existing) return existing;
  const seeded = createGuestSeed();
  writeGuestSnapshot(seeded);
  return seeded;
}

export function hasGuestLocalData(): boolean {
  const snap = readGuestSnapshot();
  if (!snap) return false;
  return snap.transactions.length > 0 || snap.budgets.length > 0;
}

export function clearGuestLocalData(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
    localStorage.removeItem(GUEST_FLAG_KEY);
  } catch {
    // Ignore
  }
}

export function resetGuestToEmpty(): GuestSnapshot {
  const nowIso = new Date().toISOString();
  const current = ensureGuestSnapshot();
  const fresh: GuestSnapshot = {
    profile: { ...current.profile, updated_at: nowIso },
    categories: DEFAULT_CATEGORY_SEEDS.map((c) => ({
      id: generateId(),
      user_id: GUEST_USER_ID,
      name: c.name,
      type: c.type,
      icon: c.icon,
      color: c.color,
      is_default: true,
      created_at: nowIso,
    })),
    transactions: [],
    budgets: [
      {
        id: generateId(),
        user_id: GUEST_USER_ID,
        category_id: null,
        month: 'default',
        amount: current.profile.monthly_budget || 50000,
        created_at: nowIso,
        updated_at: nowIso,
      },
    ],
    isSampleData: false,
  };
  writeGuestSnapshot(fresh);
  return fresh;
}

// -----------------------------------------------------------------------------
// Unified Data Normalization (Postgres numeric returns strings occasionally)
// -----------------------------------------------------------------------------

function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category_id: row.category_id ? String(row.category_id) : null,
    type: row.type === 'income' ? 'income' : 'expense',
    amount: Number(row.amount),
    transaction_date: String(row.transaction_date).slice(0, 10),
    payment_method: (row.payment_method as Transaction['payment_method']) ?? 'UPI',
    merchant: row.merchant ? String(row.merchant) : null,
    note: row.note ? String(row.note) : null,
    is_recurring: Boolean(row.is_recurring),
    recurring_interval: row.recurring_interval === 'monthly' ? 'monthly' : null,
    client_ref: row.client_ref ? String(row.client_ref) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category_id: row.category_id ? String(row.category_id) : null,
    month: String(row.month ?? 'default'),
    amount: Number(row.amount),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    display_name: row.display_name ? String(row.display_name) : null,
    email: row.email ? String(row.email) : null,
    phone: row.phone ? String(row.phone) : null,
    currency: (row.currency as CurrencyCode) ?? 'INR',
    monthly_budget: Number(row.monthly_budget ?? 50000),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

// -----------------------------------------------------------------------------
// Unified Storage Layer (Guest localStorage vs. Cloud Supabase)
// -----------------------------------------------------------------------------

export interface LedgerContext {
  mode: 'guest' | 'cloud';
  userId: string;
}

export async function fetchProfile(ctx: LedgerContext): Promise<Profile> {
  if (ctx.mode === 'guest' || !supabase) {
    return ensureGuestSnapshot().profile;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', ctx.userId)
    .maybeSingle();

  if (error) throw error;

  if (data) return normalizeProfile(data as Record<string, unknown>);

  // Fallback create profile if trigger didn't run on an existing auth user
  const { data: userRes } = await supabase.auth.getUser();
  const u = userRes.user;
  const fallbackName =
    (u?.user_metadata?.full_name as string | undefined) ??
    u?.email?.split('@')[0] ??
    u?.phone ??
    'Account Holder';

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: ctx.userId,
        display_name: fallbackName,
        email: u?.email ?? null,
        phone: u?.phone ?? null,
        currency: 'INR',
        monthly_budget: 50000,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (insertError) throw insertError;
  return normalizeProfile(created as Record<string, unknown>);
}

export async function updateProfile(
  ctx: LedgerContext,
  patch: Partial<Pick<Profile, 'display_name' | 'currency' | 'monthly_budget'>>
): Promise<Profile> {
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const updated: Profile = {
      ...snap.profile,
      ...patch,
      updated_at: new Date().toISOString(),
    };
    writeGuestSnapshot({ ...snap, profile: updated });
    return updated;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...patch })
    .eq('id', ctx.userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeProfile(data as Record<string, unknown>);
}

export async function fetchCategories(ctx: LedgerContext): Promise<Category[]> {
  if (ctx.mode === 'guest' || !supabase) {
    return ensureGuestSnapshot().categories;
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', ctx.userId)
    .order('type', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function createCategory(
  ctx: LedgerContext,
  input: CategoryInput
): Promise<Category> {
  const trimmedName = input.name.trim();
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const exists = snap.categories.find(
      (c) => c.name.toLowerCase() === trimmedName.toLowerCase() && c.type === input.type
    );
    if (exists) throw new Error(`Category "${trimmedName}" already exists.`);
    const created: Category = {
      id: generateId(),
      user_id: GUEST_USER_ID,
      name: trimmedName,
      type: input.type,
      icon: input.icon,
      color: input.color,
      is_default: false,
      created_at: new Date().toISOString(),
    };
    writeGuestSnapshot({ ...snap, categories: [...snap.categories, created] });
    return created;
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: ctx.userId,
      name: trimmedName,
      type: input.type,
      icon: input.icon,
      color: input.color,
      is_default: false,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Category;
}

export async function deleteCategory(ctx: LedgerContext, id: string): Promise<void> {
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    writeGuestSnapshot({
      ...snap,
      categories: snap.categories.filter((c) => c.id !== id),
      transactions: snap.transactions.map((t) =>
        t.category_id === id ? { ...t, category_id: null } : t
      ),
      budgets: snap.budgets.filter((b) => b.category_id !== id),
    });
    return;
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('user_id', ctx.userId);

  if (error) throw error;
}

export async function fetchTransactions(ctx: LedgerContext): Promise<Transaction[]> {
  if (ctx.mode === 'guest' || !supabase) {
    return [...ensureGuestSnapshot().transactions].sort((a, b) => {
      if (a.transaction_date !== b.transaction_date) {
        return b.transaction_date.localeCompare(a.transaction_date);
      }
      return b.created_at.localeCompare(a.created_at);
    });
  }

  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', ctx.userId)
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((r) => normalizeTransaction(r as Record<string, unknown>));
}

export async function createTransaction(
  ctx: LedgerContext,
  input: TransactionInput
): Promise<Transaction> {
  const clientRef = input.client_ref ?? `tx:${generateId()}`;
  const isRecurring = Boolean(input.is_recurring);

  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const nowIso = new Date().toISOString();
    const created: Transaction = {
      id: generateId(),
      user_id: GUEST_USER_ID,
      category_id: input.category_id,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      transaction_date: input.transaction_date,
      payment_method: input.payment_method,
      merchant: input.merchant?.trim() || null,
      note: input.note?.trim() || null,
      is_recurring: isRecurring,
      recurring_interval: isRecurring ? 'monthly' : null,
      client_ref: clientRef,
      created_at: nowIso,
      updated_at: nowIso,
    };
    writeGuestSnapshot({
      ...snap,
      transactions: [created, ...snap.transactions],
      isSampleData: false,
    });
    return created;
  }

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: ctx.userId,
      category_id: input.category_id,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      transaction_date: input.transaction_date,
      payment_method: input.payment_method,
      merchant: input.merchant?.trim() || null,
      note: input.note?.trim() || null,
      is_recurring: isRecurring,
      recurring_interval: isRecurring ? 'monthly' : null,
      client_ref: clientRef,
    })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeTransaction(data as Record<string, unknown>);
}

export async function updateTransaction(
  ctx: LedgerContext,
  id: string,
  input: Partial<TransactionInput>
): Promise<Transaction> {
  const isRecurring = input.is_recurring;

  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const idx = snap.transactions.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Transaction not found.');
    const prev = snap.transactions[idx];
    const updated: Transaction = {
      ...prev,
      ...input,
      amount: input.amount !== undefined ? Math.round(input.amount * 100) / 100 : prev.amount,
      merchant: input.merchant !== undefined ? input.merchant?.trim() || null : prev.merchant,
      note: input.note !== undefined ? input.note?.trim() || null : prev.note,
      is_recurring: isRecurring !== undefined ? Boolean(isRecurring) : prev.is_recurring,
      recurring_interval:
        isRecurring !== undefined ? (isRecurring ? 'monthly' : null) : prev.recurring_interval,
      updated_at: new Date().toISOString(),
    };
    const nextList = [...snap.transactions];
    nextList[idx] = updated;
    writeGuestSnapshot({ ...snap, transactions: nextList });
    return updated;
  }

  const payload: Record<string, unknown> = { ...input };
  if (input.amount !== undefined) payload.amount = Math.round(input.amount * 100) / 100;
  if (input.merchant !== undefined) payload.merchant = input.merchant?.trim() || null;
  if (input.note !== undefined) payload.note = input.note?.trim() || null;
  if (isRecurring !== undefined) {
    payload.is_recurring = Boolean(isRecurring);
    payload.recurring_interval = isRecurring ? 'monthly' : null;
  }

  const { data, error } = await supabase
    .from('transactions')
    .update(payload)
    .eq('id', id)
    .eq('user_id', ctx.userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeTransaction(data as Record<string, unknown>);
}

export async function deleteTransaction(ctx: LedgerContext, id: string): Promise<void> {
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    writeGuestSnapshot({
      ...snap,
      transactions: snap.transactions.filter((t) => t.id !== id),
    });
    return;
  }

  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', ctx.userId);

  if (error) throw error;
}

export async function restoreTransaction(
  ctx: LedgerContext,
  tx: Transaction
): Promise<Transaction> {
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const exists = snap.transactions.some((t) => t.id === tx.id);
    if (!exists) {
      writeGuestSnapshot({
        ...snap,
        transactions: [tx, ...snap.transactions],
      });
    }
    return tx;
  }

  const { data, error } = await supabase
    .from('transactions')
    .upsert(
      {
        id: tx.id,
        user_id: ctx.userId,
        category_id: tx.category_id,
        type: tx.type,
        amount: tx.amount,
        transaction_date: tx.transaction_date,
        payment_method: tx.payment_method,
        merchant: tx.merchant,
        note: tx.note,
        is_recurring: tx.is_recurring,
        recurring_interval: tx.recurring_interval,
        client_ref: tx.client_ref,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return normalizeTransaction(data as Record<string, unknown>);
}

export async function fetchBudgets(ctx: LedgerContext): Promise<Budget[]> {
  if (ctx.mode === 'guest' || !supabase) {
    return ensureGuestSnapshot().budgets;
  }

  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', ctx.userId);

  if (error) throw error;
  return (data ?? []).map((r) => normalizeBudget(r as Record<string, unknown>));
}

export async function upsertBudget(ctx: LedgerContext, input: BudgetInput): Promise<Budget> {
  const month = input.month ?? 'default';
  const amount = Math.max(0, Math.round(input.amount * 100) / 100);

  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    const nowIso = new Date().toISOString();
    const idx = snap.budgets.findIndex(
      (b) => b.category_id === input.category_id && b.month === month
    );
    let saved: Budget;
    const nextBudgets = [...snap.budgets];
    if (idx >= 0) {
      saved = { ...nextBudgets[idx], amount, updated_at: nowIso };
      nextBudgets[idx] = saved;
    } else {
      saved = {
        id: generateId(),
        user_id: GUEST_USER_ID,
        category_id: input.category_id,
        month,
        amount,
        created_at: nowIso,
        updated_at: nowIso,
      };
      nextBudgets.push(saved);
    }

    const nextProfile =
      input.category_id === null
        ? { ...snap.profile, monthly_budget: amount, updated_at: nowIso }
        : snap.profile;

    writeGuestSnapshot({ ...snap, budgets: nextBudgets, profile: nextProfile });
    return saved;
  }

  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        user_id: ctx.userId,
        category_id: input.category_id,
        month,
        amount,
      },
      { onConflict: 'user_id,category_id,month' }
    )
    .select('*')
    .single();

  if (error) throw error;

  if (input.category_id === null) {
    await supabase
      .from('profiles')
      .update({ monthly_budget: amount })
      .eq('id', ctx.userId);
  }

  return normalizeBudget(data as Record<string, unknown>);
}

export async function deleteBudget(ctx: LedgerContext, id: string): Promise<void> {
  if (ctx.mode === 'guest' || !supabase) {
    const snap = ensureGuestSnapshot();
    writeGuestSnapshot({
      ...snap,
      budgets: snap.budgets.filter((b) => b.id !== id),
    });
    return;
  }

  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', ctx.userId);

  if (error) throw error;
}

// -----------------------------------------------------------------------------
// Guest -> Cloud Seamless Migration (Idempotent with Conflict Handling)
// -----------------------------------------------------------------------------

export async function migrateGuestDataToCloud(cloudUserId: string): Promise<MigrationResult> {
  const result: MigrationResult = {
    categoriesMigrated: 0,
    transactionsMigrated: 0,
    budgetsMigrated: 0,
    skipped: 0,
  };

  if (!isSupabaseConfigured || !supabase) {
    return result;
  }

  const snapshot = readGuestSnapshot();
  if (!snapshot) {
    setGuestModeFlag(false);
    return result;
  }

  // 1. Fetch existing cloud categories (auto-created by trigger)
  const { data: existingCatRows, error: catFetchErr } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', cloudUserId);

  if (catFetchErr) throw catFetchErr;
  const cloudCategories = (existingCatRows ?? []) as Category[];

  // Build mapping: guestCategoryId -> cloudCategoryId
  const catIdMap = new Map<string, string>();
  const keyFor = (name: string, type: string) => `${type}::${name.trim().toLowerCase()}`;
  const cloudByKey = new Map(cloudCategories.map((c) => [keyFor(c.name, c.type), c.id]));

  const missingCategories = snapshot.categories.filter(
    (gc) => !cloudByKey.has(keyFor(gc.name, gc.type))
  );

  if (missingCategories.length > 0) {
    const { data: insertedCats } = await supabase
      .from('categories')
      .upsert(
        missingCategories.map((gc) => ({
          user_id: cloudUserId,
          name: gc.name.trim(),
          type: gc.type,
          icon: gc.icon,
          color: gc.color,
          is_default: false,
        })),
        { onConflict: 'user_id,name,type' }
      )
      .select('*');

    for (const c of (insertedCats ?? []) as Category[]) {
      cloudByKey.set(keyFor(c.name, c.type), c.id);
      result.categoriesMigrated += 1;
    }
  }

  for (const gc of snapshot.categories) {
    const mapped = cloudByKey.get(keyFor(gc.name, gc.type));
    if (mapped) catIdMap.set(gc.id, mapped);
  }

  // 2. Migrate transactions with idempotent client_ref conflict handling
  if (snapshot.transactions.length > 0) {
    const rows = snapshot.transactions.map((tx) => ({
      user_id: cloudUserId,
      category_id: tx.category_id ? catIdMap.get(tx.category_id) ?? null : null,
      type: tx.type,
      amount: Math.round(tx.amount * 100) / 100,
      transaction_date: tx.transaction_date,
      payment_method: tx.payment_method,
      merchant: tx.merchant,
      note: tx.note,
      is_recurring: tx.is_recurring,
      recurring_interval: tx.recurring_interval,
      client_ref: tx.client_ref ?? `guest:${tx.id}`,
    }));

    const { data: existingRefs } = await supabase
      .from('transactions')
      .select('client_ref')
      .eq('user_id', cloudUserId)
      .not('client_ref', 'is', null);

    const existingSet = new Set((existingRefs ?? []).map((r) => String(r.client_ref)));
    const freshRows = rows.filter((r) => !existingSet.has(r.client_ref));
    result.skipped = rows.length - freshRows.length;

    if (freshRows.length > 0) {
      const { error: txErr } = await supabase
        .from('transactions')
        .upsert(freshRows, { onConflict: 'user_id,client_ref', ignoreDuplicates: true });

      if (txErr) throw txErr;
      result.transactionsMigrated = freshRows.length;
    }
  }

  // 3. Migrate budgets (prefer guest custom category budgets; avoid clobbering existing global if already modified)
  if (snapshot.budgets.length > 0) {
    const budgetRows = snapshot.budgets
      .map((b) => ({
        user_id: cloudUserId,
        category_id: b.category_id ? catIdMap.get(b.category_id) ?? null : null,
        month: b.month ?? 'default',
        amount: Math.round(b.amount * 100) / 100,
      }))
      .filter((b) => b.category_id === null || b.amount >= 0);

    const { error: budgetErr } = await supabase
      .from('budgets')
      .upsert(budgetRows, { onConflict: 'user_id,category_id,month', ignoreDuplicates: true });

    if (!budgetErr) {
      result.budgetsMigrated = budgetRows.length;
    }
  }

  // 4. Migrate currency preference if changed
  if (snapshot.profile.currency && snapshot.profile.currency !== 'INR') {
    await supabase
      .from('profiles')
      .update({ currency: snapshot.profile.currency })
      .eq('id', cloudUserId);
  }

  // Clear local guest flag and snapshot after successful sync
  clearGuestLocalData();
  return result;
}
