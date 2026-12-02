import { useMemo, useState } from "react";
import WorldMap from "../components/WorldMap";
import { photosFor, places } from "../data/places";
import { useTitle } from "../useTitle";

const countries = Array.from(new Set(places.map((p) => p.country)));

export default function TravelPage() {
  useTitle("Travel");
  const [country, setCountry] = useState<string>("All");
  const [selected, setSelected] = useState<string | null>(null);

  const visible = useMemo(() => (country === "All" ? places : places.filter((p) => p.country === country)), [country]);
  const place = places.find((p) => p.code === selected) ?? null;
  const photos = useMemo(() => (place ? photosFor(place.code) : []), [place]);

  return (
    <main className="wrap page">
      <header className="page-head">
        <h1>Travel</h1>
        <p className="lede">Places I've been. Tap a pin to see more.</p>
        <ul className="stats">
          <li><b>{places.length}</b> places</li>
          <li><b>{countries.length}</b> countries and territories</li>
        </ul>
      </header>

      <WorldMap places={visible} selected={selected} onSelect={setSelected} focus={place} />

      <div className="filters" role="group" aria-label="Filter by country">
        {["All", ...countries].map((c) => (
          <button
            key={c}
            type="button"
            className={"pill" + (country === c ? " is-active" : "")}
            aria-pressed={country === c}
            onClick={() => { setCountry(c); setSelected(null); }}
          >
            {c}
          </button>
        ))}
      </div>

      {place && (
        <section className="card place" aria-live="polite">
          <div className="place__head">
            <div>
              <p className="eyebrow">{place.country} · {place.code}</p>
              <h2>{place.name}</h2>
              {place.when && <p className="muted">{place.when}</p>}
              {place.note && <p>{place.note}</p>}
            </div>
            <button type="button" className="icon-btn" aria-label="Close place" onClick={() => setSelected(null)}>×</button>
          </div>
          {photos.length > 0 ? (
            <div className="gallery">
              {photos.map((ph) => (
                <a key={ph.src} href={ph.src} target="_blank" rel="noopener noreferrer">
                  <img src={ph.src} alt={ph.alt} loading="lazy" />
                </a>
              ))}
            </div>
          ) : (
            <div className="gallery gallery--empty">Photos coming soon</div>
          )}
        </section>
      )}

      <ul className="placelist">
        {visible.map((p) => (
          <li key={p.code}>
            <button
              type="button"
              className={"placebtn" + (selected === p.code ? " is-active" : "")}
              onClick={() => setSelected(selected === p.code ? null : p.code)}
            >
              <span>{p.name}</span>
              <small>{p.country}</small>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
