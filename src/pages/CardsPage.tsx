import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import SignInPanel from "../components/SignInPanel";
import { DEFAULT_CONFIG, clampConfig, type Config } from "../games/engine";
import { createGame, normalizeCode } from "../games/gameApi";
import { useTitle } from "../useTitle";

export function ConfigFields({ value, onChange, showPlayers = true }: { value: Config; onChange: (c: Config) => void; showPlayers?: boolean }) {
  const num = (k: keyof Config) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: Number(e.target.value) });
  return (
    <div className="cfg">
      <label>Decks<input type="number" min={1} max={6} value={value.decks} onChange={num("decks")} /></label>
      {showPlayers && <label>Max players<input type="number" min={1} max={12} value={value.maxPlayers} onChange={num("maxPlayers")} /></label>}
      <label>Cards each<input type="number" min={0} max={52} value={value.handSize} onChange={num("handSize")} /></label>
      <label className="cfg__check"><input type="checkbox" checked={value.jokers} onChange={(e) => onChange({ ...value, jokers: e.target.checked })} />Jokers</label>
    </div>
  );
}

export default function CardsPage() {
  useTitle("Card Games");
  const { status, user, error } = useAuth();
  const nav = useNavigate();
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function create() {
    if (!user) return;
    setBusy(true); setErr(null);
    try {
      const c = await createGame({ uid: user.uid, name: user.name, photo: user.photo }, clampConfig(config));
      nav(`/extras/cards/${c}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't create the table.");
      setBusy(false);
    }
  }

  return (
    <main className="wrap page page--narrow">
      <header className="page-head">
        <p className="eyebrow"><Link to="/extras">Extras</Link> / Card Games</p>
        <h1>Card Games</h1>
        <p className="lede">Start a table, send the code to your friends, and play. Everyone gets a private hand and a shared table to put cards on.</p>
      </header>

      {status === "loading" && <p className="muted">Loading…</p>}
      {status === "error" && <div className="card"><p>{error}</p></div>}

      {status === "out" && (
        <div className="card">
          <h2>Sign in to play</h2>
          <p className="muted">So the table knows who's who. Guests are fine.</p>
          <SignInPanel />
        </div>
      )}

      {status === "in" && user && (
        <div className="cards-grid">
          <section className="card">
            <h2>Start a table</h2>
            <ConfigFields value={config} onChange={setConfig} />
            <p className="muted">You can change all of this later and re-deal.</p>
            <button type="button" className="btn" disabled={busy} onClick={create}>Create table</button>
          </section>
          <section className="card">
            <h2>Join a table</h2>
            <form onSubmit={(e) => { e.preventDefault(); if (code.length === 5) nav(`/extras/cards/${code}`); }}>
              <label className="cfg__code">Table code
                <input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="ABCDE" autoCapitalize="characters" spellCheck={false} />
              </label>
              <button type="submit" className="btn" disabled={code.length !== 5}>Join</button>
            </form>
          </section>
        </div>
      )}
      {err && <p className="form-error" role="alert">{err}</p>}
    </main>
  );
}
