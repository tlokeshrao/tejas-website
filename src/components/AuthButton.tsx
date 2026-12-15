import { useEffect, useRef } from "react";
import { useAuth } from "../auth/AuthContext";
import SignInPanel from "./SignInPanel";

export default function AuthButton() {
  const { status, user, signOut } = useAuth();
  const ref = useRef<HTMLDetailsElement>(null);

  // Close the popover when clicking elsewhere or signing in/out.
  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false; };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  useEffect(() => { if (ref.current) ref.current.open = false; }, [status]);

  if (status === "loading" || status === "error") return null;

  return (
    <details className="auth" ref={ref}>
      <summary className="auth__btn" aria-label={user ? `Account: ${user.name}` : "Sign in"}>
        {user ? (
          user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : <span>{user.name.slice(0, 1).toUpperCase()}</span>
        ) : (
          <span className="auth__text">Sign in</span>
        )}
      </summary>
      <div className="auth__pop">
        {user ? (
          <>
            <p className="auth__name">{user.name}</p>
            <p className="muted auth__sub">{user.isGuest ? "Guest" : "Signed in with Google"}</p>
            <button type="button" className="btn btn--ghost" onClick={() => signOut()}>Sign out</button>
          </>
        ) : (
          <SignInPanel guest={false} />
        )}
      </div>
    </details>
  );
}
