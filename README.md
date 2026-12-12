# El_fuego's MT5 Position Sizer (v18 — Limit Entry & On-Demand Price Reload)

### What's New in v18
- **Removed Background Live Feeds & Order Mode Switcher**:
  - Stripped out background polling timers, WebSocket price streams, and the Online Feed Settings modal/credentials so the app runs fast, lightweight, and completely free of background network churn.
- **Manual Limit Entry Default**:
  - Simplified the trade panel to focus directly on **Limit Entry**, **Direction**, **Stop Loss**, and **SL Distance**.
- **On-Demand Current Price Refresh (`↻`)**:
  - Kept the price strip with a manual reload button (`↻`) and **Use Price** button so you can fetch the current reference price only when you want it and drop it straight into **Limit Entry**.
