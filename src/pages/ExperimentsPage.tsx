import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

export default function ExperimentsPage() {
  useTitle("Fantasy experiments");
  return (
    <main className="wrap page page--narrow">
      <header className="page-head">
        <p className="eyebrow"><Link to="/extras">Extras</Link> / <Link to="/extras/fantasy">Fantasy Football</Link> / Experiments</p>
        <h1>Experiments</h1>
        <p className="lede">Half-baked models and number crunching. Expect rough edges.</p>
      </header>
      <div className="extras">
        <Link className="card extra extra--green" to="/extras/fantasy/experiments/props">
          <span className="tag">new</span>
          <h2>Prop lab</h2>
          <p className="muted">What makes a player beat their normal game, and how often our projections beat the sportsbook line.</p>
        </Link>
      </div>
    </main>
  );
}
