# El_fuego's MT5 Position Sizer (v23)

A mobile-friendly, installable MT5 position-size calculator. This build is a final usability and visual refinement of the existing calculator.

## What this build does

- Removes the economic news/calendar feature and its Worker API route completely.
- Keeps manual entry for market and pending/limit orders: enter the intended entry price and stop-loss price.
- Keeps the existing position-sizing engine, broker specifications, risk presets, adjustable non-blocking risk warning, saved instruments, symbol search, favorites, history and offline support.
- Keeps SL gap as a compact readout: it is the absolute price difference between entry and stop loss, also shown as a percentage of entry. It is informational; it is not a separate setting.
- Refines typography, contrast, spacing, button treatment and tab layout without introducing external font or data dependencies.
- Uses a versioned offline app-shell cache so the installed app can open from cache after first successful load.

## Files

- `index.html` — active application and interface.
- `_worker.js` — Cloudflare static-asset pass-through; no calendar/API calls.
- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration.
- `sw.js` — offline app-shell cache.
- `select-ui.js` — instrument-picker UI controls.
- `manifest.json`, `icon-192.png`, `icon-512.png` — installable PWA metadata and icons.

## Deploy

Deploy the project directory with Wrangler using the existing Cloudflare Worker project. No API key or calendar service is required. The app does not fetch live prices for the calculator.
