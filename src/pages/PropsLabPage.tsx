import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { extent, max, mean, min, range, sum } from "d3-array";
import { scaleBand, scaleLinear } from "d3-scale";
import { select } from "d3-selection";
import markup from "../experiments/props.html?raw";
import run from "../experiments/propsEngine";
import "../experiments/props.css";
import { useTitle } from "../useTitle";

type Row = Record<string, string | null>;

// Small CSV reader: quoted fields, empty cells become null.
function parseCsv(text: string): Row[] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); out.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  const head = out[0];
  return out.slice(1).filter((r) => r.length === head.length).map((r) => {
    const o: Row = {};
    head.forEach((h, i) => { o[h] = r[i] === "" ? null : r[i]; });
    return o;
  });
}

const d3 = { extent, max, mean, min, range, sum, scaleBand, scaleLinear, select };

// Just enough of the Claude dashboard runtime for the ported script.
function makeDash(root: HTMLElement, sources: Record<string, Row[]>) {
  const calcs: Record<string, { inputs: string[]; fn: (...a: unknown[]) => unknown; value?: unknown }> = {};
  const draws: Record<string, (el: HTMLElement) => void> = {};
  return {
    colors: ["var(--blue)", "var(--red)"],
    data(id: string) {
      if (id in sources) return { status: "ok", data: sources[id] };
      const c = calcs[id];
      if (!c) return { status: "missing", data: [] };
      c.value ??= c.fn(...c.inputs.map((i) => this.data(i).data));
      return { status: "ok", data: c.value };
    },
    calc(id: string, o: { inputs: string[]; fn: (...a: unknown[]) => unknown }) { calcs[id] = o; },
    draw(name: string, fn?: (el: HTMLElement) => void) {
      if (fn) draws[name] = fn;
      else if (draws[name]) root.querySelectorAll<HTMLElement>(`[data-draw="${name}"]`).forEach(draws[name]);
    },
    drawAll() { Object.keys(draws).forEach((n) => this.draw(n)); },
  };
}

export default function PropsLabPage() {
  useTitle("Prop lab");
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let dead = false;
    let onResize: (() => void) | null = null;
    (async () => {
      try {
        const [g, p] = await Promise.all(
          ["games", "people"].map((n) => fetch(`/data/experiments/${n}.csv`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(n); return r.text(); })),
        );
        if (dead) return;
        const dash = makeDash(root, { games: parseCsv(g), people: parseCsv(p) });
        run(dash, d3, root);
        dash.drawAll();
        setState("ready");
        let t = 0;
        onResize = () => { clearTimeout(t); t = window.setTimeout(() => dash.drawAll(), 150); };
        window.addEventListener("resize", onResize);
      } catch {
        if (!dead) setState("error");
      }
    })();
    return () => { dead = true; if (onResize) window.removeEventListener("resize", onResize); };
  }, []);

  return (
    <main className="wrap page">
      <p className="eyebrow">
        <Link to="/extras">Extras</Link> / <Link to="/extras/fantasy">Fantasy Football</Link> / <Link to="/extras/fantasy/experiments">Experiments</Link> / Prop lab
      </p>
      {state === "loading" && <p className="muted">Loading the games…</p>}
      {state === "error" && <p className="muted">Couldn't load the data. Try refreshing.</p>}
      <div ref={ref} className="pp-host" style={state === "ready" ? undefined : { visibility: "hidden" }} dangerouslySetInnerHTML={{ __html: markup }} />
    </main>
  );
}
