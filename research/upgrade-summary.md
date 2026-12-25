# Trader-style upgrades: backtest summary (run 2026-12-25)

Rules fixed in `HYPOTHESES.md` (addendum 2) before the run. Script `upgrade-backtest.js`, numbers `upgrade-results.csv`.
Same data as `basic-summary.md`. This OOS segment had already been used by earlier rounds, so passes are weaker evidence than a first look.

| Rule | Crypto 1D | Crypto 4h | US stocks 1D |
|---|---|---|---|
| U6 Donchian score as position size | PASS, drawdown 25 pts shallower | PASS, 21 pts | FAIL: 19 pts shallower, but CAGR -7.7 pts and Sharpe lower |
| U7 Donchian + EMA50/200 | PASS, 22 pts (no better than U6) | PASS, 26 pts | FAIL |
| U8 12-month momentum | PASS, 23 pts | PASS, 25 pts | FAIL |
| U9 Volatility sizing | FAIL | FAIL | PASS, small: 5 pts, CAGR -2.7 pts |
| U10 Donchian x volatility | PASS, 30 pts | FAIL | FAIL |
| **U11 Donchian, only while BTC > EMA200** | **PASS, 31 pts** | **PASS, 30 pts** | n/a |
| U1 CRSI<10 above EMA200 | FAIL | FAIL | FAIL (shift-null p=0.07) |
| U2 CRSI<10 below EMA200 | FAIL | FAIL | PASS, 59.6% vs 55.3%, n=381 |
| U3 Bollinger low / U4 RSI<30 / U5 EMA20>50, all in an uptrend | FAIL | FAIL | FAIL |

- U11 vs U6 (descriptive): OOS drawdown better in 8/10 coins on 1D and 9/10 on 4h; Sharpe better in 9/10 and 10/10. BTC is itself one of the ten.
- Average worst drop, OOS, crypto 1D: holding -81%, U6 -55%, U11 -50%. The rule reduces losses; it does not make coins safe.
- Trading only pullbacks in an uptrend did not improve the stock oversold signal, so that filter was not added.
- Chart text corrected: the old "similar risk-adjusted return" line is a pooled result and was too favourable for US stocks.
