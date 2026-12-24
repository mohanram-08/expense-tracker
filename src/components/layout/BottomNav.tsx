import {
  ArrowLeftRight,
  LayoutDashboard,
  Plus,
  Settings,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AppRoute } from '@/types/database';

interface BottomNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenQuickAdd: () => void;
}

export function BottomNav({ activeRoute, onNavigate, onOpenQuickAdd }: BottomNavProps) {
  const itemClass = (active: boolean) =>
    cn(
      'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10.5px] font-medium transition-colors duration-150',
      active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
    );

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-safe md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto flex h-14 max-w-lg items-center px-1">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className={itemClass(activeRoute === 'overview')}
        >
          <LayoutDashboard className="h-[19px] w-[19px]" strokeWidth={1.75} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transactions')}
          className={itemClass(activeRoute === 'transactions')}
        >
          <ArrowLeftRight className="h-[19px] w-[19px]" strokeWidth={1.75} />
          <span>Ledger</span>
        </button>

        <div className="flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] transition-transform duration-150 active:scale-95"
            aria-label="Add transaction"
          >
            <Plus className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('budgets')}
          className={itemClass(activeRoute === 'budgets')}
        >
          <Target className="h-[19px] w-[19px]" strokeWidth={1.75} />
          <span>Budgets</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className={itemClass(activeRoute === 'settings')}
        >
          <Settings className="h-[19px] w-[19px]" strokeWidth={1.75} />
          <span>Settings</span>
        </button>
      </div>
    </nav>
  );
}
