# El_fuego's MT5 Position Sizer (v24)

A mobile-friendly, installable MT5 position-size calculator.

## What's new in v24

- Adds a Market / Limit entry mode.
- Market mode retrieves an indicative Bid/Ask quote from the separate `el-fuego-market-prices` Cloudflare Worker.
- BUY uses Ask; SELL uses Bid.
- Limit mode keeps manual entry and does not overwrite the user's limit price.
- Quote failure, closed markets, stale quotes, or invalid quotes leave manual entry available.
- Adds Biquote instrument-library search to the instrument picker. Search results can be used once without automatically saving them to the calculator library.
- Keeps the existing broker specifications and position-sizing calculations unchanged.
- Updates the offline app-shell cache to v24. External quotes are not cached by the service worker.

## Important

Biquote prices are indicative third-party prices, not guaranteed EquityEdge / MT5 execution prices. Always verify the quote in the broker terminal before placing a trade. Broker contract size, tick size/value, volume limits and profit currency in the calculator remain the authority for position sizing.

The calculator expects the separate market-price Worker to expose:
- `/api/price?symbol=EURUSD`
- `/api/search?q=gold`

Use the supplied `el-fuego-market-prices-worker.js` file to update the separate Cloudflare Worker named `el-fuego-market-prices`. Deploy that Worker before expecting Biquote library search to work. The existing Worker endpoint `/api/price` remains supported.

## Files

- `index.html` — active application and interface.
- `select-ui.js` — instrument-picker UI controls.
- `sw.js` — offline app-shell cache.
- `manifest.json`, icons — installable PWA metadata.
- `el-fuego-market-prices-worker.js` is supplied separately for the separate price Worker.

`app.js` is an older, unused file in the supplied source archive; the active v23 app is embedded in `index.html`.

## Deploy

Deploy this project directory to the existing static-assets Cloudflare Worker as usual. Separately update and deploy the `el-fuego-market-prices` Worker with the supplied Worker source.
