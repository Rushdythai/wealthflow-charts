// Backtest of the trader-style upgrades (HYPOTHESES.md addendum 2), using the app's own js/indicators.js. See HYPOTHESES.md (addendum).
// Usage: node upgrade-backtest.js <data dir> [gold json]   Data: github.com/Pubmarks/datasets (stocks/), github.com/finom/static-klines (k/)
const fs = require('fs'), path = require('path');
global.window = {}; require('../js/indicators.js'); const I = window.WFInd;
const D = process.argv[2], REPS = 2000;
let seed = 20261225; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const series = [];
for (const s of fs.readdirSync(path.join(D, 'stocks/data/stocks'))) {
  const dir = path.join(D, 'stocks/data/stocks', s); if (!fs.statSync(dir).isDirectory()) continue; const b = [];
  for (const y of fs.readdirSync(dir).filter(y => +y >= 2000).sort()) { const f = path.join(dir, y, 'ohlcv.csv'); if (!fs.existsSync(f)) continue;
    fs.readFileSync(f, 'utf8').trim().split('\n').slice(1).forEach(l => { const c = l.split(','); if (+c[4] > 0) b.push({ time: Date.parse(c[0]) / 1000, open: +c[1], high: +c[2], low: +c[3], close: +c[4], volume: +c[5] }); }); }
  if (b.length > 600) series.push({ id: s, group: 'stocks', b });
}
for (const s of fs.readdirSync(path.join(D, 'k/.klines-cache'))) for (const tf of ['1d', '4h']) {
  const dir = path.join(D, 'k/.klines-cache', s, tf); if (!fs.existsSync(dir)) continue; const m = new Map();
  for (const f of fs.readdirSync(dir)) for (const k of JSON.parse(fs.readFileSync(path.join(dir, f)))) if (k[6] < Date.parse('2026-12-25')) m.set(k[0], k);
  const b = [...m.values()].sort((x, y) => x[0] - y[0]).map(k => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
  if (b.length > 600) series.push({ id: s, group: 'crypto_' + tf, b });
}
if (process.argv[3]) series.push({ id: 'GOLD', group: 'gold', b: JSON.parse(fs.readFileSync(process.argv[3])) });
const cross = (a, b, up) => a.map((v, i) => i > 0 && [v, b[i], a[i - 1], b[i - 1]].every(x => x !== null) && (up ? a[i - 1] <= b[i - 1] && v > b[i] : a[i - 1] >= b[i - 1] && v < b[i]));
const K = (n, v) => new Array(n).fill(v);
const rep = [];
for (const s of series) {
  const c = s.b.map(x => x.close), n = c.length; s.c = c;
  let maxj = 0; for (let i = 1; i < n; i++) maxj = Math.max(maxj, Math.abs(Math.log(c[i] / c[i - 1])));
  rep.push([s.group, s.id, n, new Date(s.b[0].time * 1e3).toISOString().slice(0, 10), new Date(s.b[n - 1].time * 1e3).toISOString().slice(0, 10), 'max|logret| ' + maxj.toFixed(2)].join(' '));
  const e20 = I.ema(c, 20), e50 = I.ema(c, 50), e200 = I.ema(c, 200), bb = I.bollinger(s.b), r = I.rsi14(s.b), cr = I.connorsRsi(s.b), sc = I.trendScore(s.b);
  const and = (a, f) => a.map((v, i) => v && e200[i] !== null && f(i)), upT = i => c[i] > e200[i], os = cr.map(v => v !== null && v < 10);
  s.ev = { U1: [and(os, upT), 5, 1], U2: [and(os, i => !upT(i)), 5, 1], U3: [and(cross(c, bb.lo, 0), upT), 10, 1], U4: [and(cross(r, K(n, 30), 0), upT), 10, 1], U5: [and(cross(e20, e50, 1), i => e50[i] > e200[i]), 20, 1] };
  const lr = c.map((v, i) => i ? Math.log(v / c[i - 1]) : 0), vol = K(n, null), look = s.group === 'stocks' ? 252 : s.group === 'crypto_1d' ? 365 : 2190;
  for (let i = 20; i < n; i++) { const w = lr.slice(i - 19, i + 1), m = mean(w); vol[i] = Math.sqrt(mean(w.map(x => (x - m) ** 2))); }
  const mw = s.group === 'crypto_4h' ? 540 : 90, vs = vol.map((v, i) => { if (i < mw + 20) return 1; const w = vol.slice(i - mw, i).sort((a, b) => a - b); return Math.min(1, w[mw / 2] / v); });
  const d = sc.map(v => (v || 0) / 3), e = c.map((v, i) => e200[i] !== null && e50[i] > e200[i] ? 1 : 0);
  s.on = new Map(s.b.map((x, i) => [x.time, e200[i] !== null && c[i] > e200[i] ? 1 : 0]));
  s.pos = { U6: d, U7: d.map((v, i) => (v + e[i]) / 2), U8: c.map((v, i) => i >= look && v > c[i - look] ? 1 : 0), U9: vs, U10: d.map((v, i) => v * vs[i]) };
}
for (const s of series) if (s.group !== 'stocks') { const btc = series.find(x => x.id === 'BTCUSDT' && x.group === s.group); s.pos.U11 = s.pos.U6.map((v, i) => v * (btc.on.get(s.b[i].time) || 0)); }
console.log(rep.join('\n'));
const groups = [...new Set(series.map(s => s.group))], rows = [];
for (const h of Object.keys(series[0].ev)) for (const g of groups) for (const seg of ['IS', 'OOS']) {
  let ex = [], hit = 0, base = 0; const per = []; let H, dir;
  for (const s of series.filter(s => s.group === g)) {
    const [sig, hz, dr] = s.ev[h]; H = hz; dir = dr; const n = s.c.length, cut = Math.floor(n * .6), a = seg === 'IS' ? 210 : cut, z = (seg === 'IS' ? cut : n) - H;
    if (z - a < 50) continue; const f = []; for (let i = a; i < z; i++) f.push(s.c[i + H] / s.c[i] - 1);
    const mu = mean(f), bu = f.filter(x => x > 0).length / f.length, ev = []; let next = 0;
    for (let i = a; i < z; i++) if (sig[i] && i >= next) { ev.push(i - a); next = i + H; }
    ev.forEach(i => { ex.push(f[i] - mu); hit += f[i] > 0; base += bu; }); per.push({ f, mu, ev });
  }
  const N = ex.length; if (!N) continue; const obs = mean(ex) * dir; let ge = 0, ge2 = 0;
  for (let k = 0; k < REPS; k++) { let t = 0, t2 = 0; const u = rnd();
    for (const p of per) { const off = Math.floor(u * p.f.length); for (const i of p.ev) { t += p.f[Math.floor(rnd() * p.f.length)] - p.mu; t2 += p.f[(i + off) % p.f.length] - p.mu; } }
    if (t / N * dir >= obs) ge++; if (t2 / N * dir >= obs) ge2++; }
  rows.push({ hyp: h, group: g, seg, horizon: H, n: N, pct_up: hit / N, base_pct_up: base / N, mean_excess: mean(ex), p: (ge + 1) / (REPS + 1), p_shift: (ge2 + 1) / (REPS + 1) });
}
// Regime rules: position taken from the next bar; cost 0.1% per side as in H4-style tests.
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const dd = r => { let e = 1, p = 1, d = 0; for (const x of r) { e *= 1 + x; p = Math.max(p, e); d = Math.min(d, e / p - 1); } return d; };
const signp = d => { const m = Math.abs(mean(d)); let c = 0; for (let k = 0; k < 4000; k++) if (mean(d.map(x => rnd() < .5 ? x : -x)) * Math.sign(mean(d)) >= m) c++; return (c + 1) / 4001; };
for (const h of ['U6', 'U7', 'U8', 'U9', 'U10', 'U11']) for (const g of groups) for (const seg of ['IS', 'OOS']) {
  if (h === 'U11' && g === 'stocks') continue; const dD = [], dS = [], dC = [];
  for (const s of series.filter(s => s.group === g)) { const n = s.c.length, cut = Math.floor(n * .6), a = seg === 'IS' ? Math.min(h === 'U8' ? (g === 'stocks' ? 253 : g === 'crypto_1d' ? 366 : 2191) : 210, cut - 100) : cut, z = seg === 'IS' ? cut : n, yr = (s.b[z - 1].time - s.b[a].time) / 31557600, bpy = (z - a) / yr, bh = [], st = [];
    for (let i = a + 1; i < z; i++) { const r = s.c[i] / s.c[i - 1] - 1, p = s.pos[h][i - 1], q = s.pos[h][i - 2]; bh.push(r); st.push(p * r - Math.abs(p - q) * .001); }
    const sh = r => mean(r) / sd(r) * Math.sqrt(bpy), cg = r => Math.pow(r.reduce((e, x) => e * (1 + x), 1), 1 / yr) - 1;
    dD.push(dd(st) - dd(bh)); dS.push(sh(st) - sh(bh)); dC.push(cg(st) - cg(bh)); }
  rows.push({ hyp: h, group: g, seg, n: dD.length, dd_wins: dD.filter(x => x > 0).length, dd_gain: mean(dD), d_sharpe: mean(dS), d_cagr: mean(dC), p: mean(dD) > 0 ? signp(dD) : 1, p_sharpe_lower: mean(dS) < 0 ? signp(dS) : 1 });
}
const oos = rows.filter(r => r.seg === 'OOS' && r.hyp !== 'CHECK_H10').sort((a, b) => a.p - b.p); let q = 1;
for (let i = oos.length - 1; i >= 0; i--) { q = Math.min(q, oos[i].p * oos.length / (i + 1)); oos[i].q_bh = q; }
for (const r of oos) { const is = rows.find(x => x.hyp === r.hyp && x.group === r.group && x.seg === 'IS');
  r.verdict = r.q_bh < .05 && (r.dd_gain !== undefined ? r.p_sharpe_lower >= .05 && is && is.dd_gain > 0 && is.p_sharpe_lower >= .05 : is && Math.sign(is.mean_excess) === Math.sign(r.mean_excess) && r.p_shift < .05) ? 'PASS' : 'FAIL'; }
const cols = ['hyp', 'group', 'seg', 'horizon', 'n', 'pct_up', 'base_pct_up', 'mean_excess', 'p', 'p_shift', 'dd_wins', 'dd_gain', 'd_sharpe', 'd_cagr', 'p_sharpe_lower', 'q_bh', 'verdict'];
fs.writeFileSync(path.join(__dirname, 'upgrade-results.csv'), cols.join(',') + '\n' + rows.map(r => cols.map(c => r[c] === undefined ? '' : typeof r[c] === 'number' && !Number.isInteger(r[c]) ? r[c].toFixed(5) : r[c]).join(',')).join('\n') + '\n');
