// Tax lot tracking and tax-aware rebalancing.
// Plain script: browsers get a `TaxLots` global, Node gets a CommonJS module
// for the tests.
//
// Shapes:
//   lot     { shares, costBasis (per share), purchaseDate (Date) }
//   holding { ticker, targetWeight, lots }
//   trade   { ticker, shares, amount, taxCost }  positive = buy, negative = sell
//   config  { taxRates, lotSelector, asOf (Date), minTradeSize }
const TaxLots = (() => {
  const DEFAULT_TAX_RATES = { shortTerm: 0.35, longTerm: 0.15 };

  const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);

  // --- Lots ---

  const lotValue = (lot, price) => lot.shares * price;
  const totalCost = (lot) => lot.shares * lot.costBasis;
  const unrealizedGain = (lot, price) => lotValue(lot, price) - totalCost(lot);

  // Held for more than a year on the calendar. The anniversary itself is still short-term.
  function isLongTerm(lot, asOf) {
    const anniversary = new Date(lot.purchaseDate);
    anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
    return asOf > anniversary;
  }

  // Positive = tax owed, negative = tax benefit from a loss.
  function taxCost(lot, price, asOf, rates) {
    const rate = isLongTerm(lot, asOf) ? rates.longTerm : rates.shortTerm;
    return unrealizedGain(lot, price) * rate;
  }

  // --- Portfolio ---

  const holdingValue = (holding, price) =>
    sum(holding.lots.map((lot) => lotValue(lot, price)));

  const priced = (holdings, prices) => holdings.filter((h) => h.ticker in prices);

  const portfolioValue = (holdings, prices) =>
    sum(priced(holdings, prices).map((h) => holdingValue(h, prices[h.ticker])));

  function currentWeights(holdings, prices) {
    const total = portfolioValue(holdings, prices);
    if (total === 0) return {};
    return Object.fromEntries(
      priced(holdings, prices).map((h) => [h.ticker, holdingValue(h, prices[h.ticker]) / total]),
    );
  }

  // Current weight minus target weight.
  function drift(holdings, prices) {
    const weights = currentWeights(holdings, prices);
    return Object.fromEntries(
      holdings.map((h) => [h.ticker, (weights[h.ticker] ?? 0) - h.targetWeight]),
    );
  }

  const driftCost = (holdings, prices) =>
    sum(Object.values(drift(holdings, prices)).map((d) => d * d));

  // --- Lot selectors: return a sorted copy, first lot is sold first ---

  const fifo = (lots) => [...lots].sort((a, b) => a.purchaseDate - b.purchaseDate);
  const lifo = (lots) => [...lots].sort((a, b) => b.purchaseDate - a.purchaseDate);
  const highestCostFirst = (lots) => [...lots].sort((a, b) => b.costBasis - a.costBasis);

  // --- Rebalancing ---

  // Which lots a sale would use up, in order: [{ lot, shares, taxCost }].
  function planSale(holding, price, sharesToSell, config) {
    const pieces = [];
    let remaining = sharesToSell;
    for (const lot of config.lotSelector(holding.lots)) {
      if (remaining <= 0) break;
      const shares = Math.min(lot.shares, remaining);
      pieces.push({
        lot,
        shares,
        taxCost: taxCost({ ...lot, shares }, price, config.asOf, config.taxRates),
      });
      remaining -= shares;
    }
    return pieces;
  }

  // Trades that move every holding to its target weight.
  function rebalance(holdings, prices, config) {
    const total = portfolioValue(holdings, prices);
    if (total === 0) return [];

    const trades = [];
    for (const h of priced(holdings, prices)) {
      const price = prices[h.ticker];
      const diff = total * h.targetWeight - holdingValue(h, price);
      if (Math.abs(diff) < (config.minTradeSize ?? 0)) continue;

      const shares = diff / price;
      const tax = diff > 0 ? 0 : sum(planSale(h, price, -shares, config).map((p) => p.taxCost));
      trades.push({ ticker: h.ticker, shares, amount: diff, taxCost: tax });
    }
    return trades;
  }

  const totalTaxCost = (trades) => sum(trades.map((t) => t.taxCost));

  // Carry out trades and return new holdings. Not in the Python version, which
  // only estimates. Sells use up lots in selector order; buys add a new lot.
  function applyTrades(holdings, prices, trades, config) {
    const DUST = 1e-9;
    return holdings.map((h) => {
      const trade = trades.find((t) => t.ticker === h.ticker);
      if (!trade) return h;
      const price = prices[h.ticker];
      if (trade.shares > 0) {
        const bought = { shares: trade.shares, costBasis: price, purchaseDate: config.asOf };
        return { ...h, lots: [...h.lots, bought] };
      }
      const sold = new Map(
        planSale(h, price, -trade.shares, config).map((p) => [p.lot, p.shares]),
      );
      const lots = h.lots
        .map((lot) => ({ ...lot, shares: lot.shares - (sold.get(lot) ?? 0) }))
        .filter((lot) => lot.shares > DUST);
      return { ...h, lots };
    });
  }

  return {
    DEFAULT_TAX_RATES,
    lotValue, totalCost, unrealizedGain, isLongTerm, taxCost,
    holdingValue, portfolioValue, currentWeights, drift, driftCost,
    fifo, lifo, highestCostFirst,
    planSale, rebalance, totalTaxCost, applyTrades,
  };
})();

if (typeof module !== "undefined") module.exports = TaxLots;
