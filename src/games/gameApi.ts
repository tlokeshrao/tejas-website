// Firestore layer for card tables.
//   games/{code}         shared state: players, stock, discard, table, history
//   games/{code}/hands/{uid}   one player's private hand (only they can read it)
import {
  doc, getDoc, getFirestore, onSnapshot, runTransaction, setDoc, serverTimestamp, type Firestore, type Transaction,
} from "firebase/firestore";
import { getFirebaseApp } from "../firebase";
import {
  DEFAULT_CONFIG, clampConfig, deal, type Config, type GameState,
} from "./engine";

export interface PlayerInfo { name: string; photo: string | null }

export interface GameDoc extends GameState {
  code: string;
  hostUid: string;
  config: Config;
  playerIds: string[];
  players: Record<string, PlayerInfo>;
}

export interface Me { uid: string; name: string; photo: string | null }

let dbPromise: Promise<Firestore> | null = null;
function getDb() {
  return (dbPromise ??= getFirebaseApp().then((app) => getFirestore(app)));
}

const gameRef = (db: Firestore, code: string) => doc(db, "games", code);
const handRef = (db: Firestore, code: string, uid: string) => doc(db, "games", code, "hands", uid);

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
function randomCode() {
  let s = "";
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

function normalize(code: string, d: Partial<GameDoc>): GameDoc {
  return {
    code,
    hostUid: d.hostUid ?? "",
    config: { ...DEFAULT_CONFIG, ...(d.config ?? {}) },
    playerIds: d.playerIds ?? [],
    players: d.players ?? {},
    stock: d.stock ?? [],
    discard: d.discard ?? [],
    table: d.table ?? {},
    zTop: d.zTop ?? 0,
    history: d.history ?? [],
    counts: d.counts ?? {},
  };
}

export async function createGame(me: Me, configIn: Config): Promise<string> {
  const db = await getDb();
  const config = clampConfig(configIn);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    if ((await getDoc(gameRef(db, code))).exists()) continue;
    const { state, hands } = deal(config, [me.uid]);
    await setDoc(gameRef(db, code), {
      ...state, hostUid: me.uid, config, playerIds: [me.uid],
      players: { [me.uid]: { name: me.name, photo: me.photo } },
      createdAt: serverTimestamp(),
    });
    await setDoc(handRef(db, code, me.uid), { cards: hands[me.uid] });
    return code;
  }
  throw new Error("Couldn't find a free table code. Try again.");
}

export async function joinGame(code: string, me: Me): Promise<void> {
  const db = await getDb();
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(gameRef(db, code));
    if (!snap.exists()) throw new Error("No table with that code.");
    const g = normalize(code, snap.data() as Partial<GameDoc>);
    const already = g.playerIds.includes(me.uid);
    if (!already && g.playerIds.length >= g.config.maxPlayers) throw new Error("That table is full.");
    if (already && g.players[me.uid]?.name === me.name) return;
    tx.update(gameRef(db, code), {
      playerIds: already ? g.playerIds : [...g.playerIds, me.uid],
      [`players.${me.uid}`]: { name: me.name, photo: me.photo },
      [`counts.${me.uid}`]: g.counts[me.uid] ?? 0,
    });
    if (!already) tx.set(handRef(db, code, me.uid), { cards: [] });
  });
}

export async function subscribeGame(
  code: string, uid: string,
  onGame: (g: GameDoc | null) => void, onHand: (cards: string[]) => void, onError: (e: Error) => void,
): Promise<() => void> {
  const db = await getDb();
  const offGame = onSnapshot(gameRef(db, code), (s) => onGame(s.exists() ? normalize(code, s.data() as Partial<GameDoc>) : null), onError);
  const offHand = onSnapshot(handRef(db, code, uid), (s) => onHand(s.exists() ? ((s.data().cards as string[]) ?? []) : []), () => { /* no hand yet */ });
  return () => { offGame(); offHand(); };
}

/** Run a change against the shared state and the caller's own hand, atomically. */
export async function act(code: string, uid: string, change: (g: GameState, hand: string[]) => void): Promise<void> {
  const db = await getDb();
  await runTransaction(db, async (tx) => {
    const [gs, hs] = await Promise.all([tx.get(gameRef(db, code)), tx.get(handRef(db, code, uid))]);
    if (!gs.exists()) throw new Error("This table no longer exists.");
    const g = normalize(code, gs.data() as Partial<GameDoc>);
    const hand: string[] = hs.exists() ? [...((hs.data().cards as string[]) ?? [])] : [];
    change(g, hand);
    tx.update(gameRef(db, code), {
      stock: g.stock, discard: g.discard, table: g.table, zTop: g.zTop, history: g.history,
      [`counts.${uid}`]: hand.length,
    });
    tx.set(handRef(db, code, uid), { cards: hand });
  });
}

/** Host only: shuffle a fresh deck, clear the table, deal to everyone seated. */
export async function dealNewRound(code: string, config: Config): Promise<void> {
  const db = await getDb();
  await runTransaction(db, async (tx: Transaction) => {
    const gs = await tx.get(gameRef(db, code));
    if (!gs.exists()) throw new Error("This table no longer exists.");
    const g = normalize(code, gs.data() as Partial<GameDoc>);
    const c = clampConfig({ ...config, maxPlayers: g.config.maxPlayers });
    const { state, hands } = deal(c, g.playerIds);
    tx.update(gameRef(db, code), {
      stock: state.stock, discard: state.discard, table: state.table, zTop: 0, history: [], counts: state.counts, config: c,
    });
    for (const id of g.playerIds) tx.set(handRef(db, code, id), { cards: hands[id] });
  });
}

/** Host only: change table size without dealing. */
export async function saveConfig(code: string, config: Config): Promise<void> {
  const db = await getDb();
  await setDoc(gameRef(db, code), { config: clampConfig(config) }, { merge: true });
}
