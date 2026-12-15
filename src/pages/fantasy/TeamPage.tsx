import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  finishLabel, ordinal, weekSpan, pct, pts, rankOf, rateWeek, record, signed, useFantasyIndex, useSeason,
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
            const r = rateWeek(w.pf, team.avg, team.sd);
            return <span key={w.week} className={`ff-wk is-${r.tone}${r.strong ? " is-strong" : ""}`} title={`Week ${w.week}: ${r.label}`}><small>{w.week}</small>{Math.round(w.pf)}</span>;
          })}
        </div>
        <p className="ff-sub">Each week vs this team's own average: green above, red below.</p>
      </section>
    </>
  );
}

function Games({ team, season, base }: { team: Team; season: Season; base: string }) {
  const byId = new Map(season.teams.map((t) => [t.roster_id, t]));
  const max = Math.max(...season.teams.flatMap((t) => t.weeks.map((w) => w.pf)));
  return (
    <>
      <p className="ff-label">Newest first · tap an opponent to open their team</p>
      {[...team.weeks].reverse().map((w) => {
        const opp = w.opp != null ? byId.get(w.opp) : undefined;
        const mine = rateWeek(w.pf, team.avg, team.sd);
        const theirs = opp && w.pa != null ? rateWeek(w.pa, opp.avg, opp.sd) : null;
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
                <div className={`ff-num ff-strong is-${tone}`}>{w.pa != null ? signed(margin) : ""}</div>
                <div className="ff-sub">margin</div>
              </div>
            </div>
            <div className="ff-bars">
              <div className="ff-barrow"><span className="ff-sub">{team.team}</span><span className="ff-track"><i style={{ width: `${(w.pf / max) * 100}%` }} /></span><span className={`ff-num${margin >= 0 ? " ff-strong" : ""}`}>{pts(w.pf)}</span></div>
              {w.pa != null && <div className="ff-barrow"><span className="ff-sub">{opp?.team}</span><span className="ff-track ff-track--opp"><i style={{ width: `${(w.pa / max) * 100}%` }} /></span><span className={`ff-num${margin < 0 ? " ff-strong" : ""}`}>{pts(w.pa)}</span></div>}
            </div>
            <div className="ff-chips">
              <div className={`ff-chip is-${mine.tone}${mine.strong ? " is-strong" : ""}`}>
                <div className="ff-label">Own avg {pts(team.avg)}</div>
                <b>{mine.label}</b> <span className="ff-num">{signed(w.pf - team.avg)}</span>
              </div>
              {theirs && opp && (
                <div className={`ff-chip is-${theirs.tone}${theirs.strong ? " is-strong" : ""}`}>
                  <div className="ff-label">Opp avg {pts(opp.avg)}</div>
                  <b>{theirs.label}</b> <span className="ff-num">{signed(w.pa! - opp.avg)}</span>
                </div>
              )}
            </div>
          </article>
        );
      })}
      <p className="muted ff-foot">Ratings compare a score with that team's own season average: Great is a standard deviation or more above it, Bad is a standard deviation or more below.</p>
    </>
  );
}

