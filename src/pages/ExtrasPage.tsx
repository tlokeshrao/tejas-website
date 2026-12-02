import { Link } from "react-router-dom";
import { extras } from "../data/extras";
import { useTitle } from "../useTitle";

export default function ExtrasPage() {
  useTitle("Extras");
  return (
    <main className="wrap page">
      <header className="page-head">
        <h1>Extras</h1>
        <p className="lede">Things I'm building, experiments, and other stuff that doesn't fit anywhere else.</p>
      </header>
      <div className="extras">
        {extras.map((e) => {
          const external = /^https?:/.test(e.to);
          const inner = (
            <>
              {e.status && <span className="tag">{e.status}</span>}
              <h2>{e.title}</h2>
              <p className="muted">{e.blurb}</p>
            </>
          );
          return external ? (
            <a key={e.title} className={`card extra extra--${e.color}`} href={e.to} target="_blank" rel="noopener noreferrer">{inner}</a>
          ) : (
            <Link key={e.title} className={`card extra extra--${e.color}`} to={e.to}>{inner}</Link>
          );
        })}
        <div className="card extra extra--empty">
          <h2>Next brick</h2>
          <p className="muted">More to come.</p>
        </div>
      </div>
    </main>
  );
}
