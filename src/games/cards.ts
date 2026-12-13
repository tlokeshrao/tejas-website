export const SUITS = ["S", "H", "D", "C"] as const;
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
export const SUIT_GLYPH: Record<string, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };

/** Card ids look like "0_10S" (deck 0, ten of spades) or "1_JK2" (deck 1, second joker). */
export function buildDeck(decks: number, jokers: boolean): string[] {
  const ids: string[] = [];
  for (let d = 0; d < decks; d++) {
    for (const s of SUITS) for (const r of RANKS) ids.push(`${d}_${r}${s}`);
    if (jokers) ids.push(`${d}_JK1`, `${d}_JK2`);
  }
  return ids;
}

export interface ParsedCard { joker: boolean; rank: string; suit: string; red: boolean; sortKey: number }

export function parseCard(id: string): ParsedCard {
  const body = id.split("_")[1] ?? "";
  if (body.startsWith("JK")) return { joker: true, rank: "★", suit: "", red: body === "JK2", sortKey: 999 };
  const suit = body.slice(-1);
  const rank = body.slice(0, -1);
  return {
    joker: false,
    rank,
    suit,
    red: suit === "H" || suit === "D",
    sortKey: SUITS.indexOf(suit as (typeof SUITS)[number]) * 20 + RANKS.indexOf(rank as (typeof RANKS)[number]),
  };
}

export function shuffle<T>(input: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...input];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function cardName(id: string): string {
  const c = parseCard(id);
  return c.joker ? "Joker" : `${c.rank}${SUIT_GLYPH[c.suit] ?? ""}`;
}
