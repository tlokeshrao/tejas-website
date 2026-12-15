// League stats written by the fantasy-football-analysis repo (ffmodel/league_stats.py) and
// copied to public/data/fantasy by its daily Sleeper workflow.
import { useEffect, useState } from "react";

export interface SeasonRef {
  season: string;
  league_id: string;
  status: string;
  teams: number;
  weeks_played: number;
  champion: string | null;
}
export interface League { slug: string; name: string; seasons: SeasonRef[] }
export interface FantasyIndex { updated: string; leagues: League[] }

export interface Week {
  week: number;
  opp: number | null;
  pf: number;
  pa: number | null;
  result: "W" | "L" | "T" | null;
  optimal: number;
  bench: number;
  median: number;
  allplay_w: number;
  allplay_l: number;
}
export interface Injury {
  player: string;
  pos: string;
  injury: string;
  weeks: number[];
  missed: number;
  ppg: number | null;
  repl?: number | null;
  ppg_from?: string;
  points: number;
  joined_week?: number;
  joined_how?: "traded";
  left_week?: number;
  left_how?: "dropped" | "traded";
  missed_after?: number;
}
export interface Team {
  roster_id: number;
  team: string;
  manager: string;
  is_me: boolean;
  weeks: Week[];
  wins: number; losses: number; ties: number;
  pf: number; pa: number;
  median_w: number; median_l: number;
  allplay_w: number; allplay_l: number;
  expected_w: number; pythag_w: number; luck: number;
  avg: number; sd: number;
  optimal: number; bench: number;
  close_w: number; close_l: number; flippable: number;
  rank: number;
  finish: number | null;
  injuries?: Injury[];
}
export interface Season {
  league_id: string;
  season: string;
  status: string;
  teams_count: number;
  regular_season_weeks: number;
  weeks_played: number;
  playoff_teams: number | null;
  close_margin?: number;
  replacement?: Record<string, number>;
  medians: number[];
  teams: Team[];
}

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }));
  }
  return cache.get(url) as Promise<T>;
}

type State<T> = { data: T | null; error: boolean };
function useJson<T>(url: string | null): State<T> {
  const [state, setState] = useState<State<T>>({ data: null, error: false });
  useEffect(() => {
    if (!url) return;
    let live = true;
    setState({ data: null, error: false });
    load<T>(url).then(
      (data) => live && setState({ data, error: false }),
      () => { cache.delete(url); if (live) setState({ data: null, error: true }); },
    );
    return () => { live = false; };
  }, [url]);
  return state;
}

export const useFantasyIndex = () => useJson<FantasyIndex>("/data/fantasy/index.json");
export const useSeason = (leagueId: string | null) => useJson<Season>(leagueId ? `/data/fantasy/${leagueId}.json` : null);

// ---------- formatting and derived stats

export const ordinal = (n: number) => {
  const v = n % 100;
  const s = ["th", "st", "nd", "rd"];
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
export const pts = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const signed = (n: number, digits = 1) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(digits)}`;
export const record = (w: number, l: number, t = 0) => `${w}–${l}${t ? `–${t}` : ""}`;
export const pct = (w: number, l: number) => {
  const g = w + l;
  if (!g) return ".000";
  const v = w / g;
  return v >= 1 ? "1.000" : `.${String(Math.round(v * 1000)).padStart(3, "0")}`;
};

/** 1-based rank of `value` among all teams' values (1 = highest unless `low`). */
export function rankOf(teams: Team[], pick: (t: Team) => number, team: Team, low = false) {
  const v = pick(team);
  return 1 + teams.filter((t) => (low ? pick(t) < v : pick(t) > v)).length;
}

export type Tone = "good" | "bad" | "flat";
export interface Normalcy { label: string; tone: Tone; z: number }
/** How normal a score was for that team: standard deviations from its own season average. */
export function normalcy(score: number, avg: number, sd: number): Normalcy {
  const z = sd ? (score - avg) / sd : 0;
  const a = Math.abs(z);
  const label = a < 0.5 ? "Normal" : a < 1 ? (z > 0 ? "Above normal" : "Below normal") : a < 2 ? (z > 0 ? "Well above" : "Well below") : (z > 0 ? "Way above" : "Way below");
  return { label, tone: a < 0.5 ? "flat" : z > 0 ? "good" : "bad", z };
}

export function seasonStatus(s: Season, champion?: Team | null) {
  if (champion) return `Final · champion ${champion.team}`;
  if (s.weeks_played >= s.regular_season_weeks) return s.status === "complete" ? "Final" : "Regular season done · playoffs";
  return `Week ${s.weeks_played} of ${s.regular_season_weeks}`;
}

export function finishLabel(t: Team) {
  if (t.finish === 1) return "Champion";
  if (t.finish === 2) return "Runner-up";
  if (t.finish === 3) return "3rd place";
  return `${ordinal(t.rank)} in standings`;
}

const BRICKS = ["#e3000b", "#3d9be0", "#ffd21f", "#1fb865", "#ff8a1f", "#9b6bff", "#22c3c3", "#ff6fa8", "#c7d63a", "#e05a3d", "#8aa0b8", "#d9a066", "#5b7cff", "#b0e05a", "#ff9e9e", "#7fd1b9"];
export const brickColor = (rosterId: number) => BRICKS[(rosterId - 1) % BRICKS.length];
export function initials(name: string) {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

/** "Wk 1–4, 6, 9–11": consecutive weeks joined into ranges. */
export function weekSpan(weeks: number[]) {
  const parts: string[] = [];
  for (let i = 0; i < weeks.length; i++) {
    let j = i;
    while (j + 1 < weeks.length && weeks[j + 1] === weeks[j] + 1) j++;
    parts.push(j > i ? `${weeks[i]}–${weeks[j]}` : String(weeks[i]));
    i = j;
  }
  return parts.length ? `Wk ${parts.join(", ")}` : "";
}

/** Each team's record had it played another team's schedule. Returns wins for each schedule. */
export function scheduleSwap(team: Team, teams: Team[]) {
  const byId = new Map(teams.map((t) => [t.roster_id, t]));
  const score = (id: number, week: number) => byId.get(id)?.weeks.find((w) => w.week === week)?.pf;
  return teams.filter((t) => t !== team).map((other) => {
    let w = 0, l = 0;
    for (const wk of other.weeks) {
      const oppId = wk.opp === team.roster_id ? other.roster_id : wk.opp;
      const mine = team.weeks.find((x) => x.week === wk.week)?.pf;
      const theirs = oppId != null ? score(oppId, wk.week) : undefined;
      if (mine == null || theirs == null) continue;
      if (mine > theirs) w++; else if (mine < theirs) l++;
    }
    return { team: other, w, l };
  });
}

/** Longest run of a result ("W" or "L") in a team's season. */
export function longestStreak(team: Team, result: "W" | "L") {
  let best = 0, cur = 0;
  for (const w of team.weeks) {
    cur = w.result === result ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

export function injuryGames(team: Team) {
  return (team.injuries ?? []).reduce((a, i) => a + i.missed, 0);
}

/** Points lost to injury: each injured player's ppg times the games he missed (see Injury). */
export function injuryPoints(team: Team) {
  return (team.injuries ?? []).reduce((a, i) => a + (i.points ?? 0), 0);
}
