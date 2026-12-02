// Firebase Function that shows Tejas's own Spotify activity to site visitors.
// Visitors never sign in: the function holds Tejas's refresh token as a secret.
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { getNowPlaying } = require("./spotify");

const SPOTIFY_CLIENT_ID = defineSecret("SPOTIFY_CLIENT_ID");
const SPOTIFY_CLIENT_SECRET = defineSecret("SPOTIFY_CLIENT_SECRET");
const SPOTIFY_REFRESH_TOKEN = defineSecret("SPOTIFY_REFRESH_TOKEN");

// Only the site itself (and its Firebase preview channels) may call this from a browser.
const ALLOWED_ORIGINS = [
  "https://tlokeshrao.com",
  "https://www.tlokeshrao.com",
  "https://my-website-47f56.web.app",
  "https://my-website-47f56.firebaseapp.com",
  /^https:\/\/my-website-47f56--[a-z0-9-]+\.web\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1):\d+$/,
];

// Keep Spotify calls to about two a minute however many visitors there are.
let cache = { at: 0, data: null };
const CACHE_MS = 30_000;

exports.spotifyNow = onRequest(
  {
    region: "us-central1",
    cors: ALLOWED_ORIGINS,
    maxInstances: 2,
    secrets: [SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN],
  },
  async (req, res) => {
    try {
      if (!cache.data || Date.now() - cache.at > CACHE_MS) {
        cache = {
          at: Date.now(),
          data: await getNowPlaying({
            clientId: SPOTIFY_CLIENT_ID.value(),
            clientSecret: SPOTIFY_CLIENT_SECRET.value(),
            refreshToken: SPOTIFY_REFRESH_TOKEN.value(),
          }),
        };
      }
      const data = cache.data;
      res.set("Cache-Control", "public, max-age=30");
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(502).json({ error: "spotify_unavailable" });
    }
  },
);
