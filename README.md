# El_fuego's MT5 Position Sizer (v16 — Smooth Live Prices & Instant Search Suggestions)

### What's New in v16
- **Smooth, Non-Blocking Live Price Engine**:
  - Removed synchronous `localStorage` writes on every single incoming WebSocket tick (`saveQuotes()` is now throttled to at most once every `1500ms`) so rapid crypto ticks never choke the main thread.
  - Coalesced DOM updates via `requestAnimationFrame` (`scheduleMarketStripPaint`) so high-frequency price updates render smoothly at display refresh rate.
  - Added smart backoff & in-flight deduplication (`quoteInFlight`) so overlapping requests never pile up when network latency spikes.
- **TradingView-Style Instant Search Suggestions (Even Before Typing Full Ticker)**:
  - Typing even 1–2 characters (like `BT` -> `BTCUSD`, `ET` -> `ETHUSD`, `SO` -> `SOLUSD`, `XA` -> `XAUUSD`, `EU` -> `EURUSD`) immediately surfaces matching recommendations and smart prefix completions from the catalog, saved pairs, and common tickers without waiting for 3+ characters or slow network probes.
