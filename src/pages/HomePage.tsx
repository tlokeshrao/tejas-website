import { Link } from "react-router-dom";
import BrickStack from "../components/BrickStack";
import PingPongCard from "../components/PingPongCard";
import { places } from "../data/places";
import { extras } from "../data/extras";
import { jobs } from "../data/resume";
import { useTitle } from "../useTitle";

export default function HomePage() {
  useTitle();
  const countries = new Set(places.map((p) => p.country)).size;
  const current = jobs[0];

  const tiles = [
    { to: "/resume", color: "red", title: "Resume", text: `${current.title} at ${current.company}, Georgia Tech CS.` },
    { to: "/travel", color: "blue", title: "Travel", text: `${places.length} places across ${countries} countries and territories.` },
    { to: "/extras", color: "yellow", title: "Extras", text: `${extras.length} side project${extras.length === 1 ? "" : "s"} and counting.` },
  ];

  return (
    <main className="wrap page">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Arlington, VA</p>
          <h1>
            hey, i'm <span className="y">tejas</span><span className="r">.</span>
          </h1>
          <p className="lede">
            I'm an applied AI engineer at Deloitte, building agents and reinforcement learning tooling for the
            public sector. Georgia Tech CS, BS and MS. Off the clock I travel, run a fantasy league, and play
            ping pong.
          </p>
          <div className="hero__cta">
            <a className="btn" href="#challenge">Challenge me to ping pong</a>
            <Link className="btn btn--ghost" to="/resume">See my resume</Link>
          </div>
        </div>
        <BrickStack />
      </section>

      <section className="tiles" aria-label="Sections">
        {tiles.map((t) => (
          <Link key={t.to} to={t.to} className={`tile tile--${t.color}`}>
            <span className="tile__title">{t.title}</span>
            <span className="tile__text">{t.text}</span>
            <span className="tile__go" aria-hidden="true">→</span>
          </Link>
        ))}
      </section>

      <div id="challenge">
        <PingPongCard />
      </div>
    </main>
  );
}
