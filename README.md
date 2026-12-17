# El_fuego's MT5 Position Sizer (v26)

Mobile-first installable MT5 position-sizing calculator.

## v26 changes
- Refined EF app identity and installed-app icons.
- More distinctive typography and improved contrast.
- Dedicated Bid (red) / Ask (green) quote cards.
- Biquote indicative quotes auto-refresh every 15 seconds while the app is visible and Market mode is selected; manual refresh remains available.
- Manual entry overrides are respected until the user taps Refresh or changes back to Market mode.
- Adds a Forex-focused economic calendar tab using a separate ShowMyTrades-powered Cloudflare Worker.
- Calendar filters cover only the calculator's currencies: USD, EUR, GBP, JPY, CHF, AUD, NZD and CAD.
- Calendar supports Today / 7 Days, impact filters, WAT display, manual refresh and 15-minute refresh while visible.
- Existing calculator sizing logic, broker specifications, Biquote Worker URL and Biquote endpoints are preserved.

## Separate services

### Existing Biquote Worker (unchanged)
`https://el-fuego-market-prices.emmanuelchisom2606.workers.dev`

The calculator continues to use `/api/price` and `/api/search` on that existing Worker. This project does not replace or modify that Worker.

### New economic calendar Worker
Deploy `el-fuego-economic-calendar-worker.js` as a separate Cloudflare Worker named `el-fuego-economic-calendar` (a matching `wrangler-calendar.jsonc` is included).

It exposes:
- `/` health check
- `/api/calendar?currencies=USD,EUR,GBP,JPY,CHF,AUD,NZD,CAD&impact=high,medium,low,holiday&days=7`

It fetches the free ShowMyTrades economic calendar API, validates/normalizes events, applies a short edge cache and CORS. No API key is required. The upstream provider caches its calendar for 15 minutes; refreshes do not guarantee newer source data every time.

After deploying the calendar Worker, copy its actual `workers.dev` URL and replace the placeholder in `index.html`:

`const CALENDAR_WORKER = 'https://REPLACE-WITH-YOUR-ECONOMIC-CALENDAR-WORKER.workers.dev';`

Do not change `BIQUOTE_WORKER`.

## Important
- Biquote prices are indicative, not guaranteed broker execution prices. Broker specifications remain the sizing authority.
- Calendar data is informational and may be incomplete or revised. It is not a trading signal.
- ShowMyTrades permits use in an app/website subject to its published terms; do not resell its calendar as a standalone public calendar API. Attribution is included in the calendar UI.
- The app uses WAT (Africa/Lagos) for calendar display.

## Deployment
1. Deploy the new calendar Worker separately.
2. Set its actual URL in `CALENDAR_WORKER` in `index.html`.
3. Upload the calculator project files to the existing Position Sizer deployment.
4. Refresh/reopen the installed PWA to receive the v26 app shell.


## File notes
- `index.html` contains the active v26 interface and application logic.
- `app.js` is retained for compatibility/history but is an older standalone file and is not loaded by the current `index.html`. Do not treat it as the active application logic.
- `style.css` is retained from the earlier project; current v26 styling is embedded in `index.html`.
- `select-ui.js` is loaded by `index.html`.


## V26 UX updates
- Exact mathematical lot requirement is shown separately from the rounded-up MT5 volume.
- Estimated loss is calculated from the rounded-up executable volume.
- High-impact calendar events have a prominent red treatment and clearer currency chips.
- Light/dark themes are available and remembered locally.
- Account balance, currency, risk mode and risk value are saved locally for the next session.
- Risk alert threshold is available under the discreet Advanced risk alert disclosure.

The sizing engine, Biquote Worker URL, economic-calendar Worker URL and broker specification model are retained from the supplied project.
