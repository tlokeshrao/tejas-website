import { Link } from "react-router-dom";
import PingPongCard from "../components/PingPongCard";
import { useTitle } from "../useTitle";

export default function PingPongPage() {
  useTitle("Ping Pong Challenge");
  return (
    <main className="wrap page">
      <header className="page-head">
        <p className="eyebrow"><Link to="/extras">Extras</Link> / Ping Pong Challenge</p>
        <h1>Ping Pong Challenge</h1>
      </header>
      <PingPongCard />
    </main>
  );
}
