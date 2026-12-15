import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  pct, pts, record, seasonStatus, signed, useFantasyIndex, useSeason, type Team,
} from "../../fantasy/data";
import { useTitle } from "../../useTitle";
import { Crumbs, Loading, Row, TeamBrick } from "./Common";

type SortKey = "rank" | "pf" | "allplay" | "luck" | "injuries";
const SORTS: { key: SortKey; label: string; col: string }[] = [
  { key: "rank", label: "Standings", col: "PF" },
  { key: "pf", label: "Points for", col: "PF" },
  { key: "allplay", label: "All-play", col: "All-play" },
  { key: "luck", label: "Luck", col: "Luck" },
  { key: "injuries", label: "Injuries", col: "Inj. pts" },
];
const sorters: Record<SortKey, (a: Team, b: Team) => number> = {
  rank: (a, b) => a.rank - b.rank,
  pf: (a, b) => b.pf - a.pf,
  allplay: (a, b) => b.allplay_w / (b.allplay_w + b.allplay_l) - a.allplay_w / (a.allplay_w + a.allplay_l),
  luck: (a, b) => b.luck - a.luck,
  injuries: (a, b) => (b.injury_points ?? 0) - (a.injury_points ?? 0),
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
    const lucky = season.teams.reduce((a, b) => (b.luck > a.luck ? b : a));
    const unlucky = season.teams.reduce((a, b) => (b.luck < a.luck ? b : a));
    const opp = (id: number | null) => (id == null ? "" : byId.get(id)?.team ?? "");
    const hurt = season.teams.reduce((a, b) => ((b.injury_points ?? 0) > (a.injury_points ?? 0) ? b : a));
    const worst = season.teams.flatMap((t) => (t.injuries ?? []).map((i) => ({ t, i }))).sort((a, b) => b.i.points_lost - a.i.points_lost)[0];
    return [
      { label: "Highest score", value: pts(hi.w.pf), sub: `${hi.t.team} · week ${hi.w.week}` },
      { label: "Lowest score", value: pts(lo.w.pf), sub: `${lo.t.team} · week ${lo.w.week}` },
      blow && { label: "Biggest blowout", value: signed(blow.w.pf - blow.w.pa!), sub: `${blow.t.team} over ${opp(blow.w.opp)} · week ${blow.w.week}` },
      close && { label: "Closest game", value: signed(close.w.pf - close.w.pa!, 2), sub: `${close.t.team} over ${opp(close.w.opp)} · week ${close.w.week}` },
      { label: "Luckiest", value: signed(lucky.luck), sub: `${lucky.team} · wins vs all-play` },
      { label: "Unluckiest", value: signed(unlucky.luck), sub: `${unlucky.team} · wins vs all-play` },
      (hurt.injury_points ?? 0) > 0 && { label: "Most points lost to injury", value: pts(hurt.injury_points ?? 0), sub: hurt.team },
      worst && { label: "Costliest injury", value: pts(worst.i.points_lost), sub: `${worst.i.player} · ${worst.t.team} · ${worst.i.missed} games` },
    ].filter(Boolean) as { label: string; value: string; sub: string }[];
  }, [season]);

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
                const value = sort === "allplay" ? pct(t.allplay_w, t.allplay_l) : sort === "luck" ? signed(t.luck)
                  : sort === "injuries" ? pts(t.injury_points ?? 0) : pts(t.pf);
                const tone = sort === "luck" ? (t.luck > 0.5 ? " is-good" : t.luck < -0.5 ? " is-bad" : "") : "";
                return (
                  <Link key={t.roster_id} role="row" className={`ff-tr${t.is_me ? " is-me" : ""}`} to={`/extras/fantasy/leagues/${slug}/${year}/${t.roster_id}`}>
                    <span role="cell" className="ff-pos">{i + 1}</span>
                    <span role="cell" className="ff-team">
                      <TeamBrick id={t.roster_id} name={t.team} />
                      <span className="ff-team__text">
                        <span className="ff-team__name">{t.team}</span>
                        <span className="ff-sub">{t.manager}{t.finish === 1 && <b className="ff-champ"> · Champion</b>}{t.is_me && <b className="ff-me"> · Tejas</b>}</span>
                      </span>
                    </span>
                    <span role="cell" className="ff-num ff-strong">{record(t.wins, t.losses, t.ties)}</span>
                    <span role="cell" className={`ff-num${tone}`}>{value}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="card ff-card" aria-labelledby="ff-records">
            <h2 id="ff-records">Season records</h2>
            {records.map((r) => <Row key={r.label} label={r.label} sub={r.sub} value={r.value} />)}
          </section>
          <p className="muted ff-foot">Regular season only. Luck is actual wins minus all-play wins (your record if you played every team every week).</p>
        </>
      )}
    </main>
  );
}
