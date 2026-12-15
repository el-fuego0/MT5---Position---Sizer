const LOCAL_SYMBOLS = [
  { symbol: 'BTCUSD', name: 'Bitcoin / US Dollar', contractSize: 1, tickSize: 0.01, category: 'CRYPTO' },
  { symbol: 'ETHUSD', name: 'Ethereum / US Dollar', contractSize: 1, tickSize: 0.01, category: 'CRYPTO' },
  { symbol: 'SOLUSD', name: 'Solana / US Dollar', contractSize: 1, tickSize: 0.01, category: 'CRYPTO' },
  { symbol: 'XAUUSD', name: 'Gold / US Dollar', contractSize: 100, tickSize: 0.01, category: 'METAL' },
  { symbol: 'EURUSD', name: 'Euro / US Dollar', contractSize: 100000, tickSize: 0.0001, category: 'FOREX' },
  { symbol: 'GBPUSD', name: 'British Pound / US Dollar', contractSize: 100000, tickSize: 0.0001, category: 'FOREX' },
  { symbol: 'USDJPY', name: 'US Dollar / Japanese Yen', contractSize: 100000, tickSize: 0.01, category: 'FOREX' },
  { symbol: 'US30', name: 'Dow Jones Industrial Average', contractSize: 1, tickSize: 1.0, category: 'INDEX' },
  { symbol: 'NAS100', name: 'Nasdaq 100 Index', contractSize: 1, tickSize: 0.25, category: 'INDEX' }
];

const SAMPLE_NEWS = [
  { currency: 'USD', title: 'FOMC Rate Decision & Statement', time: '14:00 EST', impact: 'HIGH' },
  { currency: 'USD', title: 'Core CPI (MoM)', time: '08:30 EST', impact: 'HIGH' },
  { currency: 'EUR', title: 'ECB Monetary Policy Press Conference', time: '08:45 EST', impact: 'HIGH' },
  { currency: 'BTC', title: 'Spot ETF Net Flow & Volatility Window', time: '16:00 EST', impact: 'MED' },
  { currency: 'XAU', title: 'US Treasury Yield Auction & Bullion Demand', time: '13:00 EST', impact: 'MED' }
];

let selectedInstrument = LOCAL_SYMBOLS[0];
const RISK_WARNING_THRESHOLD = 0.8;

// DOM Elements
const symbolInput = document.getElementById('symbol-search');
const symbolDropdown = document.getElementById('symbol-dropdown');
const metaSymbol = document.getElementById('meta-symbol');
const metaContract = document.getElementById('meta-contract');
const metaPip = document.getElementById('meta-pip');

const balanceInput = document.getElementById('account-balance');
const riskInput = document.getElementById('risk-percent');
const entryInput = document.getElementById('entry-price');
const slInput = document.getElementById('stop-loss');
const slDistanceLabel = document.getElementById('sl-distance-label');
const slBarFill = document.getElementById('sl-bar-fill');

const calcBtn = document.getElementById('calculate-btn');
const resLots = document.getElementById('res-lots');
const resRiskUsd = document.getElementById('res-risk-usd');
const resEffectiveRisk = document.getElementById('res-effective-risk');

const riskModal = document.getElementById('risk-modal');
const modalMessage = document.getElementById('modal-message');
const modalAdjustBtn = document.getElementById('modal-adjust-btn');
const modalAckBtn = document.getElementById('modal-ack-btn');

// Register Service Worker v19
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Tab Navigation
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

function selectSymbol(item) {
  selectedInstrument = item;
  symbolInput.value = item.symbol;
  metaSymbol.textContent = item.symbol;
  metaContract.textContent = `Contract: ${item.contractSize}`;
  metaPip.textContent = `Tick: ${item.tickSize}`;
  symbolDropdown.classList.add('hidden');
  updateSlIndicator();
}

function renderDropdown(items) {
  if (!items.length) {
    symbolDropdown.classList.add('hidden');
    return;
  }
  symbolDropdown.innerHTML = '';
  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'dropdown-item';
    div.innerHTML = `<span><strong>${item.symbol}</strong> <small>${item.name}</small></span><small>${item.category}</small>`;
    div.addEventListener('click', () => selectSymbol(item));
    symbolDropdown.appendChild(div);
  });
  symbolDropdown.classList.remove('hidden');
}

