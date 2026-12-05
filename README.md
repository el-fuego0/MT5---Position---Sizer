# MT5 Position Sizer

Static, mobile-first installable PWA for MT5 position sizing.

## Deploy
Publish the contents of this folder at the site root. No build command or framework is required. The entry file must be `index.html`.

## Features
- Risk as percentage or cash amount
- Broker-specific tick size/value, profit currency, contract size and volume constraints
- Reference FX conversion with on-device cached rate for offline use
- Saved broker specifications and calculation history on this device
- Service-worker app-shell caching for offline reopening after the first online visit

## Important
- Enter contract specifications exactly as shown by your broker.
- For JPN225, the previously supplied specification is tick size `0.01`, tick value `0.01`, tick currency `JPY`, contract size `1`; confirm these against your own MT5 broker.
- Tick value `0` is estimated as tick size × contract size and flagged; this may not be correct for every contract. Verify before trading.
- FX conversion uses a published reference rate, not necessarily your broker's conversion rate.
- Risk estimates exclude commission, swaps, spread changes, slippage and gaps.
- Saved specs/history and cached FX rates remain in this browser/device.
