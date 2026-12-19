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
  if (qs.get('theme') === 'dark' || qs.get('theme') === 'light') { document.documentElement.dataset.theme = qs.get('theme'); try { localStorage.setItem('wf-theme', qs.get('theme')); } catch (e) {} }
  if (qs.get('lang') === 'th' || qs.get('lang') === 'en') { try { localStorage.setItem('wf-lang', qs.get('lang')); } catch (e) {} }
  const DEMO = qs.has('demo');
  const TF_SEC = { '15m': 900, '30m': 1800, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800, '1M': 2678400 };
  const TESTED = { crypto: ['4h', '1d'], us: ['1d'], th: [], gold: ['1d'] };
  const CLASSES = ['crypto', 'us', 'th', 'gold'];

  const store = {
    get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const S = {
    lang: store.get('wf-lang', 'th'),
    theme: document.documentElement.dataset.theme || 'light',
    cat: 'all',
    asset: (qs.get('asset') || store.get('wf-chart-asset', C.ASSETS[0].id)).toUpperCase(),
    tf: qs.get('tf') || store.get('wf-chart-tf', C.DEFAULT_TF),
    bars: null, req: 0,
    basic: (store.get('wf-basic', '') || '').split(',').filter(Boolean)
  };
  if (!C.ASSETS.some(a => a.id === S.asset)) S.asset = C.ASSETS[0].id;
  if (!TF_SEC[S.tf]) S.tf = C.DEFAULT_TF;

  const t = k => I18N[S.lang][k] || k;
  const asset = () => C.ASSETS.find(a => a.id === S.asset);
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const fmt = v => {
    const a = Math.abs(v), d = a >= 1000 ? 2 : a >= 10 ? 2 : a >= 1 ? 3 : a >= 0.01 ? 4 : 6;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const currency = a => a.cls === 'th' ? '฿' : '$';

  // ---------- static text, toggles ----------
  function applyText() {
    document.documentElement.lang = S.lang;
    document.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === S.lang));
    document.querySelectorAll('[data-theme-btn]').forEach(b => b.classList.toggle('on', b.dataset.themeBtn === S.theme));
    document.querySelectorAll('[data-app]').forEach(a => { a.href = C.APP_URL + a.dataset.app; });
    $('upd').textContent = t('updated') + ' ' + new Date().toLocaleTimeString(S.lang === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const lg = [['var(--accent)', 'lgBand', '.5'], ['var(--up)', 'lgSt', '1'], ['var(--accent)', 'lgCrsi', '1']];
    if (asset().cls !== 'gold') lg.push(['var(--muted)', 'lgVol', '.5']);
    $('legend').innerHTML = lg.map(([c, k, o]) => `<span><i style="background:${c};opacity:${o}"></i>${t(k)}</span>`).join('');
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { S.lang = b.dataset.lang; store.set('wf-lang', S.lang); renderAll(false); });
  document.querySelectorAll('[data-theme-btn]').forEach(b => b.onclick = () => {
    S.theme = b.dataset.themeBtn; document.documentElement.dataset.theme = S.theme; store.set('wf-theme', S.theme); renderAll(false);
  });

  // ---------- category tabs, asset chips, timeframes ----------
  function renderNav() {
    const count = c => C.ASSETS.filter(a => c === 'all' || a.cls === c).length;
    $('cats').innerHTML = ['all', ...CLASSES].filter(c => count(c))
      .map(c => `<button data-cat="${c}" class="${S.cat === c ? 'on' : ''}">${t(c)}<small>${count(c)}</small></button>`).join('');
    $('cats').querySelectorAll('button').forEach(b => b.onclick = () => { S.cat = b.dataset.cat; renderNav(); });

    $('assets').innerHTML = C.ASSETS.filter(a => S.cat === 'all' || a.cls === S.cat).map(a =>
      `<button class="as ${a.id === S.asset ? 'on' : ''}" role="tab" aria-selected="${a.id === S.asset}" data-id="${a.id}"><i style="background:${a.color}">${a.label || a.id[0]}</i>${a.cls === 'gold' && S.lang === 'th' ? 'ทองคำ' : a.id}<small>${a.cls === 'th' ? t('th') : a.venue}</small></button>`).join('');
    $('assets').querySelectorAll('.as').forEach(b => b.onclick = () => open(b.dataset.id));

    const BASIC = [['ema', 'bEma', '#d4a72c'], ['bb', 'bBb', '#8b5cf6'], ['rsi', 'bRsi', '#0ea5a4'], ['macd', 'bMacd', '#f97316']];
    $('basic').innerHTML = `<span class="lbl">${t('basicLbl')}</span>` + BASIC.map(([k, l, c]) =>
      `<button data-b="${k}" class="${S.basic.includes(k) ? 'on' : ''}" aria-pressed="${S.basic.includes(k)}"><i style="${S.basic.includes(k) ? 'background:' + c : ''}"></i>${t(l)}</button>`).join('');
    $('basic').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.b; S.basic = S.basic.includes(k) ? S.basic.filter(x => x !== k) : [...S.basic, k];
      store.set('wf-basic', S.basic.join(',')); renderNav(); if (S.bars) draw();
    });

    $('tf').innerHTML = C.TIMEFRAMES.map(f => `<button data-tf="${f.id}" class="${f.id === S.tf ? 'on' : ''}">${f[S.lang]}</button>`).join('');
    $('tf').querySelectorAll('button').forEach(b => b.onclick = () => { S.tf = b.dataset.tf; store.set('wf-chart-tf', S.tf); renderNav(); load(); });
  }

  // ---------- chart ----------
  let chart = null;
  function newChart() {
    if (chart) { chart.remove(); chart = null; }
    chart = LW.createChart($('chart'), {
      autoSize: true,
      layout: { background: { type: 'solid', color: css('--panel') }, textColor: css('--muted'), fontFamily: 'Inter, "IBM Plex Sans Thai", system-ui, sans-serif', fontSize: 11,
        panes: { separatorColor: css('--line'), separatorHoverColor: css('--chip') }, attributionLogo: false },
      grid: { vertLines: { color: 'transparent' }, horzLines: { color: css('--line') } },
      rightPriceScale: { borderColor: css('--line') },
      timeScale: { borderColor: css('--line'), timeVisible: !['1d', '1w', '1M'].includes(S.tf), secondsVisible: false, rightOffset: 4 },
      crosshair: { mode: 0 }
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
    $('symSub').textContent = `${S.lang === 'th' && a.nameTh ? a.nameTh : a.name} · ${a.symbol}`;
    $('px').textContent = ''; $('chg').textContent = '';
    showState(t('loading'));
    applyText();
    try {
      const bars = await window.WFData.load(a, S.tf);
      if (my !== S.req) return;
      S.bars = bars; draw();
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
    const cr = c.addSeries(LW.LineSeries, { color: acc, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true,
      priceFormat: { type: 'custom', formatter: v => v.toFixed(0) },
      autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) }, 1);
    cr.setData(b.map((x, i) => crsi[i] === null ? { time: T(i) } : { time: T(i), value: crsi[i] }));
    [10, 90].forEach(p => cr.createPriceLine({ price: p, color: css('--muted'), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' }));
    // Basic indicators (reference only, no signal labels).
    const close = b.map(x => x.close), lineOpt = (color, w = 1.2) => ({ color, lineWidth: w, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    const put = (ser, arr) => ser.setData(b.map((x, i) => arr[i] === null ? { time: T(i) } : { time: T(i), value: arr[i] }));
    if (S.basic.includes('ema')) {
      [[20, '#d4a72c'], [50, '#e07b39'], [200, '#8a6bd1']].forEach(([n, col]) => put(c.addSeries(LW.LineSeries, lineOpt(col)), window.WFInd.ema(close, n)));
    }
    if (S.basic.includes('bb')) {
      const bb = window.WFInd.bollinger(b);
      [bb.up, bb.mid, bb.lo].forEach((arr, k) => put(c.addSeries(LW.LineSeries, { ...lineOpt('#8b5cf6', 1), lineStyle: k === 1 ? 2 : 0 }), arr));
    }
    let pane = 2;
    if (S.basic.includes('rsi')) {
      const r = c.addSeries(LW.LineSeries, { ...lineOpt('#0ea5a4', 1.5), lastValueVisible: true, priceFormat: { type: 'custom', formatter: v => v.toFixed(0) },
        autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) }, pane);
      put(r, window.WFInd.rsi14(b));
      [30, 70].forEach(p => r.createPriceLine({ price: p, color: css('--muted'), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' }));
      pane++;
    }
    if (S.basic.includes('macd')) {
      const m = window.WFInd.macd(b);
      const h = c.addSeries(LW.HistogramSeries, { priceLineVisible: false, lastValueVisible: false, priceFormat: { type: 'custom', formatter: fmt } }, pane);
      h.setData(b.map((x, i) => m.hist[i] === null ? { time: T(i) } : { time: T(i), value: m.hist[i], color: (m.hist[i] >= 0 ? up : dn) + '99' }));
      put(c.addSeries(LW.LineSeries, { ...lineOpt('#2563eb', 1.4), priceFormat: { type: 'custom', formatter: fmt } }, pane), m.line);
      put(c.addSeries(LW.LineSeries, { ...lineOpt('#f97316', 1.4), priceFormat: { type: 'custom', formatter: fmt } }, pane), m.signal);
      pane++;
    }
    $('chart').parentElement.style.setProperty('--extra', ((pane - 2) * 110) + 'px');
    const panes = c.panes(); panes.forEach((p, k) => { if (k > 0) p.setHeight(100); });

    // Markers: trend regime changes (debounced) for all; Connors RSI <10 only where it passed (US stocks).
    const score = window.WFInd.trendScore(b), marks = [];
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
    LW.createSeriesMarkers(candles, marks);

    c.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 140), to: n + 3 });

    const last = b[n - 1], prev = b[n - 2], ch = (last.close / prev.close - 1) * 100;
    $('px').textContent = currency(a) + fmt(last.close);
    $('chg').textContent = `${ch >= 0 ? '▲ +' : '▼ '}${ch.toFixed(2)}% ${t('ch24')}`;
    $('chg').style.color = ch >= 0 ? up : dn;
    $('banner').textContent = DEMO ? t('demo') : (lastClosed < n - 1 ? t('pending') : '');
    $('banner').classList.toggle('show', !!$('banner').textContent);

    renderSide({ score: score[lastClosed], stLine: st.line[lastClosed], stDir: st.dir[lastClosed], crsi: crsi[lastClosed] });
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
      $('summary').innerHTML = `<h3>${t('summary')}</h3>
        <div class="row"><div><div class="k">${t('trend')}</div><div class="meter">${[0, 1, 2].map(k => `<i class="${k < (sc || 0) ? 'f' : ''}"></i>`).join('')}</div></div><span class="pill ${cls}">${tl}</span></div>
        <div class="row"><div><div class="k">${t('stop')}</div><div class="stat">${t('level')} <b>${v.stLine === null ? '–' : fmt(v.stLine)}</b></div></div><span class="pill ${v.stDir === 1 ? 'up' : 'dn'}">${v.stDir === 1 ? t('above') : t('below')}</span></div>
        <div class="row"><div><div class="k">Connors RSI (3,2,100)</div><div class="stat">${t('latest')} <b>${v.crsi === null ? '–' : v.crsi.toFixed(1)}</b></div></div>${crPill}</div>`;
    }
    const crsiEv = { us: ['ok', 'pass', 'evCrsiUs'], crypto: ['no', 'fail', 'evCrsiCrypto'], gold: ['no', 'na', 'evCrsiGold'], th: ['no', 'na', 'evCrsiTh'] }[a.cls];
    const untested = !TESTED[a.cls].includes(S.tf);
    $('evidence').innerHTML = `<h3>${t('evidence')}</h3>${untested ? `<div class="warn">${t('untested')}</div>` : ''}
      <div class="evid"><em class="ok">${t('pass')}</em><div>${t('evTrend')}</div></div>
      <div class="evid"><em class="${crsiEv[0]}">${t(crsiEv[1])}</em><div>${t(crsiEv[2])}</div></div>
      <div class="evid"><em class="no">${t('fail')}</em><div>${t('evSt')}</div></div>
      <div class="evid"><em class="no">${t('na')}</em><div>${t('evBasic')}</div></div>
      <div class="note">${t('method')}</div>`;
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
