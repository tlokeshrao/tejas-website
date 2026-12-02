import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

// When the lottery opens. Change this each season.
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
  useTitle("Fantasy lottery");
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
        <p className="eyebrow"><Link to="/extras">Extras</Link> / Fantasy</p>
        <h1>Fantasy football lottery</h1>
        <p className="lede">{open ? "The draft lottery is open." : "Countdown to the draft-order lottery."}</p>
      </header>
      <div className="countdown" role="timer" aria-live="off">
        {parts(remaining).map((u) => (
          <div className="card countdown__unit" key={u.label}>
            <div className="countdown__num">{String(u.value).padStart(2, "0")}</div>
            <div className="countdown__label">{u.label}</div>
          </div>
        ))}
      </div>
      <p>
        {open ? (
          <Link className="btn" to="/extras/fantasy/lottery">Go to the lottery</Link>
        ) : (
          <button className="btn" disabled>Go to the lottery</button>
        )}
      </p>
    </main>
  );
}
