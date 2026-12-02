# Spotify "now playing" Worker

The header chip shows what Tejas is playing (or last played) on Spotify. Visitors never
sign in: a small Cloudflare Worker holds a Spotify refresh token as an encrypted secret and
returns `{ isPlaying, track, playedAt }` as JSON. The free Cloudflare plan is plenty, and no
card is needed.

- `worker.js`: the Worker. Answers only the site's origins (tlokeshrao.com, localhost, the
  Firebase preview domains) and looks up Spotify at most once every 30 seconds.
- `lib.js`: the Spotify logic, shared by the Worker and the local dev server.
- `dev-server.js`: local stand-in on http://localhost:5050/spotify-now (`npm run spotify`).
- `get-refresh-token.js`: one-time sign-in that saves the refresh token.
- `wrangler.toml`: Worker config. No secrets in it.

## One-time Spotify setup (already done if `.env.local` is filled in)

1. https://developer.spotify.com/dashboard, **Create app** (Web API).
2. Add the Redirect URI `http://127.0.0.1:8888/callback`.
3. Copy `spotify/.env.local.example` to `spotify/.env.local` and fill in `SPOTIFY_CLIENT_ID`
   and `SPOTIFY_CLIENT_SECRET`. This file is gitignored. (If you made it in the old
   `functions/` folder, move it: `mv functions/.env.local spotify/.env.local`.)
4. `node spotify/get-refresh-token.js`, open the URL it prints, and approve. It writes
   `SPOTIFY_REFRESH_TOKEN` into `.env.local`.

## Run locally

In one terminal: `npm run spotify`
In another: `npm run dev`, then open http://localhost:3000. The chip is in the header.

## Deploy to Cloudflare

1. Create a free account at https://dash.cloudflare.com/sign-up (no card).
2. From the repo root:
   ```
   cd spotify
   npx wrangler login          # opens a browser to approve
   npx wrangler deploy         # first time it asks you to pick a workers.dev name
   ```
   It prints the Worker's address, like `https://spotify-now.<your-name>.workers.dev`.
3. Store the three secrets. Each command asks you to paste the value from `spotify/.env.local`:
   ```
   npx wrangler secret put SPOTIFY_CLIENT_ID
   npx wrangler secret put SPOTIFY_CLIENT_SECRET
   npx wrangler secret put SPOTIFY_REFRESH_TOKEN
   ```
4. Check it: open the Worker address in a browser. You should see JSON like
   `{"isPlaying":false,"track":{...}}`. (`{"error":"spotify_unavailable"}` means a secret is wrong.)
5. Tell the site where it is: edit `.env.production` in the repo root so it reads
   `VITE_SPOTIFY_ENDPOINT=https://spotify-now.<your-name>.workers.dev`, then commit and push.
   The next site deploy shows the chip. The address is not a secret.

To change a secret later, run its `wrangler secret put` command again. To see logs,
`npx wrangler tail`.
