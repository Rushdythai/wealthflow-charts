# Indicator hypothesis tests: summary (run 2026-12-20)

Scripts: `scripts/indicators.py`, `scripts/run_tests_core.py`, `scripts/run_tests.py`, `scripts/labels.py`.
Outputs: `results/results.csv` (all tests, IS+OOS, with `q_bh`), `results/h4_backtests.csv`, `results/labels.csv`, `results/run_log.txt`.
Bootstrap: 2000 reps, as pre-registered (whole run takes about 5 s). BH-FDR q=0.05 over the 65 OOS primary tests (groups crypto, stocks, gold, pooled).

## Data
- Crypto 1D and 4h (Binance spot): BTC and ETH 2017-08 to 2026-12; SOL, DOT 2020-08 and NEAR 2020-10 to 2026-12.
- US stocks 1D (19): AAPL ACN ADBE CRM DELL GOOG INTU LRCX META MSFT NFLX NVDA ORCL QCOM RMD SAP TSLA TSM UBER, 2000 (or IPO) to 2026-12-18.
- Gold: GC futures OHLC 2016-11 to 2026-11 (the main gold series). GOLDSPOT 1991 to 2026 is close-only, so it is run as a supplemental check that is left out of the pooled group and out of the FDR.
- Benchmarks: NDX 2014-02 to 2026-10 (for stock RS), BTC (for alt RS), SPX close-only 1990 to 2025-12 (for gold RS).
- Split per series: IS = first 60% of bars, OOS = last 40%. A forward window has to end inside its own segment. Events are de-clustered: after an event, any new signal within the horizon is ignored.

## OOS results after FDR
Cells show OOS mean excess forward return and the BH q value. * marks q < 0.05.

| H | crypto | stocks | gold (GC) | pooled | Verdict |
|---|---|---|---|---|---|
| H1 Supertrend flip up, 20d | +0.48% q.77 | +0.18% q.68 | +0.98% q.61 | +0.22% q.66 | FAIL |
| H2 Supertrend flip down, 20d | −3.14% q.31 | −0.24% q.66 | +1.70% q.99 | −0.45% q.40 | FAIL |
| H3 Donchian-55 close breakout, 20d | +3.47% q.23 | −0.17% q.93 | −0.21% q.88 | +0.09% q.77 | FAIL (only IS crypto worked) |
| H4 trend rules: DD down, Sharpe not lower | see below | | | | Donchian ensemble passes (pooled); Supertrend and KAMA fail on Sharpe |
| H5 z50 crosses above +2, 10d (expected below base) | +2.67% q1.0 | −0.12% q.66 | +0.38% q.93 | +0.13% q.93 | FAIL |
| H6 z50 crosses below −2, 10d | −1.60% q.99 | +0.83% q.08 | −0.79% q.93 | +0.51% q.26 | FAIL |
| H7 H6 stronger when ADX<20 than ADX>25 | +11.7pp q.08 (n=12 vs 34) | −1.7pp q1.0 | n=5 | −0.2pp q.88 | FAIL (in stocks the trend regime was better) |
| H8 WaveTrend bull cross below −60, 10d | −0.03% q.83 | +0.37% q.66 | n=4 | +0.27% q.68 | FAIL |
| H9 Laguerre RSI crosses up through 0.2, 10d | −0.98% q.99 | −0.06% q.90 | −0.98% q1.0 | −0.19% q.99 | FAIL |
| H10 Connors RSI < 10, 5d | −1.67% q1.0 | **+0.62% q.016*** | +1.18% q.24 (n=13) | +0.35% q.19 | PASS for stocks only |
| H11 squeeze release gives a bigger abs move | −0.14% q.88 | −0.15% q.99 | −0.42% q.99 | −0.15% q.99 | FAIL |
| H12 squeeze release has no direction | p_hit 1.0 | 1.0 | 0.18 | 0.88 | Consistent (no direction found), but together with H11 the squeeze has no edge at all |
| H13 RS ratio crosses above its SMA50, 20d relative return | +1.25% q.61 | −0.20% q.91 | −0.19% q.88 | 0.00% q.83 | FAIL |
| H14 Donchian-20 breakout with volume > 1.5× | +5.9pp q.24 | +0.45pp q.66 | n/a | +1.2pp q.24 | FAIL (IS p=.003 did not hold) |
| H15a Supertrend: 4h edge smaller than 1D | Δstd-edge +0.11 q.43 | | | | FAIL (not significant) |
| H15b z50: 4h edge smaller than 1D | −0.12 q.99 | | | | FAIL |

