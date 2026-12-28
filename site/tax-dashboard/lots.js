// Tax lot math for the dashboard. No page code in here, so node can test it.
(function (root) {
  "use strict";

  // Real 2024 prices, adjusted for dividends, on the last trading day of each month, from data/sample_prices.csv.
  const DATES = [
    "2024-01-31", "2024-02-29", "2024-03-28", "2024-04-30", "2024-05-31", "2024-06-28",
    "2024-07-31", "2024-08-30", "2024-09-30", "2024-10-31", "2024-11-29", "2024-12-30",
  ];
  const PRICES = {
    Apple: [183.30, 179.90, 170.67, 169.53, 191.61, 209.91, 221.34, 228.50, 232.49, 225.41, 237.07, 251.92],
    Exxon: [98.54, 101.11, 112.44, 114.41, 114.35, 112.27, 115.65, 115.94, 115.23, 114.80, 116.91, 104.82],
  };

  const LOTS = [
    { name: "Old Apple", stock: "Apple", shares: 10, price: 184.53, bought: "2024-01-02" },
    { name: "New Apple", stock: "Apple", shares: 10, price: 233.61, bought: "2024-07-15" },
    { name: "Exxon", stock: "Exxon", shares: 20, price: 123.25, bought: "2024-10-07" },
  ];

  // The same made-up rates as Rebalance Rumble.
  const RATES = { shortTerm: 0.35, longTerm: 0.15 };

  const BRICK = 100; // dollars per brick on the graph
  const utc = (iso) => Date.parse(iso + "T00:00:00Z");

  // Long term starts the day after the one-year anniversary.
  function longTermDate(bought) {
    const [year, month, day] = bought.split("-").map(Number);
    return new Date(Date.UTC(year + 1, month - 1, day + 1)).toISOString().slice(0, 10);
  }

  // One lot at the end of one month (0 to 11), or null if it was not bought yet.
  function lotAt(lot, month) {
    const date = DATES[month];
    if (date < lot.bought) return null;
    const paid = Math.round(lot.shares * lot.price);
    const worth = Math.round(lot.shares * PRICES[lot.stock][month]);
    const paidBricks = Math.round(paid / BRICK);
    const worthBricks = Math.round(worth / BRICK);
    const profit = worth - paid;
    const daysToLongTerm = Math.max(0, (utc(longTermDate(lot.bought)) - utc(date)) / 86400000);
    const taxAt = (rate) => Math.round(Math.max(0, profit) * rate);
    return {
      paid, worth, profit, daysToLongTerm,
      rate: daysToLongTerm ? RATES.shortTerm : RATES.longTerm,
      tax: taxAt(daysToLongTerm ? RATES.shortTerm : RATES.longTerm),
      taxIfLongTerm: taxAt(RATES.longTerm),
      kept: Math.min(paidBricks, worthBricks),
      gained: Math.max(worthBricks - paidBricks, 0),
      lost: Math.max(paidBricks - worthBricks, 0),
    };
  }

  const api = { DATES, PRICES, LOTS, BRICK, longTermDate, lotAt };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TaxLots = api;
})(typeof window !== "undefined" ? window : globalThis);
