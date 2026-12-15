import { Link } from "react-router-dom";
import { record, useFantasyIndex, useSeason, type League } from "../../fantasy/data";
import { useTitle } from "../../useTitle";
import { Crumbs, Loading } from "./Common";

function LeagueCard({ league, color }: { league: League; color: string }) {
  const latest = league.seasons[0];
  const { data } = useSeason(latest?.league_id ?? null);
  const me = data?.teams.find((t) => t.is_me);
  const years = league.seasons.map((s) => s.season);
  const span = years.length > 1 ? `${years[years.length - 1]}–${years[0]}` : years[0];
  return (
    <Link className={`card extra extra--${color}`} to={`/extras/fantasy/leagues/${league.slug}`}>
      <span className="tag">{span} · {league.seasons.length} season{league.seasons.length === 1 ? "" : "s"}</span>
      <h2>{league.name}</h2>
      <p className="muted">
        {latest?.teams} teams
        {me && <> · my {latest.season} team: {me.team}, {record(me.wins, me.losses, me.ties)}</>}
      </p>
    </Link>
  );
}

export default function LeaguesPage() {
  useTitle("Fantasy league stats");
  const { data, error } = useFantasyIndex();
  const colors = ["blue", "yellow", "green", "red"];
  return (
    <main className="wrap page">
      <header className="page-head">
        <Crumbs items={[{ to: "/extras", label: "Extras" }, { to: "/extras/fantasy", label: "Fantasy Football" }, { label: "Leagues" }]} />
        <h1>League stats</h1>
        <p className="lede">Pick a league, then a season.</p>
      </header>
      {!data ? <Loading error={error} /> : (
        <div className="extras">
          {data.leagues.filter((l) => l.seasons.length).map((l, i) => <LeagueCard key={l.slug} league={l} color={colors[i % colors.length]} />)}
        </div>
      )}
      {data && <p className="muted ff-foot">Data from Sleeper, updated {new Date(data.updated).toLocaleDateString(undefined, { month: "short", day: "numeric" })}.</p>}
    </main>
  );
}
