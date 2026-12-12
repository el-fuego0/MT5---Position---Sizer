# El_fuego's MT5 Position Sizer (v17 — Instant Price Upload on Selection & Search)

### What's New in v17
- **Instant Price on Selection**:
  - Clicking a pair/coin/token (like `BTCUSD` / `BTC/USD`, `ETHUSD`, `SOLUSD`, `XAUUSD`, `EURUSD`) now immediately shows a cached or last-known price on frame 1 with zero waiting, while racing fast parallel spot/FX endpoints (`1150ms` timeout) in the background to update to the live tick.
- **Pre-Warming During Search**:
  - As soon as you type or see a matching pair/token in the search modal, the app pre-warms its price in the background so clicking it has the price ready right away.
- **Faster Polling & Tighter Timeouts**:
  - Reduced background polling interval from `2000ms` to `1200ms` and trimmed endpoint timeouts (`1050ms–1350ms`) so slow endpoints don't stall price updates.
