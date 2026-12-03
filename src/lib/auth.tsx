"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabaseBrowser } from "./supabase/browser";
import { api } from "./api";
import type { Profile } from "./types";

/** Dispatch on window after anything that changes the profile (e.g. a finished set). */
export const PROFILE_UPDATED_EVENT = "profile-updated";

export function notifyProfileUpdated() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
}

// A password-recovery link lands with `type=recovery` in the hash. Read it as the
// module loads, before the Supabase client consumes and clears the URL.
const landedFromRecoveryLink =
  typeof window !== "undefined" && /(^|[#&])type=recovery(&|$)/.test(window.location.hash);

export interface AuthState {
  /** False until the stored session (if any) has been read. */
  ready: boolean;
  user: User | null;
  /** True for guests (anonymous sessions) and for visitors with no session yet. */
  isAnonymous: boolean;
  profile: Profile | null;
  /** The session came from a password-reset link; show the new-password form. */
  recovery: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  endRecovery: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recovery, setRecovery] = useState(false);
  const userId = useRef<string | null>(null);
  const seq = useRef(0);

  // The initial session and a token refresh both report the same user; share
  // one profile request instead of firing two.
  const inflight = useRef<{ id: string; p: Promise<Profile | null> } | null>(null);

  const loadProfile = useCallback(async () => {
    const mine = ++seq.current;
    if (!userId.current) {
      setProfile(null);
      return;
    }
    try {
      const id = userId.current;
      if (inflight.current?.id !== id) {
        const p = api.myProfile().finally(() => {
          if (inflight.current?.p === p) inflight.current = null;
        });
        inflight.current = { id, p };
      }
      const p = await inflight.current!.p;
      if (mine === seq.current) setProfile(p);
    } catch {
      // Keep the last known profile on transient errors.
    }
  }, []);

  useEffect(() => {
    const sb = supabaseBrowser();
    let alive = true;

    const apply = (next: User | null) => {
      const changed = next?.id !== userId.current;
      userId.current = next?.id ?? null;
      setUser(next);
      if (changed || !next) setProfile(null);
      // Never await Supabase calls inside the auth callback; defer instead.
      setTimeout(() => {
        if (alive) void loadProfile();
      }, 0);
    };

    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (landedFromRecoveryLink && data.session) setRecovery(true);
      apply(data.session?.user ?? null);
      setReady(true);
    });

    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") setRecovery(false);
      if (event === "INITIAL_SESSION") return;
      apply(session?.user ?? null);
      setReady(true);
    });

    const onUpdated = () => void loadProfile();
    window.addEventListener(PROFILE_UPDATED_EVENT, onUpdated);
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
      window.removeEventListener(PROFILE_UPDATED_EVENT, onUpdated);
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabaseBrowser().auth.signOut();
  }, []);

  const endRecovery = useCallback(() => setRecovery(false), []);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      user,
      isAnonymous: !user || !!user.is_anonymous,
      profile,
      recovery,
      refreshProfile: loadProfile,
      signOut,
      endRecovery,
    }),
    [ready, user, profile, recovery, loadProfile, signOut, endRecovery],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