function Luck({ team, season }: { team: Team; season: Season }) {
  const ts = season.teams, n = ts.length, g = team.weeks.length;
  const span = Math.max(3, ...ts.map((t) => Math.abs(t.luck)));
  const left = (v: number) => `${50 + (v / span) * 46}%`;
  const oppVsNorm = team.weeks.reduce((a, w) => {
    const o = ts.find((t) => t.roster_id === w.opp);
    return o && w.pa != null ? a + w.pa - o.avg : a;
  }, 0) / g;
  const tone = team.luck > 0.5 ? "good" : team.luck < -0.5 ? "bad" : "flat";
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
        <div className="ff-strip" aria-hidden="true">
          <span className="ff-strip__track" /><span className="ff-strip__zero" />
          {ts.filter((t) => t !== team).map((t) => <span key={t.roster_id} className="ff-strip__dot" style={{ left: left(t.luck) }} />)}
          <span className="ff-strip__me" style={{ left: left(team.luck) }} />
          <span className="ff-strip__lab">unlucky</span><span className="ff-strip__lab ff-strip__lab--r">lucky</span>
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
        <h3>Schedule</h3>
        <Row label="Opponents' avg score" sub={`${ordinal(rankOf(ts, (t) => t.pa, team, true))} lowest in the league`} value={pts(team.pa / g)} />
        <Row label="Opponents vs their own avg" sub="per game, when they played this team" value={signed(oppVsNorm)} />
        <Row label="Close games" sub="decided by under 10" value={record(team.close_w, team.close_l)} />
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
  const ts = season.teams, n = ts.length;
  const list = team.injuries ?? [];
  const lost = team.injury_points ?? 0;
  const counted = list.filter((i) => i.tier !== "minor");
  const minor = list.filter((i) => i.tier === "minor");
  return (
    <>
      <section className="card ff-card">
        <div className="ff-card__head">
          <div>
            <div className={`ff-big${lost >= 60 ? " is-bad" : ""}`}>{pts(lost)}</div>
            <div className="ff-sub">points lost to injuries</div>
          </div>
          <span className="chip">{ordinal(rankOf(ts, (t) => t.injury_points ?? 0, team))} most of {n}</span>
        </div>
        <div className="ff-mini ff-mini--flat ff-mini--two">
          <div><div className="ff-label">Major</div><div className="ff-mini__v">{list.filter((i) => i.tier === "major").length}</div></div>
          <div><div className="ff-label">Significant</div><div className="ff-mini__v">{list.filter((i) => i.tier === "significant").length}</div></div>
          <div><div className="ff-label">Games missed</div><div className="ff-mini__v">{list.reduce((a, i) => a + i.missed, 0)}</div></div>
          <div><div className="ff-label">Losses flipped</div><div className="ff-mini__v">{team.injury_flips ?? 0}</div></div>
        </div>
      </section>
      {counted.length === 0 && <p className="muted">No major or significant injuries this season.</p>}
      {counted.map((i) => (
        <article key={i.player + i.weeks[0]} className="card ff-inj">
          <div className="ff-inj__top">
            <span className={`ff-tier is-${i.tier}`}>{i.tier}</span>
            <div className="ff-inj__who">
              <div className="ff-inj__name">{i.player} <span className="ff-sub">{i.pos}</span></div>
              <div className="ff-sub">{i.injury} · {weekSpan(i.weeks)} · {i.missed} game{i.missed === 1 ? "" : "s"}</div>
            </div>
            <div className="ff-game__margin">
              <div className="ff-num ff-strong">{pts(i.points_lost)}</div>
              <div className="ff-sub">pts lost</div>
            </div>
          </div>
          <div className="ff-inj__facts ff-sub">
            <span>{pts(i.expected)} expected/wk</span>
            <span>{pts(i.replacement)} replacement</span>
            <span>started {Math.round(i.start_rate * 100)}%</span>
            {i.flipped > 0 && <b className="is-bad">{i.flipped} loss{i.flipped === 1 ? "" : "es"} flipped</b>}
          </div>
        </article>
      ))}
      {minor.length > 0 && (
        <section className="card ff-card">
          <h3>Minor</h3>
          {minor.map((i) => <Row key={i.player + i.weeks[0]} label={`${i.player} · ${i.pos}`} sub={`${i.injury} · ${weekSpan(i.weeks)} · ${i.missed} game${i.missed === 1 ? "" : "s"}`} value={pts(i.points_lost)} />)}
        </section>
      )}
      <p className="muted ff-foot">
        A week counts when the player's NFL team played and he sat with an injury (IR, PUP, Out, Doubtful, or right after leaving a game early).
        Each missed week costs his expected points minus a fringe starter at his position, times how often he was started.
        The team that had him when he got hurt carries the whole absence. Major: 40+ points or 2+ flipped losses. Significant: 15+ points or a flipped loss.
        A loss is flipped when the team lost by less than that week's cost.
      </p>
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
              <p className="muted">{team.manager} · {year}{team.is_me && " · Tejas's team"}</p>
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
            {tab === "luck" && <Luck team={team} season={season} />}
            {tab === "lineups" && <Lineups team={team} season={season} />}
            {tab === "injuries" && <Injuries team={team} season={season} />}
          </div>
        </>
      )}
    </main>
  );
}
