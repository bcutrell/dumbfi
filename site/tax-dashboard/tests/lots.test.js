// Run with: node --test site/tax-dashboard/tests/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { DATES, PRICES, LOTS, longTermDate, lotAt } = require("../lots.js");

const [oldApple, newApple, exxon] = LOTS;
const DECEMBER = 11;

test("every month has a price for every stock", () => {
  assert.equal(DATES.length, 12);
  for (const prices of Object.values(PRICES)) assert.equal(prices.length, 12);
});

test("same stock, same day, different profit", () => {
  const a = lotAt(oldApple, DECEMBER);
  const b = lotAt(newApple, DECEMBER);
  assert.deepEqual([a.paid, a.worth, a.profit], [1845, 2519, 674]);
  assert.deepEqual([b.paid, b.worth, b.profit], [2336, 2519, 183]);
});

test("a losing lot has lost bricks and no gained ones", () => {
  const lot = lotAt(exxon, DECEMBER);
  assert.deepEqual([lot.paid, lot.worth, lot.profit], [2465, 2096, -369]);
  assert.deepEqual([lot.kept, lot.gained, lot.lost], [21, 0, 4]);
});

test("tax is a share of the profit, and a loss owes nothing", () => {
  const a = lotAt(oldApple, DECEMBER);
  assert.deepEqual([a.rate, a.tax, a.taxIfLongTerm], [0.35, 236, 101]);
  assert.equal(lotAt(newApple, DECEMBER).tax, 64);
  assert.equal(lotAt(exxon, DECEMBER).tax, 0);
});

test("a lot does not exist before it is bought", () => {
  assert.equal(lotAt(newApple, 5), null);
  assert.notEqual(lotAt(newApple, 6), null);
});

test("exactly one year is still short term", () => {
  assert.equal(longTermDate("2024-01-02"), "2025-01-03");
  assert.equal(longTermDate("2024-12-31"), "2026-01-01");
  assert.equal(lotAt(oldApple, DECEMBER).daysToLongTerm, 4);
});
