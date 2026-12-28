/* Unified searchable selection UI for El_fuego's MT5 Position Sizer. Native selects remain the data source. */
(() => {
  const css = `
  .native-select-proxy{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;left:-9999px!important}
  .select-ui-trigger{width:100%;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.09);background:#18181D;color:#F4F4F5;font:inherit;font-size:13.5px;font-weight:600;min-height:42px;cursor:pointer;transition:none}
  .select-ui-trigger:hover{border-color:rgba(212,175,55,.35)}
  .select-ui-trigger:active{transform:scale(.99)}
  .select-ui-trigger:focus-visible{outline:2px solid #D4AF37;outline-offset:2px}
  .select-ui-trigger .sui-value{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .select-ui-trigger .sui-chevron{color:#A1A1AA;font-size:14px;flex:none;transition:transform .16s}
  .select-ui-trigger.compact{padding:6px 10px;min-height:32px;border-radius:8px;font-size:12px;font-weight:700;background:var(--surface-2,#18181D);border-color:var(--line,#34343C);width:auto}
  .select-ui-layer{position:fixed;inset:0;z-index:2147483000;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:16px;border:0;border-radius:0;background:rgba(0,0,0,.82);color:#F4F4F5;display:none;align-items:center;justify-content:center;overflow-y:auto;backdrop-filter:none;-webkit-backdrop-filter:none}
  .select-ui-layer[open]{display:flex}
  .select-ui-layer::backdrop{background:transparent}
  .select-ui-sheet{width:min(100%,480px);max-height:min(82dvh,640px);margin:auto;display:flex;flex-direction:column;overflow:hidden;background:#141418;color:#F4F4F5;border:1px solid rgba(212,175,55,.22);border-radius:18px;padding:16px;box-shadow:0 18px 50px #000b;animation:none}
  @keyframes sui-in{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
  .sui-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
  .sui-title{font-weight:750;font-size:14px;letter-spacing:.2px}
  .sui-close{border:1px solid rgba(255,255,255,.09);background:#18181D;color:#A1A1AA;border-radius:9px;width:32px;height:32px;font-size:18px;display:grid;place-items:center;cursor:pointer}
  .sui-close:hover{color:#F4F4F5;border-color:rgba(212,175,55,.35)}
  .sui-search{width:100%;border:1px solid rgba(255,255,255,.09);background:#101014;color:#F4F4F5;border-radius:10px;padding:10px 12px;font:inherit;font-size:13.5px;outline:none;margin-bottom:8px}
  .sui-search:focus{border-color:var(--green,#22d38a)}
  .sui-list{overflow:auto;overscroll-behavior:contain;padding:2px 2px 6px}
  .sui-group{padding:10px 4px 5px;color:#A1A1AA;font-size:10px;font-weight:750;letter-spacing:.9px;text-transform:uppercase}
  .sui-option{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;border:1px solid transparent;background:#18181D;color:#F4F4F5;border-radius:10px;padding:10px 12px;margin:4px 0;font:inherit;font-size:13.5px;min-height:42px;cursor:pointer;transition:none}
  .sui-option:hover{background:#211d12;border-color:rgba(212,175,55,.35)}
  .sui-option.selected{border-color:rgba(212,175,55,.4);background:#211d12;color:#F3D27A}
  .sui-check{color:var(--green,#22d38a);font-weight:800;font-size:14px}
  .sui-empty{text-align:center;color:#A1A1AA;padding:24px 8px;font-size:13px}
  :root[data-theme="light"] .select-ui-trigger{background:#FFFFFF;color:#202A35;border-color:#D9DEE5}
  :root[data-theme="light"] .select-ui-trigger.compact{background:transparent;color:#806018;border-color:transparent}
  :root[data-theme="light"] .select-ui-layer{background:rgba(30,42,54,.34);color:#202A35}
  :root[data-theme="light"] .select-ui-sheet{background:#FFFFFF;color:#202A35;border-color:#D9DEE5;box-shadow:0 18px 50px rgba(25,38,52,.18)}
  :root[data-theme="light"] .sui-close,:root[data-theme="light"] .sui-search,:root[data-theme="light"] .sui-option{background:#F6F7F9;color:#202A35;border-color:#D9DEE5}
  :root[data-theme="light"] .sui-option.selected{background:#F5EEDB;color:#806018;border-color:#DCCB9D}
  :root[data-theme="light"] .sui-group,:root[data-theme="light"] .sui-empty{color:#667384}
  :root[data-theme="dark"] .sui-option.selected{background:rgba(212,175,55,.12);color:#F3D27A;border-color:rgba(212,175,55,.4)}
  :root[data-theme="dark"] .sui-search:focus{border-color:#D4AF37}
  #positionSizeContent .b-balance-combo .select-ui-trigger.compact{min-height:30px;padding:4px 5px;background:transparent;border:0;color:var(--ef-accent,#D4AF37);font-size:10px;font-weight:800;}
  #positionSizeContent .b-balance-combo .select-ui-trigger.compact .sui-chevron{font-size:11px;color:var(--ef-muted,#A1A1AA)}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const layer = document.createElement('dialog');
  layer.className = 'select-ui-layer';
  layer.innerHTML = '<div class="select-ui-sheet" role="dialog" aria-modal="true"><div class="sui-head"><div class="sui-title">Choose an option</div><button type="button" class="sui-close" aria-label="Close">×</button></div><input class="sui-search" type="search" placeholder="Filter options…" autocomplete="off"><div class="sui-list"></div></div>';
  document.body.append(layer);

  const list = layer.querySelector('.sui-list');
  const search = layer.querySelector('.sui-search');
  const title = layer.querySelector('.sui-title');
  let active = null;

  function optionsFor(sel) {
    return [...sel.options].filter(o => !o.disabled).map(o => ({
      value: o.value,
      label: o.textContent.trim(),
      group: o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.label : ''
    }));
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function paint() {
    if (!active) return;
    const q = search.value.trim().toLowerCase();
    const opts = optionsFor(active).filter(o => (o.label + ' ' + o.value + ' ' + o.group).toLowerCase().includes(q));
    let html = '', last = null;
    for (const o of opts) {
      if (o.group !== last && o.group) {
        html += `<div class="sui-group">${esc(o.group)}</div>`;
        last = o.group;
      } else if (!o.group) last = '';
      const selCls = o.value === active.value ? 'selected' : '';
      html += `<button type="button" class="sui-option ${selCls}" data-value="${esc(o.value)}"><span>${esc(o.label)}</span><span class="sui-check">${o.value === active.value ? '✓' : ''}</span></button>`;
    }
    list.innerHTML = html || '<div class="sui-empty">No matching options</div>';
    list.querySelectorAll('[data-value]').forEach(b => b.addEventListener('click', () => {
      active.value = b.dataset.value;
      active.dispatchEvent(new Event('input', { bubbles: true }));
      active.dispatchEvent(new Event('change', { bubbles: true }));
      sync(active);
      close();
    }));
  }

  let previousOverflow = '';
  function open(sel) {
    active = sel;
    title.textContent = sel.dataset.selectTitle || sel.closest('.field')?.querySelector('label')?.textContent?.trim() || 'Choose an option';
    search.value = '';
    paint();
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!layer.open) layer.showModal();
    if (optionsFor(sel).length > 6) {
      search.style.display = 'block';
      // Keep the keyboard closed until the user deliberately taps the search field.
    } else {
      search.style.display = 'none';
    }
  }

  function close() {
    if (layer.open) layer.close();
    document.body.style.overflow = previousOverflow;
    active = null;
  }

  function sync(sel) {
    const b = sel._selectUiButton;
    if (!b) return;
    const o = sel.selectedOptions[0];
    b.querySelector('.sui-value').textContent = o ? o.textContent.trim() : 'Select…';
  }

  function enhance(sel) {
    if (sel.dataset.selectUi === '1' || sel.classList.contains('hidden') || sel.type === 'hidden') return;
    if (sel.multiple) return;
    sel.dataset.selectUi = '1';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'select-ui-trigger' + (sel.dataset.compact === '1' ? ' compact' : '');
    b.innerHTML = '<span class="sui-value"></span><span class="sui-chevron">⌄</span>';
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      open(sel);
    });
    sel.parentNode.insertBefore(b, sel);
    sel.classList.add('native-select-proxy');
    sel._selectUiButton = b;
    sync(sel);
    sel.addEventListener('change', () => sync(sel));
    const mo = new MutationObserver(() => sync(sel));
    mo.observe(sel, { childList: true, subtree: true, characterData: true });
  }

  function scan(root = document) {
    root.querySelectorAll('select').forEach(sel => {
      if (sel.dataset.selectUi === '1') sync(sel);
      else enhance(sel);
    });
  }

  layer.querySelector('.sui-close').addEventListener('click', close);
  layer.addEventListener('click', e => { if (e.target === layer) close(); });
  layer.addEventListener('close', () => { document.body.style.overflow = previousOverflow; active = null; });
  search.addEventListener('input', paint);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && layer.classList.contains('open')) close(); });
  document.addEventListener('change', e => { if (e.target.matches('select')) sync(e.target); });

  const observer = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType === 1) {
      if (n.matches?.('select')) enhance(n);
      scan(n);
    }
  })));
  observer.observe(document.body, { childList: true, subtree: true });
  scan();
  window.refreshSelectUI = () => scan();
})();
