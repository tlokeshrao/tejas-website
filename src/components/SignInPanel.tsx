import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

function message(e: unknown): string {
  const code = (e as { code?: string }).code;
  if (code === "auth/operation-not-allowed") return "That sign-in method isn't turned on yet.";
  if (code === "auth/unauthorized-domain") return "This domain isn't authorized for sign-in yet.";
  if (code === "auth/popup-blocked") return "Your browser blocked the sign-in popup. Allow popups and try again.";
  return e instanceof Error ? e.message : "Sign-in failed.";
}

export default function SignInPanel({ guest = true }: { guest?: boolean }) {
  const { signInGoogle, signInGuest } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr(null);
    try { await fn(); } catch (e) { setErr(message(e)); } finally { setBusy(false); }
  }

  return (
    <div className="signin">
      <button type="button" className="btn" disabled={busy} onClick={() => run(signInGoogle)}>Continue with Google</button>
      {guest && (
        <form className="signin__guest" onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(() => signInGuest(name)); }}>
          <label className="muted" htmlFor="guest-name">or just pick a name</label>
          <div className="signin__row">
            <input id="guest-name" value={name} maxLength={24} placeholder="Your name" onChange={(e) => setName(e.target.value)} />
            <button type="submit" className="btn btn--ghost" disabled={busy || !name.trim()}>Play as guest</button>
          </div>
        </form>
      )}
      {err && <p className="form-error" role="alert">{err}</p>}
    </div>
  );
}
