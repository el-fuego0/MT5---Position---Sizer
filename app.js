/**
 * MT5 Position Sizer PWA - Version 19
 * - Manual limit-order workflow (background live price loader removed for zero-lag execution)
 * - Instant offline symbol lookup + live CoinGecko & Frankfurter API symbol search when online
 * - Dedicated News tab filtered by active/saved pairs
 * - Strictly centered 0.80% account risk threshold warning modal
 * - Service Worker v19 cache management
 */

const RISK_THRESHOLD_PERCENT = 0.8;

const LOCAL_SYMBOLS = [
  { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', contractSize: 1, tickSize: 0.01, base: 'BTC', quote: 'USD', category: 'CRYPTO' },
  { symbol: 'ETHUSD', name: 'Ethereum / US Dollar', contractSize: 1, tickSize: 0.01, base: 'ETH', quote: 'USD', category: 'CRYPTO' },
  { symbol: 'SOLUSD', name: 'Solana / US Dollar', contractSize: 1, tickSize: 0.01, base: 'SOL', quote: 'USD', category: 'CRYPTO' },
  { symbol: 'XAUUSD', name: 'Gold / US Dollar', contractSize: 100, tickSize: 0.01, base: 'XAU', quote: 'USD', category: 'METAL' },
  { symbol: 'EURUSD', name: 'Euro / US Dollar', contractSize: 100000, tickSize: 0.0001, base: 'EUR', quote: 'USD', category: 'FOREX' },
  { symbol: 'GBPUSD', name: 'British Pound / US Dollar', contractSize: 100000, tickSize: 0.0001, base: 'GBP', quote: 'USD', category: 'FOREX' },
  { symbol: 'USDJPY', name: 'US Dollar / Japanese Yen', contractSize: 100000, tickSize: 0.01, base: 'USD', quote: 'JPY', category: 'FOREX' },
  { symbol: 'US30', name: 'Dow Jones Industrial Average', contractSize: 1, tickSize: 1.0, base: 'USD', quote: 'USD', category: 'INDEX' },
  { symbol: 'NAS100', name: 'Nasdaq 100 Index', contractSize: 1, tickSize: 0.25, base: 'USD', quote: 'USD', category: 'INDEX' }
];

const ECONOMIC_EVENTS = [
  { currencies: ['USD'], title: 'FOMC Rate Decision & Statement', time: '14:00 EST', impact: 'HIGH' },
  { currencies: ['USD'], title: 'US Core CPI (MoM)', time: '08:30 EST', impact: 'HIGH' },
  { currencies: ['EUR'], title: 'ECB Monetary Policy Press Conference', time: '08:45 EST', impact: 'HIGH' },
  { currencies: ['GBP'], title: 'BoE Official Bank Rate Summary', time: '07:00 EST', impact: 'HIGH' },
  { currencies: ['JPY'], title: 'BoJ Policy Rate & Outlook Report', time: '23:00 EST', impact: 'HIGH' },
  { currencies: ['BTC', 'ETH', 'SOL'], title: 'US Spot ETF Flow & Liquidity Window', time: '16:00 EST', impact: 'MEDIUM' },
  { currencies: ['XAU', 'USD'], title: 'US 10-Year Treasury Yield Auction', time: '13:00 EST', impact: 'MEDIUM' }
];

let selectedInstrument = LOCAL_SYMBOLS[0];

// Register Service Worker v19
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// DOM References
const symbolInput = document.getElementById('symbol-search');
const symbolDropdown = document.getElementById('symbol-dropdown');
const metaSymbol = document.getElementById('meta-symbol');
const metaContract = document.getElementById('meta-contract');
const metaTick = document.getElementById('meta-tick');

const balanceInput = document.getElementById('account-balance');
const riskInput = document.getElementById('risk-percent');
const entryInput = document.getElementById('entry-price');
const slInput = document.getElementById('stop-loss');
const slDistanceText = document.getElementById('sl-distance-text');
const slBarFill = document.getElementById('sl-bar-fill');

const calculateBtn = document.getElementById('calculate-btn');
const resLots = document.getElementById('res-lots');
const resRiskUsd = document.getElementById('res-risk-usd');
const resEffectiveRisk = document.getElementById('res-effective-risk');

const riskModal = document.getElementById('risk-modal');
const riskModalText = document.getElementById('risk-modal-text');
const modalAdjustBtn = document.getElementById('modal-adjust-btn');
const modalAckBtn = document.getElementById('modal-ack-btn');

const newsFilter = document.getElementById('news-pair-filter');
const newsList = document.getElementById('news-list');

// Tab Switching
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-content').forEach((panel) => panel.classList.remove('active'));

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(`tab-${target}`)?.classList.add('active');

    if (target === 'news') {
      renderNews();
    }
  });
});

