import BrickStack from "../components/BrickStack";
import PingPongCard from "../components/PingPongCard";
import { useTitle } from "../useTitle";

export default function HomePage() {
  useTitle();

  return (
    <main className="wrap page">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Arlington, VA</p>
          <h1>
            hey, i'm <span className="y">tejas</span><span className="r">.</span>
          </h1>
          <p className="lede">Software engineer, Georgia Tech alum, and a fan of solving puzzles.</p>
        </div>
        <BrickStack />
      </section>

      <PingPongCard />
    </main>
  );
}
