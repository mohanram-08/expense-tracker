import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  FileJson,
  HardDrive,
  LogOut,
  Moon,
  Plus,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/constants';
import { CURRENCY_LIST } from '@/lib/format';
import { resetGuestToEmpty } from '@/lib/storage';
import { cn, exportAllDataToJson, exportTransactionsToCsv } from '@/lib/utils';
import type {
  Budget,
  Category,
  CategoryInput,
  CurrencyCode,
  Profile,
  Transaction,
  TransactionType,
} from '@/types/database';

interface SettingsPageProps {
  profile: Profile | undefined;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  onSaveProfile: (patch: Partial<Pick<Profile, 'display_name' | 'currency'>>) => Promise<void>;
  onAddCategory: (input: CategoryInput) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onUpgradeGuest: () => void;
  canInstall?: boolean;
  isInstalled?: boolean;
  isIOS?: boolean;
  onInstallApp?: () => void;
}

export function SettingsPage({
  profile,
  categories,
  transactions,
  budgets,
  onSaveProfile,
  onAddCategory,
  onDeleteCategory,
  onUpgradeGuest,
  canInstall,
  isInstalled,
  isIOS,
  onInstallApp,
}: SettingsPageProps) {
  const { mode, user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency ?? 'INR');
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? '');
    setCurrency(profile.currency ?? 'INR');
  }, [profile]);

  // Custom category creator
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [catIcon, setCatIcon] = useState<string>('coffee');
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLORS[4]);

  const handleSavePrefs = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await onSaveProfile({
        display_name: displayName.trim() || null,
        currency,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await onAddCategory({
      name: catName.trim(),
      type: catType,
      icon: catIcon,
      color: catColor,
    });
    setCatName('');
  };

  const handleResetGuest = () => {
    if (!window.confirm('Clear all local transactions and start with an empty ledger?')) return;
    resetGuestToEmpty();
    queryClient.invalidateQueries();
    toast.success('Local ledger cleared');
  };

  const activeCurrency = profile?.currency ?? 'INR';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h2>
        <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
          Preferences, currency formatting, custom categories, and data exports.
        </p>
      </div>

      {/* Sync Status & Account */}
      <section className="card-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]">
              {mode === 'authenticated' ? (
                <Cloud className="h-4.5 w-4.5 text-[#10B981]" strokeWidth={1.75} />
              ) : (
                <HardDrive className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              )}
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {mode === 'authenticated' ? 'Cloud Sync Active' : 'Guest Mode (Local Storage)'}
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-muted)]">
                {mode === 'authenticated'
                  ? `Signed in as ${user?.email || user?.phone || user?.id}. Updates sync in real time across devices.`
                  : 'Your data is stored only on this browser. Sign in to back up and migrate all entries.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'guest' && (
              <button
                type="button"
                onClick={onUpgradeGuest}
                className="h-8.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
              >
                Sign in to sync
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-[12.5px] font-medium text-[var(--expense-text)] transition-colors duration-150 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              {mode === 'guest' ? 'Exit' : 'Sign out'}
            </button>
          </div>
        </div>
      </section>

      {/* Profile & Currency */}
      <form onSubmit={handleSavePrefs} className="card-surface space-y-4 p-5">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            Profile &amp; locale
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Defaults to INR (₹) with Indian digit grouping (1,25,000.00).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-name"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-currency"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Display currency
            </label>
            <select
              id="settings-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} — {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">Appearance</span>
            <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium',
                  theme === 'light'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)]'
                )}
              >
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium',
                  theme === 'dark'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)]'
                )}
              >
                <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
                Dark
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPrefs}
            className="h-8.5 rounded-lg bg-[var(--accent)] px-4 text-[12.5px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {savingPrefs ? 'Saving...' : 'Save preferences'}
          </button>
        </div>
      </form>

      {/* Custom Categories */}
      <section className="card-surface space-y-4 p-5">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Categories</h3>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Create custom categories for expenses or income streams.
          </p>
        </div>

        <form
          onSubmit={handleCreateCategory}
          className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3.5"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              placeholder="New category name (e.g. Fitness, Pets)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              required
            />
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as TransactionType)}
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              Add
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-1">
              {CATEGORY_ICONS.slice(0, 10).map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setCatIcon(icon)}
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md border transition-colors duration-150',
                    catIcon === icon
                      ? 'border-[var(--text-primary)] bg-[var(--surface)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)]'
                  )}
                  aria-label={`Choose ${icon} icon`}
                >
                  <CategoryIcon name={icon} className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {CATEGORY_COLORS.slice(0, 8).map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setCatColor(color)}
                  className={cn(
                    'h-4.5 w-4.5 rounded-full transition-transform duration-150',
                    catColor === color && 'ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--surface)]'
                  )}
                  style={{ backgroundColor: color }}
                  aria-label={`Choose color ${color}`}
                />
              ))}
            </div>
          </div>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px]"
            >
              <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" style={{ color: cat.color }} />
              <span className="font-medium text-[var(--text-primary)]">{cat.name}</span>
              <span className="text-[10.5px] uppercase text-[var(--text-muted)]">
                {cat.type === 'income' ? 'in' : 'out'}
              </span>
              {!cat.is_default && (
                <button
                  type="button"
                  onClick={() => void onDeleteCategory(cat.id)}
                  className="ml-0.5 text-[var(--text-muted)] hover:text-[var(--expense-text)]"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Install as Desktop / Mobile App */}
      <section className="card-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]">
              {isInstalled ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-[#10B981]" strokeWidth={1.75} />
              ) : (
                <Smartphone className="h-4.5 w-4.5 text-[var(--text-secondary)]" strokeWidth={1.75} />
              )}
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                {isInstalled ? 'App installed on this device' : 'Install Ledgr as an app'}
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-muted)]">
                {isInstalled
                  ? 'Running in standalone app mode with offline shell caching.'
                  : isIOS
                    ? 'In Safari on iPhone/iPad, tap Share → Add to Home Screen for the full-screen app.'
                    : 'Install on Windows, macOS, Android, or Chrome/Edge for one-tap launch and offline access.'}
              </p>
            </div>
          </div>

          {!isInstalled && canInstall && onInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Install app
            </button>
          )}
        </div>
      </section>

      {/* Data Export & Reset */}
      <section className="card-surface space-y-3 p-5">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Data portability</h3>
          <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
            Download your entire ledger at any time with zero lock-in.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportTransactionsToCsv(transactions, categories, activeCurrency);
              toast.success('Exported CSV');
            }}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              exportAllDataToJson({
                profile: profile ?? null,
                categories,
                transactions,
                budgets,
              });
              toast.success('Exported JSON backup');
            }}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <FileJson className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
            Export JSON backup
          </button>
          {mode === 'guest' && (
            <button
              type="button"
              onClick={handleResetGuest}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-200 px-3.5 text-[12.5px] font-medium text-[var(--expense-text)] hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear sample data
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
