import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  finishLabel, injuryGames, injuryPoints, ordinal, scheduleSwap, weekSpan, type Normalcy, pct, pts, rankOf, normalcy, record, signed, useFantasyIndex, useSeason,
  type Season, type Team,
} from "../../fantasy/data";
import { useTitle } from "../../useTitle";
import { Crumbs, Loading, Row, Stat, TeamBrick } from "./Common";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "games", label: "Games" },
  { key: "luck", label: "Luck" },
  { key: "lineups", label: "Lineups" },
  { key: "injuries", label: "Injuries" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

// ---------- charts (plain SVG, colors from CSS)

const W = 640, H = 260, L = 52, R = 14, T = 16, B = 34;
function scale(values: number[], pad = 10) {
  const lo = Math.floor((Math.min(...values) - pad) / 20) * 20;
  const hi = Math.ceil((Math.max(...values) + pad) / 20) * 20;
  return { lo, hi, y: (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo)) };
}
const ticks = (lo: number, hi: number) => {
  const step = Math.max(20, Math.ceil((hi - lo) / 4 / 20) * 20);
  const out: number[] = [];
  for (let v = lo; v <= hi; v += step) out.push(v);
  return out;
};

function ScoreChart({ team }: { team: Team }) {
  const weeks = team.weeks;
  const meds = weeks.map((w) => w.median);
  const { lo, hi, y } = scale([...weeks.map((w) => w.pf), ...meds]);
  const x = (i: number) => L + (W - L - R) * (weeks.length > 1 ? i / (weeks.length - 1) : 0.5);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ff-chart" role="img" aria-label={`${team.team} weekly score against the league median`}>
      {ticks(lo, hi).map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="ff-grid" /><text x={L - 8} y={y(v) + 6} textAnchor="end" className="ff-axis">{v}</text></g>
      ))}
      <polyline points={meds.map((v, i) => `${x(i)},${y(v)}`).join(" ")} className="ff-line--median" />
      <polyline points={weeks.map((w, i) => `${x(i)},${y(w.pf)}`).join(" ")} className="ff-line" />
      {weeks.map((w, i) => (
        <g key={w.week}>
          <circle cx={x(i)} cy={y(w.pf)} r={8} className={w.result === "W" ? "ff-dot is-win" : "ff-dot"}><title>{`Week ${w.week}: ${pts(w.pf)} (${w.result ?? "-"}), median ${pts(w.median)}`}</title></circle>
          <text x={x(i)} y={H - 6} textAnchor="middle" className="ff-axis">{w.week}</text>
        </g>
      ))}
    </svg>
  );
}

