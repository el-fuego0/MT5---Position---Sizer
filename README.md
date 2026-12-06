# El_fuego's MT5 Position Sizer

Mobile-first installable PWA for MT5 position sizing. No build step is required.

## Deploy
Upload the contents of this folder to the root of the existing hosting project. Keep the same domain/origin so the browser's locally stored broker specifications, favourites and calculation history remain available.

## Features
- Risk as percentage or cash amount
- Broker-specific tick size/value, profit currency, contract size and volume constraints
- 15 commonly traded Forex pairs with editable broker specifications
- Custom six-letter Forex pairs with editable starting specifications
- Favourite instruments
- Metals and indices
- Reference FX conversion with on-device cached rate for offline use
- Saved specifications, favourites and calculation history stored locally
- PWA manifest icons and service-worker app-shell caching for offline reopening

## Forex defaults
The built-in Forex defaults assume a 100,000-unit standard lot, common five-digit pricing (`0.00001`) or three-digit JPY pricing (`0.001`), and a quote-currency tick value derived from contract size × tick size. These are starting assumptions, not guaranteed broker specifications. Always verify every value in MT5 before trading.

## Zero values
A tick size of zero is accepted and uses a linear contract-size estimate: price movement × contract size, converted from the selected profit currency to the account currency. A tick value of zero with a positive tick size uses tick size × contract size as an estimate. These estimates may not fit every CFD or broker contract. Negative tick size, tick value, contract size, or volume constraints are rejected because they do not describe a valid positive loss-per-lot or trade volume.

## Important
- Tick value is entered per 1.00 lot, in the MT5 profit currency.
- FX conversion uses a published reference rate, not necessarily the broker's execution conversion rate.
- Risk estimates exclude commissions, swaps, spread changes, slippage and gaps.
- Saved specs, favourites, history and cached FX rates remain in this browser/device. Export or otherwise back up important data if you later add a backup facility.
- Existing local storage key `mt5ps_v1` is retained so prior saved specifications and history are not intentionally cleared.
