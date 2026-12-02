import { useEffect, useState } from "react";

interface Track { name: string; artist: string; img: string | null; url: string | null }
interface NowPlaying { isPlaying: boolean; track: Track | null; playedAt: string | null }

// Where the Cloudflare Worker lives. Set VITE_SPOTIFY_ENDPOINT in .env.production after deploying it.
// In dev it falls back to the local stand-in (npm run spotify). When neither is set the chip stays hidden.
const ENDPOINT: string = import.meta.env.VITE_SPOTIFY_ENDPOINT || (import.meta.env.DEV ? "/api/spotify-now" : "");
const REFRESH_MS = 60_000;

function ago(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export default function SpotifyChip() {
  const [data, setData] = useState<NowPlaying | null>(null);

  useEffect(() => {
    if (!ENDPOINT) return;
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(ENDPOINT);
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as NowPlaying;
        if (alive) setData(json);
      } catch {
        // Function not running or Spotify unavailable: the chip simply stays hidden.
        if (alive) setData(null);
      }
    };
    load();
    const id = window.setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => { alive = false; window.clearInterval(id); };
  }, []);

  if (!data || !data.track) return null;
  const { track, isPlaying, playedAt } = data;
  const label = isPlaying ? "Now playing" : `Last played ${ago(playedAt)}`;

  const body = (
    <>
      {track.img ? (
        <img className="spotify__art" src={track.img} alt="" width="22" height="22" />
      ) : (
        <span className="eq" aria-hidden="true"><i /><i /><i /></span>
      )}
      {isPlaying && track.img && <span className="eq" aria-hidden="true"><i /><i /><i /></span>}
      <span className="spotify__text">
        <span className="spotify__label">{label}</span>
        <span className="spotify__track">{track.name} · {track.artist}</span>
      </span>
    </>
  );

  return track.url ? (
    <a className="spotify" href={track.url} target="_blank" rel="noopener noreferrer" title={`${label}: ${track.name} by ${track.artist}`}>
      {body}
    </a>
  ) : (
    <div className="spotify">{body}</div>
  );
}
