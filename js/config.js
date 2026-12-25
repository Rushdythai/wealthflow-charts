// WealthFlow Charts — configuration. Edit this file to match your holdings.
window.WF_CONFIG = {
  // URL of your deployed Cloudflare Worker (see worker/ and README). Needed for
  // US stocks, Thai stocks and gold (Yahoo Finance) and the KuCoin fallback.
  // Crypto from Binance works without it.
  PROXY_URL: 'https://wealthflow-proxy.rushdythai-daylight.workers.dev', // e.g. 'https://wealthflow-proxy.yourname.workers.dev'

  // Link back to the main WealthFlow app (used by the sidebar items).
  APP_URL: 'https://wealthflow-ashy.vercel.app/',

  // "New" badges: each shows for 7 days from its date (Thai time), then disappears by itself.
  // Every time something is added or updated, put the date here.
  NEW: {
    charts: '2026-12-25',    // menu item: phone layout, tested EMA/Bollinger/RSI/MACD
    BTC: '2026-12-25',       // Bitcoin button
    ema: '2026-12-25',       // EMA button: signal labels and status row
    rsi: '2026-12-25',       // RSI button: event dots
    macd: '2026-12-25',      // MACD button: event dots
    btcMarket: '2026-12-25'  // "Crypto market" row in the summary
  },

  DEFAULT_TF: '4h',

  // class: crypto | us | th | gold   — signal rules differ per class (see research/)
  // source: binance (pair) | yahoo (ticker)
  ASSETS: [
    { id: 'DOT',  name: 'Polkadot',  cls: 'crypto', source: 'binance', symbol: 'DOTUSDT',  kucoin: 'DOT-USDT',  venue: 'KuCoin', color: '#e6007a' },
    { id: 'NEAR', name: 'NEAR Protocol', cls: 'crypto', source: 'binance', symbol: 'NEARUSDT', kucoin: 'NEAR-USDT', venue: 'KuCoin', color: '#24272a' },
    { id: 'ICP',  name: 'Internet Computer', cls: 'crypto', source: 'binance', symbol: 'ICPUSDT', kucoin: 'ICP-USDT', venue: 'KuCoin', color: '#3b00b9' },
    { id: 'PANW', name: 'Palo Alto Networks', cls: 'us', source: 'yahoo', symbol: 'PANW', venue: 'Dime', color: '#c8102e' },
    { id: 'LLY',  name: 'Eli Lilly', cls: 'us', source: 'yahoo', symbol: 'LLY', venue: 'Dime', color: '#d52b1e' },
    { id: 'QCOM', name: 'Qualcomm', cls: 'us', source: 'yahoo', symbol: 'QCOM', venue: 'Dime', color: '#3253dc' },
    { id: 'TSM',  name: 'TSMC', cls: 'us', source: 'yahoo', symbol: 'TSM', venue: 'Dime', color: '#b00020' },
    { id: 'ISRG', name: 'Intuitive Surgical', cls: 'us', source: 'yahoo', symbol: 'ISRG', venue: 'Dime', color: '#0067b1' },
    { id: 'SPUS', name: 'SP Funds S&P 500 Sharia ETF', cls: 'us', source: 'yahoo', symbol: 'SPUS', venue: 'Dime', color: '#0f6e5a' },
    { id: 'OKLO', name: 'Oklo', cls: 'us', source: 'yahoo', symbol: 'OKLO', venue: 'Dime', color: '#2d3748' },
    { id: 'CHG',  name: 'Chularat Hospital', cls: 'th', source: 'yahoo', symbol: 'CHG.BK', venue: 'Dime', color: '#0a7a44' },
    { id: 'GOLD', name: 'Gold (COMEX futures)', nameTh: 'ทองคำ (ฟิวเจอร์ส COMEX)', cls: 'gold', source: 'yahoo', symbol: 'GC=F', venue: 'แม่ทองสุข', color: '#c99a2e', label: 'Au' }
  ],

  // Timeframes. tested = covered by the Dec 2026 backtest (see research/).
  TIMEFRAMES: [
    { id: '15m', th: '15น.',  en: '15m' },
    { id: '30m', th: '30น.',  en: '30m' },
    { id: '1h',  th: '1ชม.',  en: '1h' },
    { id: '4h',  th: '4ชม.',  en: '4h' },
    { id: '1d',  th: '1วัน',  en: '1D' },
    { id: '1w',  th: '1สัปดาห์', thShort: '1สป.', en: '1W' },
    { id: '1M',  th: '1เดือน', thShort: '1ด.', en: '1M' }
  ]
};
