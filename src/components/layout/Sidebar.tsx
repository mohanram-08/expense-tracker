import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  User,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import type { AppRoute, Profile } from '@/types/database';

interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenQuickAdd: () => void;
  onOpenAccountDrawer: () => void;
  onInstallApp?: () => void;
  canInstall?: boolean;
  profile: Profile | undefined;
}

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  onOpenQuickAdd,
  onOpenAccountDrawer,
  onInstallApp,
  canInstall,
  profile,
}: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const { mode, user } = useAuth();

  const accountLabel =
    mode === 'guest'
      ? 'Guest Mode'
      : profile?.display_name || user?.email?.split('@')[0] || user?.phone || 'Account';

  const accountSub =
    mode === 'guest'
      ? 'Local storage'
      : user?.email || user?.phone || 'Cloud synced';

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-150 md:flex',
        collapsed ? 'w-[68px]' : 'w-[240px]'
      )}
    >
      {/* Top brand bar */}
      <div className={cn('flex h-14 items-center border-b border-[var(--border)]', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-2.5 text-[var(--text-primary)]"
        >
          <BrandMark />
          {!collapsed && <span className="text-[15px] font-semibold tracking-tight">Ledgr</span>}
        </button>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded-md p-1 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* Primary quick-add button */}
      <div className={cn('px-3 pt-4 pb-2', collapsed && 'px-2')}>
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]',
            collapsed ? 'h-9 px-0' : 'h-9 px-3 text-[13px] font-medium'
          )}
          title="Add transaction (Ctrl+K)"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Add Entry</span>
              <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/80 dark:border-black/15 dark:bg-black/10 dark:text-black/70">
                ⌘K
              </kbd>
            </>
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className={cn('flex-1 space-y-0.5 px-3 py-2', collapsed && 'px-2')} aria-label="Primary">
        {!collapsed && (
          <p className="px-2.5 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Workspace
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg text-[13.5px] transition-colors duration-150',
                collapsed ? 'h-9 justify-center px-0' : 'h-9 px-2.5',
                active
                  ? 'bg-[var(--surface-subtle)] font-medium text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--text-primary)]'
              )}
            >
              <Icon
                className={cn(
                  'h-[17px] w-[17px] shrink-0',
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                )}
                strokeWidth={1.75}
              />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className={cn('border-t border-[var(--border)] p-3 space-y-1', collapsed && 'p-2')}>
        {canInstall && onInstallApp && (
          <button
            type="button"
            onClick={onInstallApp}
            title="Install Ledgr app"
            className={cn(
              'flex w-full items-center gap-2.5 rounded-lg text-[13px] font-medium text-[var(--income-text)] transition-colors duration-150 hover:bg-emerald-50 dark:hover:bg-emerald-950/30',
              collapsed ? 'h-9 justify-center' : 'h-8 px-2.5'
            )}
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span>Install app</span>}
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg text-[13px] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]',
            collapsed ? 'h-9 justify-center' : 'h-8 px-2.5'
          )}
        >
          {theme === 'light' ? (
            <Moon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
          ) : (
            <Sun className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
          )}
          {!collapsed && <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>}
        </button>

        <button
          type="button"
          onClick={onOpenAccountDrawer}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg transition-colors duration-150 hover:bg-[var(--surface-subtle)]',
            collapsed ? 'justify-center py-1.5' : 'px-2.5 py-2 text-left'
          )}
          title={collapsed ? accountLabel : undefined}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
            <User className="h-3.5 w-3.5" strokeWidth={1.75} />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                  {accountLabel}
                </span>
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    mode === 'authenticated' ? 'bg-[#10B981]' : 'bg-amber-500'
                  )}
                  title={mode === 'authenticated' ? 'Synced to cloud' : 'Local guest storage'}
                />
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)]">{accountSub}</p>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}
