# Basic indicators: backtest summary (run 2026-12-25)

Rules were fixed in `HYPOTHESES.md` (addendum) before the run. Script: `basic-backtest.js`, which uses the app's own `js/indicators.js`. All numbers: `basic-results.csv`.

- Data: 19 US stocks 1D (2000 to 2026-12-24, github.com/Pubmarks/datasets, same tickers as the first study); 10 Binance pairs 1D and 4h (2017 to 2026-12-24, github.com/finom/static-klines). NEAR is not in this set.
- Not tested: gold (no long price file available for this run), Thai stocks, and all other timeframes.
- Pipeline check: Connors RSI < 10 on stocks, OOS: 59.8% vs 55.6% base, n=757 (first study: 59.6% vs 55.5%, n=752).

| Indicator | Crypto 1D | Crypto 4h | US stocks 1D |
|---|---|---|---|
| EMA50 > EMA200 as holding filter (B12) | PASS: worst drop 16 pts shallower, 10/10 | PASS: 26 pts, 10/10 | FAIL: 12 pts shallower, but Sharpe clearly lower in-sample |
| Close > EMA200 as holding filter (B11) | PASS: 23 pts, 10/10 | PASS: 26 pts, 10/10 | FAIL: Sharpe lower |
| EMA20 crosses below EMA50 (B4) | PASS: 27% up in 20 bars vs 44%, n=90 | FAIL | PASS, weak: 51% vs 59%, n=342; in-sample effect near zero |
| EMA20 crosses above EMA50 (B3) | FAIL | FAIL | FAIL |
| Golden / death cross as events (B1, B2) | FAIL (golden cross did well OOS, n=30, but was negative in-sample) | FAIL | FAIL |
| Close below lower Bollinger (B5) | FAIL | FAIL | PASS, small: 58.1% vs 56.7%, +0.59% over 10 bars, n=840 |
| Close above upper Bollinger (B6) | FAIL | FAIL | FAIL |
| RSI14 < 30, > 70 (B7, B8) | FAIL | FAIL | FAIL |
| MACD signal cross, up / down (B9, B10) | FAIL | FAIL (down cross significant OOS, wrong sign in-sample) | FAIL |
| MACD > signal as holding filter (B13) | FAIL | FAIL | FAIL |

One change was made after seeing results, and it only makes passing harder: a holding filter must also not have a significantly lower Sharpe in-sample.
It turned B12 on stocks and B13 on crypto 4h from PASS to FAIL.

Caveats: coins move together, so 10/10 is less independent evidence than it looks. The stock list is made of today's large companies (survivorship bias).
Both stock PASS results have q = 0.040, close to the 0.05 limit. Costs are included for holding filters (0.1% per side), not for event returns.
