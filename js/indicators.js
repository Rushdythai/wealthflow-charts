// Indicators used by WealthFlow Charts. Fixed settings for every asset (no per-asset tuning).
// Bars: [{time, open, high, low, close, volume}] oldest → newest. Returned arrays align with bars (null = not ready).
(function () {
  function atrWilder(b, n) {
    const out = new Array(b.length).fill(null);
    if (b.length <= n) return out;
    const tr = b.map((x, i) => i === 0 ? x.high - x.low :
      Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)));
    let a = 0; for (let i = 0; i < n; i++) a += tr[i]; a /= n; out[n - 1] = a;
    for (let i = n; i < b.length; i++) { a = (a * (n - 1) + tr[i]) / n; out[i] = a; }
    return out;
  }

  // Supertrend(ATR 10, x3). Used as a risk line only: flips showed no directional edge in testing.
  function supertrend(b, n = 10, mult = 3) {
    const atr = atrWilder(b, n), line = new Array(b.length).fill(null), dir = new Array(b.length).fill(null);
    let fu = null, fl = null, d = 1;
    for (let i = n - 1; i < b.length; i++) {
      const m = (b[i].high + b[i].low) / 2, bu = m + mult * atr[i], bl = m - mult * atr[i];
      if (fu === null) { fu = bu; fl = bl; } else {
        fu = (bu < fu || b[i - 1].close > fu) ? bu : fu;
        fl = (bl > fl || b[i - 1].close < fl) ? bl : fl;
      }
      if (d === 1 && b[i].close < fl) d = -1; else if (d === -1 && b[i].close > fu) d = 1;
      dir[i] = d; line[i] = d === 1 ? fl : fu;
    }
    return { line, dir };
  }

  // Donchian closing-price system: long on a new N-bar closing high, flat on a new N-bar closing low.
  function donchianState(b, N) {
    const s = new Array(b.length).fill(null); let st = 0;
    for (let i = N; i < b.length; i++) {
      let hi = -Infinity, lo = Infinity;
      for (let k = i - N; k < i; k++) { const c = b[k].close; if (c > hi) hi = c; if (c < lo) lo = c; }
      if (b[i].close > hi) st = 1; else if (b[i].close < lo) st = 0;
      s[i] = st;
    }
    return s;
  }

  // Trend score 0–3 from the 20/55/100 ensemble (passed out-of-sample as a drawdown filter, 25/25 assets).
  function trendScore(b) {
    const a = donchianState(b, 20), c = donchianState(b, 55), e = donchianState(b, 100);
    return b.map((_, i) => (a[i] === null || c[i] === null || e[i] === null) ? null : a[i] + c[i] + e[i]);
  }

  function donchianBand(b, N = 55) {
    const hi = new Array(b.length).fill(null), lo = new Array(b.length).fill(null);
    for (let i = N; i < b.length; i++) {
      let h = -Infinity, l = Infinity;
      for (let k = i - N; k < i; k++) { const c = b[k].close; if (c > h) h = c; if (c < l) l = c; }
      hi[i] = h; lo[i] = l;
    }
    return { hi, lo };
  }

  function rsi(x, p) {
    const out = new Array(x.length).fill(null);
    if (x.length <= p) return out;
    let g = 0, l = 0;
    for (let i = 1; i <= p; i++) { const ch = x[i] - x[i - 1]; g += Math.max(ch, 0); l += Math.max(-ch, 0); }
    g /= p; l /= p; out[p] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    for (let i = p + 1; i < x.length; i++) {
      const ch = x[i] - x[i - 1];
      g = (g * (p - 1) + Math.max(ch, 0)) / p; l = (l * (p - 1) + Math.max(-ch, 0)) / p;
      out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return out;
  }

  // Connors RSI(3,2,100). Oversold (<10) passed only for US stocks.
  function connorsRsi(b) {
    const c = b.map(x => x.close), n = c.length, streak = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      if (c[i] > c[i - 1]) streak[i] = streak[i - 1] > 0 ? streak[i - 1] + 1 : 1;
      else if (c[i] < c[i - 1]) streak[i] = streak[i - 1] < 0 ? streak[i - 1] - 1 : -1;
    }
    const r3 = rsi(c, 3), rs = rsi(streak, 2), roc = c.map((v, i) => i ? v / c[i - 1] - 1 : null);
    const out = new Array(n).fill(null);
    for (let i = 101; i < n; i++) {
      let below = 0; for (let k = i - 100; k < i; k++) if (roc[k] < roc[i]) below++;
      if (r3[i] !== null && rs[i] !== null) out[i] = (r3[i] + rs[i] + below) / 3;
    }
    return out;
  }

  // ---- Basic indicators (shown for reference; not part of the backtested signals) ----
  function ema(x, n) {
    const out = new Array(x.length).fill(null), k = 2 / (n + 1);
    let e = null, sum = 0, cnt = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i]; if (v === null) continue;
      if (e === null) { sum += v; cnt++; if (cnt === n) { e = sum / n; out[i] = e; } }
      else { e = v * k + e * (1 - k); out[i] = e; }
    }
    return out;
  }
  function rsi14(b) { return rsi(b.map(x => x.close), 14); }
  function macd(b, f = 12, s = 26, sig = 9) {
    const c = b.map(x => x.close), ef = ema(c, f), es = ema(c, s);
    const line = c.map((_, i) => ef[i] === null || es[i] === null ? null : ef[i] - es[i]);
    const signal = ema(line, sig);
    const hist = line.map((v, i) => v === null || signal[i] === null ? null : v - signal[i]);
    return { line, signal, hist };
  }
  function bollinger(b, n = 20, m = 2) {
    const c = b.map(x => x.close), mid = new Array(c.length).fill(null), up = mid.slice(), lo = mid.slice();
    for (let i = n - 1; i < c.length; i++) {
      let s = 0; for (let k = i - n + 1; k <= i; k++) s += c[k];
      const mean = s / n; let v = 0; for (let k = i - n + 1; k <= i; k++) v += (c[k] - mean) ** 2;
      const sd = Math.sqrt(v / n); mid[i] = mean; up[i] = mean + m * sd; lo[i] = mean - m * sd;
    }
    return { mid, up, lo };
  }

  window.WFInd = { supertrend, trendScore, donchianBand, connorsRsi, ema, rsi14, macd, bollinger };
})();
