// Checks the rules of the levels, and proves each level's best answer by
// trying every possible one. Run with: node --test site/rebalance/tests/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tax-lots.js");
const Desk = require("../desk.js");
const Raccoon = require("../raccoon.js");
const LEVELS = require("../levels.js");
const solve = require("./solver.js");

const piece = (gain, longTerm) => ({ gain, longTerm });
const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-6, `${got} is not ${want}`);

// A one-client level for testing rules on their own.
const makeGame = (lots, extra = {}) => Desk.open({
  cash: { start: 10000, target: 10, band: 10 },
  holdings: [{ ticker: "SOCK", target: 50, band: 50, lots }],
  ...extra,
});
const sockSale = (lots, sells) => {
  const moves = { sells: Object.fromEntries(sells.map((n, i) => [`SOCK-${i}`, n])), buys: {} };
  return Desk.settle(makeGame(lots), moves).rows[0].pieces;
};

// --- Netting ---

test("gains are taxed at their own rates", () => {
  const bill = Desk.taxBill([piece(1000, false), piece(2000, true)]);
  near(bill.tax, 1000 * 0.35 + 2000 * 0.15);
});
test("losses cancel gains of the same kind first", () => {
  const bill = Desk.taxBill([piece(1000, false), piece(-400, false), piece(2000, true), piece(-500, true)]);
  near(bill.tax, 600 * 0.35 + 1500 * 0.15);
});
test("a leftover short-term loss cancels long-term gains", () => {
  near(Desk.taxBill([piece(-1000, false), piece(3000, true)]).tax, 2000 * 0.15);
});
test("a leftover long-term loss cancels short-term gains", () => {
  near(Desk.taxBill([piece(3000, false), piece(-1000, true)]).tax, 2000 * 0.35);
});
test("a net loss means no tax and a loss saved for later, never a refund", () => {
  const bill = Desk.taxBill([piece(-3000, false), piece(1000, true)]);
  near(bill.tax, 0);
  near(bill.lossLeft, 2000);
});

// --- Holding period ---

test("days to long-term agrees with the tax lot rule", () => {
  for (let days = 360; days < 370; days++) {
    const [lot] = makeGame([[100, 10, `${days}d`]]).holdings[0].lots;
    assert.equal(Desk.daysToLongTerm(lot) <= 0, T.isLongTerm(lot, Desk.TODAY), `${days} days`);
  }
});

// --- Wash sales: the price is $20, so a $30 cost is a loss ---

test("a loss counts when nothing was bought recently", () => {
  const [sold] = sockSale([[400, 30, "15m"], [400, 19, "31d"]], [4]);
  assert.equal(sold.washed, 0);
  near(sold.gain, -4000);
});
test("a loss waits when matching shares were bought within 30 days", () => {
  const [sold] = sockSale([[400, 30, "15m"], [400, 19, "30d"]], [4]);
  assert.equal(sold.washed, 400);
  near(sold.gain, 0);
  near(sold.disallowed, 4000);
});
test("only as many shares are washed as were bought", () => {
  const [sold] = sockSale([[400, 30, "15m"], [100, 19, "12d"]], [4]);
  assert.equal(sold.washed, 100);
  near(sold.gain, -3000);
});
test("each recent share holds up only one sold share, oldest lot first", () => {
  const sold = sockSale([[100, 30, "9m"], [100, 30, "15m"], [150, 19, "12d"]], [4, 4]);
  assert.deepEqual(sold.map((p) => p.washed), [50, 100]);
});
test("recent shares that are also sold don't wash the loss", () => {
  const [old] = sockSale([[400, 30, "15m"], [400, 19, "12d"]], [4, 4]);
  assert.equal(old.washed, 0);
});
test("a gain is never washed", () => {
  const [sold] = sockSale([[400, 10, "15m"], [400, 19, "12d"]], [4]);
  near(sold.gain, 4000);
});

// --- Limits and cash ---

