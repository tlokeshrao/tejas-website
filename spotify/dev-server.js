// Local stand-in for the deployed Worker, so `npm run dev` can show real data.
// Run with: npm run spotify   (serves http://localhost:5050/spotify-now)
import http from "node:http";
import { getNowPlaying } from "./lib.js";
import { readEnv, ENV_PATH } from "./env.js";

const PORT = 5050;
const env = readEnv();
const missing = ["SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET", "SPOTIFY_REFRESH_TOKEN"].filter((k) => !env[k]);
if (missing.length) {
  console.error(`Missing ${missing.join(", ")} in ${ENV_PATH}. See spotify/README.md.`);
  process.exit(1);
}

http
  .createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (!req.url.startsWith("/spotify-now")) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await getNowPlaying({
        clientId: env.SPOTIFY_CLIENT_ID,
        clientSecret: env.SPOTIFY_CLIENT_SECRET,
        refreshToken: env.SPOTIFY_REFRESH_TOKEN,
      });
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    } catch (err) {
      console.error(err.message);
      res.writeHead(502, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "spotify_unavailable" }));
    }
  })
  .listen(PORT, () => console.log(`Spotify dev server on http://localhost:${PORT}/spotify-now`));