// Symbol Selection & Instant Local + Online Search (CoinGecko & Frankfurter)
function selectInstrument(item) {
  selectedInstrument = item;
  if (symbolInput) symbolInput.value = item.symbol;
  if (metaSymbol) metaSymbol.textContent = item.symbol;
  if (metaContract) metaContract.textContent = `Contract: ${item.contractSize}`;
  if (metaTick) metaTick.textContent = `Tick: ${item.tickSize}`;
  symbolDropdown?.classList.add('hidden');
  updateStopLossBar();
  renderNews();
}

function renderSymbolDropdown(items) {
  if (!symbolDropdown) return;
  if (!items.length) {
    symbolDropdown.classList.add('hidden');
    return;
  }
  symbolDropdown.innerHTML = '';
  items.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'dropdown-item';
    row.innerHTML = `<span><strong>${item.symbol}</strong> — ${item.name}</span> <small>${item.category}</small>`;
    row.addEventListener('click', () => selectInstrument(item));
    symbolDropdown.appendChild(row);
  });
  symbolDropdown.classList.remove('hidden');
}

let searchDebounce;
symbolInput?.addEventListener('input', (e) => {
  const query = e.target.value.trim().toUpperCase();
  if (!query) {
    renderSymbolDropdown(LOCAL_SYMBOLS);
    return;
  }

  const localMatches = LOCAL_SYMBOLS.filter(
    (s) => s.symbol.includes(query) || s.name.toUpperCase().includes(query)
  );
  renderSymbolDropdown(localMatches);

  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(async () => {
    if (!navigator.onLine || query.length < 2) return;
    try {
      const [cgRes, fxRes] = await Promise.allSettled([
        fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`).then((r) => r.json()),
        fetch(`https://api.frankfurter.dev/v1/currencies`).then((r) => r.json())
      ]);

      const merged = [...localMatches];

      if (cgRes.status === 'fulfilled' && Array.isArray(cgRes.value?.coins)) {
        cgRes.value.coins.slice(0, 6).forEach((coin) => {
          const base = coin.symbol.toUpperCase();
          const sym = `${base}USD`;
          if (!merged.some((x) => x.symbol === sym)) {
            merged.push({
              symbol: sym,
              name: `${coin.name} / US Dollar`,
              contractSize: 1,
              tickSize: 0.01,
              base,
              quote: 'USD',
              category: 'CRYPTO'
            });
          }
        });
      }

      if (fxRes.status === 'fulfilled' && fxRes.value && typeof fxRes.value === 'object') {
        Object.entries(fxRes.value).forEach(([code, fullName]) => {
          if (code !== 'USD' && (code.includes(query) || String(fullName).toUpperCase().includes(query))) {
            const sym = `${code}USD`;
            if (!merged.some((x) => x.symbol === sym)) {
              merged.push({
                symbol: sym,
                name: `${fullName} / US Dollar`,
                contractSize: 100000,
                tickSize: code === 'JPY' ? 0.01 : 0.0001,
                base: code,
                quote: 'USD',
                category: 'FOREX'
              });
            }
          }
        });
      }

      renderSymbolDropdown(merged);
    } catch (_) {
      // Offline fallback already displayed
    }
  }, 250);
});

