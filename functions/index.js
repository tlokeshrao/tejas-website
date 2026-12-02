// Firebase Function that shows Tejas's own Spotify activity to site visitors.
// Visitors never sign in: the function holds Tejas's refresh token as a secret.
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { getNowPlaying } = require("./spotify");

const SPOTIFY_CLIENT_ID = defineSecret("SPOTIFY_CLIENT_ID");
const SPOTIFY_CLIENT_SECRET = defineSecret("SPOTIFY_CLIENT_SECRET");
const SPOTIFY_REFRESH_TOKEN = defineSecret("SPOTIFY_REFRESH_TOKEN");

exports.spotifyNow = onRequest(
  {
    region: "us-central1",
    cors: true,
    maxInstances: 2,
    secrets: [SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN],
  },
  async (req, res) => {
    try {
      const data = await getNowPlaying({
        clientId: SPOTIFY_CLIENT_ID.value(),
        clientSecret: SPOTIFY_CLIENT_SECRET.value(),
        refreshToken: SPOTIFY_REFRESH_TOKEN.value(),
      });
      res.set("Cache-Control", "public, max-age=30");
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(502).json({ error: "spotify_unavailable" });
    }
  },
);