// Instant Local + Online Search (CoinGecko & Frankfurter)
let searchTimeout;
symbolInput.addEventListener('input', (e) => {
  const q = e.target.value.trim().toUpperCase();
  if (!q) {
    renderDropdown(LOCAL_SYMBOLS);
    return;
  }

  const localMatches = LOCAL_SYMBOLS.filter(
    s => s.symbol.includes(q) || s.name.toUpperCase().includes(q)
  );
  renderDropdown(localMatches);

  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    if (!navigator.onLine || q.length < 2) return;
    try {
      const [cgRes, fxRes] = await Promise.allSettled([
        fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(q)}`).then(r => r.json()),
        fetch(`https://api.frankfurter.dev/v1/currencies`).then(r => r.json())
      ]);

      const combined = [...localMatches];
      if (cgRes.status === 'fulfilled' && cgRes.value.coins) {
        cgRes.value.coins.slice(0, 5).forEach(c => {
          const sym = `${c.symbol.toUpperCase()}USD`;
          if (!combined.some(x => x.symbol === sym)) {
            combined.push({
              symbol: sym,
              name: `${c.name} / USD`,
              contractSize: 1,
              tickSize: 0.01,
              category: 'CRYPTO (LIVE)'
            });
          }
        });
      }

      if (fxRes.status === 'fulfilled' && fxRes.value) {
        Object.entries(fxRes.value).forEach(([code, name]) => {
          if (code.includes(q) || name.toUpperCase().includes(q)) {
            const pair = `${code}USD`;
            if (code !== 'USD' && !combined.some(x => x.symbol === pair)) {
              combined.push({
                symbol: pair,
                name: `${name} / US Dollar`,
                contractSize: 100000,
                tickSize: code === 'JPY' ? 0.01 : 0.0001,
                category: 'FOREX (LIVE)'
              });
            }
          }
        });
      }
      renderDropdown(combined);
    } catch (_) {
      // Offline fallback already rendered
    }
  }, 250);
});

symbolInput.addEventListener('focus', () => {
  renderDropdown(LOCAL_SYMBOLS);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrapper')) {
    symbolDropdown.classList.add('hidden');
  }
});

function updateSlIndicator() {
  const entry = parseFloat(entryInput.value);
  const sl = parseFloat(slInput.value);
  if (!entry || !sl || entry <= 0) {
    slDistanceLabel.textContent = '0.00 pts (0.00%)';
    slBarFill.style.width = '0%';
    return;
  }
  const diff = Math.abs(entry - sl);
  const pct = (diff / entry) * 100;
  slDistanceLabel.textContent = `${diff.toFixed(4)} pts (${pct.toFixed(2)}%)`;
  const clamped = Math.min(pct * 20, 100);
  slBarFill.style.width = `${clamped}%`;
  slBarFill.style.backgroundColor = pct > 3 ? 'var(--danger)' : pct > 1.5 ? 'var(--warning)' : 'var(--accent)';
}

entryInput.addEventListener('input', updateSlIndicator);
slInput.addEventListener('input', updateSlIndicator);

function calculatePosition() {
  const balance = parseFloat(balanceInput.value) || 0;
  const riskPct = parseFloat(riskInput.value) || 0;
  const entry = parseFloat(entryInput.value) || 0;
  const sl = parseFloat(slInput.value) || 0;

  if (balance <= 0 || riskPct <= 0 || entry <= 0 || sl <= 0 || entry === sl) {
    return;
  }

  const riskUsd = balance * (riskPct / 100);
  const priceDiff = Math.abs(entry - sl);
  const lossPerLot = priceDiff * selectedInstrument.contractSize;
  const rawLots = riskUsd / lossPerLot;
  const lots = Math.max(0.01, Math.round(rawLots * 100) / 100);

  const actualRiskUsd = lots * lossPerLot;
  const effectiveRiskPct = (actualRiskUsd / balance) * 100;

  resLots.textContent = lots.toFixed(2);
  resRiskUsd.textContent = `$${actualRiskUsd.toFixed(2)}`;
  resEffectiveRisk.textContent = `${effectiveRiskPct.toFixed(2)}%`;

  if (effectiveRiskPct > RISK_WARNING_THRESHOLD) {
    modalMessage.innerHTML = `Calculated position (<strong>${lots.toFixed(2)} lots</strong>) exposes <strong>${effectiveRiskPct.toFixed(2)}%</strong> of your account, exceeding the <strong>0.80%</strong> limit.`;
    riskModal.classList.remove('hidden');
  }
}

calcBtn.addEventListener('click', calculatePosition);

modalAdjustBtn.addEventListener('click', () => {
  riskModal.classList.add('hidden');
  riskInput.focus();
});

modalAckBtn.addEventListener('click', () => {
  riskModal.classList.add('hidden');
});

// News Tab Rendering
const newsFilter = document.getElementById('news-filter');
const newsList = document.getElementById('news-list');

function renderNews(filter = 'ALL') {
  const filtered = filter === 'ALL' ? SAMPLE_NEWS : SAMPLE_NEWS.filter(n => n.currency === filter);
  newsList.innerHTML = filtered.map(item => `
    <div class="news-item">
      <div class="news-item-top">
        <span><strong>${item.currency}</strong> • ${item.time}</span>
        <span class="${item.impact === 'HIGH' ? 'impact-high' : 'impact-med'}">${item.impact} IMPACT</span>
      </div>
      <div>${item.title}</div>
    </div>
  `).join('');
}

newsFilter.addEventListener('change', (e) => renderNews(e.target.value));
renderNews();
