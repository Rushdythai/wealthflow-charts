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
