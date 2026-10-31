# Deploy Folios to Cloudflare Pages

Folios is a static PWA. There is no server runtime, no database, and no app-held secret. Model and search keys are BYOK and stay in the browser.

## 1. Prerequisites

- A Cloudflare account with `utharam.in` on Cloudflare DNS (recommended).
- The GitHub repository: https://github.com/Utharam/Folios
- Node.js `22.13.0` and pnpm `10.33.0` (the version in `packageManager`).
- A local production build that passes:

```bash
pnpm install
pnpm check
pnpm build:web
```

## 2. Create the Pages project

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git**.
2. Select `Utharam/Folios` and the `main` branch (the Folios app is pushed there).
3. Use these build settings:
   - **Framework preset:** None
   - **Build command:** `pnpm build:web`
   - **Build output directory:** `release/app/dist/renderer`
   - **Root directory:** `/` (repository root)
4. Add environment variables:
   - `NODE_VERSION=22.13.0`
   - `PNPM_VERSION=10.33.0` only if the build image does not honor `packageManager` on its own.
   - `ELECTRON_SKIP_BINARY_DOWNLOAD=1` — the web build does not need the Electron binary; this keeps installs smaller and faster.

Do not add provider keys, search keys, or any other secret to Pages. Folios never reads a server-side key.

## 3. First deploy

Save and deploy. Cloudflare installs dependencies with pnpm and runs the web build. The output directory contains `index.html`, `manifest.webmanifest`, `sw.js`, `_redirects`, `_headers`, and the Folios icons.

Open `https://folios.pages.dev` (or the project's assigned `*.pages.dev` hostname) and confirm the landing page and `/about` render.

## 4. Custom domain

1. Open the Pages project → **Custom domains** → **Set up a custom domain**.
2. Enter `folios.utharam.in`.
3. If `utharam.in` uses Cloudflare DNS, Cloudflare creates the record automatically. Otherwise add a `CNAME` at your DNS provider:
   - **Name:** `folios`
   - **Target:** `folios.pages.dev`
4. Wait for the certificate to become active, then enable **Always Use HTTPS**.

The app is served at the root path. Do not deploy it under a subpath.

## 5. SPA fallback and headers

Two static files in `src/renderer/public/` are copied to the build output:

- `_redirects` sends every unknown path to `index.html` with a `200` status, so `/about`, `/rooms/...`, and old `/guide` links work on refresh.
- `_headers` adds security headers, disables caching for `sw.js` and `manifest.webmanifest`, and sets long-lived immutable caching for hashed `/js/*`, `/styles/*`, `/fonts/*`, `/images/*`, and `/icons/*` assets.

Do not add a catch-all cache rule for HTML or the service worker. Hashed assets are safe to cache forever; the app shell and manifest must be revalidated.

## 6. Optional: direct upload with Wrangler

The root `wrangler.toml` points Wrangler at the same output directory:

```bash
pnpm build:web
pnpm dlx wrangler pages deploy release/app/dist/renderer --project-name folios
```

For CI, keep `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the CI secret store only. They are deployment credentials, not app configuration.

## 7. Verify the deployment

- Load `https://folios.utharam.in/` and `https://folios.utharam.in/about`.
- The title bar and About page show the Folios wordmark; there is no Chatbox logo or chat-bubble mark.
- DevTools → Application → Manifest: name `Folios`, icons 180, 192, 512, and maskable 512.
- DevTools → Application → Service workers: `sw.js` is registered; its response has `Cache-Control: no-cache`.
- Install the PWA, then go offline and reload. The shell and saved conversations should still load.
- Open the Network panel: no requests to `chatboxai.app`. Requests go only to providers you configured, and only after you send a message or run a search.
- No console errors on `/` or `/about`.

## 8. GPLv3 source link

Hosting Folios is distribution under GPLv3. Publish the corresponding source and keep the fork source link current:

- `FOLIOS_SOURCE_URL` in `src/shared/brand.ts` (used by the About page).
- The source link in `README.md`.

The public source is `https://github.com/Utharam/Folios`. Keep it publicly reachable for the hosted app.
