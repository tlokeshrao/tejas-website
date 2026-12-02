// Cloudflare Worker: returns Tejas's current/last Spotify track as JSON for the site header.
// Visitors never sign in. The Worker holds the refresh token as an encrypted secret.
import { getNowPlaying } from "./lib.js";

// Browsers on these origins may read the response.
const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?tlokeshrao\.com$/,
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
  // Firebase Hosting default domain and its PR preview channels
  /^https:\/\/my-website-47f56(--[a-z0-9-]+)?\.(web\.app|firebaseapp\.com)$/,
];

const CACHE_SECONDS = 30;
let cache = null; // { at, body } in memory, per Worker instance

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = ALLOWED_ORIGINS.some((re) => re.test(origin));
    const cors = {
      Vary: "Origin",
      ...(allowed ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, OPTIONS" } : {}),
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405, cors);
    if (origin && !allowed) return json({ error: "forbidden_origin" }, 403, cors);

    const headers = { ...cors, "Cache-Control": `public, max-age=${CACHE_SECONDS}` };

    // At most one Spotify lookup per 30 seconds per Worker instance, however many visitors.
    if (cache && Date.now() - cache.at < CACHE_SECONDS * 1000) {
      return json(cache.body, 200, headers);
    }

    try {
      const body = await getNowPlaying({
        clientId: env.SPOTIFY_CLIENT_ID,
        clientSecret: env.SPOTIFY_CLIENT_SECRET,
        refreshToken: env.SPOTIFY_REFRESH_TOKEN,
      });
      cache = { at: Date.now(), body };
      return json(body, 200, headers);
    } catch (err) {
      console.error(err.message);
      return json({ error: "spotify_unavailable" }, 502, { ...cors, "Cache-Control": "no-store" });
    }
  },
};