symbolInput?.addEventListener('focus', () => {
  renderSymbolDropdown(LOCAL_SYMBOLS);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrapper')) {
    symbolDropdown?.classList.add('hidden');
  }
});

// Simplified Stop-Loss Distance Indicator Bar
function updateStopLossBar() {
  const entry = parseFloat(entryInput?.value) || 0;
  const sl = parseFloat(slInput?.value) || 0;
  if (entry <= 0 || sl <= 0) {
    if (slDistanceText) slDistanceText.textContent = '0.00 pts (0.00%)';
    if (slBarFill) slBarFill.style.width = '0%';
    return;
  }

  const diff = Math.abs(entry - sl);
  const pct = (diff / entry) * 100;
  if (slDistanceText) slDistanceText.textContent = `${diff.toFixed(4)} pts (${pct.toFixed(2)}%)`;
  if (slBarFill) {
    slBarFill.style.width = `${Math.min(pct * 20, 100)}%`;
  }
}

entryInput?.addEventListener('input', updateStopLossBar);
slInput?.addEventListener('input', updateStopLossBar);

// Position Size Calculation + Centered 0.80% Risk Threshold Modal
function calculatePositionSize() {
  const balance = parseFloat(balanceInput?.value) || 0;
  const riskPct = parseFloat(riskInput?.value) || 0;
  const entry = parseFloat(entryInput?.value) || 0;
  const sl = parseFloat(slInput?.value) || 0;

  if (balance <= 0 || riskPct <= 0 || entry <= 0 || sl <= 0 || entry === sl) {
    return;
  }

  const targetRiskUsd = balance * (riskPct / 100);
  const stopDistance = Math.abs(entry - sl);
  const lossPerLot = stopDistance * selectedInstrument.contractSize;
  const rawLots = targetRiskUsd / lossPerLot;
  const lots = Math.max(0.01, Math.round(rawLots * 100) / 100);

  const actualRiskUsd = lots * lossPerLot;
  const effectiveRiskPct = (actualRiskUsd / balance) * 100;

  if (resLots) resLots.textContent = lots.toFixed(2);
  if (resRiskUsd) resRiskUsd.textContent = `$${actualRiskUsd.toFixed(2)}`;
  if (resEffectiveRisk) resEffectiveRisk.textContent = `${effectiveRiskPct.toFixed(2)}%`;

  if (effectiveRiskPct > RISK_THRESHOLD_PERCENT) {
    if (riskModalText) {
      riskModalText.innerHTML = `Calculated lot size (<strong>${lots.toFixed(2)}</strong>) exposes <strong>${effectiveRiskPct.toFixed(2)}%</strong> of your account, exceeding the <strong>0.80%</strong> threshold.`;
    }
    riskModal?.classList.remove('hidden');
  }
}

calculateBtn?.addEventListener('click', calculatePositionSize);

modalAdjustBtn?.addEventListener('click', () => {
  riskModal?.classList.add('hidden');
  riskInput?.focus();
});

modalAckBtn?.addEventListener('click', () => {
  riskModal?.classList.add('hidden');
});

// Dedicated News Tab Rendering
function renderNews() {
  if (!newsList) return;
  const mode = newsFilter?.value || 'ACTIVE';
  const filtered = ECONOMIC_EVENTS.filter((ev) => {
    if (mode === 'ALL') return true;
    if (mode === 'ACTIVE') {
      return ev.currencies.includes(selectedInstrument.base) || ev.currencies.includes(selectedInstrument.quote);
    }
    return ev.currencies.includes(mode);
  });

  if (!filtered.length) {
    newsList.innerHTML = '<div class="news-empty">No scheduled high-impact events for this pair.</div>';
    return;
  }

  newsList.innerHTML = filtered
    .map(
      (ev) => `
      <div class="news-item">
        <div class="news-item-meta">
          <strong>${ev.currencies.join(' / ')}</strong> • <span>${ev.time}</span> • <span>${ev.impact}</span>
        </div>
        <div class="news-item-title">${ev.title}</div>
      </div>`
    )
    .join('');
}

newsFilter?.addEventListener('change', renderNews);
renderNews();
