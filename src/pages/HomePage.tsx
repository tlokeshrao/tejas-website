import { Link } from "react-router-dom";
import BrickStack from "../components/BrickStack";
import PingPongCard from "../components/PingPongCard";
import { places } from "../data/places";
import { extras } from "../data/extras";
import { useTitle } from "../useTitle";

export default function HomePage() {
  useTitle();
  const countries = new Set(places.map((p) => p.country)).size;

  const tiles = [
    { to: "/resume", color: "red", title: "Resume", text: "Software engineer. Georgia Tech CS, BS and MS." },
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
            Software engineer, Georgia Tech alum, and a fan of solving puzzles.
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
