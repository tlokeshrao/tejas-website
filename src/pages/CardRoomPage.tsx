import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import PlayingCard from "../components/PlayingCard";
import SignInPanel from "../components/SignInPanel";
import { cardName, parseCard } from "../games/cards";
import {
  drawFromStock, flipCard, moveCard, shuffleStock, takeDiscardTop, undo, clampConfig, type Config,
} from "../games/engine";
import { act, dealNewRound, joinGame, normalizeCode, saveConfig, subscribeGame, type GameDoc } from "../games/gameApi";
import { useTitle } from "../useTitle";
import { ConfigFields } from "./CardsPage";

type Kind = "hand" | "table" | "stock" | "discard";
interface Src { kind: Kind; card: string }

function inside(el: HTMLElement | null, x: number, y: number) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? r : null;
}

export default function CardRoomPage() {
  const params = useParams();
  const code = normalizeCode(params.code ?? "");
  useTitle(`Table ${code}`);
  const { status, user } = useAuth();

  const [game, setGame] = useState<GameDoc | null | undefined>(undefined);
  const [hand, setHand] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<Src | null>(null);
  const [drag, setDrag] = useState<{ card: string; up: boolean; x: number; y: number } | null>(null);
  const [pending, setPending] = useState<Record<string, { x: number; y: number }>>({});
  const [sorted, setSorted] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [cfg, setCfg] = useState<Config | null>(null);
  const [copied, setCopied] = useState(false);

  const tableRef = useRef<HTMLDivElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const discardRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const uid = user?.uid;
  const flash = useCallback((e: unknown) => {
    setErr(e instanceof Error ? e.message : String(e));
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setErr(null), 4000);
  }, []);

  // Join, then listen.
  useEffect(() => {
    if (!user || code.length !== 5) return;
    let off: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      try {
        await joinGame(code, { uid: user.uid, name: user.name, photo: user.photo });
        const unsub = await subscribeGame(
          code, user.uid,
          (g) => { setGame(g); setPending({}); },
          setHand,
          (e) => flash(e),
        );
        if (cancelled) unsub(); else off = unsub;
      } catch (e) {
        if (!cancelled) { setGame(null); flash(e); }
      }
    })();
    return () => { cancelled = true; off?.(); };
  }, [user, code, flash]);

  useEffect(() => { if (game) setCfg((c) => c ?? game.config); }, [game]);

  const run = useCallback(async (fn: Parameters<typeof act>[2]) => {
    if (!uid) return;
    try { await act(code, uid, fn); } catch (e) { flash(e); }
  }, [code, uid, flash]);

  function onDrop(src: Src, cx: number, cy: number) {
    if (!uid) return;
    const dis = inside(discardRef.current, cx, cy);
    const tbl = inside(tableRef.current, cx, cy);
    const hnd = inside(handRef.current, cx, cy);
    setSel(null);
    if (dis) {
      if (src.kind !== "discard") run((g, h) => moveCard(g, h, uid, src.card, { loc: "discard" }, "discard"));
    } else if (hnd) {
      if (src.kind !== "hand") run((g, h) => moveCard(g, h, uid, src.card, { loc: "hand" }, src.kind === "stock" ? "draw" : "pickup"));
    } else if (tbl) {
      const x = Math.min(96, Math.max(4, ((cx - tbl.left) / tbl.width) * 100));
      const y = Math.min(94, Math.max(6, ((cy - tbl.top) / tbl.height) * 100));
      if (src.kind === "table") setPending((p) => ({ ...p, [src.card]: { x, y } }));
      run((g, h) => moveCard(g, h, uid, src.card, { loc: "table", x, y }, src.kind === "table" ? "move" : "play"));
    }
  }

  function onTap(src: Src) {
    if (!uid) return;
    if (src.kind === "stock") { setSel(null); run((g, h) => drawFromStock(g, h, uid)); return; }
    if (src.kind === "discard") { setSel(null); run((g, h) => takeDiscardTop(g, h, uid)); return; }
    setSel((s) => (s && s.card === src.card ? null : src));
  }

  function startDrag(e: React.PointerEvent, src: Src, up: boolean) {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) moved = true;
      if (moved) setDrag({ card: src.card, up, x: ev.clientX, y: ev.clientY });
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      if (ev.type === "pointercancel") return;
      if (moved) onDrop(src, ev.clientX, ev.clientY); else onTap(src);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  const shownHand = useMemo(
    () => (sorted ? [...hand].sort((a, b) => parseCard(a).sortKey - parseCard(b).sortKey) : hand),
    [hand, sorted],
  );
  const tableCards = useMemo(
    () => (game ? Object.entries(game.table).sort((a, b) => a[1].z - b[1].z) : []),
    [game],
  );

  if (code.length !== 5) return <main className="wrap page"><p>That doesn't look like a table code. <Link to="/extras/cards">Back to Card Games</Link></p></main>;
  if (status === "loading") return <main className="wrap page"><p className="muted">Loading…</p></main>;
  if (status === "error") return <main className="wrap page"><p>Sign-in isn't available right now.</p></main>;
  if (!user) {
    return (
      <main className="wrap page page--narrow">
        <header className="page-head"><p className="eyebrow"><Link to="/extras/cards">Card Games</Link> / Table {code}</p><h1>Join table {code}</h1></header>
        <div className="card"><SignInPanel /></div>
      </main>
    );
  }
  if (game === undefined) return <main className="wrap page"><p className="muted">Joining table {code}…</p>{err && <p className="form-error">{err}</p>}</main>;
  if (game === null) return <main className="wrap page"><p>Couldn't open table {code}. {err}</p><p><Link to="/extras/cards">Back to Card Games</Link></p></main>;

  const isHost = game.hostUid === user.uid;
  const sel0 = sel && (sel.kind === "hand" ? hand.includes(sel.card) : sel.card in game.table) ? sel : null;
  const hasUndo = game.history.some((h) => h.uid === user.uid);
  const last = game.history[game.history.length - 1];
  const nameOf = (id: string) => game.players[id]?.name ?? "Someone";
  const link = `${window.location.origin}/extras/cards/${code}`;

  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { flash("Couldn't copy. The code is " + code); }
  }

  return (
    <main className="wrap page room">
      <header className="room__bar">
        <Link to="/extras/cards" className="room__back" aria-label="Back to Card Games">←</Link>
        <h1 className="room__title">Table <span className="room__code">{code}</span></h1>
        <ul className="seats" aria-label="Players">
          {game.playerIds.map((id) => (
            <li key={id} className={"seat" + (id === user.uid ? " seat--me" : "")}>
              <span className="seat__name">{nameOf(id)}{id === game.hostUid ? " (host)" : ""}</span>
              <span className="seat__n">{game.counts[id] ?? 0}</span>
            </li>
          ))}
          <li className="seat seat--open">{game.playerIds.length}/{game.config.maxPlayers}</li>
        </ul>
        <div className="room__actions">
          <button type="button" className="btn btn--sm btn--ghost" onClick={copy}>{copied ? "Copied" : "Invite"}</button>
          <button type="button" className="btn btn--sm btn--ghost" disabled={!hasUndo} onClick={() => run((g, h) => undo(g, h, user.uid))}>Undo</button>
          {isHost && <button type="button" className="btn btn--sm btn--ghost" onClick={() => setShowSettings((v) => !v)}>Settings</button>}
        </div>
      </header>

      <div className="stage">
      <div className="table" ref={tableRef}>
        <div className="piles">
          <div className="pile">
            <button type="button" className="pile__slot" onPointerDown={(e) => game.stock[0] && startDrag(e, { kind: "stock", card: game.stock[0] }, false)} aria-label={`Draw pile, ${game.stock.length} cards. Tap to draw.`}>
              {game.stock.length ? <PlayingCard id="x_back" up={false} /> : <span className="pile__empty" />}
            </button>
            <span className="pile__label">Draw · {game.stock.length}</span>
          </div>
          <div className="pile" ref={discardRef}>
            <div className="pile__slot" role="group" aria-label={`Discard pile, ${game.discard.length} cards`}>
              {game.discard.length
                ? <PlayingCard id={game.discard[game.discard.length - 1]} onPointerDown={(e) => startDrag(e, { kind: "discard", card: game.discard[game.discard.length - 1] }, true)} />
                : <span className="pile__empty" />}
            </div>
            <span className="pile__label">Discard · {game.discard.length}</span>
          </div>
        </div>

        {tableCards.map(([id, t]) => {
          const p = pending[id] ?? t;
          if (drag && drag.card === id) return null;
          return (
            <PlayingCard
              key={id} id={id} up={t.up} selected={sel0?.card === id}
              className="pcard--table" style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: t.z }}
              onPointerDown={(e) => startDrag(e, { kind: "table", card: id }, t.up)}
            />
          );
        })}
        {tableCards.length === 0 && <p className="table__hint muted">Drag cards here from your hand.</p>}
      </div>

      {isHost && showSettings && cfg && (
        <div className="card room__settings">
          <ConfigFields value={cfg} onChange={setCfg} showPlayers={false} />
          <p className="muted">Dealing shuffles a fresh deck, clears the table, and gives everyone seated {clampConfig({ ...cfg, maxPlayers: game.config.maxPlayers }).handSize} cards. This can't be undone.</p>
          <div className="room__actions">
            <button type="button" className="btn" onClick={() => { dealNewRound(code, cfg).then(() => setShowSettings(false)).catch(flash); }}>Deal new round</button>
            <button type="button" className="btn btn--ghost" onClick={() => saveConfig(code, { ...cfg, maxPlayers: game.config.maxPlayers }).catch(flash)}>Save without dealing</button>
          </div>
        </div>
      )}

      </div>

      <div className="toolbar" aria-live="polite">
        {sel0 && sel0.kind === "hand" && (
          <>
            <span className="muted">{cardName(sel0.card)}</span>
            <button type="button" className="btn" onClick={() => { setSel(null); run((g, h) => moveCard(g, h, user.uid, sel0.card, { loc: "table", x: 40 + Math.random() * 20, y: 40 + Math.random() * 20, up: true }, "play")); }}>Play face up</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setSel(null); run((g, h) => moveCard(g, h, user.uid, sel0.card, { loc: "table", x: 40 + Math.random() * 20, y: 40 + Math.random() * 20, up: false }, "play")); }}>Play face down</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setSel(null); run((g, h) => moveCard(g, h, user.uid, sel0.card, { loc: "discard" }, "discard")); }}>Discard</button>
          </>
        )}
        {sel0 && sel0.kind === "table" && (
          <>
            <span className="muted">{game.table[sel0.card].up ? cardName(sel0.card) : "Face-down card"}</span>
            <button type="button" className="btn" onClick={() => run((g, h) => flipCard(g, h, user.uid, sel0.card))}>Flip</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setSel(null); run((g, h) => moveCard(g, h, user.uid, sel0.card, { loc: "hand" }, "pickup")); }}>Pick up</button>
            <button type="button" className="btn btn--ghost" onClick={() => { setSel(null); run((g, h) => moveCard(g, h, user.uid, sel0.card, { loc: "discard" }, "discard")); }}>Discard</button>
          </>
        )}
        {!sel0 && (
          <>
            <button type="button" className="btn btn--ghost" onClick={() => run((g) => shuffleStock(g))}>Shuffle draw pile</button>
            <span className="muted toolbar__last">
              {last ? describe(last, user.uid, nameOf) : "No moves yet."}
            </span>
          </>
        )}
      </div>

      <section className="handbar" ref={handRef} aria-label="Your hand">
        <div className="handbar__head">
          <h2 className="h3">Your hand · {hand.length}</h2>
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setSorted((s) => !s)}>{sorted ? "Unsort" : "Sort"}</button>
        </div>
        <div className={"hand" + (shownHand.length > 9 ? " is-crowded" : "")}>
          {shownHand.length === 0 && <p className="muted">Empty. Tap the draw pile to draw a card.</p>}
          {shownHand.map((id) => (
            <PlayingCard
              key={id} id={id} selected={sel0?.card === id}
              className={drag?.card === id ? "pcard--ghosted" : ""}
              onPointerDown={(e) => startDrag(e, { kind: "hand", card: id }, true)}
            />
          ))}
        </div>
      </section>

      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <PlayingCard id={drag.card} up={drag.up} />
        </div>
      )}
      {err && <div className="toast" role="alert">{err}</div>}
    </main>
  );
}

function verb(type: string) {
  switch (type) {
    case "draw": return "drew";
    case "play": return "played";
    case "move": return "moved";
    case "flip": return "flipped";
    case "pickup": return "picked up";
    case "discard": return "discarded";
    case "take": return "took";
    default: return "moved";
  }
}

function describe(e: { uid: string; type: string; card: string }, me: string, nameOf: (id: string) => string) {
  const who = e.uid === me ? "You" : nameOf(e.uid);
  if (e.uid !== me && e.type === "draw") return `${who} drew a card`;
  if (e.uid !== me && e.type === "take") return `${who} took the top discard`;
  if (e.type === "flip" || e.type === "play" || e.type === "move" || e.type === "discard" || e.uid === me) return `${who} ${verb(e.type)} ${cardName(e.card)}`;
  return `${who} ${verb(e.type)} ${cardName(e.card)}`;
}
