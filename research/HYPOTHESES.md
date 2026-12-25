# Pre-registered hypotheses (written before any test was run, 2026-12-19)

Fixed settings for every asset; signals on closed bars; IS = first 60% of each series, OOS = last 40%.
Primary metric: mean forward return of de-clustered events minus the asset's unconditional mean
forward return over the same segment ("excess"), and hit rate vs unconditional base rate.
Null: same number of random dates per asset (bootstrap, 2000 reps). BH-FDR q=0.05 over all OOS primary tests.

| ID | Hypothesis (falsifiable) | Primary horizon |
|----|--------------------------|-----------------|
| H1 | Supertrend(ATR10, x3) flip UP is followed by above-base forward return | 20 bars |
| H2 | Supertrend(10,3) flip DOWN is followed by below-base forward return | 20 bars |
| H3 | Donchian 55-bar close breakout (new 55-bar closing high) is followed by above-base return | 20 bars |
| H4 | Trend rules (Supertrend long/flat, Donchian 20/55/100 ensemble, KAMA(10,2,30) long/flat) reduce max drawdown vs buy-and-hold and do not lower Sharpe | full segment |
| H5 | Overbought stretch: z50 = (C-SMA50)/SD50 crossing above +2 is followed by below-base return | 10 bars |
| H6 | Oversold stretch: z50 crossing below -2 is followed by above-base return | 10 bars |
| H7 | H6 is stronger when ADX(14) < 20 (range) than when ADX(14) > 25 (trend) | 10 bars |
| H8 | Oscillator: WaveTrend(10,21) bullish cross below -60 is followed by above-base return | 10 bars |
| H9 | Oscillator: Laguerre RSI(gamma 0.5) crossing up through 0.2 is followed by above-base return | 10 bars |
| H10 | Oscillator: Connors RSI(3,2,100) < 10 is followed by above-base return | 5 bars |
| H11 | Squeeze release (BB(20,2) leaves KC(20,1.5 ATR)) is followed by larger absolute 10-bar move than random dates | 10 bars |
| H12 | Squeeze release has NO directional edge (hit rate = base) | 10 bars |
| H13 | Relative strength: asset/benchmark ratio crossing above its 50-bar SMA predicts positive 20-bar excess return vs benchmark (stocks vs NDX, alts vs BTC, gold vs equities) | 20 bars |
| H14 | Volume confirmation (breakout bar volume > 1.5x 20-bar average) raises the 20-bar return after a Donchian-20 breakout (crypto & stocks only) | 20 bars |
| H15 | On 4h crypto bars, Supertrend flips and z50 extremes carry less edge per event than on 1D (noise) | 20 / 10 bars |

# Addendum: basic indicators (written before any of these tests was run, 2026-12-25)

Same method as above: closed bars, fixed settings, IS = first 60% / OOS = last 40% of each series, de-clustered events,
excess over the asset's own unconditional mean in the same segment, bootstrap of random dates (2000 reps),
BH-FDR q=0.05 over all OOS tests in this addendum. PASS = OOS q < 0.05 AND the in-sample effect has the same sign.
Groups: crypto 1D, crypto 4h, US stocks 1D, gold 1D. No parameter is changed after seeing results.

| ID | Hypothesis | Horizon |
|----|------------|---------|
| B1 | EMA50 crosses above EMA200 (golden cross): above-base return | 20 bars |
| B2 | EMA50 crosses below EMA200 (death cross): below-base return | 20 bars |
| B3 | EMA20 crosses above EMA50: above-base return | 20 bars |
| B4 | EMA20 crosses below EMA50: below-base return | 20 bars |
| B5 | Close crosses below lower Bollinger band (20,2): above-base return | 10 bars |
| B6 | Close crosses above upper Bollinger band (20,2): below-base return | 10 bars |
| B7 | RSI14 crosses below 30: above-base return | 10 bars |
| B8 | RSI14 crosses above 70: below-base return | 10 bars |
| B9 | MACD(12,26,9) line crosses above signal: above-base return | 10 bars |
| B10 | MACD line crosses below signal: below-base return | 10 bars |
| B11 | Long only while close > EMA200, else cash: shallower max drawdown than buy-and-hold, Sharpe not lower | full segment |
| B12 | Long only while EMA50 > EMA200: same | full segment |
| B13 | Long only while MACD > signal: same | full segment |

Robustness rule (also fixed in advance): any B1-B10 cell that passes FDR is re-tested against a stricter null that shifts all
assets' event dates by one common random offset, keeping the clustering of events across assets. It must also reach p < 0.05.

# Addendum 2: trader-style upgrades (written before any of these tests was run, 2026-12-25)

Same data, split, bootstrap, shift-null and FDR (its own family) as the basic-indicator addendum. The OOS segment has now been
used by earlier rounds, so any pass here is weaker evidence than a first-look pass.

Event rules (vs the asset's own base): 
| ID | Hypothesis | Horizon |
|----|------------|---------|
| U1 | Connors RSI < 10 while close > EMA200 (pullback in uptrend): above base | 5 |
| U2 | Connors RSI < 10 while close < EMA200: above base | 5 |
| U3 | Close crosses below lower Bollinger while close > EMA200: above base | 10 |
| U4 | RSI14 crosses below 30 while close > EMA200: above base | 10 |
| U5 | EMA20 crosses above EMA50 while EMA50 > EMA200: above base | 20 |

Exposure rules (vs buy-and-hold; shallower max drawdown, Sharpe not lower, in both segments; 0.1% cost per unit of turnover):
| ID | Rule |
|----|------|
| U6 | Donchian 20/55/100 score / 3 as position size (reference rule already on the chart) |
| U7 | Average of U6 and EMA50>EMA200 (0/1) |
| U8 | Long only while past 12-month return > 0 (crypto 1D: 365 bars, stocks: 252, 4h: 2190) |
| U9 | Volatility sizing: min(1, 90-day trailing median vol / 20-bar vol), always invested |
| U10 | U6 x U9 |
| U11 | Crypto only: U6, but only while BTC > its EMA200 |
