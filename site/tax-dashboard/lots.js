// Tax lot math for the dashboard. Mirrors python/dumbfi/dashboard/data.py and
// the hover text in app.py; python/tests/unit/test_tax_dashboard_site.py keeps
// the two in step.
(function (root) {
  "use strict";

  const TARGET_WEIGHTS = { AAPL: 0.35, XOM: 0.25, YUM: 0.2, IBM: 0.2 };
  const TICKERS = Object.keys(TARGET_WEIGHTS);

  // [index of the trading day it was bought, share count]
  const LOT_SPECS = {
    AAPL: [[0, 80], [10, 60], [30, 50]],
    XOM: [[0, 120], [20, 100]],
    YUM: [[5, 70], [15, 60], [25, 40]],
    IBM: [[0, 55], [10, 70]],
  };

  const TICKER_HUE = { AAPL: 220, XOM: 15, YUM: 160, IBM: 270 };
  const MS_PER_DAY = 86400000;

  const sum = (xs) => xs.reduce((a, b) => a + b, 0);

  function daysBetween(from, to) {
    return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY);
  }

  function buildLots(prices) {
    return TICKERS.flatMap((ticker) =>
      LOT_SPECS[ticker].map(([day, shares], lotIndex) => ({
        ticker,
        lotIndex,
        shares,
        costBasis: prices[ticker][day],
        purchaseDate: prices.dates[day],
      }))
    );
  }

  // Value-weighted average gain, same as the Python chart and hover bar.
  function averageGain(lots) {
    const total = sum(lots.map((l) => l.value));
    return total ? sum(lots.map((l) => l.gainPct * l.value)) / total : 0;
  }

  function buildSnapshots(prices) {
    const holdings = buildLots(prices);
    const snapshots = prices.dates.map((date, day) => {
      const lots = holdings.map((lot) => {
        const price = prices[lot.ticker][day];
        const value = lot.shares * price;
        const cost = lot.shares * lot.costBasis;
        const daysHeld = daysBetween(lot.purchaseDate, date);
        return {
          ...lot,
          price,
          value,
          gain: value - cost,
          gainPct: cost ? ((value - cost) / cost) * 100 : 0,
          daysHeld,
          isLongTerm: daysHeld > 365,
        };
      });
      const totalValue = sum(lots.map((l) => l.value));
      const weights = {};
      const drift = {};
      const gains = {};
      for (const lot of lots) lot.weight = lot.value / totalValue;
      for (const ticker of TICKERS) {
        const own = lots.filter((l) => l.ticker === ticker);
        weights[ticker] = sum(own.map((l) => l.value)) / totalValue;
        drift[ticker] = weights[ticker] - TARGET_WEIGHTS[ticker];
        gains[ticker] = averageGain(own);
      }
      return { date, lots, totalValue, weights, drift, gains };
    });
    const base = snapshots[0].totalValue;
    for (const s of snapshots) s.returnPct = (s.totalValue / base - 1) * 100;
    return snapshots;
  }

  // Hue says which stock. Gains go rich and dark, losses go pale and washed out.
  function gainColor(ticker, gainPct) {
    const t = Math.min(Math.abs(gainPct) / 30, 1);
    const up = gainPct >= 0;
    const sat = Math.trunc(up ? 40 + t * 50 : 40 - t * 20);
    const lit = Math.trunc(up ? 55 - t * 20 : 55 + t * 25);
    return `hsl(${TICKER_HUE[ticker]},${sat}%,${lit}%)`;
  }

  const signed = (x, digits) => (x >= 0 ? "+" : "") + x.toFixed(digits);
  const dollars = (x) =>
    (x < 0 ? "-$" : "$") + Math.abs(x).toLocaleString("en-US", { maximumFractionDigits: 0 });

  // The seven strings in the dashboard's info bar.
  function infoBar(s) {
    const cells = { DATE: s.date, VALUE: dollars(s.totalValue) };
    for (const t of TICKERS) {
      cells[t] = `${(s.weights[t] * 100).toFixed(1)}% (${signed(s.gains[t], 1)}%)`;
    }
    cells.RETURN = `${signed(s.returnPct, 2)}%`;
    return cells;
  }

  const api = {
    TARGET_WEIGHTS, TICKERS, buildSnapshots, gainColor, infoBar, signed, dollars,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TaxLots = api;
})(typeof window !== "undefined" ? window : globalThis);
