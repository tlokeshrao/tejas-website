# Spotify "now playing" function

The Now page shows what Tejas is playing (or last played) on Spotify. Visitors
don't sign in: this Firebase Function holds Tejas's Spotify refresh token as a
secret and returns `{ isPlaying, track, playedAt }` as JSON.

- `index.js`: the deployed function `spotifyNow` (us-central1).
- `spotify.js`: shared Spotify logic.
- `dev-server.js`: local stand-in on http://localhost:5050/spotify-now, used
  automatically by the Now page when the site runs on localhost.
- `get-refresh-token.js`: one-time sign-in that saves the refresh token.

## One-time Spotify setup

1. Go to https://developer.spotify.com/dashboard, click **Create app**
   (any name; pick **Web API**).
2. In the app's settings, add the Redirect URI `http://127.0.0.1:8888/callback`.
3. Copy `functions/.env.local.example` to `functions/.env.local` and fill in
   `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`. This file is gitignored.
4. Run `node functions/get-refresh-token.js`, open the URL it prints, and
   approve. It writes `SPOTIFY_REFRESH_TOKEN` into `functions/.env.local`.

## Run locally

In one terminal: `node functions/dev-server.js`
In another: `npm start`, then open http://localhost:3000/#/now

## Deploy

Cloud Functions need the Firebase **Blaze** (pay as you go) plan. Traffic from a
personal site stays well inside the free tier, but a billing account is required.

1. Add this to the local (gitignored) `firebase.json`, next to `"hosting"`:
   `"functions": { "source": "functions" }`
2. Store the secrets (paste each value from `functions/.env.local` when asked):
   ```
   firebase functions:secrets:set SPOTIFY_CLIENT_ID
   firebase functions:secrets:set SPOTIFY_CLIENT_SECRET
   firebase functions:secrets:set SPOTIFY_REFRESH_TOKEN
   ```
3. `cd functions && npm install && cd ..`
4. `firebase deploy --only functions`, then build and deploy hosting as usual.
