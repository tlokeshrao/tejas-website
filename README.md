# tlokeshrao.com

Personal site: Home, Resume, Travel and Extras, with a live Spotify chip in the header.
React + TypeScript + Vite, hosted on Firebase Hosting (project `my-website-47f56`).

## Run it locally

Needs Node 22.12 or newer (`.nvmrc` is set, so `nvm use` works).

```bash
git pull
npm install
npm run dev        # http://localhost:3000
```

`npm run build` type-checks and builds into `dist/`; `npm run preview` serves that build.

### The Spotify chip locally

The header chip calls a Cloudflare Worker. It stays hidden until it has an address. To see it
locally, set up the Spotify credentials once (see `spotify/README.md`), then run this in a
second terminal while `npm run dev` is running:

```bash
npm run spotify    # http://localhost:5050, proxied by Vite
```

## Where things live

| To change | Edit |
| --- | --- |
| Resume text | `src/data/resume.ts` |
| Travel places | `src/data/places.ts` (one line per place) |
| Travel photos | drop images in `src/assets/travel/<CODE>/` (e.g. `MEX/street.jpg`); they appear when the place is clicked |
| Extras cards | `src/data/extras.ts` |
| Colors, fonts, spacing | tokens at the top of `src/styles/global.css` |
| Spotify chip address | `VITE_SPOTIFY_ENDPOINT` in `.env.production` |
| Fantasy countdown date | `TARGET_DATE` in `src/pages/FantasyPage.tsx` |

## Deploy

Merging to `main` deploys Hosting through GitHub Actions; pull requests get a preview URL.
This needs one repo secret, `FIREBASE_SERVICE_ACCOUNT_MY_WEBSITE_47F56` (a Firebase service
account JSON; `firebase init hosting:github` creates it).

The Spotify Worker deploys separately, by hand, to Cloudflare: see `spotify/README.md`.
After deploying it, put its address in `.env.production` (`VITE_SPOTIFY_ENDPOINT`).
