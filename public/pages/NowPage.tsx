import React, { useState, useEffect, FC } from "react";

interface Track {
  name: string;
  artist: string;
  img: string | null;
  url: string | null;
}

interface NowPlaying {
  isPlaying: boolean;
  track: Track | null;
  playedAt: string | null;
}

const IS_LOCAL = ["localhost", "127.0.0.1"].includes(window.location.hostname);

// Tejas's own Spotify activity, served by the Firebase Function in functions/.
// Locally, `node functions/dev-server.js` stands in for it.
const SPOTIFY_ENDPOINT = IS_LOCAL
  ? "http://localhost:5050/spotify-now"
  : "https://us-central1-my-website-47f56.cloudfunctions.net/spotifyNow";

const REFRESH_MS = 30_000;

const NowPage: FC = () => {
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch(SPOTIFY_ENDPOINT);
        if (!r.ok) throw new Error(String(r.status));
        const d: NowPlaying = await r.json();
        if (!cancelled) {
          setNow(d);
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      }
      if (!cancelled) setLoading(false);
    };
    load();
    const id = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const track = now?.track ?? null;

  const timeAgo = (iso: string | null): string => {
    if (!iso) return "";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
  };

  return (
    <div style={{minHeight:"100vh",background:"#0f0f14",display:"flex",alignItems:"center",justifyContent:"center",paddingTop:"56px"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=DM+Sans:wght@300;400;500;600&display=swap'); 
        .sp-pulse{display:inline-block;width:7px;height:7px;border-radius:50%;background:#1DB954;margin-right:6px;animation:spPulse 1.4s ease-in-out infinite;}
        @keyframes spPulse{0%,100%{opacity:1;}50%{opacity:0.25;}}
        .sp-track:hover{background:rgba(30,215,96,0.08)!important;}`}</style>
      
      <div style={{maxWidth:"460px",width:"100%",padding:"0 2rem"}}>
        <div style={{textAlign:"center",marginBottom:"2.5rem"}}>
          <h1 style={{fontFamily:"'Fredoka One', cursive",fontSize:"3rem",color:"#fff",margin:"0 0 0.4rem"}}>now<span style={{color:"#E3000B"}}>.</span></h1>
          <p style={{fontFamily:"'DM Sans', sans-serif",color:"rgba(255,255,255,0.35)",fontSize:"14px",margin:0}}>what's been playing lately</p>
        </div>

        <div style={{background:"rgba(30,215,96,0.05)",border:"1px solid rgba(30,215,96,0.2)",borderRadius:"20px",padding:"2rem"}}>
          <div style={{display:"flex",alignItems:"center",gap:"10px",marginBottom:"1.5rem"}}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#1DB954"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
            <h2 style={{fontFamily:"'Fredoka One', cursive",fontSize:"1.3rem",color:"#1DB954",margin:0}}>{now?.isPlaying ? "now playing" : "last played"}</h2>
          </div>

          {loading && <div style={{fontFamily:"'DM Sans', sans-serif",color:"rgba(255,255,255,0.4)",fontSize:"14px",textAlign:"center",padding:"1rem 0"}}>fetching...</div>}

          {track && (
            <a href={track.url ?? undefined} target="_blank" rel="noopener noreferrer" className="sp-track" style={{textDecoration:"none",display:"flex",alignItems:"center",gap:"1rem",padding:"0.75rem",borderRadius:"12px",transition:"background 0.2s"}}>
              {track.img && <img src={track.img} alt="" style={{width:"60px",height:"60px",borderRadius:"8px",flexShrink:0}}/>}
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontFamily:"'DM Sans', sans-serif",fontWeight:600,fontSize:"16px",color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{track.name}</div>
                <div style={{fontFamily:"'DM Sans', sans-serif",fontSize:"13px",color:"rgba(255,255,255,0.5)",marginTop:"2px"}}>{track.artist}</div>
                <div style={{fontFamily:"'DM Sans', sans-serif",fontSize:"12px",color:"#1DB954",marginTop:"4px"}}>{now?.isPlaying ? <><span className="sp-pulse" />playing now</> : `♫ ${timeAgo(now?.playedAt ?? null)}`}</div>
              </div>
            </a>
          )}

          {!track && !loading && (
            <p style={{fontFamily:"'DM Sans', sans-serif",color:"rgba(255,255,255,0.4)",fontSize:"14px",textAlign:"center",margin:"1rem 0"}}>
              {error
                ? IS_LOCAL
                  ? "can't reach the Spotify dev server. Run: node functions/dev-server.js"
                  : "couldn't reach Spotify right now. try again in a bit."
                : "nothing played recently."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default NowPage;
