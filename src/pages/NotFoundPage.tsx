import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

export default function NotFoundPage() {
  useTitle("Not found");
  return (
    <main className="wrap page page--narrow">
      <h1>That brick is missing.</h1>
      <p className="lede">There's no page at this address.</p>
      <Link className="btn" to="/">Back home</Link>
    </main>
  );
}