function LineupChart({ team }: { team: Team }) {
  const weeks = team.weeks;
  const lo = 0;
  const { hi } = scale([0, ...weeks.map((w) => w.optimal)], 0);
  const yy = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const bw = (W - L - R) / weeks.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ff-chart" role="img" aria-label={`${team.team} points scored and left on the bench each week`}>
      {ticks(lo, hi).map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={yy(v)} y2={yy(v)} className="ff-grid" /><text x={L - 8} y={yy(v) + 6} textAnchor="end" className="ff-axis">{v}</text></g>
      ))}
      {weeks.map((w, i) => {
        const bx = L + i * bw + bw * 0.15, ww = bw * 0.7;
        return (
          <g key={w.week}>
            <rect x={bx} y={yy(w.pf)} width={ww} height={yy(0) - yy(w.pf)} className="ff-bar" />
            <rect x={bx} y={yy(w.optimal)} width={ww} height={Math.max(0, yy(w.pf) - yy(w.optimal))} className="ff-bar--left" />
            <title>{`Week ${w.week}: ${pts(w.pf)} of ${pts(w.optimal)} possible`}</title>
            <text x={bx + ww / 2} y={H - 6} textAnchor="middle" className="ff-axis">{w.week}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- tabs

function Overview({ team, season }: { team: Team; season: Season }) {
  const ts = season.teams, n = ts.length, g = team.weeks.length;
  const medDiff = team.weeks.reduce((a, w) => a + w.pf - w.median, 0) / g;
  const scores = team.weeks.map((w) => w.pf);
  return (
    <>
      <div className="ff-grid2">
        <Stat label="Points for" value={pts(team.pf)} sub={`#${rankOf(ts, (t) => t.pf, team)} of ${n} · ${pts(team.avg)}/wk`} />
        <Stat label="Points against" value={pts(team.pa)} sub={`${ordinal(rankOf(ts, (t) => t.pa, team, true))} fewest · ${pts(team.pa / g)}/wk`} />
        <Stat label="Vs. median" value={record(team.median_w, team.median_l)} sub={`${signed(medDiff)} pts/wk vs median`} />
        <Stat label="All-play" value={record(team.allplay_w, team.allplay_l)} sub={`${pct(team.allplay_w, team.allplay_l)} · #${rankOf(ts, (t) => t.allplay_w, team)} of ${n}`} />
        <Stat label="Games missed to injury" value={String(injuryGames(team))}
          sub={`${ordinal(rankOf(ts, injuryGames, team))} most of ${n}`} />
        <Stat label="Points lost to injury" value={pts(injuryPoints(team))}
          sub={`vs his team's lineup · ${ordinal(rankOf(ts, injuryPoints, team))} most`} />
      </div>
      <section className="card ff-card">
        <div className="ff-card__head">
          <h3>Score vs league median</h3>
          <div className="ff-legend"><span><i className="ff-key" />Score</span><span><i className="ff-key ff-key--median" />Median</span></div>
        </div>
        <ScoreChart team={team} />
        <p className="ff-sub">Filled dot = win · hollow = loss</p>
      </section>
      <section className="card ff-card">
        <h3>Consistency</h3>
        <div className="ff-mini ff-mini--flat">
          <div><div className="ff-label">Avg</div><div className="ff-mini__v">{pts(team.avg)}</div></div>
          <div><div className="ff-label">Std dev</div><div className="ff-mini__v">{pts(team.sd)}</div></div>
          <div><div className="ff-label">Floor</div><div className="ff-mini__v">{pts(Math.min(...scores))}</div></div>
          <div><div className="ff-label">Ceiling</div><div className="ff-mini__v">{pts(Math.max(...scores))}</div></div>
        </div>
        <div className="ff-weeks">
          {team.weeks.map((w) => {
            const r = normalcy(w.pf, team.avg, team.sd);
            return <span key={w.week} className={`ff-wk is-${r.tone}${Math.abs(r.z) >= 1 ? " is-strong" : ""}`} title={`Week ${w.week}: ${r.label}`}><small>{w.week}</small>{Math.round(w.pf)}</span>;
          })}
        </div>
        <p className="ff-sub">Each week vs this team's own average: green above, red below.</p>
      </section>
    </>
  );
}

function Side({ name, score, avg, sd, max, n, axis }: { name: string; score: number; avg: number; sd: number; max: number; n: Normalcy; axis?: number[] }) {
  const x = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  return (
    <div className={`ff-side is-${n.tone}`}>
      <div className="ff-side__top">
        <span className="ff-side__name">{name}</span>
        <b>{n.label}</b>
      </div>
      <div className="ff-scale" role="img" aria-label={`${pts(score)} points; average ${pts(avg)}, normal range ${pts(avg - sd)} to ${pts(avg + sd)}`}>
        <span className="ff-scale__band" style={{ left: x(avg - sd), width: `calc(${x(avg + sd)} - ${x(avg - sd)})` }} />
        <span className="ff-scale__bar" style={{ width: x(score) }} />
        <span className="ff-scale__avg" style={{ left: x(avg) }} />
      </div>
      {axis && (
        <div className="ff-axisrow" aria-hidden="true">
          {axis.map((v) => <span key={v} style={{ left: x(v) }}>{v}</span>)}
        </div>
      )}
      <div className="ff-side__nums">
        <span><b>{pts(score)}</b> · avg {pts(avg)}</span>
        <span><b>{signed(score - avg)}</b> pts · <b>{signed(n.z, 1)}</b> SD</span>
      </div>
    </div>
  );
}

function Games({ team, season, base }: { team: Team; season: Season; base: string }) {
  const byId = new Map(season.teams.map((t) => [t.roster_id, t]));
  const top = Math.max(...season.teams.flatMap((t) => t.weeks.map((w) => w.pf)));
  const max = Math.ceil(top / 50) * 50;
  const axis = Array.from({ length: max / 50 + 1 }, (_, i) => i * 50);
  return (
    <>
      <div className="card ff-key-card">
        <div className="ff-scale ff-scale--key" aria-hidden="true">
          <span className="ff-scale__band" style={{ left: "35%", width: "30%" }} />
          <span className="ff-scale__bar" style={{ width: "58%" }} />
          <span className="ff-scale__avg" style={{ left: "50%" }} />
        </div>
        <p className="ff-sub">Bar = points scored. Tick = that team's average. Shaded = its normal range (within 1 SD).
          Every bar uses the same 0–{max} scale.</p>
      </div>
      {[...team.weeks].reverse().map((w) => {
        const opp = w.opp != null ? byId.get(w.opp) : undefined;
        const margin = w.pa != null ? w.pf - w.pa : 0;
        const tone = margin > 0 ? "good" : margin < 0 ? "bad" : "flat";
        return (
          <article key={w.week} className="card ff-game">
            <div className="ff-game__top">
              <span className={`ff-result is-${tone}`}>{w.result ?? "–"}</span>
              <div className="ff-game__who">
                <div className="ff-label">Week {w.week}</div>
                {opp ? <Link to={`${base}/${opp.roster_id}?tab=games`}>vs {opp.team}</Link> : <span>Bye</span>}
              </div>
              <div className="ff-game__margin">
                <div className="ff-num ff-strong">{w.pa != null ? signed(margin) : ""}</div>
                <div className="ff-sub">margin</div>
              </div>
            </div>
            <Side name={team.team} score={w.pf} avg={team.avg} sd={team.sd} max={max} n={normalcy(w.pf, team.avg, team.sd)} />
            {opp && w.pa != null && <Side name={opp.team} score={w.pa} avg={opp.avg} sd={opp.sd} max={max} n={normalcy(w.pa, opp.avg, opp.sd)} axis={axis} />}
          </article>
        );
      })}
    </>
  );
}

function Luck({ team, season, base }: { team: Team; season: Season; base: string }) {
  const ts = season.teams, n = ts.length, g = team.weeks.length;
  const span = Math.max(3, ...ts.map((t) => Math.abs(t.luck)));
  const left = (v: number) => `${50 + (v / span) * 46}%`;
  const strip = (() => {
    // every dot sits on the line; each team owns the stretch of line closest to its dot, so
    // even dots that touch are easy to hover or tap
    const xs = [...ts].map((t) => ({ t, x: 50 + (t.luck / span) * 46 })).sort((a, b) => a.x - b.x);
    return xs.map(({ t, x }, i) => {
      const lo = i ? (xs[i - 1].x + x) / 2 : Math.max(0, x - 4);
      const hi = i < xs.length - 1 ? (x + xs[i + 1].x) / 2 : Math.min(100, x + 4);
      return { t, x, lo, hi: Math.max(hi, lo + 0.5) };
    });
  })();
  const oppVsNorm = team.weeks.reduce((a, w) => {
    const o = ts.find((t) => t.roster_id === w.opp);
    return o && w.pa != null ? a + w.pa - o.avg : a;
  }, 0) / g;
  const tone = team.luck > 0.5 ? "good" : team.luck < -0.5 ? "bad" : "flat";
  const weekRank = (wk: number, score: number) => 1 + ts.filter((t) => (t.weeks.find((x) => x.week === wk)?.pf ?? -1) > score).length;
  const luckyW = team.weeks.filter((w) => w.result === "W" && w.pf < w.median).length;
  const unluckyL = team.weeks.filter((w) => w.result === "L" && w.pf > w.median).length;
  const topLosses = team.weeks.filter((w) => w.result === "L" && weekRank(w.week, w.pf) <= 3).length;
  const bottomWins = team.weeks.filter((w) => w.result === "W" && weekRank(w.week, w.pf) > n - 3).length;
  const facedTop = team.weeks.filter((w) => w.pa != null && weekRank(w.week, w.pa) === 1).length;
  const leagueAvg = ts.reduce((a, t) => a + t.avg, 0) / n;
  const swaps = scheduleSwap(team, ts);
  const swapAvg = swaps.reduce((a, x) => a + x.w, 0) / swaps.length;
  const best = swaps.reduce((a, x) => (x.w > a.w ? x : a), swaps[0]);
  const worst = swaps.reduce((a, x) => (x.w < a.w ? x : a), swaps[0]);
  return (
    <>
      <section className="card ff-card">
        <div className="ff-card__head">
          <div>
            <div className={`ff-big is-${tone}`}>{signed(team.luck)}</div>
            <div className="ff-sub">wins vs all-play expectation</div>
          </div>
          <span className="chip">{ordinal(rankOf(ts, (t) => t.luck, team))} luckiest of {n}</span>
        </div>
        <div className="ff-strip">
          <span className="ff-strip__track" /><span className="ff-strip__zero" />
          {strip.map(({ t, x, lo, hi }) => {
            if (t === team) return null;
            const pos = t.luck / span;
            const side = pos < -0.5 ? " is-left" : pos > 0.5 ? " is-right" : "";
            return (
              <Link key={t.roster_id} className={`ff-strip__hit${side}`} style={{ left: `${lo}%`, width: `${hi - lo}%` }}
                to={`${base}/${t.roster_id}?tab=luck`} aria-label={`${t.team}: ${signed(t.luck)} luck. Open their luck stats`}>
                <span className="ff-strip__dot" style={{ left: `${((x - lo) / (hi - lo)) * 100}%` }}>
                  <span className="ff-strip__tip" aria-hidden="true">{t.team} <b>{signed(t.luck)}</b></span>
                </span>
              </Link>
            );
          })}
          <span className="ff-strip__me" style={{ left: left(team.luck) }} aria-hidden="true" />
          <span className="ff-strip__lab" aria-hidden="true">unlucky</span><span className="ff-strip__lab ff-strip__lab--r" aria-hidden="true">lucky</span>
        </div>
      </section>
      <section className="card ff-card">
        <h3>Record, four ways</h3>
        <Row label="Actual" value={record(team.wins, team.losses, team.ties)} />
        <Row label="Vs. league median" sub="a win for beating that week's median score" value={record(team.median_w, team.median_l)} />
        <Row label="All-play" sub={`vs every team every week · ${team.expected_w.toFixed(1)} expected wins`} value={record(team.allplay_w, team.allplay_l)} />
        <Row label="Pythagorean" sub="expected wins from points for and against" value={`${team.pythag_w.toFixed(1)} W`} />
      </section>
      <section className="card ff-card">
        <h3>Could have gone the other way</h3>
        <Row label="Wins while below the median" sub="won with a bottom-half score" value={luckyW} />
        <Row label="Losses while above the median" sub="lost with a top-half score" value={unluckyL} />
        <Row label="Losses with a top-3 score" value={topLosses} />
        <Row label="Wins with a bottom-3 score" value={bottomWins} />
        <Row label="Close games" sub={`decided by under ${season.close_margin ?? 10} points`} value={record(team.close_w, team.close_l)} />
      </section>
      <section className="card ff-card">
        <h3>Schedule</h3>
        <Row label="Opponents' avg score" sub={`${ordinal(rankOf(ts, (t) => t.pa, team, true))} lowest in the league · league avg ${pts(leagueAvg)}`} value={pts(team.pa / g)} />
        <Row label="Opponents vs their own avg" sub="per game, when they played this team" value={signed(oppVsNorm)} />
        <Row label="Faced the week's top scorer" value={`${facedTop}×`} />
      </section>
      <section className="card ff-card">
        <h3>With other teams' schedules</h3>
        <Row label="Average record" sub={`same scores, each of the other ${n - 1} schedules`} value={record(Math.round(swapAvg * 10) / 10, Math.round((g - swapAvg) * 10) / 10)} />
        <Row label="Best" sub={best.team.team} value={record(best.w, best.l)} />
        <Row label="Worst" sub={worst.team.team} value={record(worst.w, worst.l)} />
        <Row label="Schedules with a better record than yours" value={`${swaps.filter((x) => x.w > team.wins).length} of ${n - 1}`} />
      </section>
    </>
  );
}

function Lineups({ team, season }: { team: Team; season: Season }) {
  const ts = season.teams, n = ts.length;
  const eff = (t: Team) => (t.optimal ? t.pf / t.optimal : 1);
  const miss = team.weeks.reduce((a, w) => (w.optimal - w.pf > a.optimal - a.pf ? w : a), team.weeks[0]);
  return (
    <>
      <section className="card ff-card">
        <div className="ff-card__head">
          <div>
            <div className="ff-big is-good">{(eff(team) * 100).toFixed(1)}%</div>
            <div className="ff-sub">of the optimal lineup</div>
          </div>
          <span className="chip">{ordinal(rankOf(ts, eff, team))} of {n}</span>
        </div>
        <div className="ff-effbar"><i style={{ width: `${eff(team) * 100}%` }} /></div>
        <div className="ff-effbar__lab ff-sub"><span>{pts(team.pf)} scored</span><span>{pts(team.optimal)} possible</span></div>
      </section>
      <section className="card ff-card">
        <div className="ff-card__head">
          <h3>Scored vs optimal</h3>
          <div className="ff-legend"><span><i className="ff-key ff-key--bar" />Scored</span><span><i className="ff-key ff-key--left" />Left on bench</span></div>
        </div>
        <LineupChart team={team} />
      </section>
      <section className="card ff-card">
        <Row label="Points left on bench" sub="optimal minus actual" value={pts(team.optimal - team.pf)} />
        <Row label="Total bench points" sub={`#${rankOf(ts, (t) => t.bench, team)} of ${n}`} value={pts(team.bench)} />
        <Row label="Biggest miss" sub={`week ${miss.week}`} value={pts(miss.optimal - miss.pf)} />
        <Row label="Near-perfect weeks" sub="within 5 points of optimal" value={team.weeks.filter((w) => w.optimal - w.pf < 5).length} />
        <Row label="Losses the optimal lineup wins" value={team.flippable} />
      </section>
      <p className="muted ff-foot">Optimal lineup is the best legal lineup from the players on the roster that week.</p>
    </>
  );
}

function Injuries({ team, season }: { team: Team; season: Season }) {
  const list = team.injuries ?? [];
  const repl = Object.entries(season.replacement ?? {}).filter(([p]) => ["QB", "RB", "WR", "TE"].includes(p))
    .sort(([a], [b]) => ["QB", "RB", "WR", "TE"].indexOf(a) - ["QB", "RB", "WR", "TE"].indexOf(b));
  return (
    <>
      <section className="card ff-card">
        <div className="ff-card__head">
          <h3>Injuries</h3>
          <span className="chip">{injuryGames(team)} games · {pts(injuryPoints(team))} pts lost</span>
        </div>
        {list.length === 0 && <p className="muted">No injuries this season.</p>}
        {list.map((i) => {
          const moves = [
            i.joined_how && `Traded for in week ${i.joined_week}`,
            i.left_how && `${i.left_how === "traded" ? "Traded away" : "Dropped"} in week ${i.left_week}${
              i.weeks.includes(i.left_week!) || i.weeks.includes(i.left_week! - 1) ? " while out"
                : i.weeks.includes(i.left_week! + 1) ? ", right after he got hurt" : ""}`,
          ].filter(Boolean).join(" · ");
          return (
            <Row key={i.player + i.weeks[0]}
              label={<>{i.player} <span className="ff-sub">{i.pos}</span></>}
              sub={<>
                <b className="ff-gm">{i.missed} {i.missed === 1 ? "game" : "games"} missed · {pts(i.points)} pts</b> · {i.injury} · {weekSpan(i.weeks)}
                {moves && <><br /><span className="ff-left">{moves}</span></>}
              </>}
              value={i.ppg != null ? <>{i.ppg.toFixed(1)} ppg{i.ppg_from && <span className="ff-sub ff-ppg-note">{i.ppg_from}</span>}</> : "–"} />
          );
        })}
      </section>
      <p className="muted ff-foot">QB, RB, WR and TE who sat a game with an injury (IR, PUP, Out, Doubtful, or right after leaving a game early). A team is charged for games he missed while on its roster (Sleeper's IR slot included). If it dropped him while hurt, it keeps being charged until another team picks him up. Trades are noted, and games after a trade count for the new team. ppg is his season average in games he played, league scoring, leaving out games he left early hurt; if he played fewer than 5 games this season, it's his last 5 games (reaching back to last season). Points lost: for each missed week, the team's best lineup (everyone ranked by ppg, from players who played that week) with him minus without him, so a backup behind a healthy starter costs nothing. His fill-in is never counted as worse than a replacement-level player at his position; the list is sorted by points lost. Replacement level is the average ppg of the players around the league's starter cutoff at that position (flex spots go to the best RB, WR and TE left){repl.length > 0 && <>: {repl.map(([p, v]) => `${p} ${v.toFixed(1)}`).join(", ")}</>}. Injuries worth 0 points (no better than a fill-in) aren't listed or counted. Byes and suspensions are left out.</p>
    </>
  );
}

export default function TeamPage() {
  const { slug = "", season: year = "", roster = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.key === params.get("tab"))?.key ?? "overview") as TabKey;
  const index = useFantasyIndex();
  const league = index.data?.leagues.find((l) => l.slug === slug);
  const ref = league?.seasons.find((s) => s.season === year);
  const { data: season, error } = useSeason(ref?.league_id ?? null);
  const team = season?.teams.find((t) => String(t.roster_id) === roster);
  useTitle(team ? `${team.team} · ${year}` : "Fantasy league stats");

  const base = `/extras/fantasy/leagues/${slug}/${year}`;
  if ((index.data && !ref) || (season && !team)) return <Navigate to={index.data && !ref ? "/extras/fantasy/leagues" : base} replace />;

  return (
    <main className="wrap page ff">
      <header className="page-head">
        <Crumbs items={[{ to: "/extras/fantasy/leagues", label: "Leagues" }, { to: base, label: `${league?.name ?? ""} ${year}` }, { label: team?.team ?? "" }]} />
        {team && (
          <div className="ff-teamhead">
            <TeamBrick id={team.roster_id} name={team.team} size="lg" />
            <div className="ff-teamhead__name">
              <h1>{team.team}</h1>
              <p className="muted">{team.manager} · {year}</p>
            </div>
            <div className="ff-teamhead__rec">
              <div className="ff-teamhead__w">{record(team.wins, team.losses, team.ties)}</div>
              <div className={`ff-label${team.finish === 1 ? " ff-champ" : ""}`}>{finishLabel(team)}</div>
            </div>
          </div>
        )}
      </header>
      {!season || !team ? <Loading error={index.error || error} /> : (
        <>
          <div className="ff-tabs" role="tablist" aria-label="Team stats">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? "is-active" : ""}
                onClick={() => setParams(t.key === "overview" ? {} : { tab: t.key }, { replace: true })}>{t.label}</button>
            ))}
          </div>
          <div className="ff-panel" role="tabpanel">
            {tab === "overview" && <Overview team={team} season={season} />}
            {tab === "games" && <Games team={team} season={season} base={base} />}
            {tab === "luck" && <Luck team={team} season={season} base={base} />}
            {tab === "lineups" && <Lineups team={team} season={season} />}
            {tab === "injuries" && <Injuries team={team} season={season} />}
          </div>
        </>
      )}
    </main>
  );
}
