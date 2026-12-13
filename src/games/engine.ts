// Pure game rules. No Firebase in here, so it is easy to test.
// Every card is in exactly one place: the stock (draw pile), the discard pile, the table,
// or one player's hand. Every move is recorded in `history`, which is what undo uses.
import { buildDeck, shuffle } from "./cards";

export type Loc = "stock" | "hand" | "table" | "discard";

export interface TableCard { x: number; y: number; z: number; up: boolean }

export interface Entry {
  uid: string;
  type: string;
  card: string;
  to: Loc;
  from: { loc: Loc; x?: number; y?: number; up?: boolean };
}

export interface GameState {
  stock: string[];
  discard: string[];
  table: Record<string, TableCard>;
  zTop: number;
  history: Entry[];
  counts: Record<string, number>;
}

export interface Config { decks: number; jokers: boolean; handSize: number; maxPlayers: number }

export const DEFAULT_CONFIG: Config = { decks: 1, jokers: false, handSize: 5, maxPlayers: 4 };
export const MAX_HISTORY = 30;

export function clampConfig(c: Config): Config {
  const decks = Math.min(6, Math.max(1, Math.round(c.decks) || 1));
  const maxPlayers = Math.min(12, Math.max(1, Math.round(c.maxPlayers) || 1));
  const total = decks * (52 + (c.jokers ? 2 : 0));
  const handSize = Math.min(Math.max(0, Math.round(c.handSize) || 0), Math.floor(total / maxPlayers));
  return { decks, jokers: !!c.jokers, handSize, maxPlayers };
}

export function locate(g: GameState, hand: string[], card: string): Loc | null {
  if (hand.includes(card)) return "hand";
  if (card in g.table) return "table";
  if (g.stock.includes(card)) return "stock";
  if (g.discard.includes(card)) return "discard";
  return null;
}

function take(g: GameState, hand: string[], card: string, from: Loc) {
  if (from === "hand") hand.splice(hand.indexOf(card), 1);
  else if (from === "table") delete g.table[card];
  else if (from === "stock") g.stock.splice(g.stock.indexOf(card), 1);
  else g.discard.splice(g.discard.indexOf(card), 1);
}

interface Dest { loc: Loc; x?: number; y?: number; up?: boolean }

function put(g: GameState, hand: string[], card: string, d: Dest, fallbackUp: boolean) {
  if (d.loc === "hand") hand.push(card);
  else if (d.loc === "discard") g.discard.push(card);
  else if (d.loc === "stock") g.stock.unshift(card);
  else g.table[card] = { x: d.x ?? 50, y: d.y ?? 50, z: ++g.zTop, up: d.up ?? fallbackUp };
}

/** Move one card (from wherever it is) to a destination, and remember how to undo it. */
export function moveCard(g: GameState, hand: string[], uid: string, card: string, dest: Dest, type: string) {
  const from = locate(g, hand, card);
  if (!from) throw new Error("That card isn't where you thought it was. Someone may have moved it.");
  const prev = g.table[card];
  const entry: Entry = {
    uid, type, card, to: dest.loc,
    from: prev ? { loc: from, x: prev.x, y: prev.y, up: prev.up } : { loc: from },
  };
  take(g, hand, card, from);
  put(g, hand, card, dest, prev?.up ?? true);
  g.history = [...g.history, entry].slice(-MAX_HISTORY);
  g.counts[uid] = hand.length;
}

export function drawFromStock(g: GameState, hand: string[], uid: string) {
  const card = g.stock[0];
  if (!card) throw new Error("The draw pile is empty.");
  moveCard(g, hand, uid, card, { loc: "hand" }, "draw");
}

export function takeDiscardTop(g: GameState, hand: string[], uid: string) {
  const card = g.discard[g.discard.length - 1];
  if (!card) throw new Error("The discard pile is empty.");
  moveCard(g, hand, uid, card, { loc: "hand" }, "take");
}

export function flipCard(g: GameState, hand: string[], uid: string, card: string) {
  const t = g.table[card];
  if (!t) throw new Error("That card isn't on the table.");
  moveCard(g, hand, uid, card, { loc: "table", x: t.x, y: t.y, up: !t.up }, "flip");
}

export function shuffleStock(g: GameState, rand?: () => number) {
  g.stock = shuffle(g.stock, rand);
}

/** Undo the most recent move made by this player, if the card is still where they left it. */
export function undo(g: GameState, hand: string[], uid: string) {
  let i = g.history.length - 1;
  while (i >= 0 && g.history[i].uid !== uid) i--;
  if (i < 0) throw new Error("You have nothing to undo.");
  const e = g.history[i];
  if (locate(g, hand, e.card) !== e.to) throw new Error("Can't undo: that card has been moved since.");
  take(g, hand, e.card, e.to);
  put(g, hand, e.card, e.from, true);
  g.history = g.history.filter((_, j) => j !== i);
  g.counts[uid] = hand.length;
}

/** A fresh shuffled deal. Returns each player's new hand. */
export function deal(config: Config, playerIds: string[], rand?: () => number) {
  const c = clampConfig(config);
  const stock = shuffle(buildDeck(c.decks, c.jokers), rand);
  const hands: Record<string, string[]> = {};
  const counts: Record<string, number> = {};
  for (const id of playerIds) {
    hands[id] = stock.splice(0, c.handSize);
    counts[id] = hands[id].length;
  }
  const state: GameState = { stock, discard: [], table: {}, zTop: 0, history: [], counts };
  return { state, hands };
}
