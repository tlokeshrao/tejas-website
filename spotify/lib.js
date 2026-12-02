// Spotify "now playing" logic, shared by the Cloudflare Worker (worker.js) and the local
// dev server (dev-server.js). No dependencies: uses fetch and btoa, which both runtimes have.

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1/me/player";

let cachedToken = null; // { value, expiresAt }

async function getAccessToken({ clientId, clientSecret, refreshToken }) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.value;
  }
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${clientId}:${clientSecret}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
  });
  if (!res.ok) {
    throw new Error(`Spotify token refresh failed (${res.status})`);
  }
  const data = await res.json();
  cachedToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return cachedToken.value;
}

function formatItem(item) {
  // Tracks have artists + album; podcast episodes have show + images.
  const isEpisode = item.type === "episode";
  const images = isEpisode ? item.images || item.show?.images || [] : item.album?.images || [];
  return {
    name: item.name,
    artist: isEpisode ? item.show?.name || "" : (item.artists || []).map((a) => a.name).join(", "),
    img: images[0]?.url || null,
    url: item.external_urls?.spotify || null,
  };
}

// Returns { isPlaying, track, playedAt } or { isPlaying: false, track: null, playedAt: null }.
export async function getNowPlaying(creds) {
  const token = await getAccessToken(creds);
  const headers = { Authorization: `Bearer ${token}` };

  const current = await fetch(`${API}/currently-playing?additional_types=track,episode`, { headers });
  if (current.status === 200) {
    const data = await current.json();
    if (data && data.item && data.is_playing) {
      return { isPlaying: true, track: formatItem(data.item), playedAt: null };
    }
  } else if (current.status !== 204) {
    throw new Error(`Spotify currently-playing failed (${current.status})`);
  }

  const recent = await fetch(`${API}/recently-played?limit=1`, { headers });
  if (!recent.ok) {
    throw new Error(`Spotify recently-played failed (${recent.status})`);
  }
  const data = await recent.json();
  const last = data.items && data.items[0];
  if (!last) return { isPlaying: false, track: null, playedAt: null };
  return { isPlaying: false, track: formatItem(last.track), playedAt: last.played_at };
}
