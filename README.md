# El_fuego's MT5 Position Sizer (v21)

A mobile-friendly, installable MT5 position-size calculator. This update preserves the existing calculator and visual identity while making targeted usability improvements.

## What's updated in v21

- Keeps the calculator manual: enter the price you intend to use (market or pending/limit) and the stop loss. No live quote is inserted into either field and no deviation-protection workflow is added.
- Economic calendar is presented in a Forex Factory-style weekly table, grouped by day, with time, currency, impact, event and available actual/forecast/previous values.
- High-impact (red), medium-impact (yellow) and bank-holiday events are displayed. Low-impact events are hidden.
- The calendar filters by the active instrument and saved instruments, all currencies, or an individual currency.
- Calendar times use the device's local timezone. Refresh and 15-minute caching remain available, with local saved-calendar fallback when offline.
- Risk warning threshold is user-adjustable (0.05%–10%) and saved on the device. The warning is non-blocking.
- The risk warning now compares the calculated monetary loss as a percentage of account balance; it no longer compares lot count to a cash threshold.
- Broker specifications can be edited by selecting Edit in the saved-specifications list, cleared individually, or cleared from the current editor before saving.
- Removed the separate Saved Pairs tab because favourites and saved custom pairs remain accessible through the instrument picker.
- Preserved the core sizing engine, broker specification fields, favorites/custom symbol search, history, risk presets and existing design.
- Updated the service-worker cache revision.

## Economic calendar source and limitations

The calendar uses:

`https://nfs.faireconomy.media/ff_calendar_thisweek.json`

This is a publicly accessible third-party weekly JSON mirror associated with Forex Factory, not an official supported Forex Factory API. It provides the current week only; this build does not claim to provide a full-month or next-month calendar. It includes event title, currency, scheduled date/time, impact, forecast and previous values when available. Actual values are shown if the feed supplies them.

The Cloudflare Worker proxies the feed through the same origin to avoid browser CORS restrictions and caches it for 15 minutes. The app also keeps a local copy for offline fallback. Low-impact events are excluded from display. Bank-holiday display depends on the feed's own classification/title. Confirm critical event times and market closures with the relevant official publisher or exchange.

## Active files

- `index.html` — active application, calculator and economic-calendar interface.
- `_worker.js` — same-origin calendar proxy and static-asset fallback.
- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration.
- `.assetsignore` — deployment asset exclusions.
- `select-ui.js`, `sw.js`, `manifest.json`, `icon-192.png`, `icon-512.png` — UI controls, PWA service worker, manifest and icons.

The legacy `app.js`, `offline-limit-sizer.js`, `offline-sizer-search.js` and `style.css` files are retained for reference and are not loaded by the active `index.html`.

## Deploying to Cloudflare

1. Extract the ZIP.
2. Review the project before deployment.
3. Deploy from the project directory using `npx wrangler deploy`.
4. Confirm `wrangler.jsonc` points to the intended Worker name before deployment.

The `/api/news` route requires `_worker.js`. Do not deploy only `index.html`. No API key or paid subscription is required for the current weekly feed.


## Economic calendar troubleshooting (v22)

The calendar is served through the Cloudflare Worker route `/api/news`. After deploying this project, open `https://YOUR-WORKER-DOMAIN/api/health`. A JSON response with `"ok": true` confirms that the Worker route is active. If this endpoint returns the app HTML or a 404, the Worker entrypoint/configuration has not been deployed to that domain.

The calendar source is a third-party weekly Forex Factory JSON mirror, not an official Forex Factory API. The Worker keeps a seven-day stale backup after a successful fetch, so a temporary source outage can still display the last successful event list. The source itself may be rate-limited or unavailable; a first-time deployment cannot show a cached backup until one successful fetch has occurred.
