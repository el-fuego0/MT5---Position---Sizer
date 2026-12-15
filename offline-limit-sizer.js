const CUSTOM_PAIRS_KEY = "sizer_custom_pairs_v1";
const NEWS_STORAGE_KEY = "sizer_calendar_cache_v1";

export const DEFAULT_PAIRS = [
  { id: "btcusd", symbol: "BTCUSD", name: "Bitcoin / US Dollar", type: "crypto", pipOrStep: 1, pipValuePerLot: 1 },
  { id: "ethusd", symbol: "ETHUSD", name: "Ethereum / US Dollar", type: "crypto", pipOrStep: 0.1, pipValuePerLot: 1 },
  { id: "eurusd", symbol: "EURUSD", name: "Euro / US Dollar", type: "forex", pipOrStep: 0.0001, pipValuePerLot: 10 },
  { id: "nzdusd", symbol: "NZDUSD", name: "New Zealand Dollar / US Dollar", type: "forex", pipOrStep: 0.0001, pipValuePerLot: 10 }
];

let activeSearchController = null;

export function getSavedPairs() {
  try {
    const custom = JSON.parse(localStorage.getItem(CUSTOM_PAIRS_KEY) || "[]");
    return [...DEFAULT_PAIRS, ...custom];
  } catch {
    return [...DEFAULT_PAIRS];
  }
}

export function saveCustomPair(item) {
  const custom = JSON.parse(localStorage.getItem(CUSTOM_PAIRS_KEY) || "[]");
  if (!custom.some((p) => p.symbol.toUpperCase() === item.symbol.toUpperCase())) {
    custom.push(item);
    localStorage.setItem(CUSTOM_PAIRS_KEY, JSON.stringify(custom));
  }
}

export function getWatchedCurrencies(pairs = getSavedPairs()) {
  const set = new Set();
  for (const p of pairs) {
    const clean = String(p.symbol || p).toUpperCase().replace(/[^A-Z]/g, "");
    if (clean.length >= 6) {
      set.add(clean.slice(0, 3));
      set.add(clean.slice(3, 6));
    }
  }
  return Array.from(set);
}

// Instant local match + online search fallback for unsaved tokens/currencies
export async function searchSymbols(query, onResults) {
  const q = query.trim();
  const allLocal = getSavedPairs();

  if (!q) {
    onResults(allLocal.slice(0, 12));
    return;
  }

  const upper = q.toUpperCase();
  const localMatches = allLocal.filter(
    (p) => p.symbol.toUpperCase().includes(upper) || p.name.toUpperCase().includes(upper)
  );

  onResults(localMatches);

  if (!navigator.onLine || q.length < 2) return;

  if (activeSearchController) activeSearchController.abort();
  activeSearchController = new AbortController();

  try {
    const [cryptoRes, fxRes] = await Promise.allSettled([
      fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(q)}`, {
        signal: activeSearchController.signal
      }),
      fetch("https://api.frankfurter.dev/v1/currencies", {
        signal: activeSearchController.signal
      })
    ]);

    const onlineOptions = [];

    if (cryptoRes.status === "fulfilled" && cryptoRes.value.ok) {
      const data = await cryptoRes.value.json();
      for (const coin of (data.coins || []).slice(0, 8)) {
        const sym = `${coin.symbol.toUpperCase()}USD`;
        onlineOptions.push({
          id: coin.id,
          symbol: sym,
          name: `${coin.name} (${coin.symbol.toUpperCase()}/USD)`,
          type: "crypto",
          pipOrStep: 0.01,
          pipValuePerLot: 1,
          fromSearch: true
        });
      }
    }

    if (fxRes.status === "fulfilled" && fxRes.value.ok) {
      const currencies = await fxRes.value.json();
      for (const [code, label] of Object.entries(currencies)) {
        if (code.includes(upper) || String(label).toUpperCase().includes(upper)) {
          onlineOptions.push({
            id: `fx-${code.toLowerCase()}`,
            symbol: `${code}USD`,
            name: `${label} (${code}/USD)`,
            type: "forex",
            pipOrStep: 0.0001,
            pipValuePerLot: 10,
            fromSearch: true
          });
        }
      }
    }

    const seen = new Set(localMatches.map((m) => m.symbol.toUpperCase()));
    const merged = [...localMatches];
    for (const item of onlineOptions) {
      if (!seen.has(item.symbol.toUpperCase())) {
        seen.add(item.symbol.toUpperCase());
        merged.push(item);
      }
    }

    onResults(merged.slice(0, 15));
  } catch (err) {
    if (err.name !== "AbortError") {
      onResults(localMatches);
    }
  }
}

// Purely offline limit-entry lot calculation (no price loader)
export function calculateLimitLot({
  balance,
  riskPercent,
  limitPrice,
  stopLossPrice,
  pipValuePerLot = 10
}) {
  const bal = Number(balance) || 0;
  const riskPct = Number(riskPercent) || 0;
  const entry = Number(limitPrice) || 0;
  const sl = Number(stopLossPrice) || 0;
  const pipVal = Number(pipValuePerLot) || 10;

  const riskAmount = bal * (riskPct / 100);
  const priceDistance = entry > 0 && sl > 0 ? Math.abs(entry - sl) : 0;
  const lotSize = priceDistance > 0 && pipVal > 0 ? riskAmount / (priceDistance * pipVal) : 0;

  return {
    entryType: "limit",
    riskAmount: Number(riskAmount.toFixed(2)),
    priceDistance: Number(priceDistance.toFixed(5)),
    lotSize: Number(lotSize.toFixed(2)),
    highRiskWarning: riskPct > 0.8
  };
}

// Fetches live Red (high), Yellow (medium/low), and Bank Holiday events
// for currencies in your pairs, with automatic localStorage fallback.
export async function loadPairEconomicNews({
  endpoint = "/api/news",
  pairs = getSavedPairs(),
  impactFilter = "all", // "all" | "red" | "yellow" | "holiday"
  currencyFilter = "ALL",
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
}) {
  const watched = getWatchedCurrencies(pairs);
  let payload = null;
  let offlineFallback = false;

  if (navigator.onLine) {
    try {
      const qs = encodeURIComponent(watched.join(","));
      const res = await fetch(`${endpoint}?currencies=${qs}`, { cache: "no-store" });
      if (res.ok) {
        payload = await res.json();
        localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // Fall back to cached news below
    }
  }

  if (!payload) {
    offlineFallback = true;
    try {
      payload = JSON.parse(localStorage.getItem(NEWS_STORAGE_KEY) || "null");
    } catch {
      payload = null;
    }
  }

  const rawEvents = Array.isArray(payload?.events) ? payload.events : [];
  const watchedSet = new Set(watched);

  const items = rawEvents
    .filter((ev) => watchedSet.has(String(ev.currency || "").toUpperCase()))
    .filter((ev) => (impactFilter === "all" ? true : ev.tag === impactFilter))
    .filter((ev) =>
      currencyFilter === "ALL" ? true : String(ev.currency || "").toUpperCase() === currencyFilter
    )
    .map((ev) => {
      const date = new Date(ev.timeUtc);
      const localTime =
        ev.tag === "holiday" || Number.isNaN(date.getTime())
          ? "All Day"
          : new Intl.DateTimeFormat(undefined, {
              timeZone,
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            }).format(date);

      return {
        ...ev,
        localTime
      };
    });

  return {
    watchedCurrencies: watched,
    updatedAt: payload?.updatedAt || null,
    offlineFallback,
    events: items
  };
}
