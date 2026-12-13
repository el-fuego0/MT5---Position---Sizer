const STORAGE_KEY = "sizer_custom_pairs_v1";

const DEFAULT_PAIRS = [
  { id: "btcusd", symbol: "BTCUSD", name: "Bitcoin / US Dollar", type: "crypto", pipOrStep: 1 },
  { id: "ethusd", symbol: "ETHUSD", name: "Ethereum / US Dollar", type: "crypto", pipOrStep: 0.1 },
  { id: "eurusd", symbol: "EURUSD", name: "Euro / US Dollar", type: "forex", pipOrStep: 0.0001 }
];

let cachedCurrencies = null;
let activeSearchController = null;

function getSavedPairs() {
  try {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return [...DEFAULT_PAIRS, ...custom];
  } catch {
    return [...DEFAULT_PAIRS];
  }
}

function saveCustomPair(item) {
  const custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (!custom.some((p) => p.symbol.toUpperCase() === item.symbol.toUpperCase())) {
    custom.push(item);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  }
}

// 1. Instant local match + online search fallback for unsaved tokens/currencies
async function searchSymbols(query, onResults) {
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

  // Show local matches immediately
  onResults(localMatches);

  // If offline or too short, stay local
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
            fromSearch: true
          });
        }
      }
    }

    // Merge without duplicates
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

// 2. Purely offline calculation with manual/limit price + stop-loss + risk check
function calculateOfflinePosition({ balance, riskPercent, entryPrice, stopLossPrice, pipValuePerLot = 10 }) {
  const riskAmount = balance * (riskPercent / 100);
  const priceDistance = Math.abs(entryPrice - stopLossPrice);
  const lotSize = priceDistance > 0 && pipValuePerLot > 0 ? riskAmount / (priceDistance * pipValuePerLot) : 0;
  const highRiskWarning = riskPercent > 0.8;

  return {
    riskAmount,
    priceDistance,
    lotSize: Number(lotSize.toFixed(2)),
    highRiskWarning
  };
}
