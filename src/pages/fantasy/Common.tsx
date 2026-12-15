import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { brickColor, initials } from "../../fantasy/data";

export function TeamBrick({ id, name, size = "sm" }: { id: number; name: string; size?: "sm" | "lg" }) {
  return (
    <span className={`ff-brick ff-brick--${size}`} style={{ background: brickColor(id) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function Crumbs({ items }: { items: { to?: string; label: string }[] }) {
  return (
    <p className="eyebrow">
      {items.map((c, i) => (
        <span key={i}>
          {i > 0 && " / "}
          {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
        </span>
      ))}
    </p>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card ff-stat">
      <div className="ff-label">{label}</div>
      <div className="ff-stat__value">{value}</div>
      {sub && <div className="ff-sub">{sub}</div>}
    </div>
  );
}

export function Row({ label, sub, value }: { label: ReactNode; sub?: ReactNode; value: ReactNode }) {
  return (
    <div className="ff-row">
      <div>
        <div>{label}</div>
        {sub && <div className="ff-sub">{sub}</div>}
      </div>
      <div className="ff-row__value">{value}</div>
    </div>
  );
}

export function Loading({ error }: { error: boolean }) {
  return <p className="muted">{error ? "Couldn't load the league stats. Try again later." : "Loading…"}</p>;
}
