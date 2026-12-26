// WealthFlow Charts — UI, chart drawing and signal labels.
(function () {
  const C = window.WF_CONFIG, I18N = window.WF_I18N, LW = window.LightweightCharts;
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  // The main WealthFlow app passes the live holdings as ?assets=DOT.c,PANW.u,CHG.t,GOLD.g so new buys show up here by themselves.
  if (qs.get('assets')) {
    const CLS = { c: 'crypto', u: 'us', t: 'th', g: 'gold' }, PALETTE = ['#e6007a', '#3253dc', '#0a7a44', '#c8102e', '#7c3aed', '#0e7490', '#b45309', '#2d3748'];
    const known = Object.fromEntries(C.ASSETS.map(a => [a.id + '.' + a.cls, a]));
    const list = qs.get('assets').split(',').map(x => x.trim()).filter(Boolean).map((tok, i) => {
      const [id, k] = tok.toUpperCase().split('.'), cls = CLS[(k || '').toLowerCase()];
      if (!id || !cls || !/^[A-Z0-9-]{1,12}$/.test(id)) return null;
      if (known[id + '.' + cls]) return known[id + '.' + cls];
      if (cls === 'gold') return C.ASSETS.find(a => a.cls === 'gold');
      const color = PALETTE[i % PALETTE.length];
      if (cls === 'crypto') return { id, name: id, cls, source: 'binance', symbol: id + 'USDT', kucoin: id + '-USDT', venue: 'Crypto', color };
      return { id, name: id, cls, source: 'yahoo', symbol: cls === 'th' ? id + '.BK' : id, venue: 'Dime', color };
    }).filter(Boolean);
    const order = ['crypto', 'us', 'th', 'gold'];
    if (list.length) C.ASSETS = [...new Map(list.map(a => [a.id + a.cls, a])).values()].sort((a, b) => order.indexOf(a.cls) - order.indexOf(b.cls));
  }
  // Bitcoin is always listed after the held coins: it is the market filter for crypto, even when not held.
  if (!C.ASSETS.some(a => a.id === 'BTC' && a.cls === 'crypto')) {
    const rest = C.ASSETS.filter(a => a.cls !== 'crypto');
    C.ASSETS = [...C.ASSETS.filter(a => a.cls === 'crypto'), { id: 'BTC', name: 'Bitcoin', cls: 'crypto', source: 'binance', symbol: 'BTCUSDT', kucoin: 'BTC-USDT', venue: 'Reference', color: '#f7931a', ref: true }, ...rest];
  }
  // Look: light, dark (navy), black or auto; the same choice as the app (saved under wf-theme).
  const setLook = v => { const k = v === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : v, d = document.documentElement; d.dataset.theme = k === 'light' ? 'light' : 'dark'; if (k === 'black') d.dataset.tone = 'black'; else delete d.dataset.tone; try { localStorage.setItem('wf-theme', v); } catch (e) {} return k; };
  if (['light', 'dark', 'black', 'auto'].includes(qs.get('theme'))) setLook(qs.get('theme'));
  if (qs.get('lang') === 'th' || qs.get('lang') === 'en') { try { localStorage.setItem('wf-lang', qs.get('lang')); } catch (e) {} }
  const DEMO = qs.has('demo');
  const TF_SEC = { '15m': 900, '30m': 1800, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800, '1M': 2678400 };
  const TESTED = { crypto: ['4h', '1d'], us: ['1d'], th: [], gold: ['1d'] };
  // Basic indicators that passed the 25 Dec 2026 test, by class|timeframe (research/basic-summary.md). Anything absent gets no coloured signal.
  const BASIC_PASS = { emaRegime: ['crypto|1d', 'crypto|4h'], emaWeak: ['crypto|1d'], bbLow: [] } /* stock EMA20/50 and Bollinger demoted: edge too small after costs, see audit-summary.md */;
  const passed = k => BASIC_PASS[k].includes(asset().cls + '|' + S.tf);
  // Market filter for coins: trend score only counts while BTC is above its EMA200 (research/upgrade-summary.md, U11).
  const BTC = { id: 'BTC', source: 'binance', symbol: 'BTCUSDT', kucoin: 'BTC-USDT' };
  const CLASSES = ['crypto', 'us', 'th', 'gold'];

  const store = {
    get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const S = {
    lang: store.get('wf-lang', 'th'),
    theme: document.documentElement.dataset.tone || document.documentElement.dataset.theme || 'light',
    cat: 'all',
    asset: (qs.get('asset') || store.get('wf-chart-asset', C.ASSETS[0].id)).toUpperCase(),
    tf: qs.get('tf') || store.get('wf-chart-tf', C.DEFAULT_TF),
    bars: null, req: 0,
    basic: (store.get('wf-basic', '') || '').split(',').filter(Boolean)
  };
  if (!C.ASSETS.some(a => a.id === S.asset)) S.asset = C.ASSETS[0].id;
  if (!TF_SEC[S.tf]) S.tf = C.DEFAULT_TF;

  // Phone layout: same breakpoint as css/charts.css.
  const phone = window.matchMedia('(max-width:860px)');
  let evOpen = false;
  phone.addEventListener('change', () => { if (S.bars) draw(); });
  // Bring the selected item into view inside its own row, without moving the page.
  const reveal = box => { const on = box.querySelector('.on'); if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; };
  // A badge goes away the first time its button is pressed (remembered on this device), or after 3 days.
  const seen = () => store.get('wf-seen-new', '').split(',');
  const markSeen = k => { const id = k + '@' + ((C.NEW || {})[k] || ''); if (isNew(k)) store.set('wf-seen-new', [...seen().filter(Boolean), id].slice(-40).join(',')); };
  const isNew = k => { if (seen().includes(k + '@' + ((C.NEW || {})[k] || ''))) return false; const age = Date.now() - Date.parse(((C.NEW || {})[k] || '') + 'T00:00:00+07:00'); return age >= 0 && age < 3 * 864e5; };
  const dateTxt = d => new Date(d + 'T12:00:00+07:00').toLocaleDateString(S.lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const badge = k => isNew(k) ? `<em class="new" title="${t('appUpd')} ${dateTxt(C.NEW[k])}">${t('isNew')}</em>` : '';
  const t = k => I18N[S.lang][k] || k;
  const asset = () => C.ASSETS.find(a => a.id === S.asset);
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const fmt = v => {
    if (v === 0) return '0';
    const a = Math.abs(v), d = a >= 1000 ? 2 : a >= 10 ? 2 : a >= 1 ? 3 : a >= 0.01 ? 4 : 6;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const currency = a => a.cls === 'th' ? '฿' : '$';

  // ---------- static text, toggles ----------
  function applyText() {
    document.documentElement.lang = S.lang;
    $('appUpd').textContent = `${t('appUpd')} ${dateTxt(Object.values(C.NEW).sort().pop())}`;
    document.querySelector('meta[name=theme-color]').content = css('--bg');
    document.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang));
    document.querySelectorAll('[data-theme-btn]').forEach(b => { const on = b.dataset.themeBtn === S.theme; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t(b.dataset.themeBtn)); });
    document.querySelectorAll('[data-app]').forEach(a => { a.href = C.APP_URL + a.dataset.app; });
    $('upd').textContent = t('updated') + ' ' + new Date().toLocaleTimeString(S.lang === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const lg = [['var(--accent)', 'lgBand', '.5'], ['var(--up)', 'lgSt', '1']];
    if (asset().cls === 'us') lg.push(['var(--accent)', 'lgCrsi', '1']);
    if (asset().cls !== 'gold') lg.push(['var(--muted)', 'lgVol', '.5']);
    if (S.basic.includes('ema')) lg.push(['#d4a72c', 'EMA 20', '1'], ['#e07b39', 'EMA 50', '1'], ['#ec4899', 'EMA 200', '1']);
    if (S.basic.includes('bb')) lg.push(['#8b5cf6', 'bBb', '1']);
    $('legend').innerHTML = lg.map(([c, k, o]) => `<span><i style="background:${c};opacity:${o}"></i>${t(k)}</span>`).join('');
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { S.lang = b.dataset.lang; store.set('wf-lang', S.lang); renderAll(false); });
  // Inside WealthFlow the app's own design picker replaces the three colour dots (look.js is added when the page is copied into the app).
  if (window.WFLook) {
    const box = document.querySelector('.looks'), btn = document.createElement('button'); btn.type = 'button'; btn.className = 'iconbtn'; btn.setAttribute('aria-haspopup', 'dialog');
    btn.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.3 0 2-.9 2-2 0-1.2-.9-1.6-.9-2.6 0-1 .8-1.7 1.9-1.7h2a4 4 0 0 0 4-4C21 6.3 17 3 12 3z"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="12" r="1.3"/><circle cx="9.8" cy="7.9" r="1.3"/><circle cx="14.5" cy="7.5" r="1.3"/></g></svg>';
    box.replaceWith(btn); btn.setAttribute('aria-label', S.lang === 'en' ? 'App design' : 'ดีไซน์ของแอป');
    window.WFLook({ btn, lang: () => S.lang, still: () => store.get('wf_motion', 'on') === 'off', changed: () => { const d = document.documentElement.dataset; S.theme = d.tone || d.theme; renderAll(false); } });
  }
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.onclick = () => {
    S.theme = setLook(b.dataset.themeBtn); renderAll(false);
  });

  // ---------- category tabs, asset chips, timeframes ----------
  function renderNav() {
    const count = c => C.ASSETS.filter(a => c === 'all' || a.cls === c).length;
    $('cats').innerHTML = ['all', ...CLASSES].filter(c => count(c))
      .map(c => `<button data-cat="${c}" class="${S.cat === c ? 'on' : ''}">${t(c)}<small>${count(c)}</small></button>`).join('');
    $('cats').querySelectorAll('button').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; renderNav(); });

    $('assets').innerHTML = C.ASSETS.filter(a => S.cat === 'all' || a.cls === S.cat).map(a =>
      `<button class="as ${a.id === S.asset ? 'on' : ''}" role="tab" aria-selected="${a.id === S.asset}" data-id="${a.id}"><i style="background:${a.color}">${a.label || a.id[0]}</i>${a.cls === 'gold' && S.lang === 'th' ? 'ทองคำ' : a.id}${a.ref ? badge('BTC') : ''}<small>${a.cls === 'th' ? t('th') : a.venue}</small></button>`).join('');
    $('assets').querySelectorAll('.as').forEach(b => b.onclick = () => { markSeen(b.dataset.id); open(b.dataset.id); });

    const BASIC = [['ema', 'bEma', '#d4a72c'], ['bb', 'bBb', '#8b5cf6'], ['rsi', 'bRsi', '#0ea5a4'], ['macd', 'bMacd', '#f97316']];
    $('basic').innerHTML = `<span class="lbl">${t('basicLbl')}</span>` + BASIC.map(([k, l, c]) =>
      `<button data-b="${k}" class="${S.basic.includes(k) ? 'on' : ''}" aria-pressed="${S.basic.includes(k)}"><i style="${S.basic.includes(k) ? 'background:' + c : ''}"></i>${t(l).split(' ')[0]}<span class="wide">${t(l).slice(t(l).split(' ')[0].length)}</span>${badge(k)}</button>`).join('');
    $('basic').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.b; markSeen(k); S.basic = S.basic.includes(k) ? S.basic.filter(x => x !== k) : [...S.basic, k];
      store.set('wf-basic', S.basic.join(',')); applyText(); renderNav(); if (S.bars) draw();
    });

    $('tf').innerHTML = C.TIMEFRAMES.map(f => `<button data-tf="${f.id}" class="${f.id === S.tf ? 'on' : ''}"><span class="wide">${f[S.lang]}</span><span class="slim">${f[S.lang + 'Short'] || f[S.lang]}</span></button>`).join('');
    $('tf').querySelectorAll('button').forEach(b => b.onclick = () => { S.tf = b.dataset.tf; store.set('wf-chart-tf', S.tf); renderNav(); load(); });
    ['cats', 'assets', 'tf'].forEach(k => reveal($(k)));
  }

  // ---------- chart ----------
  let chart = null;
  function newChart() {
    if (chart) { chart.remove(); chart = null; }
    chart = LW.createChart($('chart'), {
      autoSize: true,
      layout: { background: { type: 'solid', color: css('--panel') }, textColor: css('--muted'), fontFamily: 'Inter, "IBM Plex Sans Thai", system-ui, sans-serif', fontSize: phone.matches ? 10 : 11,
        panes: { separatorColor: css('--line'), separatorHoverColor: css('--chip') }, attributionLogo: false },
      grid: { vertLines: { color: 'transparent' }, horzLines: { color: css('--line') } },
      rightPriceScale: { borderColor: css('--line') },
      timeScale: { borderColor: css('--line'), timeVisible: !['1d', '1w', '1M'].includes(S.tf), secondsVisible: false, rightOffset: phone.matches ? 7 : 4 },
      crosshair: { mode: 0 },
      // A vertical swipe that starts on the chart scrolls the page; sideways swipes and pinches still move the chart.
      handleScroll: { vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: { time: true, price: !phone.matches } }
    });
    return chart;
  }

  function showState(title, sub) {
    $('stateTitle').textContent = title; $('stateSub').textContent = sub || '';
    $('state').classList.add('show');
  }

  async function load() {
    const a = asset(), my = ++S.req;
    store.set('wf-chart-asset', a.id);
    $('logo').style.background = a.color; $('logo').textContent = a.label || a.id.slice(0, 2);
    $('symName').textContent = a.source === 'binance' ? `${a.id} / USDT` : (a.cls === 'gold' ? (S.lang === 'th' ? 'ทองคำ' : 'Gold') : a.id);
    $('symSub').textContent = `${S.lang === 'th' && a.nameTh ? a.nameTh : a.name} · ${a.ref ? t('refOnly') : a.symbol}`;
    $('px').textContent = ''; $('chg').textContent = '';
    showState(t('loading'));
    applyText();
    try {
      const bars = await window.WFData.load(a, S.tf);
      const btc = a.cls === 'crypto' && TESTED.crypto.includes(S.tf) ? await window.WFData.load(BTC, S.tf).catch(() => null) : null;
      if (my !== S.req) return;
      S.bars = bars; S.btc = btc; draw();
    } catch (e) {
      if (my !== S.req) return;
      S.bars = null; if (chart) { chart.remove(); chart = null; }
      const noProxy = String(e.message) === 'no-proxy';
      showState(t('noChart'), noProxy ? t('needProxy') : t('noChartSub'));
      renderSide(null);
    }
  }

  function draw() {
    const a = asset(), b = S.bars, n = b.length;
    $('state').classList.remove('show');
    const c = newChart();
    // Show times in the viewer's local zone for intraday bars.
    const shift = ['1d', '1w', '1M'].includes(S.tf) ? 0 : -new Date().getTimezoneOffset() * 60;
    const T = i => b[i].time + shift;
    // A bar counts as closed only once its period has ended; signals never use the open bar.
    const now = Date.now() / 1000;
    const lastClosed = (DEMO || b[n - 1].time + TF_SEC[S.tf] <= now) ? n - 1 : n - 2;

    const up = css('--up'), dn = css('--down'), acc = css('--accent');
    const candles = c.addSeries(LW.CandlestickSeries, { upColor: up, downColor: dn, wickUpColor: up, wickDownColor: dn, borderVisible: false,
      priceFormat: { type: 'custom', formatter: fmt, minMove: 1e-8 } });
    candles.setData(b.map((x, i) => ({ time: T(i), open: x.open, high: x.high, low: x.low, close: x.close })));

    if (a.cls !== 'gold' && b.some(x => x.volume > 0)) {
      const vol = c.addSeries(LW.HistogramSeries, { priceScaleId: 'vol', priceFormat: { type: 'volume' }, lastValueVisible: false, priceLineVisible: false });
      c.priceScale('vol').applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
      vol.setData(b.map((x, i) => ({ time: T(i), value: x.volume, color: (x.close >= x.open ? up : dn) + '40' })));
    }

    const band = window.WFInd.donchianBand(b, 55);
    const bandOpts = { color: acc + '80', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false };
    const hiS = c.addSeries(LW.LineSeries, bandOpts), loS = c.addSeries(LW.LineSeries, bandOpts);
    hiS.setData(b.map((x, i) => band.hi[i] === null ? { time: T(i) } : { time: T(i), value: band.hi[i] }));
    loS.setData(b.map((x, i) => band.lo[i] === null ? { time: T(i) } : { time: T(i), value: band.lo[i] }));

    const st = window.WFInd.supertrend(b);
    const stS = c.addSeries(LW.LineSeries, { lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    stS.setData(b.map((x, i) => st.line[i] === null || (i > 0 && st.dir[i - 1] !== null && st.dir[i - 1] !== st.dir[i])
      ? { time: T(i) } : { time: T(i), value: st.line[i], color: st.dir[i] === 1 ? up : dn }));

    const crsi = window.WFInd.connorsRsi(b);
    const showCrsi = a.cls === 'us';
    const cr = !showCrsi ? null : c.addSeries(LW.LineSeries, { color: acc, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true,
      priceFormat: { type: 'custom', formatter: v => v.toFixed(0) },
      autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) }, 1);
    if (cr) cr.setData(b.map((x, i) => crsi[i] === null ? { time: T(i) } : { time: T(i), value: crsi[i] }));
    if (cr) [10, 90].forEach(p => cr.createPriceLine({ price: p, color: css('--muted'), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' }));
    // Basic indicators. Coloured markers only where the rule passed; RSI/MACD events are grey dots in their own panes.
    const marks = [], basicNow = {}, grey = css('--muted');
    const dots = (ser, arr, hit) => { const d = []; for (let i = 1; i <= lastClosed; i++) if (arr[i] !== null && arr[i - 1] !== null && hit(i)) d.push({ time: T(i), position: 'inBar', color: grey, shape: 'circle', size: 0.6 }); LW.createSeriesMarkers(ser, d); };
    const crossed = (x, y, i) => [x[i], y[i], x[i - 1], y[i - 1]].some(v => v === null) ? 0 : x[i - 1] <= y[i - 1] && x[i] > y[i] ? 1 : x[i - 1] >= y[i - 1] && x[i] < y[i] ? -1 : 0;
    const close = b.map(x => x.close), lineOpt = (color, w = 1.2) => ({ color, lineWidth: w, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    const put = (ser, arr) => ser.setData(b.map((x, i) => arr[i] === null ? { time: T(i) } : { time: T(i), value: arr[i] }));
    if (S.basic.includes('ema')) {
      const E = [20, 50, 200].map(p => window.WFInd.ema(close, p));
      ['#d4a72c', '#e07b39', '#ec4899'].forEach((col, k) => put(c.addSeries(LW.LineSeries, lineOpt(col)), E[k]));
      for (let i = 1; i <= lastClosed; i++) {
        const x = passed('emaRegime') ? crossed(E[1], E[2], i) : 0;
        if (x) marks.push({ time: T(i), position: x > 0 ? 'belowBar' : 'aboveBar', color: x > 0 ? up : dn, shape: 'square', text: t(x > 0 ? 'mEmaOn' : 'mEmaOff') });
        if (passed('emaWeak') && crossed(E[0], E[1], i) < 0) marks.push({ time: T(i), position: 'aboveBar', color: dn, shape: 'circle', text: t('mEmaWeak') });
      }
      const a20 = E[0][lastClosed], a5 = E[1][lastClosed], a2 = E[2][lastClosed];
      basicNow.ema = a2 === null || a2 === undefined ? null : { v: fmt(a2), k: a5 > a2 ? 'emaUp' : 'emaDn', c: passed('emaRegime') ? (a5 > a2 ? 'up' : 'dn') : 'nu', label: 'EMA 200' };
      if (passed('emaWeak') && a20 !== null) basicNow.weak = { v: fmt(a20), k: a20 < a5 ? 'weakYes' : 'weakNo', c: a20 < a5 ? 'dn' : 'nu', label: 'EMA 20 / 50' };
    }
    if (S.basic.includes('bb')) {
      const bb = window.WFInd.bollinger(b);
      [bb.up, bb.mid, bb.lo].forEach((arr, k) => put(c.addSeries(LW.LineSeries, { ...lineOpt('#8b5cf6', 1), lineStyle: k === 1 ? 2 : 0 }), arr));
      if (passed('bbLow')) for (let i = 1; i <= lastClosed; i++) if (crossed(close, bb.lo, i) < 0) marks.push({ time: T(i), position: 'belowBar', color: up, shape: 'circle', text: t('mBb') });
      const p = close[lastClosed], lo = bb.lo[lastClosed], hi = bb.up[lastClosed], z = p < lo ? 'bbLow' : p > hi ? 'bbHigh' : 'bbIn';
      basicNow.bb = { v: `${fmt(lo)} – ${fmt(hi)}`, k: z, c: z === 'bbLow' && passed('bbLow') ? 'up' : 'nu', label: 'Bollinger (20,2)' };
    }
    let pane = showCrsi ? 2 : 1;
    if (S.basic.includes('rsi')) {
      const r = c.addSeries(LW.LineSeries, { ...lineOpt('#0ea5a4', 1.5), lastValueVisible: true, priceFormat: { type: 'custom', formatter: v => v.toFixed(0) },
        autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) }, pane);
      const rv = window.WFInd.rsi14(b); put(r, rv);
      dots(r, rv, i => (rv[i] < 30 && rv[i - 1] >= 30) || (rv[i] > 70 && rv[i - 1] <= 70));
      const x = rv[lastClosed]; basicNow.rsi = { v: x === null ? '–' : x.toFixed(1), k: x < 30 ? 'rsiLow' : x > 70 ? 'rsiHigh' : 'rsiMid', c: 'nu', label: 'RSI 14' };
      [30, 70].forEach(p => r.createPriceLine({ price: p, color: css('--muted'), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' }));
      pane++;
    }
    if (S.basic.includes('macd')) {
      const m = window.WFInd.macd(b);
      const h = c.addSeries(LW.HistogramSeries, { priceLineVisible: false, lastValueVisible: false, priceFormat: { type: 'custom', formatter: fmt } }, pane);
      h.setData(b.map((x, i) => m.hist[i] === null ? { time: T(i) } : { time: T(i), value: m.hist[i], color: (m.hist[i] >= 0 ? up : dn) + '99' }));
      const ml = c.addSeries(LW.LineSeries, { ...lineOpt('#2563eb', 1.4), priceFormat: { type: 'custom', formatter: fmt } }, pane);
      put(ml, m.line); dots(ml, m.line, i => crossed(m.line, m.signal, i) !== 0);
      const x = m.hist[lastClosed]; if (x !== null) basicNow.macd = { v: fmt(m.line[lastClosed]), k: x >= 0 ? 'macdUp' : 'macdDn', c: 'nu', label: 'MACD (12,26,9)' };
      put(c.addSeries(LW.LineSeries, { ...lineOpt('#f97316', 1.4), priceFormat: { type: 'custom', formatter: fmt } }, pane), m.signal);
      pane++;
    }
    $('chart').parentElement.style.setProperty('--extra', (Math.max(0, pane - 2) * 110) + 'px');
    const panes = c.panes(); panes.forEach((p, k) => p.setStretchFactor(k > 0 ? 1 : 4));

    // Markers: trend regime changes (debounced) for all; Connors RSI <10 only where it passed (US stocks).
    const score = window.WFInd.trendScore(b);
    let reg = null, lastMark = -99;
    for (let i = 1; i <= lastClosed; i++) {
      const r = score[i] === 3 ? 1 : score[i] === 0 ? -1 : null;
      if (r !== null && r !== reg) {
        if (reg !== null && i - lastMark > 12) {
          marks.push(r > 0 ? { time: T(i), position: 'belowBar', color: up, shape: 'arrowUp', text: t('mUp') }
                           : { time: T(i), position: 'aboveBar', color: dn, shape: 'arrowDown', text: t('mDown') });
          lastMark = i;
        }
        reg = r;
      }
      if (a.cls === 'us' && crsi[i] !== null && crsi[i] < 10 && !(crsi[i - 1] < 10))
        marks.push({ time: T(i), position: 'belowBar', color: acc, shape: 'circle', text: t('mOver') });
    }
    marks.sort((x, y) => x.time - y.time);
    // On phones only the two latest markers carry text; older ones keep just the symbol so labels do not pile up.
    if (phone.matches) marks.forEach((m, k) => { if (k < marks.length - 2) m.text = ''; });
    LW.createSeriesMarkers(candles, marks);

    c.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - (phone.matches ? 75 : 140)), to: n + (phone.matches ? 7 : 3) });

    const last = b[n - 1], prev = b[n - 2], ch = (last.close / prev.close - 1) * 100;
    $('px').textContent = currency(a) + fmt(last.close);
    $('chg').textContent = `${ch >= 0 ? '▲ +' : '▼ '}${ch.toFixed(2)}% ${phone.matches ? '' : t('ch24')}`;
    $('chg').style.color = ch >= 0 ? up : dn;
    $('banner').textContent = DEMO ? t('demo') : (lastClosed < n - 1 ? t('pending') : '');
    $('banner').classList.toggle('show', !!$('banner').textContent);

    let btcUp = null;
    if (a.cls === 'crypto' && S.btc) {
      const e = window.WFInd.ema(S.btc.map(x => x.close), 200), j = S.btc.findIndex(x => x.time === b[lastClosed].time);
      if (j >= 0 && e[j] !== null) btcUp = S.btc[j].close > e[j];
    }
    renderSide({ btcUp, price: b[lastClosed].close, score: score[lastClosed], stLine: st.line[lastClosed], stDir: st.dir[lastClosed], crsi: crsi[lastClosed], basic: basicNow });
  }

  // ---------- side cards ----------
  function renderSide(v) {
    const a = asset();
    if (!v) { $('summary').innerHTML = `<h3>${t('summary')}</h3><p class="note">${t('noChart')}</p>`; }
    else {
      const sc = v.score, cls = sc === 3 ? 'up' : sc === 0 ? 'dn' : 'nu';
      const tl = sc === null ? '–' : sc === 3 ? t('tUp') : sc === 0 ? t('tDown') : `${t('tMix')} ${sc}/3`;
      const crsiPass = a.cls === 'us';
      const crPill = !crsiPass ? `<span class="pill nu">${t('crsiNoLabel')}</span>`
        : v.crsi !== null && v.crsi < 10 ? `<span class="pill up">${t('crsiOver')}</span>` : `<span class="pill nu">${t('crsiNone')}</span>`;
      // Position size for a 1% portfolio risk. Halved because real losses often overshoot the line, and capped at 25% (audit-summary.md).
      const gap = v.stLine !== null && v.stDir === 1 ? (v.price - v.stLine) / v.price * 100 : 0;
      const risk = gap > 0 ? `<div class="k">${t('risk').replace('{g}', gap.toFixed(1)).replace('{s}', Math.min(25, Math.max(1, Math.floor(50 / gap))))}</div>` : '';
      const btcRow = v.btcUp === null ? '' : `<div class="row"><div><div class="k">${t('btc')} ${badge('BTC')}</div></div><span class="pill ${v.btcUp ? 'up' : 'dn'}">${t(v.btcUp ? 'btcUp' : 'btcDn')}</span></div>`;
      $('summary').innerHTML = `<h3>${t('summary')}</h3>
        <div class="row"><div><div class="k">${t('trend')}</div><div class="meter">${[0, 1, 2].map(k => `<i class="${k < (sc || 0) ? 'f' : ''}"></i>`).join('')}</div></div><span class="pill ${cls}">${tl}</span></div>${btcRow}
        <div class="row"><div><div class="k">${t('stop')}</div><div class="stat">${t('level')} <b>${v.stLine === null ? '–' : fmt(v.stLine)}</b></div>${risk}</div><span class="pill ${v.stDir === 1 ? 'up' : 'dn'}">${v.stDir === 1 ? t('above') : t('below')}</span></div>
        ${crsiPass ? `<div class="row"><div><div class="k">Connors RSI (3,2,100)</div><div class="stat">${t('latest')} <b>${v.crsi === null ? '–' : v.crsi.toFixed(1)}</b></div></div>${crPill}</div>` : ''}` + ['ema', 'weak', 'bb', 'rsi', 'macd'].map(k => v.basic[k]).filter(Boolean).map(x =>
        `<div class="row"><div><div class="k">${x.label}</div><div class="stat">${t('latest')} <b>${x.v}</b></div></div><span class="pill ${x.c}">${t(x.k)}</span></div>`).join('')
        + (v.basic.rsi || v.basic.macd ? `<p class="note">${t('greyNote')}</p>` : '');
    }
    const crsiEv = { us: ['ok', 'pass', 'evCrsiUs'], crypto: ['no', 'fail', 'evCrsiCrypto'], gold: ['no', 'na', 'evCrsiGold'], th: ['no', 'na', 'evCrsiTh'] }[a.cls];
    const OK = ['ok', 'pass'], NO = ['no', 'fail'], WEAK = ['no', 'weakRes'];
    const basicEv = a.cls === 'crypto' ? [[...OK, S.tf === '4h' ? 'evEma_c4h' : 'evEma_c1d'], [...NO, 'evBb_c'], [...NO, 'evRsi_c'], [...NO, 'evMacd']]
      : a.cls === 'us' ? [[...WEAK, 'evEma_us'], [...WEAK, 'evBb_us'], [...NO, 'evRsi_us'], [...NO, 'evMacd']] : [['no', 'na', 'evBasicNa']];
    const untested = !TESTED[a.cls].includes(S.tf);
    $('evidence').innerHTML = `<details${!phone.matches || evOpen ? ' open' : ''}><summary><h3>${t('evidence')}</h3></summary>${untested ? `<div class="warn">${t('untested')}</div>` : ''}
      <div class="evid"><em class="ok">${t('pass')}</em><div>${t(a.cls === 'crypto' ? (S.tf === '4h' ? 'evTrend_c4h' : 'evTrend_c1d') : a.cls === 'us' ? 'evTrend_us' : 'evTrend')}</div></div>
      ${a.cls === 'crypto' ? `<div class="evid"><em class="ok">${t('pass')}</em><div>${t(S.tf === '4h' ? 'evBtc_c4h' : 'evBtc_c1d')}</div></div>` : ''}
      ${a.cls === 'crypto' ? '' : `<div class="evid"><em class="${crsiEv[0]}">${t(crsiEv[1])}</em><div>${t(crsiEv[2])}</div></div>`}
      <div class="evid"><em class="no">${t('fail')}</em><div>${t('evSt')}</div></div>
      ${basicEv.map(([c, l, k]) => `<div class="evid"><em class="${c}">${t(l)}</em><div>${t(k)}</div></div>`).join('')}
      <div class="note">${t('method')}</div></details>`;
    $('evidence').firstChild.ontoggle = e => { if (phone.matches) evOpen = e.target.open; };
  }

  function open(id, tf) {
    if (C.ASSETS.some(a => a.id === id)) S.asset = id;
    if (tf && TF_SEC[tf]) S.tf = tf;
    renderNav(); load();
  }

  function renderAll(reload) {
    applyText(); renderNav();
    if (reload || !S.bars) load(); else draw();
  }

  window.WealthFlowCharts = { open };
  renderAll(true);
})();
