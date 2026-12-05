"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getAuthBoundaryStatus, type AuthBoundaryStatus } from "@/lib/auth";
import { getSupabaseClient } from "@/lib/supabase";

interface SessionContextValue {
  accessToken: string;
  setAccessToken: (token: string) => void;
  userEmail: string | null;
  authLoading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string) => Promise<{ ok: boolean; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  authBoundary: AuthBoundaryStatus;
  authPopoverOpen: boolean;
  setAuthPopoverOpen: (open: boolean) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authPopoverOpen, setAuthPopoverOpen] = useState(false);
  const authBoundary = getAuthBoundaryStatus();

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      if (session) {
        setAccessToken(session.access_token);
        setUserEmail(session.user?.email ?? null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        setAccessToken(session?.access_token ?? "");
        setUserEmail(session?.user?.email ?? null);
      },
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError("Supabase Auth is not configured.");
      return false;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return false;
      }
      if (data.session) {
        setAccessToken(data.session.access_token);
        setUserEmail(data.user?.email ?? email.trim());
      }
      return true;
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Failed to sign in with Supabase.",
      );
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError("Supabase Auth is not configured.");
      return { ok: false, needsConfirmation: false };
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return { ok: false, needsConfirmation: false };
      }
      if (data.session) {
        setAccessToken(data.session.access_token);
        setUserEmail(data.user?.email ?? email.trim());
        return { ok: true, needsConfirmation: false };
      }
      return { ok: true, needsConfirmation: true };
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Failed to create account.",
      );
      return { ok: false, needsConfirmation: false };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    setAuthError(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccessToken("");
    setUserEmail(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        accessToken,
        setAccessToken,
        userEmail,
        authLoading,
        authError,
        signIn,
        signUp,
        signOut,
        authBoundary,
        authPopoverOpen,
        setAuthPopoverOpen,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return ctx;
}
