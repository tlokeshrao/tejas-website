import { useMemo, useRef, useState } from "react";
import WorldMap from "../components/WorldMap";
import { photosFor, places } from "../data/places";
import { useTitle } from "../useTitle";

// Places grouped by country, in the order they appear in the data file.
const groups = places.reduce<{ country: string; items: typeof places }[]>((acc, p) => {
  const g = acc.find((x) => x.country === p.country);
  if (g) g.items.push(p);
  else acc.push({ country: p.country, items: [p] });
  return acc;
}, []);

export default function TravelPage() {
  useTitle("Travel");
  const [selected, setSelected] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const place = places.find((p) => p.code === selected) ?? null;
  const photos = useMemo(() => (place ? photosFor(place.code) : []), [place]);

  // Picking from the list scrolls the photo panel into view; picking on the map does not need to.
  const pickFromList = (code: string) => {
    setSelected((cur) => (cur === code ? null : code));
    requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  return (
    <main className="wrap page">
      <header className="page-head">
        <h1>Travel</h1>
        <ul className="stats">
          <li><b>{places.length}</b> places</li>
          <li><b>{groups.length}</b> countries and territories</li>
        </ul>
      </header>

      <WorldMap places={places} selected={selected} onSelect={setSelected} focus={place} />

      <div className="travel">
        <aside ref={detailRef} className={"detail card" + (place ? " has-place" : "")} aria-live="polite">
          {place ? (
            <>
              <div className="detail__head">
                <div>
                  <p className="eyebrow">{place.country}</p>
                  <h2>{place.name}</h2>
                </div>
                <button type="button" className="icon-btn" aria-label="Clear selection" onClick={() => setSelected(null)}>×</button>
              </div>
              {place.when && <p className="muted">{place.when}</p>}
              {place.note && <p>{place.note}</p>}
              {photos.length > 0 ? (
                <div className="gallery">
                  {photos.map((ph) => (
                    <a key={ph.src} href={ph.src} target="_blank" rel="noopener noreferrer">
                      <img src={ph.src} alt={ph.alt} loading="lazy" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="gallery gallery--empty">
                  <span aria-hidden="true">📷</span>
                  Photos from {place.name} are coming soon.
                </div>
              )}
            </>
          ) : (
            <div className="detail__hint">
              <p className="h3">Pick a place</p>
              <p className="muted">Select a pin on the map or a name in the list to see its photos.</p>
            </div>
          )}
        </aside>

        <section className="dir" aria-label="All places">
          {groups.map((g) => (
            <div className="dir__group" key={g.country}>
              <h3 className="dir__country">{g.country} <span>{g.items.length}</span></h3>
              <ul className="dir__chips">
                {g.items.map((p) => (
                  <li key={p.code}>
                    <button
                      type="button"
                      className={"chipbtn" + (selected === p.code ? " is-active" : "")}
                      aria-pressed={selected === p.code}
                      onClick={() => pickFromList(p.code)}
                    >
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
