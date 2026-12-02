// One-time helper: sign in to Spotify as Tejas and save a refresh token.
// Run with: node functions/get-refresh-token.js
// Needs SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in functions/.env.local, and
// http://127.0.0.1:8888/callback added as a Redirect URI in the Spotify app.
const http = require("http");
const crypto = require("crypto");
const { readEnv, writeEnvValue, ENV_PATH } = require("./env");

const REDIRECT_URI = "http://127.0.0.1:8888/callback";
const SCOPES = "user-read-currently-playing user-read-recently-played";

const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = readEnv();
if (!clientId || !clientSecret) {
  console.error(`Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in ${ENV_PATH} first.`);
  process.exit(1);
}

const state = crypto.randomBytes(12).toString("hex");
const authUrl =
  "https://accounts.spotify.com/authorize?" +
  new URLSearchParams({ client_id: clientId, response_type: "code", redirect_uri: REDIRECT_URI, scope: SCOPES, state });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  if (url.pathname !== "/callback") return res.writeHead(404).end();
  if (url.searchParams.get("state") !== state || !url.searchParams.get("code")) {
    res.writeHead(400).end("Sign-in failed or was cancelled. Check the terminal.");
    console.error("Callback error:", url.searchParams.get("error") || "state mismatch");
    return;
  }
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code"), redirect_uri: REDIRECT_URI }),
  });
  const data = await tokenRes.json();
  if (!tokenRes.ok || !data.refresh_token) {
    res.writeHead(500).end("Token exchange failed. Check the terminal.");
    console.error(data);
  } else {
    writeEnvValue("SPOTIFY_REFRESH_TOKEN", data.refresh_token);
    res.writeHead(200).end("Done! You can close this tab.");
    console.log(`Saved SPOTIFY_REFRESH_TOKEN to ${ENV_PATH}`);
  }
  server.close();
});

server.listen(8888, "127.0.0.1", () => {
  console.log("Open this URL and sign in to Spotify:\n\n" + authUrl + "\n");
});
