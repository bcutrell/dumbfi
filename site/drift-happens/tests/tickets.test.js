// Checks Drift Happens over many random rounds. Run with: make test
const test = require("node:test");
const assert = require("node:assert/strict");
const Tickets = require("../tickets.js");

function seeded(seed) {
  let n = seed;
  return () => (n = (n * 48271) % 2147483647) / 2147483647;
}
const rounds = Array.from({ length: 1000 }, (_, i) => Tickets.newRound(seeded(i + 1)));
const all = rounds.flat();
const calls = (right) => all.filter((t) => t.right === right);
const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-6, `${got} is not ${want}`);

// The limits, worked out again from what the screen shows.
const inRange = (rows, key) => rows.every((r) => Math.abs(r[key] - r.target) <= 5);
const errorOf = (rows, key) => Tickets.trackingError(rows.map((r) => r[key] - r.target));
const fine = (t, key, tax) => inRange(t.view.rows, key) && errorOf(t.view.rows, key) <= 2 && tax <= t.budget;

test("tracking error matches answers worked out by hand", () => {
  near(Tickets.trackingError([0, 0, 0, 0]), 0);
  near(Tickets.trackingError([10, 0, 0, 0]), 3); // 10 points of something that swings 30%
  // 8 points of cheese for 8 of naps: sqrt(2.4^2 + 1.2^2 - 2 * 0.3 * 2.4 * 1.2)
  near(Tickets.trackingError([8, 0, 0, -8]), Math.sqrt(5.76 + 1.44 - 1.728));
});
test("a round has eight people, every call, and an easy start", () => {
  for (const round of rounds) {
    assert.equal(new Set(round.map((t) => t.client)).size, 8);
    for (const call of Tickets.CALLS) {
      const n = round.filter((t) => t.right === call).length;
      assert.ok(n >= 1 && n <= 3, `${call}: ${n}`);
    }
    assert.ok(["trade", "hold"].includes(round[0].right));
  }
});
test("hold: everything is fine before, and trading would cost tax", () => {
  for (const t of calls("hold")) assert.ok(fine(t, "before", 0) && t.view.tax >= 100);
});
test("trade: something is off before, and nothing is after", () => {
  for (const t of calls("trade")) assert.ok(!fine(t, "before", 0) && fine(t, "after", t.view.tax));
});
test("adjust: the trade doesn't work as proposed, but other sizes do", () => {
  for (const t of calls("adjust")) {
    assert.ok(!fine(t, "before", 0) && !fine(t, "after", t.view.tax));
    assert.ok(Tickets.SIZES.filter((s) => Tickets.preview(t, s).ok).length >= 3);
  }
  const some = (ok) => calls("adjust").some(ok);
  assert.ok(some((t) => !t.view.limits.tax) && some((t) => !t.view.limits.range), "both kinds turn up");
});

// Reads a ticket the way a careful player would.
function impossible({ view, retirement }) {
  const total = view.rows.reduce((sum, r) => sum + r.after, 0);
  const sales = view.rows.filter((r) => r.move < 0);
  return Math.abs(total - 100) > 0.01
    || view.rows.some((r) => r.after < 0 || Math.abs(r.before + r.move - r.after) > 0.01)
    || (view.tax > 0 && (retirement || sales.every((r) => r.gain <= 0)));
}
test("bug: the screen shows something impossible, and only bugs do", () => {
  for (const t of all) assert.equal(impossible(t), t.right === "bug", `${t.bug ?? t.right}: ${t.why}`);
  assert.equal(new Set(calls("bug").map((t) => t.bug)).size, Object.keys(Tickets.BUGS).length);
});
test("the tax on the screen is 15% or 35% of the profit", () => {
  for (const t of all.filter((x) => x.right !== "bug" && !x.retirement)) {
    const sales = t.view.rows.filter((r) => r.move < 0);
    if (sales.length !== 1) continue;
    near(t.view.tax, Math.max(0, sales[0].gain) * (sales[0].longTerm ? 0.15 : 0.35));
  }
});
test("no explanation is broken", () => {
  for (const t of all) assert.ok(t.why && !/undefined|NaN|null|-\$/.test(t.why), t.why);
});
