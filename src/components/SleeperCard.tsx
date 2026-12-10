import { useEffect, useState } from "react";

interface Snapshot {
  league: string;
  season: string;
  team: string;
  wins: number;
  losses: number;
  ties: number;
  points_for: number;
  rank: number;
  teams: number;
  updated: string;
}

const ordinal = (n: number) => {
  const v = n % 100;
  const suffix = ["th", "st", "nd", "rd"];
  return n + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
};

// The snapshot is written by the fantasy-football-analysis repo (see its Sleeper workflow).
export default function SleeperCard() {
  const [snap, setSnap] = useState<Snapshot | null>(null);

  useEffect(() => {
    fetch("/data/sleeper.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setSnap(d))
      .catch(() => {});
  }, []);

  if (!snap) return null;
  const record = `${snap.wins}-${snap.losses}${snap.ties ? `-${snap.ties}` : ""}`;
  const updated = new Date(snap.updated).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <section className="card sleeper" aria-label="My Sleeper team">
      <p className="eyebrow">{snap.league} · {snap.season}</p>
      <h2>{snap.team}</h2>
      <p className="sleeper__stats">
        <strong>{record}</strong> · {ordinal(snap.rank)} of {snap.teams} · {Math.round(snap.points_for)} pts
      </p>
      <p className="muted sleeper__note">
        Powered by Sleeper, synced from{" "}
        <a href="https://github.com/tlokeshrao/fantasy-football-analysis" target="_blank" rel="noopener noreferrer">
          fantasy-football-analysis
        </a>
        . Updated {updated}.
      </p>
    </section>
  );
}
