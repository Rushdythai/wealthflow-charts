// Price data loaders. Every loader returns bars [{time (unix s), open, high, low, close, volume}] oldest → newest.
(function () {
  const cfg = () => window.WF_CONFIG;
  const cache = new Map();

  const BINANCE_TF = { '15m': '15m', '30m': '30m', '1h': '1h', '4h': '4h', '1d': '1d', '1w': '1w', '1M': '1M' };
  const KUCOIN_TF = { '15m': '15min', '30m': '30min', '1h': '1hour', '4h': '4hour', '1d': '1day', '1w': '1week' };
  // Yahoo has no 4h: fetch 1h and aggregate. Ranges respect Yahoo's history limits for intraday data.
  const YAHOO_TF = {
    '15m': { interval: '15m', range: '60d' }, '30m': { interval: '30m', range: '60d' },
    '1h': { interval: '1h', range: '730d' }, '4h': { interval: '1h', range: '730d', agg: 4 },
    '1d': { interval: '1d', range: '10y' }, '1w': { interval: '1wk', range: '10y' }, '1M': { interval: '1mo', range: 'max' }
  };

  const toBars = rows => rows.map(r => ({ time: r[0], open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] || 0 }));

  async function getJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function binance(asset, tf) {
    const url = `https://data-api.binance.vision/api/v3/klines?symbol=${asset.symbol}&interval=${BINANCE_TF[tf]}&limit=1000`;
    const rows = await getJSON(url);
    // Binance returns the still-open candle last; we keep it but signals ignore it (see app.js).
    return toBars(rows.map(k => [Math.floor(k[0] / 1000), +k[1], +k[2], +k[3], +k[4], +k[5]]));
  }

  async function kucoin(asset, tf) {
    if (!cfg().PROXY_URL || !KUCOIN_TF[tf]) throw new Error('kucoin unavailable');
    const j = await getJSON(`${cfg().PROXY_URL}/kucoin?symbol=${encodeURIComponent(asset.kucoin)}&type=${KUCOIN_TF[tf]}`);
    // KuCoin row: [time, open, close, high, low, volume, turnover], newest first
    return toBars(j.data.map(k => [+k[0], +k[1], +k[3], +k[4], +k[2], +k[5]]).reverse());
  }

  // Group consecutive intraday bars of the same exchange day into chunks of n (e.g. 4×1h → 4h).
  function aggregate(bars, n, gmtoffset) {
    const out = []; let day = null, chunk = [];
    const flush = () => {
      if (!chunk.length) return;
      out.push({ time: chunk[0].time, open: chunk[0].open, high: Math.max(...chunk.map(x => x.high)),
        low: Math.min(...chunk.map(x => x.low)), close: chunk[chunk.length - 1].close,
        volume: chunk.reduce((s, x) => s + x.volume, 0) });
      chunk = [];
    };
    for (const b of bars) {
      const d = Math.floor((b.time + gmtoffset) / 86400);
      if (d !== day) { flush(); day = d; }
      chunk.push(b); if (chunk.length === n) flush();
    }
    flush();
    return out;
  }

  async function yahoo(asset, tf) {
    if (!cfg().PROXY_URL) throw new Error('no-proxy');
    const p = YAHOO_TF[tf];
    const j = await getJSON(`${cfg().PROXY_URL}/yahoo?symbol=${encodeURIComponent(asset.symbol)}&interval=${p.interval}&range=${p.range}`);
    const r = j.chart && j.chart.result && j.chart.result[0];
    if (!r || !r.timestamp) throw new Error('no-data');
    const q = r.indicators.quote[0];
    let bars = r.timestamp.map((t, i) => ({ time: t, open: q.open[i], high: q.high[i], low: q.low[i], close: q.close[i], volume: q.volume[i] || 0 }))
      .filter(b => [b.open, b.high, b.low, b.close].every(v => v !== null && v !== undefined));
    if (p.agg) bars = aggregate(bars, p.agg, r.meta.gmtoffset || 0);
    return bars;
  }

  async function demo(asset, tf) {
    if (!['4h', '1d'].includes(tf)) throw new Error('no-data');
    const key = asset.symbol.replace('=', '') + '_' + tf;
    return toBars(await getJSON(`demo/${key}.json`));
  }

  async function load(asset, tf) {
    const key = asset.id + '|' + tf, hit = cache.get(key);
    if (hit && Date.now() - hit.at < 60000) return hit.bars;
    let bars;
    if (new URLSearchParams(location.search).has('demo')) bars = await demo(asset, tf);
    else if (asset.source === 'binance') {
      try { bars = await binance(asset, tf); } catch (e) { bars = await kucoin(asset, tf); }
    } else bars = await yahoo(asset, tf);
    if (!bars || bars.length < 30) throw new Error('no-data');
    cache.set(key, { at: Date.now(), bars });
    return bars;
  }

  window.WFData = { load };
})();
