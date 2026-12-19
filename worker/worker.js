// Cloudflare Worker: a small read-only proxy for price data that browsers can't fetch directly
// (Yahoo Finance sends no CORS headers; KuCoin's public API may not either).
// Routes:  /yahoo?symbol=PANW&interval=1d&range=10y
//          /kucoin?symbol=DOT-USDT&type=4hour
const YAHOO_INTERVALS = new Set(['15m', '30m', '1h', '1d', '1wk', '1mo']);
const YAHOO_RANGES = new Set(['60d', '730d', '10y', 'max']);
const KUCOIN_TYPES = new Set(['15min', '30min', '1hour', '4hour', '1day', '1week']);
const SYMBOL = /^[A-Za-z0-9.\-=^]{1,20}$/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors });

    let upstream, ttl;
    const p = url.searchParams, symbol = p.get('symbol') || '';
    if (!SYMBOL.test(symbol)) return json({ error: 'bad symbol' }, 400, cors);

    if (url.pathname === '/yahoo') {
      const interval = p.get('interval'), range = p.get('range');
      if (!YAHOO_INTERVALS.has(interval) || !YAHOO_RANGES.has(range)) return json({ error: 'bad params' }, 400, cors);
      upstream = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}&includePrePost=false`;
      ttl = ['1d', '1wk', '1mo'].includes(interval) ? 3600 : 60;
    } else if (url.pathname === '/kucoin') {
      const type = p.get('type');
      if (!KUCOIN_TYPES.has(type)) return json({ error: 'bad params' }, 400, cors);
      upstream = `https://api.kucoin.com/api/v1/market/candles?symbol=${encodeURIComponent(symbol)}&type=${type}`;
      ttl = 60;
    } else {
      return json({ error: 'not found' }, 404, cors);
    }

    const cache = caches.default, key = new Request(upstream);
    let res = await cache.match(key);
    if (!res) {
      const r = await fetch(upstream, { headers: { 'User-Agent': 'Mozilla/5.0 (WealthFlow personal dashboard)', 'Accept': 'application/json' } });
      if (!r.ok) return json({ error: 'upstream ' + r.status }, 502, cors);
      res = new Response(r.body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` } });
      ctx.waitUntil(cache.put(key, res.clone()));
    }
    const out = new Response(res.body, res);
    Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  }
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}
