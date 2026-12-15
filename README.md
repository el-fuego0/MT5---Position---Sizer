# El_fuego's MT5 Position Sizer (v20)

A mobile-friendly, installable MT5 position-size calculator. This update keeps the existing calculator and removes the online quote strip, price reload and “Use Price” controls. Enter your own Entry Price and Stop Loss; the calculator sizes the position from the broker specifications and risk settings already in the app.

## What's updated in v20

- Removed the online current-price display, quote refresh, cached quote data and “Use Price” action. No online price is inserted into Entry Price.
- Entry Price and Stop Loss remain manual inputs. The calculator remains independent of the news panel.
- Added a separate Economic Calendar tab with high-impact events (red), medium-impact events (amber), low-impact events (neutral) and bank/market holidays (blue, where classified by the feed).
- Added active-instrument and saved-instrument currency filtering, plus all-currency and individual-currency filters.
- Event times are converted to the device's local time. The calendar has a refresh control and 15-minute caching.
- Preserved the existing saved pairs, broker specifications, calculation history, favorites, custom instrument search and calculator layout.
- Updated the PWA service-worker cache revision.

## Economic calendar source and limitations

The calendar uses the public weekly JSON feed:

`https://nfs.faireconomy.media/ff_calendar_thisweek.json`

The feed is a third-party public mirror associated with the Forex Factory calendar, not an official supported Forex Factory API. It covers the current calendar week, is not a tick-by-tick live market feed, and can be temporarily unavailable or delayed. The Worker proxies it through the same origin to avoid browser CORS restrictions and caches it for 15 minutes. The app also keeps a local copy for offline fallback.

The impact classification is supplied by the feed. Holiday display depends on the feed's own holiday classification/title. Always verify important release times and holidays with the relevant central bank, statistical agency, or exchange.

## Active files

- `index.html` — active application, including calculator and economic-calendar interface.
- `_worker.js` — same-origin calendar proxy and static-asset fallback.
- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration.
- `.assetsignore` — prevents deployment-only and legacy source files from being published as website assets.
- `select-ui.js`, `sw.js`, `manifest.json`, `icon-192.png`, `icon-512.png` — UI controls, PWA service worker, manifest and icons.

The repository's old `app.js`, `offline-limit-sizer.js`, `offline-sizer-search.js` and `style.css` are retained in the ZIP for reference, but are not loaded by the active `index.html` and are excluded from the deployment asset bundle.

## Deploying to Cloudflare Workers

This ZIP now includes a Worker entry point because the calendar provider does not allow browser-side cross-origin reads.

1. Extract the ZIP.
2. Deploy the extracted project with Wrangler from the project folder:
   `npx wrangler deploy`
3. The configuration targets the existing Worker name `mt5---position---sizer`. Confirm that this is the intended Worker before deploying. Do not deploy if you want to keep the current production Worker unchanged.

The `wrangler.jsonc` file serves the existing static app files and runs `_worker.js` for `/api/*` requests. No calendar API key or paid subscription is required for this feed.

If you use a different Worker name, change the `name` value in `wrangler.jsonc` before deployment. Do not upload `_worker.js` as a normal public asset or deploy only `index.html`; the news proxy requires the Worker route.
