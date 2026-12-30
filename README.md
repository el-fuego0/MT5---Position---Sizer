# EL_FUEGO MT5 Position Sizer (v41)

Mobile-first installable MT5 position-sizing calculator.

## v41 reliability and workflow refinement
- Broker specifications now have a dedicated management subpage, separated from general Settings.
- The instrument being edited in Broker Specifications is independent of the active calculator instrument; editing a contract no longer changes the live calculator selection.
- Saving a specification immediately persists it, refreshes the saved-contract list and updates the calculator status when the saved symbol is active. Failed local-storage writes roll back the in-memory change.
- Saved specifications are explicitly labelled **Saved · Unverified** until the user confirms the values against the broker's MT5 contract specification. An explicit confirmation checkbox records that user attestation; this is not a live MT5 terminal connection.
- Clearing specification fields now clears the editor fields. Saved contract records are searchable and compactly expandable, so larger libraries remain manageable.
- Risk Check no longer requires an intended-risk target. Without one, it reports the estimated actual stop-loss risk and account-balance percentage without a comparison; entering a target enables comparison.
- Navigation order is Calculator → Calendar → History. The History tab label remains exactly “History”; records are searchable and displayed in batches of ten.
- Account balance displays the account currency beside the amount. Risk-mode dropdown receives a fixed, centred control width to prevent clipped labels.
- Searchable select dialogs no longer focus their search field automatically; the user taps the search field to open the keyboard.
- Service-worker cache and registration advance to v41. Existing calculator formula, local-storage key, Biquote Worker and calendar Worker contracts are preserved.

## v40 final refinement

- Updated the documented application version to v40.
- Refined the primary instrument selector with a subtle breathing highlight, slightly stronger emphasis and protected chevron spacing; secondary instrument tiles remain balanced and equal-sized.
- Excludes the currently selected instrument from secondary quick picks to prevent duplication.
- Improves target-risk amount presentation so the full monetary value and account currency remain legible on narrow screens.
- Adds clearer focus highlighting to editable input controls.
- Adds a persisted economic-calendar time-zone preference, defaulting to West Africa Time (Africa/Lagos), with selectable UTC, UK, US, European, Gulf, Asian and Australian time zones. Event times, date grouping and weekly calendar boundaries follow the selected zone.
- Existing sizing calculations, Biquote and calendar Workers, broker specification logic, history and PWA behaviour are retained.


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


## EL_FUEGO redesign (v28)
- Premium obsidian / champagne-gold UI with the supplied EF mark used for the app icon.
- Three primary navigation destinations: Calculator, History and Calendar; broker specifications are managed from Settings.
- Position Size and Risk Check are two modes within Calculator. Risk Check independently estimates actual stop-loss risk using saved broker specifications and the existing currency-conversion helper.
- Calendar entries distinguish Upcoming, Live Now, Awaiting Actual, Result Received and Updated states. An optional INFO panel provides concise event context and conditional higher/lower/in-line scenarios.
- Existing Biquote Worker, calendar Worker, sizing calculation engine, local storage key, broker-spec model, history and PWA offline shell are retained.

Risk Check requires saved and valid broker specifications for the exact instrument. It does not infer missing tick values. The result excludes execution slippage, spread, commissions, swaps and gaps.

## Validation and operating notes
- `CHANGELOG-V28-REDESIGN.txt` lists the redesign, preserved integrations and validation performed.
- The calendar Worker and upstream provider may cache the source calendar. A user refresh does not guarantee that an upstream event's actual value has been published yet. The interface therefore keeps elapsed releases in `Awaiting Actual` until a meaningful actual value is present.
- Risk Check uses only saved broker specifications for the exact instrument; inferred calculator defaults are not treated as broker verification.


## v30 correction build

This build applies the black/obsidian and champagne-gold visual correction, visible History navigation icon, compact account input sizing, static Settings specification editor with explicit instrument selection, Settings back navigation, and compact calendar currency/impact filters. Calendar rows use impact-coloured folder icons and country flags; past-week range selection was removed. The existing Biquote and economic-calendar Worker integrations and `mt5ps_v1` local storage contract are retained.


## v34 structural refinement
- Calculator result card moved below instrument, account/risk and trade inputs to follow the supplied structural reference.
- Added quick instrument shortcuts while retaining the existing searchable instrument catalogue.
- Market price remains the default; manually editing Entry pauses quote overwrites and marks the price as manual. The refresh control restores the live market reference. An ON/OFF Settings preference controls automatic entry updates, while one-time manual refresh remains available.
- Broker calculations require saved specifications for the selected instrument; missing specifications are surfaced in the result area rather than silently using generic defaults.
- Risk Check supports built-in and saved custom instruments through the shared instrument picker and reports actual monetary risk and account-risk percentage.
- Calendar rows now use compact day headings, folder-coded impact, a right-aligned actual value and per-event expansion for Actual / Forecast / Previous. Currency flags remain in the currency filter only.
- Past-week selection is enabled within the retained 30-day calendar window. Calendar data is cached locally and refreshed in the background so the last available data remains visible during refresh or transient failure.
- The existing Biquote Worker, economic-calendar Worker, broker-specification field model, calculation formula, local storage key (`mt5ps_v1`) and PWA shell are retained. The service-worker cache version is v34.
- No Worker was changed or deployed. Browser end-to-end testing remains a separate required device check.


## v37 Instrument Catalogue

See `CHANGELOG-V37-CATEGORIZED-INSTRUMENTS.txt` for the categorized picker, compact quick-access instruments, online search retention, and keyboard-focus behavior.

## v38 Specification Review

See `CHANGELOG-V38-SPEC-REVIEW.txt` for the complete change list. The built-in catalogue is intentionally limited to 14 currency pairs, XAUUSD/XAGUSD, BTCUSD/ETHUSD, and US30/NAS100/US500. The calculator home displays five compact quick picks; the full approved catalogue remains in the categorized picker. Generic broker specifications remain unverified estimates unless confirmed by an actual broker integration.

## v39 Final UX Refinement

See `CHANGELOG-V39-FINAL-UX.txt` for the final focused UI refinement. The instrument row now adapts to actual usage, without hard-coded BTCUSD injection; one-time symbols are not persisted as saved instruments; new symbols can be explicitly saved under a selected category; saved custom instruments are grouped by category; and Target Risk displays the monetary amount first with the equivalent percentage beneath it. The service-worker cache is v39. Existing price and calendar Workers remain unchanged.


## V44 consolidated update
See `CHANGELOG-V44-CATEGORY-LOTS-UX.txt` for the v44 changes and validation scope. The first-launch instrument sequence is XAUUSD, EURUSD, GBPUSD, BTCUSD and NAS100; existing usage and recent-instrument arrangements are preserved. Catalogue and manually entered pairs can be saved into one of the existing categories, with category aliases normalized to prevent duplicate category groupings. The calculated MT5 volume is rounded upward to the broker's actual volume step and displayed as the primary result, with the unrounded mathematical requirement shown smaller beside it. The service-worker cache is v44.
