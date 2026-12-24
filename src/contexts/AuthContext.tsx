import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  ensureGuestSnapshot,
  hasGuestLocalData,
  isGuestModeFlagSet,
  migrateGuestDataToCloud,
  setGuestModeFlag,
  type LedgerContext,
} from '@/lib/storage';
import { GUEST_USER_ID } from '@/lib/constants';

export type AuthMode = 'loading' | 'unauthenticated' | 'guest' | 'authenticated';

interface AuthContextValue {
  mode: AuthMode;
  session: Session | null;
  user: User | null;
  isSupabaseConfigured: boolean;
  isMigrating: boolean;
  ledgerContext: LedgerContext | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  exitGuestToAuth: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => isGuestModeFlagSet());
  const [initializing, setInitializing] = useState<boolean>(isSupabaseConfigured);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const migratedForUserRef = useRef<string | null>(null);

  const runMigrationIfNeeded = useCallback(
    async (userId: string) => {
      if (migratedForUserRef.current === userId) return;
      if (!hasGuestLocalData() && !isGuestModeFlagSet()) return;

      migratedForUserRef.current = userId;
      setIsMigrating(true);
      try {
        const res = await migrateGuestDataToCloud(userId);
        setIsGuest(false);
        setAuthModalOpen(false);
        await queryClient.invalidateQueries();
        if (res.transactionsMigrated > 0 || res.categoriesMigrated > 0) {
          toast.success(
            `Synced ${res.transactionsMigrated} transaction${res.transactionsMigrated === 1 ? '' : 's'} to your cloud account`,
            {
              description:
                res.skipped > 0
                  ? `${res.skipped} duplicate item${res.skipped === 1 ? '' : 's'} skipped safely.`
                  : 'Your ledger is now live across all devices.',
            }
          );
        } else {
          toast.success('Signed in and synced with cloud');
        }
      } catch (err) {
        console.error('Guest migration failed:', err);
        toast.error('Signed in, but some local guest entries could not migrate.', {
          description: err instanceof Error ? err.message : 'Please try exporting your local data.',
        });
      } finally {
        setIsMigrating(false);
      }
    },
    [queryClient]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setInitializing(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        if (data.session?.user) {
          setIsGuest(false);
          void runMigrationIfNeeded(data.session.user.id);
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'SIGNED_IN' && nextSession?.user) {
        setIsGuest(false);
        setAuthModalOpen(false);
        void runMigrationIfNeeded(nextSession.user.id);
        queryClient.invalidateQueries();
      } else if (event === 'SIGNED_OUT') {
        migratedForUserRef.current = null;
        queryClient.clear();
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [queryClient, runMigrationIfNeeded]);

  const continueAsGuest = useCallback(() => {
    ensureGuestSnapshot();
    setGuestModeFlag(true);
    setIsGuest(true);
    setAuthModalOpen(false);
    queryClient.invalidateQueries();
  }, [queryClient]);

  const exitGuestToAuth = useCallback(() => {
    setAuthModalOpen(true);
  }, []);

  const signOut = useCallback(async () => {
    if (session && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
        return;
      }
      setSession(null);
      setIsGuest(false);
      setGuestModeFlag(false);
      queryClient.clear();
      toast.success('Signed out');
      return;
    }

    if (isGuest) {
      setIsGuest(false);
      setGuestModeFlag(false);
      queryClient.clear();
      toast.success('Exited Guest Mode', {
        description: 'Your local guest entries stay saved on this browser.',
      });
    }
  }, [isGuest, queryClient, session]);

  const mode: AuthMode = useMemo(() => {
    if (initializing) return 'loading';
    if (session?.user) return 'authenticated';
    if (isGuest) return 'guest';
    return 'unauthenticated';
  }, [initializing, session, isGuest]);

  const ledgerContext: LedgerContext | null = useMemo(() => {
    if (mode === 'authenticated' && session?.user) {
      return { mode: 'cloud', userId: session.user.id };
    }
    if (mode === 'guest') {
      return { mode: 'guest', userId: GUEST_USER_ID };
    }
    return null;
  }, [mode, session]);

  const value: AuthContextValue = {
    mode,
    session,
    user: session?.user ?? null,
    isSupabaseConfigured,
    isMigrating,
    ledgerContext,
    authModalOpen,
    openAuthModal: () => setAuthModalOpen(true),
    closeAuthModal: () => setAuthModalOpen(false),
    continueAsGuest,
    signOut,
    exitGuestToAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
