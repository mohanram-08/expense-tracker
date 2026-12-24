import { useEffect } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  FileJson,
  HardDrive,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { exportAllDataToJson, exportTransactionsToCsv } from '@/lib/utils';
import type { Budget, Category, Profile, Transaction } from '@/types/database';
import { toast } from 'sonner';

interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: Profile | undefined;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  onUpgradeGuest: () => void;
  canInstall?: boolean;
  isInstalled?: boolean;
  isIOS?: boolean;
  onInstallApp?: () => void;
}

export function AccountDrawer({
  open,
  onClose,
  profile,
  categories,
  transactions,
  budgets,
  onUpgradeGuest,
  canInstall,
  isInstalled,
  isIOS,
  onInstallApp,
}: AccountDrawerProps) {
  const { mode, user, signOut } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const currency = profile?.currency ?? 'INR';

  const handleExportCsv = () => {
    exportTransactionsToCsv(transactions, categories, currency);
    toast.success(`Exported ${transactions.length} transactions as CSV`);
  };

  const handleExportJson = () => {
    exportAllDataToJson({
      profile: profile ?? null,
      categories,
      transactions,
      budgets,
    });
    toast.success('Exported full backup as JSON');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="animate-fade-in fixed inset-0 bg-black/30"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="animate-modal-in relative z-10 flex h-full w-full max-w-sm flex-col border-l border-[var(--border)] bg-[var(--surface)]"
        role="dialog"
        aria-modal="true"
        aria-label="Account details"
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-5">
          <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">Account</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* Identity */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/50 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                  {mode === 'guest'
                    ? 'Guest Session'
                    : profile?.display_name || user?.email?.split('@')[0] || 'Account Holder'}
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  {mode === 'guest'
                    ? 'Stored locally in this browser'
                    : 'Protected by Row Level Security'}
                </p>
              </div>
              {mode === 'authenticated' ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Cloud className="h-3 w-3" strokeWidth={1.75} />
                  Cloud
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  <HardDrive className="h-3 w-3" strokeWidth={1.75} />
                  Local
                </span>
              )}
            </div>

            {mode === 'authenticated' && (
              <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-3 text-[12.5px]">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{user?.email || 'No email linked'}</span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Phone className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                  <span className="truncate">{user?.phone || 'No phone linked'}</span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
                  <span className="font-mono text-[11px] truncate">{user?.id}</span>
                </div>
              </div>
            )}

            {mode === 'guest' && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUpgradeGuest();
                }}
                className="mt-4 w-full rounded-lg bg-[var(--accent)] px-3 py-2 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
              >
                Sign in & sync across devices
              </button>
            )}
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Entries</p>
              <p className="font-money mt-1 text-[16px] font-semibold text-[var(--text-primary)]">
                {transactions.length}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Categories</p>
              <p className="font-money mt-1 text-[16px] font-semibold text-[var(--text-primary)]">
                {categories.length}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] p-3">
              <p className="text-[11px] text-[var(--text-muted)]">Budgets</p>
              <p className="font-money mt-1 text-[16px] font-semibold text-[var(--text-primary)]">
                {budgets.length}
              </p>
            </div>
          </div>

          {/* Install App */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              App Install
            </p>
            {isInstalled ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-[12.5px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                Installed on this device
              </div>
            ) : canInstall && onInstallApp ? (
              <button
                type="button"
                onClick={onInstallApp}
                className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/50 px-3.5 py-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
              >
                <span className="flex items-center gap-2.5">
                  <Smartphone className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                  Install Ledgr app
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">Desktop / Mobile</span>
              </button>
            ) : isIOS ? (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 text-[12px] text-[var(--text-secondary)]">
                On iPhone/iPad Safari, tap <strong>Share</strong> → <strong>Add to Home Screen</strong> to install Ledgr.
              </div>
            ) : (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-3 text-[12px] text-[var(--text-secondary)]">
                Use your browser&apos;s address bar install icon (or menu → <strong>Install Ledgr</strong>) on Chrome, Edge, or Android.
              </div>
            )}
          </div>

          {/* Export */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Export Data
            </p>
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
            >
              <span className="flex items-center gap-2.5">
                <Download className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.75} />
                Export transactions (CSV)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">.csv</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
            >
              <span className="flex items-center gap-2.5">
                <FileJson className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.75} />
                Export full backup (JSON)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">.json</span>
            </button>
          </div>
        </div>

        <div className="border-t border-[var(--border)] p-4">
          <button
            type="button"
            onClick={async () => {
              onClose();
              await signOut();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-[13px] font-medium text-[var(--expense-text)] transition-colors duration-150 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span>{mode === 'guest' ? 'Exit Guest Mode' : 'Sign out'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
