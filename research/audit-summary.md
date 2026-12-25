# Audit of everything on the chart page (2026-12-25)

- Formulas: EMA, RSI, MACD, Bollinger, Donchian, trend score, Connors RSI and Supertrend match TA-Lib / independent code on DOT 1D, BTC 4h, QCOM, TSM (error below 1e-11).
- No repainting: 3,360 values recomputed on data cut at that bar; none changed.
- History length loaded by the app (1,000 crypto bars, 10 years of stocks) gives the same state as full history in 1,120 checks.
- After fees, OOS, entry at next open. US stocks, Connors RSI < 10, 5 days: +0.68% per trade vs +0.24% for any day (0.2% round trip); +0.38% vs -0.06% (0.5% round trip); 53-57% wins, worst trade -26%.
- US stocks, below lower Bollinger, 10 days: +1.05% vs +0.71%; worst -45%. Too small: demoted to "weak".
- US stocks, EMA20 below EMA50, 20 days: still +0.50% on average (any day +1.90%). Not a sell signal: demoted to "weak".
- Crypto 1D, EMA20 below EMA50, 20 days: -5.84% on average (any day +0.65%), n=90. Kept.
- Stop line: if you wait for a close below the line and exit next open, the median loss is 1.2x the planned one, and 38-44% of losses exceed 1.25x. The sizing line is now halved and capped at 25%.
- Supertrend as a holding rule lowers drawdown in all groups but costs return in stocks (13% vs 22% a year). Stop reference only.
