import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Auth, User } from "firebase/auth";
import { getFirebaseApp } from "../firebase";

export interface AppUser { uid: string; name: string; photo: string | null; isGuest: boolean }

interface AuthValue {
  status: "loading" | "out" | "in" | "error";
  user: AppUser | null;
  error: string | null;
  signInGoogle: () => Promise<void>;
  signInGuest: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

function toAppUser(u: User): AppUser {
  return { uid: u.uid, name: u.displayName || "Guest", photo: u.photoURL, isGuest: u.isAnonymous };
}

async function getAuthInstance(): Promise<Auth> {
  const [{ getAuth }, app] = await Promise.all([import("firebase/auth"), getFirebaseApp()]);
  return getAuth(app);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthValue["status"]>("loading");
  const [user, setUser] = useState<AppUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let off: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        const [{ onAuthStateChanged }, auth] = await Promise.all([import("firebase/auth"), getAuthInstance()]);
        if (cancelled) return;
        off = onAuthStateChanged(auth, (u) => {
          setUser(u ? toAppUser(u) : null);
          setStatus(u ? "in" : "out");
        });
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Sign-in is unavailable.");
        setStatus("error");
      }
    })();
    return () => { cancelled = true; off?.(); };
  }, []);

  const signInGoogle = useCallback(async () => {
    const [{ GoogleAuthProvider, signInWithPopup }, auth] = await Promise.all([import("firebase/auth"), getAuthInstance()]);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
      throw e;
    }
  }, []);

  const signInGuest = useCallback(async (name: string) => {
    const [{ signInAnonymously, updateProfile }, auth] = await Promise.all([import("firebase/auth"), getAuthInstance()]);
    const cred = await signInAnonymously(auth);
    await updateProfile(cred.user, { displayName: name.trim().slice(0, 24) || "Guest" });
    setUser(toAppUser(cred.user));
  }, []);

  const signOut = useCallback(async () => {
    const [{ signOut: fbSignOut }, auth] = await Promise.all([import("firebase/auth"), getAuthInstance()]);
    await fbSignOut(auth);
  }, []);

  const value = useMemo(() => ({ status, user, error, signInGoogle, signInGuest, signOut }), [status, user, error, signInGoogle, signInGuest, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
