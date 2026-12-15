# MT5 Position Sizer PWA (v19)

Offline-first position sizing and risk management Progressive Web App optimized for Cloudflare Pages (`workers.dev`), GitHub deployment, and PWABuilder Android APK packaging.

## What's Included in v19
- **Manual Limit-Order Workflow**: Removed background live price polling for zero-lag execution.
- **Instant Local + Online Symbol Search**: Offline symbol library (`BTCUSD`, `ETHUSD`, `XAUUSD`, `EURUSD`, etc.) with live CoinGecko & Frankfurter API fallback when online.
- **0.8% Risk Threshold Modal**: Strictly centered warning modal triggered whenever effective position risk exceeds `0.80%`.
- **Pair Economic News Tab**: Filterable macro and crypto event feed (`USD`, `EUR`, `BTC`, `XAU`).
- **Service Worker v19 (`sw.js`)**: Clean cache invalidation and full offline resilience.
