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
  expected: number;
  replacement: number;
  start_rate: number;
  per_week: number;
  points_lost: number;
  flipped: number;
  tier: "major" | "significant" | "minor";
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
  injury_points?: number;
  injury_flips?: number;
}
export interface Season {
  league_id: string;
  season: string;
  status: string;
  teams_count: number;
  regular_season_weeks: number;
  weeks_played: number;
  playoff_teams: number | null;
  medians: number[];
  teams: Team[];
}

const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => {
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
export interface Rating { label: string; tone: Tone; strong: boolean }
/** How a score compares with the team's own season average, in standard deviations. */
export function rateWeek(score: number, avg: number, sd: number): Rating {
  const z = sd ? (score - avg) / sd : 0;
  if (z >= 1) return { label: "Great", tone: "good", strong: true };
  if (z >= 0.35) return { label: "Good", tone: "good", strong: false };
  if (z > -0.35) return { label: "Normal", tone: "flat", strong: false };
  if (z > -1) return { label: "Off", tone: "bad", strong: false };
  return { label: "Bad", tone: "bad", strong: true };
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

/** "Wk 5–13" style label for a list of weeks (gaps from byes shown as ranges). */
export function weekSpan(weeks: number[]) {
  if (!weeks.length) return "";
  const a = weeks[0], b = weeks[weeks.length - 1];
  return a === b ? `Wk ${a}` : `Wk ${a}–${b}`;
}