test("limits are measured on what is left after the client is paid", () => {
  const game = makeGame([[2000, 10, "15m"]], { request: { amount: 10000, item: "test" } });
  const result = Desk.settle(game, Desk.noMoves());
  assert.equal(game.start, 50000);
  near(result.rows[0].weight, 100);
  near(result.cash.weight, 0);
});
test("weights add up to 100% and trading alone keeps the total", () => {
  for (const level of LEVELS) {
    const game = Desk.open(level);
    for (const moves of [Desk.noMoves(), level.best]) {
      const result = Desk.settle(game, moves);
      near(result.cash.weight + result.rows.reduce((sum, r) => sum + r.weight, 0), 100);
    }
  }
});
test("locked piles can't be traded, and one pile can't be bought and sold at once", () => {
  const game = Desk.open(LEVELS.find((l) => l.id === "wizard"));
  assert.equal(Desk.blocked(game, Desk.noMoves(), "HAUNT", "sell"), "locked");
  assert.equal(Desk.blocked(game, { sells: { "MOON-0": 1 }, buys: {} }, "MOON", "buy"), "selling");
  assert.equal(Desk.blocked(game, { sells: {}, buys: { MOON: 1 } }, "MOON", "sell"), "buying");
});

// --- Each level ---

for (const level of LEVELS) {
  test(`${level.id}: the raccoon's answer is legal, and nothing beats it`, () => {
    const game = Desk.open(level);
    const answer = Desk.settle(game, level.best);
    const found = solve(level);
    assert.equal(Desk.settle(game, Desk.noMoves()).ok, false, "should start broken");
    assert.equal(answer.ok, true);
    near(answer.bill.tax, found.tax);
    // All three star ratings can be earned.
    const ratings = new Set(found.legal.map((tax) => Desk.stars(level, { ok: true, bill: { tax } }, found.tax)));
    assert.deepEqual([...ratings].sort(), [1, 2, 3]);
  });

  test(`${level.id}: random play never finds a cheaper legal answer`, () => {
    const game = Desk.open(level);
    const par = Desk.settle(game, level.best).bill.tax;
    let seed = 7;
    const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 20000; i++) {
      const moves = Desk.noMoves();
      for (const h of game.holdings.filter((x) => !x.locked)) {
        if (random(2)) for (const lot of h.lots) moves.sells[lot.id] = random(5);
        else moves.buys[h.ticker] = random(12);
      }
      const result = Desk.settle(game, moves);
      if (result.ok) assert.ok(result.bill.tax >= par - 1e-6, JSON.stringify(moves));
    }
  });

  test(`${level.id}: every trade the raccoon makes has a reason`, () => {
    const game = Desk.open(level);
    const result = Desk.settle(game, level.best);
    const notes = Raccoon.notes(game, result);
    assert.equal(notes.length, result.rows.filter((r) => r.sold || r.bought).length);
    for (const note of notes) {
      assert.ok(note.why && !note.why.includes("undefined"), note.ticker);
      assert.ok(!["NO_REASON", "SPARE_CASH_AWAY"].includes(note.code), `${note.ticker}: ${note.code}`);
      if (note.action.startsWith("Sell")) assert.ok(note.lots.length > 0);
    }
  });
}

test("a loss sold when the cash wasn't needed is explained by the loss", () => {
  for (const [id, code] of [["pirate", "USE_LOSS"], ["yeti", "USE_LOSS"], ["wizard", "RAISE_CASH"]]) {
    const level = LEVELS.find((l) => l.id === id);
    const game = Desk.open(level);
    const notes = Raccoon.notes(game, Desk.settle(game, level.best));
    assert.equal(notes.find((n) => n.ticker === "DUCK").code, code, id);
  }
});

test("a pointless trade is called out", () => {
  const game = Desk.open(LEVELS[0]);
  const result = Desk.settle(game, { sells: {}, buys: { DUCK: 1 } });
  assert.equal(Raccoon.notes(game, result).find((n) => n.ticker === "DUCK").code, "NO_REASON");
});
