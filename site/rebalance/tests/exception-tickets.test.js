// Checks the Exception Desk's tickets over many shuffled days.
const test = require("node:test");
const assert = require("node:assert/strict");
const Exceptions = require("../exception-tickets.js");

function seeded(seed) {
  let n = seed;
  return () => (n = (n * 48271) % 2147483647) / 2147483647;
}
const days = Array.from({ length: 2000 }, (_, i) => Exceptions.newDay(seeded(i + 1)));
const tickets = days.flat();
const kind = (name) => tickets.filter((t) => t.kind === name);

test("a day has one ticket of each kind, half trades and half holds", () => {
  for (const day of days) {
    assert.equal(new Set(day.map((t) => t.kind)).size, 8);
    assert.equal(new Set(day.map((t) => t.client)).size, 8);
    assert.equal(day.filter((t) => t.right === "hold").length, 4);
    assert.equal(day[0].kind, "range");
  }
});
test("there are exactly enough investigations for the tickets that need one", () => {
  for (const day of days) assert.equal(day.filter((t) => t.gap).length, Exceptions.CALLS);
  for (const t of tickets) assert.equal(t.facts.some(([, value]) => value === null), Boolean(t.gap));
});
test("a ticket with a gap looks the same whichever way it should go", () => {
  for (const name of ["split", "cash", "wash"]) {
    const faces = (right) => new Set(kind(name).filter((t) => t.right === right).map((t) => t.plan + JSON.stringify(t.facts)));
    assert.deepEqual([...faces("hold")].sort(), [...faces("trade")].sort());
  }
});
test("no ticket has a broken number or a blank line", () => {
  for (const t of tickets) {
    const text = [t.plan, t.found, t.why, t.rule, ...t.facts.flat().filter((x) => x !== null)];
    for (const line of text) assert.ok(line && !/undefined|NaN|null|-\$/.test(line), `${t.kind}: ${line}`);
  }
});

// Each rule, worked out again from the raw numbers.
const RULES = {
  range: ({ weight }) => weight > 35,
  birthday: ({ days: held, gain, retirement }) => retirement || gain < 0 || held > 365,
  newMoney: ({ weight, deposit }) => (weight * 1000) / (100000 + deposit) > 0.35,
  shelter: ({ retirement }) => !retirement,
  charity: ({ gain }) => gain < 0,
  split: ({ weight }) => weight < 25,
  cash: ({ needed }) => !needed,
  wash: ({ days: ago }) => ago > 30,
};
for (const [name, shouldTrade] of Object.entries(RULES)) {
  test(`${name}: the answer follows from the numbers, and goes both ways`, () => {
    for (const t of kind(name)) assert.equal(t.right, shouldTrade(t.data) ? "trade" : "hold", t.why);
    assert.equal(new Set(kind(name).map((t) => t.right)).size, 2);
  });
}

test("waiting for the lower rate saves 20% of the profit", () => {
  for (const t of kind("birthday").filter((x) => x.right === "hold")) {
    assert.ok(Math.abs(t.waste - t.data.gain * 0.2) < 1e-6);
  }
});
test("always trading or always holding gets half right", () => {
  const [day] = days;
  for (const answer of ["trade", "hold"]) assert.equal(Exceptions.score(day, day.map(() => answer)).correct, 4);
});
test("a perfect day earns three stars and wastes nothing", () => {
  for (const day of days.slice(0, 50)) {
    assert.deepEqual(Exceptions.score(day, day.map((t) => t.right)), { correct: 8, waste: 0, stars: 3 });
  }
});
