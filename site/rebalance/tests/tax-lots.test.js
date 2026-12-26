// Carried over from the original Go tests, with the same inputs and
// expected values. Run with: node --test site/rebalance/tests/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tax-lots.js");

const now = new Date();
const ago = (years, months = 0) => {
  const d = new Date(now);
  d.setFullYear(d.getFullYear() - years, d.getMonth() - months);
  return d;
};
const lot = (shares, costBasis, purchaseDate = new Date(0)) => ({ shares, costBasis, purchaseDate });
const holding = (ticker, targetWeight, ...lots) => ({ ticker, targetWeight, lots });
const config = (extra) => ({
  lotSelector: T.fifo, asOf: now, minTradeSize: 0, ...extra,
});
const between = (got, low, high) => assert.ok(got > low && got < high, `${got} not in (${low}, ${high})`);

const drifted = () => [
  holding("VTI", 0.6, lot(100, 50, ago(2))),
  holding("BND", 0.4, lot(200, 40, ago(2))),
];
const driftedPrices = { VTI: 75, BND: 50 };
const balanced = () => [holding("VTI", 0.6, lot(60, 100)), holding("BND", 0.4, lot(40, 100))];
const twoLots = () => [
  holding("VTI", 0.4, lot(50, 30, ago(2)), lot(50, 90, ago(2))),
  holding("BND", 0.6, lot(50, 100, ago(2))),
];
const flatPrices = { VTI: 100, BND: 100 };
const makeLots = () => [lot(10, 50, ago(1)), lot(20, 100, ago(2)), lot(15, 75, ago(0, 6))];
const costs = (lots) => lots.map((l) => l.costBasis);

test("TaxLotValue", () => assert.equal(T.lotValue(lot(100, 50), 75), 7500));
test("TaxLotTotalCost", () => assert.equal(T.totalCost(lot(100, 50)), 5000));
test("HoldingWithMultipleLots", () => {
  const h = holding("VTI", 0.6, lot(50, 100, ago(2)), lot(30, 120, ago(1)));
  assert.equal(h.ticker, "VTI");
  assert.equal(h.lots.length, 2);
});
test("HoldingValue", () =>
  assert.equal(T.holdingValue(holding("VTI", 0, lot(100, 50), lot(50, 60)), 75), 11250));
test("PortfolioValue", () => assert.equal(T.portfolioValue(drifted(), driftedPrices), 17500));

test("CurrentWeights", () => {
  const w = T.currentWeights(drifted(), driftedPrices);
  between(w.VTI, 0.42, 0.43);
  between(w.BND, 0.57, 0.58);
});
test("CurrentWeightsEmpty", () => assert.deepEqual(T.currentWeights([], {}), {}));
test("Drift", () => {
  const d = T.drift(drifted(), driftedPrices);
  between(d.VTI, -0.18, -0.17);
  between(d.BND, 0.17, 0.18);
});
test("DriftCost", () => between(T.driftCost(drifted(), driftedPrices), 0.058, 0.06));
test("DriftCostZeroWhenBalanced", () => assert.ok(T.driftCost(balanced(), flatPrices) <= 0.0001));

test("FIFO", () => assert.deepEqual(costs(T.fifo(makeLots())), [100, 50, 75]));
test("LIFO", () => assert.deepEqual(costs(T.lifo(makeLots())), [75, 50, 100]));
test("HighestCostFirst", () => assert.deepEqual(costs(T.highestCostFirst(makeLots())), [100, 75, 50]));
test("LotSelectorDoesNotMutateOriginal", () => {
  const lots = makeLots();
  for (const select of [T.fifo, T.lifo, T.highestCostFirst]) select(lots);
  assert.deepEqual(costs(lots), [50, 100, 75]);
});

test("UnrealizedGain", () => {
  assert.equal(T.unrealizedGain(lot(100, 50), 75), 2500);
  assert.equal(T.unrealizedGain(lot(100, 50), 40), -1000);
});
test("IsLongTerm", () => {
  assert.equal(T.isLongTerm(lot(1, 1, ago(2)), now), true);
  assert.equal(T.isLongTerm(lot(1, 1, ago(0, 6)), now), false);
});
test("TaxCostLongTermGain", () =>
  assert.equal(T.taxCost(lot(100, 50, ago(2)), 100, now, T.DEFAULT_TAX_RATES), 750));
test("TaxCostShortTermGain", () =>
  assert.equal(T.taxCost(lot(100, 50, ago(0, 6)), 100, now, T.DEFAULT_TAX_RATES), 1750));
test("TaxCostLoss", () =>
  assert.equal(T.taxCost(lot(100, 50, ago(2)), 30, now, T.DEFAULT_TAX_RATES), -300));

test("RebalanceGeneratesTrades", () => {
  const trades = T.rebalance(drifted(), driftedPrices, config());
  assert.equal(trades.length, 2);
  between(trades.find((t) => t.ticker === "VTI").amount, 2999, 3001);
  between(trades.find((t) => t.ticker === "BND").amount, -3001, -2999);
});
test("RebalanceTaxCostVariesByLotSelector", () => {
  const c = config();
  const sale = T.rebalance(twoLots(), flatPrices, c).find((t) => t.ticker === "VTI");
  const bill = (lotSelector) => T.sum(
    T.planSale(twoLots()[0], -sale.shares, { ...c, lotSelector })
      .map(({ lot, shares }) => T.taxCost({ ...lot, shares }, flatPrices.VTI, now, T.DEFAULT_TAX_RATES)));
  assert.ok(bill(T.highestCostFirst) < bill(T.fifo));
});
test("RebalanceNoTradesWhenBalanced", () =>
  assert.equal(T.rebalance(balanced(), flatPrices, config({ minTradeSize: 1 })).length, 0));

// Not in the Go tests: the browser toy's own additions.
test("a lot is still short-term on its first anniversary, leap year or not", () => {
  const held = (from, to) => T.isLongTerm(lot(1, 1, new Date(from)), new Date(to));
  assert.equal(held("2025-06-02", "2026-06-02"), false);
  assert.equal(held("2025-06-02", "2026-06-03"), true);
  assert.equal(held("2027-06-02", "2028-06-02"), false); // 366 days, because of February 29
  assert.equal(held("2027-06-02", "2028-06-03"), true);
});
test("applyTrades lands on target, keeps total value and leaves the input alone", () => {
  const before = twoLots();
  const c = config({ lotSelector: T.highestCostFirst });
  const after = T.applyTrades(before, flatPrices, T.rebalance(before, flatPrices, c), c);
  assert.ok(T.driftCost(after, flatPrices) < 1e-12);
  assert.equal(T.portfolioValue(after, flatPrices), 15000);
  assert.deepEqual(after[0].lots.map((l) => l.shares), [50, 10]);
  assert.equal(after[1].lots.at(-1).costBasis, 100);
  assert.deepEqual(before, twoLots());
});
