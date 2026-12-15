import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  injuryGames, injuryPoints, longestStreak, pct, pts, record, seasonStatus, signed, useFantasyIndex, useSeason, type Season, type Team,
} from "../../fantasy/data";
import { useTitle } from "../../useTitle";
import { Crumbs, Loading, Row, TeamBrick } from "./Common";

type SortKey = "rank" | "pf" | "allplay";
const SORTS: { key: SortKey; label: string; col: string }[] = [
  { key: "rank", label: "Standings", col: "PF" },
  { key: "pf", label: "Points for", col: "PF" },
  { key: "allplay", label: "All-play", col: "All-play" },
];
const sorters: Record<SortKey, (a: Team, b: Team) => number> = {
  rank: (a, b) => a.rank - b.rank,
  pf: (a, b) => b.pf - a.pf,
  allplay: (a, b) => b.allplay_w / (b.allplay_w + b.allplay_l) - a.allplay_w / (a.allplay_w + a.allplay_l),
};

export default function SeasonPage() {
  const { slug = "", season: year } = useParams();
  const index = useFantasyIndex();
  const league = index.data?.leagues.find((l) => l.slug === slug);
  const ref = league?.seasons.find((s) => s.season === year);
  const { data: season, error } = useSeason(ref?.league_id ?? null);
  const [sort, setSort] = useState<SortKey>("rank");
  useTitle(league ? `${league.name} ${year ?? ""}` : "Fantasy league stats");

  const records = useMemo(() => {
    if (!season) return [];
    const byId = new Map(season.teams.map((t) => [t.roster_id, t]));
    const games = season.teams.flatMap((t) => t.weeks.map((w) => ({ t, w })));
    if (!games.length) return [];
    const hi = games.reduce((a, b) => (b.w.pf > a.w.pf ? b : a));
    const lo = games.reduce((a, b) => (b.w.pf < a.w.pf ? b : a));
    const wins = games.filter((g) => g.w.result === "W" && g.w.pa != null);
    const blow = wins.reduce((a, b) => (b.w.pf - b.w.pa! > a.w.pf - a.w.pa! ? b : a), wins[0]);
    const close = wins.reduce((a, b) => (b.w.pf - b.w.pa! < a.w.pf - a.w.pa! ? b : a), wins[0]);
    const opp = (id: number | null) => (id == null ? "" : byId.get(id)?.team ?? "");
    return [
      { label: "Highest score", value: pts(hi.w.pf), sub: `${hi.t.team} · week ${hi.w.week}` },
      { label: "Lowest score", value: pts(lo.w.pf), sub: `${lo.t.team} · week ${lo.w.week}` },
      blow && { label: "Biggest blowout", value: signed(blow.w.pf - blow.w.pa!), sub: `${blow.t.team} over ${opp(blow.w.opp)} · week ${blow.w.week}` },
      close && { label: "Closest game", value: signed(close.w.pf - close.w.pa!, 2), sub: `${close.t.team} over ${opp(close.w.opp)} · week ${close.w.week}` },
    ].filter(Boolean) as { label: string; value: string; sub: string }[];
  }, [season]);

  const leaders = useMemo(() => (season ? leaderRows(season) : []), [season]);

  if (index.data && !league) return <Navigate to="/extras/fantasy/leagues" replace />;
  if (league && !year && league.seasons[0]) return <Navigate to={`/extras/fantasy/leagues/${slug}/${league.seasons[0].season}`} replace />;
  if (league && year && !ref) return <Navigate to={`/extras/fantasy/leagues/${slug}`} replace />;

  const champion = season?.teams.find((t) => t.finish === 1) ?? null;
  const all = season?.teams.flatMap((t) => t.weeks.map((w) => w.pf)) ?? [];
  const sorted = season ? [...season.teams].sort(sorters[sort]) : [];
  const col = SORTS.find((s) => s.key === sort)!.col;

  return (
    <main className="wrap page ff">
      <header className="page-head">
        <Crumbs items={[{ to: "/extras/fantasy", label: "Fantasy Football" }, { to: "/extras/fantasy/leagues", label: "Leagues" }, { label: league?.name ?? "" }]} />
        <div className="ff-head">
          <div>
            <h1>{year} season</h1>
            <p className="muted ff-status">{league?.name}{season && <> · {seasonStatus(season, champion)}</>}</p>
          </div>
          {league && league.seasons.length > 1 && (
            <nav className="ff-seg" aria-label="Season">
              {[...league.seasons].reverse().map((s) => (
                <Link key={s.season} to={`/extras/fantasy/leagues/${slug}/${s.season}`} className={s.season === year ? "is-active" : ""} aria-current={s.season === year ? "page" : undefined}>
                  {s.season}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {!season ? <Loading error={index.error || error} /> : (
        <>
          <div className="ff-mini">
            <div><div className="ff-label">Avg score</div><div className="ff-mini__v">{pts(all.reduce((a, b) => a + b, 0) / all.length)}</div></div>
            <div><div className="ff-label">Median</div><div className="ff-mini__v">{pts([...all].sort((a, b) => a - b)[Math.floor(all.length / 2)])}</div></div>
            <div><div className="ff-label">Weeks</div><div className="ff-mini__v">{season.weeks_played}</div></div>
            <div><div className="ff-label">Teams</div><div className="ff-mini__v">{season.teams_count}</div></div>
          </div>

          <section className="card ff-card" aria-labelledby="ff-teams">
            <div className="ff-card__head">
              <h2 id="ff-teams">Teams</h2>
              <div className="ff-pills" role="group" aria-label="Sort teams">
                {SORTS.map((s) => (
                  <button key={s.key} type="button" className={`ff-pill${sort === s.key ? " is-active" : ""}`} aria-pressed={sort === s.key} onClick={() => setSort(s.key)}>{s.label}</button>
                ))}
              </div>
            </div>
            <div className="ff-table" role="table" aria-label="Teams">
              <div className="ff-tr ff-tr--head" role="row">
                <span role="columnheader">#</span><span role="columnheader">Team</span>
                <span role="columnheader" className="ff-num">W–L</span><span role="columnheader" className="ff-num">{col}</span>
              </div>
              {sorted.map((t, i) => {
                const value = sort === "allplay" ? pct(t.allplay_w, t.allplay_l) : pts(t.pf);
                return (
                  <Link key={t.roster_id} role="row" className="ff-tr" to={`/extras/fantasy/leagues/${slug}/${year}/${t.roster_id}`}>
                    <span role="cell" className="ff-pos">{i + 1}</span>
                    <span role="cell" className="ff-team">
                      <TeamBrick id={t.roster_id} name={t.team} />
                      <span className="ff-team__text">
                        <span className="ff-team__name">{t.team}</span>
                        <span className="ff-sub">{t.manager}{t.finish === 1 && <b className="ff-champ"> · Champion</b>}</span>
                      </span>
                    </span>
                    <span role="cell" className="ff-num ff-strong">{record(t.wins, t.losses, t.ties)}</span>
                    <span role="cell" className="ff-num">{value}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="card ff-card" aria-labelledby="ff-week">
            <h2 id="ff-week">Week by week</h2>
            <WeekChart season={season} />
          </section>

          <Boards season={season} base={`/extras/fantasy/leagues/${slug}/${year}`} />

          <section className="card ff-card" aria-labelledby="ff-leaders">
            <h2 id="ff-leaders">Leaders</h2>
            {leaders.map((r) => <Row key={r.label} label={r.label} sub={r.sub} value={r.value} />)}
          </section>

          <section className="card ff-card" aria-labelledby="ff-records">
            <h2 id="ff-records">Season records</h2>
            {records.map((r) => <Row key={r.label} label={r.label} sub={r.sub} value={r.value} />)}
          </section>
          <p className="muted ff-foot">Regular season only. All-play is the record from playing every team every week.</p>
        </>
      )}
    </main>
  );
}

function leaderRows(season: Season) {
  const ts = season.teams;
  const best = (f: (t: Team) => number, low = false) => ts.reduce((a, b) => ((low ? f(b) < f(a) : f(b) > f(a)) ? b : a));
  const g = (t: Team) => Math.max(1, t.weeks.length);
  const highs = new Map<number, number>();
  const weeks = [...new Set(ts.flatMap((t) => t.weeks.map((w) => w.week)))];
  for (const wk of weeks) {
    const top = ts.reduce<{ t: Team; pf: number } | null>((a, t) => {
      const w = t.weeks.find((x) => x.week === wk);
      return w && (!a || w.pf > a.pf) ? { t, pf: w.pf } : a;
    }, null);
    if (top) highs.set(top.t.roster_id, (highs.get(top.t.roster_id) ?? 0) + 1);
  }
  const ap = (t: Team) => t.allplay_w / Math.max(1, t.allplay_w + t.allplay_l);
  const ceil = (t: Team) => Math.max(...t.weeks.map((w) => w.pf));
  const floor = (t: Team) => Math.min(...t.weeks.map((w) => w.pf));
  const eff = (t: Team) => (t.optimal ? t.pf / t.optimal : 0);
  const mostHighs = best((t) => highs.get(t.roster_id) ?? 0);
  const winS = best((t) => longestStreak(t, "W"));
  const lossS = best((t) => longestStreak(t, "L"));
  const r = (label: string, t: Team, value: string) => ({ label, sub: t.team, value });
  const costly = season.teams.flatMap((t) => (t.injuries ?? []).map((i) => ({ t, i })))
    .reduce<{ t: Team; i: NonNullable<Team["injuries"]>[number] } | null>((a, x) => (!a || x.i.points > a.i.points ? x : a), null);
  return [
    r("Most points per week", best((t) => t.pf / g(t)), pts(best((t) => t.pf / g(t)).pf / g(best((t) => t.pf / g(t))))),
    r("Fewest points against per week", best((t) => t.pa / g(t), true), pts(best((t) => t.pa / g(t), true).pa / g(best((t) => t.pa / g(t), true)))),
    r("Best all-play", best(ap), pct(best(ap).allplay_w, best(ap).allplay_l)),
    r("Most weekly high scores", mostHighs, `${highs.get(mostHighs.roster_id) ?? 0}×`),
    r("Highest ceiling", best(ceil), pts(ceil(best(ceil)))),
    r("Highest floor", best(floor), pts(floor(best(floor)))),
    r("Most consistent", best((t) => t.sd, true), `±${pts(best((t) => t.sd, true).sd)}`),
    r("Best lineup setter", best(eff), `${Math.round(eff(best(eff)) * 100)}%`),
    r("Most points left on bench", best((t) => t.optimal - t.pf), pts(best((t) => t.optimal - t.pf).optimal - best((t) => t.optimal - t.pf).pf)),
    r("Longest win streak", winS, `${longestStreak(winS, "W")} W`),
    r("Longest losing streak", lossS, `${longestStreak(lossS, "L")} L`),
    r("Hit hardest by injuries", best(injuryPoints), `${pts(injuryPoints(best(injuryPoints)))} pts`),
    r("Least hurt by injuries", best(injuryPoints, true), `${pts(injuryPoints(best(injuryPoints, true)))} pts`),
    ...(costly ? [{ label: "Costliest injury", sub: `${costly.i.player} · ${costly.t.team}`, value: `${pts(costly.i.points)} pts` }] : []),
  ].map((x) => (x.label === "Most consistent" ? { ...x, sub: `${x.sub} · smallest spread week to week` } : x.label === "Best lineup setter" ? { ...x, sub: `${x.sub} · share of best possible lineup` }
    : x.label.endsWith("by injuries") ? { ...x, sub: `${x.sub} · points lost vs their own lineup` } : x));
}

function WeekChart({ season }: { season: Season }) {
  const W = 640, H = 260, L = 52, R = 12, T = 14, B = 34;
  const weeks = [...new Set(season.teams.flatMap((t) => t.weeks.map((w) => w.week)))].sort((a, b) => a - b);
  if (!weeks.length) return null;
  const rows = weeks.map((wk) => {
    const s = season.teams.map((t) => t.weeks.find((w) => w.week === wk)?.pf).filter((v): v is number => v != null).sort((a, b) => a - b);
    const m = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    return { wk, lo: s[0], hi: s[s.length - 1], med: m };
  });
  const max = Math.ceil(Math.max(...rows.map((r) => r.hi)) / 25) * 25;
  const min = Math.max(0, Math.floor(Math.min(...rows.map((r) => r.lo)) / 25) * 25);
  const x = (i: number) => L + (weeks.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (weeks.length - 1));
  const y = (v: number) => T + ((max - v) * (H - T - B)) / (max - min || 1);
  const line = (f: (r: (typeof rows)[number]) => number) => rows.map((r, i) => `${i ? "L" : "M"}${x(i)},${y(f(r))}`).join("");
  const area = line((r) => r.hi) + rows.map((_, i) => rows.length - 1 - i).map((i) => `L${x(i)},${y(rows[i].lo)}`).join("") + "Z";
  const ticks = Array.from({ length: Math.floor((max - min) / 25) + 1 }, (_, i) => min + i * 25).filter((v, i, a) => a.length <= 6 || i % 2 === 0);
  return (
    <>
      <svg className="ff-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Each week's high, median and low score">
        {ticks.map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="ff-grid" /><text x={L - 6} y={y(v) + 6} textAnchor="end" className="ff-axis">{v}</text></g>
        ))}
        <path d={area} className="ff-chart__range" />
        <path d={line((r) => r.hi)} className="ff-chart__hi" />
        <path d={line((r) => r.lo)} className="ff-chart__lo" />
        <path d={line((r) => r.med)} className="ff-chart__med" />
        {rows.map((r, i) => (weeks.length <= 10 || i % 2 === 0) && <text key={r.wk} x={x(i)} y={H - 8} textAnchor="middle" className="ff-axis">{r.wk}</text>)}
      </svg>
      <div className="ff-legend"><span><i className="ff-key ff-key--hi" />High</span><span><i className="ff-key ff-key--median" />Median</span><span><i className="ff-key ff-key--lo" />Low</span></div>
    </>
  );
}

type BoardKey = "luck" | "lineups" | "injuries";
const BOARDS: { key: BoardKey; label: string; note: string }[] = [
  { key: "luck", label: "Luck", note: "Luck is wins minus all-play expected wins (bar right of center = lucky). Close games are decided by under {close} points." },
  { key: "lineups", label: "Lineups", note: "Share of the best possible lineup's points each team actually scored." },
  { key: "injuries", label: "Injuries", note: "Points lost adds up, for each injured player, how much worse the team's best lineup was each week he missed (see a team's Injuries tab)." },
];

function Boards({ season, base }: { season: Season; base: string }) {
  const [key, setKey] = useState<BoardKey>("luck");
  const board = BOARDS.find((b) => b.key === key)!;
  const eff = (t: Team) => (t.optimal ? t.pf / t.optimal : 0);
  const metric = (t: Team) => (key === "luck" ? t.luck : key === "lineups" ? eff(t) : injuryPoints(t));
  const rows = [...season.teams].sort((a, b) => metric(b) - metric(a));
  const vals = rows.map(metric);
  const span = key === "luck" ? Math.max(...vals.map(Math.abs), 0.1) : 0;
  const lo = key === "lineups" ? Math.min(...vals) - 0.02 : 0;
  const hi = Math.max(...vals, lo + 0.01);
  const shown = (t: Team) => (key === "luck" ? signed(t.luck) : key === "lineups" ? `${Math.round(eff(t) * 100)}%` : pts(injuryPoints(t)));
  const extra = (t: Team) => (key === "luck" ? `${record(t.close_w, t.close_l)} in close games`
    : key === "lineups" ? `${pts(t.optimal - t.pf)} left on bench` : `${injuryGames(t)} games missed`);
  const bar = (t: Team) => {
    const v = metric(t);
    if (key === "luck") {
      const w = (Math.abs(v) / span) * 50;
      return { left: `${v >= 0 ? 50 : 50 - w}%`, width: `${w}%` };
    }
    return { left: "0%", width: `${Math.max(2, ((v - lo) / (hi - lo)) * 100)}%` };
  };
  return (
    <section className="card ff-card ff-lb" aria-labelledby="ff-boards">
      <div className="ff-card__head">
        <h2 id="ff-boards">Leaderboards</h2>
      </div>
      <div className="ff-seg" role="tablist" aria-label="Leaderboard">
        {BOARDS.map((b) => (
          <button key={b.key} type="button" role="tab" aria-selected={key === b.key}
            className={`ff-seg__btn${key === b.key ? " is-active" : ""}`} onClick={() => setKey(b.key)}>{b.label}</button>
        ))}
      </div>
      <ol className="ff-lb__list" aria-label={`${board.label} leaderboard`}>
        {rows.map((t, i) => {
          const v = metric(t);
          const tone = key === "luck" ? (v >= 0 ? "is-good" : "is-bad") : key === "injuries" ? "is-bad" : "is-good";
          return (
            <li key={t.roster_id}>
              <Link className="ff-lb__row" to={`${base}/${t.roster_id}?tab=${key}`}>
                <span className="ff-lb__rank">{i + 1}</span>
                <span className="ff-lb__main">
                  <span className="ff-lb__top">
                    <span className="ff-lb__name">{t.team}</span>
                    <span className="ff-lb__val">{shown(t)}</span>
                  </span>
                  <span className={`ff-lb__track${key === "luck" ? " is-split" : ""}`}><i className={tone} style={bar(t)} /></span>
                  <span className="ff-sub">{extra(t)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="muted ff-sub ff-board-note">{board.note.replace("{close}", String(season.close_margin ?? 10))}</p>
    </section>
  );
}