### H4, OOS
Wins = assets with a shallower max drawdown. ΔSharpe and ΔCAGR are averages against buy-and-hold, after costs.

| Rule | Group | Wins | Avg DD improvement | ΔSharpe | ΔCAGR | q (DD) | p (Sharpe lower) | Verdict |
|---|---|---|---|---|---|---|---|---|
| Donchian 20/55/100 ensemble | pooled (25) | 25/25 | +20.4pp | −0.02 | −1.9pp | 0.000 | 0.21 | **PASS** |
| Donchian ensemble | stocks (19) | 19/19 | +19.3pp | −0.07 | −7.4pp | 0.000 | 0.03 | borderline: Sharpe lower in most stocks |
| Donchian ensemble | crypto (5) | 5/5 | +26.9pp | +0.15 | +19pp | 0.17 | 0.97 | right direction, too few assets to be significant |
| Supertrend | pooled | 20/25 | +14.4pp | −0.09 | −3.2pp | 0.027 | 0.007 | FAIL (Sharpe lower) |
| KAMA | pooled | 21/25 | +13.2pp | −0.21 | −7.2pp | 0.010 | 0.002 | FAIL (Sharpe lower) |

Gold is a single asset, so it cannot be tested. On GC OOS, all three rules cut max DD (Supertrend: −28.7% → −11.7%) and gave up some CAGR.

## What survived
1. Connors RSI(3,2,100) < 10 in US stocks: up over 5 days 59.6% of the time vs a 55.5% base, n=752, +0.62% excess. In-sample it was 57.2% vs 53.3%, n=1056. It does not work in crypto (47.6% vs 47.2%, n=105).
2. The Donchian 20/55/100 ensemble as a drawdown-control regime filter (pooled). It reduces risk. It is not a source of extra return.

Every oscillator failed: z50 stretch, WaveTrend, Laguerre RSI, and the ADX-conditioned stretch. Supertrend flips, Donchian-55 breakout events, the BB/KC squeeze, relative strength vs benchmark, volume confirmation and the 4h-vs-1D noise hypothesis also failed.

## Recommended chart set (fixed settings; OOS numbers come from labels.csv and results.csv)
1. **Trend/regime: Donchian close channels 20/55/100 ensemble.** Score = how many of the 3 systems are long (0–3). A system turns long on a new N-bar closing high and flat on a new N-bar closing low. Labels: "Trend up (3/3)", "Mixed (1–2/3)", "Trend down (0/3)". Annotate with the risk claim (H4 pooled: shallower drawdown in 25/25 assets, about 20pp on average, Sharpe about unchanged), not a return claim. When the score enters 3/3, stocks rose over the next 20d 61.8% of the time vs a 59.3% base (n=453, descriptive only). In crypto it was 46% vs 46% (n=37).
2. **Stretch / oversold: Connors RSI(3,2,100). US stocks only.** Label "Short-term oversold: CRSI < 10" with "historically 60% rose over 5 days (base 56%), n=752". For crypto and gold, show the line with no directional label (crypto 48% vs 47%, n=105; gold n=13).
3. **Volatility / stop: Supertrend(ATR10, ×3) line, risk only.** Labels "Below ATR stop" and "Above ATR stop" carry no probability claim. Flips had no edge (H1/H2 failed). For example, crypto flip-down: 36% rose over 20d vs a 45% base, n=64, q=0.31, not significant.
4. **Relative strength / volume: nothing qualifies.** H13 and H14 failed. Do not show "outperforming" or "volume-confirmed" labels as predictive.
