import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

// When the draft lottery opens. Change this each season.
const TARGET_DATE = new Date("2026-07-18T21:00:00-05:00");

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    { label: "Days", value: Math.floor(s / 86400) },
    { label: "Hours", value: Math.floor((s % 86400) / 3600) },
    { label: "Minutes", value: Math.floor((s % 3600) / 60) },
    { label: "Seconds", value: s % 60 },
  ];
}

export default function FantasyPage() {
  useTitle("Fantasy Football");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = TARGET_DATE.getTime() - now;
  const open = remaining <= 0;

  return (
    <main className="wrap page page--narrow">
      <header className="page-head">
        <p className="eyebrow"><Link to="/extras">Extras</Link> / Fantasy Football</p>
        <h1>Fantasy Football</h1>
        <p className="lede">The league's home on my site.</p>
      </header>

      {!open && (
        <div className="countdown" role="timer" aria-live="off">
          {parts(remaining).map((u) => (
            <div className="card countdown__unit" key={u.label}>
              <div className="countdown__num">{String(u.value).padStart(2, "0")}</div>
              <div className="countdown__label">{u.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="extras">
        <Link className="card extra extra--yellow" to="/extras/fantasy/leagues">
          <span className="tag">every season</span>
          <h2>League stats</h2>
          <p className="muted">Standings, luck, all-play records and lineup efficiency for each league and year.</p>
        </Link>
        <Link className="card extra extra--green" to="/extras/fantasy/experiments">
          <span className="tag">new</span>
          <h2>Experiments</h2>
          <p className="muted">Player projections against the lines, and what makes a big game.</p>
        </Link>
        {open ? (
          <Link className="card extra extra--blue" to="/extras/fantasy/lottery">
            <span className="tag">open</span>
            <h2>Draft lottery</h2>
            <p className="muted">Spin the wheel to set the draft order.</p>
          </Link>
        ) : (
          <div className="card extra extra--blue">
            <span className="tag">opens when the countdown ends</span>
            <h2>Draft lottery</h2>
            <p className="muted">Spin the wheel to set the draft order.</p>
          </div>
        )}
      </div>
    </main>
  );
}
