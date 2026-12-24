import { Cloud, HardDrive, Moon, Plus, Sun, User } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import type { AppRoute } from '@/types/database';

interface HeaderProps {
  activeRoute: AppRoute;
  onOpenQuickAdd: () => void;
  onOpenAccountDrawer: () => void;
  onUpgradeGuest: () => void;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  overview: 'Overview',
  transactions: 'Transactions',
  budgets: 'Budgets',
  settings: 'Settings',
};

export function Header({
  activeRoute,
  onOpenQuickAdd,
  onOpenAccountDrawer,
  onUpgradeGuest,
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { mode } = useAuth();

  return (
    <div className="sticky top-0 z-20">
      {/* Subtle non-intrusive Guest Mode upgrade banner */}
      {mode === 'guest' && (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-[12.5px] sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 text-[var(--text-secondary)]">
            <HardDrive className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
            <span className="truncate">
              Using local storage — <span className="hidden sm:inline">sign in to sync across devices.</span>
              <span className="sm:hidden">sign in to sync.</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onUpgradeGuest}
            className="shrink-0 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
          >
            Sign in to sync
          </button>
        </div>
      )}

      <header className="flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="md:hidden">
            <BrandMark />
          </span>
          <h1 className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            {ROUTE_TITLES[activeRoute]}
          </h1>
          {mode === 'authenticated' && (
            <span
              className="hidden items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)] sm:inline-flex"
              title="Real-time sync active"
            >
              <Cloud className="h-3 w-3 text-[#10B981]" strokeWidth={1.75} />
              Synced
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] md:hidden"
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] sm:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Quick add</span>
          </button>

          <button
            type="button"
            onClick={onOpenAccountDrawer}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Open account drawer"
          >
            <User className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>
    </div>
  );
}
