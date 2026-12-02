import { useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import worldData from "world-atlas/countries-110m.json";
import type { Place } from "../data/places";

const W = 960;
const H = 500;
const MAX_ZOOM = 14;

interface View { k: number; x: number; y: number } // x,y: translation in map units

interface Props {
  places: Place[];
  selected: string | null;
  onSelect: (code: string | null) => void;
  /** When set, the map pans and zooms to this place. */
  focus: Place | null;
}

const projection = geoNaturalEarth1().fitSize([W, H], { type: "Sphere" } as never);
const path = geoPath(projection);

function clamp(v: View): View {
  const k = Math.min(MAX_ZOOM, Math.max(1, v.k));
  const minX = W - W * k;
  const minY = H - H * k;
  return { k, x: Math.min(0, Math.max(minX, v.x)), y: Math.min(0, Math.max(minY, v.y)) };
}

export default function WorldMap({ places, selected, onSelect, focus }: Props) {
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ px: number; py: number; vx: number; vy: number; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastFocus = useRef<string | null>(null);

  const land = useMemo(() => {
    const topo = worldData as unknown as Topology;
    const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection;
    return fc.features.map((f) => path(f) || "");
  }, []);
  const graticule = useMemo(() => path(geoGraticule10()) || "", []);

  const pins = useMemo(
    () => places.map((p) => ({ p, xy: projection([p.lng, p.lat]) as [number, number] })),
    [places],
  );

  // Fly to the focused place when it changes (render-time derived state, no effect needed).
  if (focus && lastFocus.current !== focus.code) {
    lastFocus.current = focus.code;
    const xy = projection([focus.lng, focus.lat]) as [number, number];
    const k = Math.max(view.k, 4);
    setView(clamp({ k, x: W / 2 - xy[0] * k, y: H / 2 - xy[1] * k }));
  } else if (!focus && lastFocus.current) {
    lastFocus.current = null;
  }

  const zoomBy = (factor: number) =>
    setView((v) => {
      const k = Math.min(MAX_ZOOM, Math.max(1, v.k * factor));
      // zoom around the center of the viewport
      const cx = (W / 2 - v.x) / v.k;
      const cy = (H / 2 - v.y) / v.k;
      return clamp({ k, x: W / 2 - cx * k, y: H / 2 - cy * k });
    });

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { px: e.clientX, py: e.clientY, vx: view.x, vy: view.y, moved: false };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const svg = svgRef.current;
    if (!d || !svg) return;
    const scale = W / svg.getBoundingClientRect().width;
    const dx = (e.clientX - d.px) * scale;
    const dy = (e.clientY - d.py) * scale;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    if (d.moved) setView((v) => clamp({ ...v, x: d.vx + dx, y: d.vy + dy }));
  };
  const onPointerUp = () => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (!moved) return;
  };

  const k = view.k;

  return (
    <div className="map">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="World map with pins for each place visited"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") zoomBy(1.5);
          if (e.key === "-") zoomBy(1 / 1.5);
          if (e.key === "Escape") onSelect(null);
        }}
        tabIndex={0}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${k})`}>
          <path d={graticule} className="map__grid" strokeWidth={0.5 / k} />
          {land.map((d, i) => <path key={i} d={d} className="map__land" strokeWidth={0.5 / k} />)}
          {pins.map(({ p, xy }) => {
            const isSel = selected === p.code;
            return (
              <g
                key={p.code}
                className={"pin" + (isSel ? " is-selected" : "")}
                transform={`translate(${xy[0]} ${xy[1]})`}
                role="button"
                tabIndex={0}
                aria-label={`${p.name}, ${p.country}`}
                onClick={() => { if (!drag.current?.moved) onSelect(isSel ? null : p.code); }}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(isSel ? null : p.code); } }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <circle r={11 / k} className="pin__hit" />
                {isSel && <circle r={10 / k} className="pin__ring" strokeWidth={1.5 / k} />}
                <circle r={(isSel ? 5.5 : 3.6) / k} className="pin__dot" />
                {isSel && (
                  <text x={10 / k} y={4 / k} fontSize={12 / k} className="pin__label">{p.name}</text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="map__zoom" role="group" aria-label="Map zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.5)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.5)}>−</button>
        <button type="button" aria-label="Reset map" onClick={() => { setView({ k: 1, x: 0, y: 0 }); onSelect(null); }}>⟲</button>
      </div>
    </div>
  );
}
