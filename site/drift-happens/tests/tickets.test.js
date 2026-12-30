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
const plain = all.filter((t) => !t.note);
const noted = (kind) => all.filter((t) => t.kind === kind);
const calls = (right) => plain.filter((t) => t.right === right);
const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-6, `${got} is not ${want}`);

// The limits, worked out again from what the screen shows.
const inRange = (rows, key) => rows.every((r) => Math.abs(r[key] - r.target) <= 5);
const errorOf = (rows, key) => Tickets.trackingError(rows.map((r) => r[key] - r.target));
const fine = (t, key, tax) => inRange(t.view.rows, key) && errorOf(t.view.rows, key) <= 2 && tax <= 500;

test("tracking error matches answers worked out by hand", () => {
  near(Tickets.trackingError([0, 0, 0, 0]), 0);
  near(Tickets.trackingError([10, 0, 0, 0]), 3); // 10 points of something that swings 30%
  // 8 points of cheese for 8 of naps: sqrt(2.4^2 + 1.2^2 - 2 * 0.3 * 2.4 * 1.2)
  near(Tickets.trackingError([8, 0, 0, -8]), Math.sqrt(5.76 + 1.44 - 1.728));
});
test("a round has eight people, every call, an easy start and two notes at the end", () => {
  for (const round of rounds) {
    assert.equal(new Set(round.map((t) => t.client)).size, 8);
    for (const call of Tickets.CALLS) assert.ok(round.slice(0, 6).some((t) => t.right === call), call);
    assert.ok(["trade", "hold"].includes(round[0].right));
    assert.deepEqual(round.map((t) => Boolean(t.note)), [false, false, false, false, false, false, true, true]);
    for (const t of round.slice(0, 3)) assert.equal(t.view.rows.filter((r) => r.move).length, 2);
  }
});

// --- The AI ---

const slip = (t) => t.ai.call !== t.right;
test("the AI starts right, slips up in round two or three, and is wrong three times", () => {
  for (const round of rounds) {
    assert.equal(slip(round[0]), false);
    assert.ok(slip(round[1]) || slip(round[2]));
    assert.equal(round.filter(slip).length, 3);
  }
});
test("agreeing with the AI every time only earns one star", () => {
  assert.equal(Tickets.stars(8 - 3), 1);
  assert.equal(Tickets.stars(8), 3);
});
test("the AI's wording doesn't give a mistake away", () => {
  const shape = (t) => `${t.ai.call}: ${t.ai.claim.replace(/Moon Cheese|Rubber Duck|Lost Sock|Nap Pods/g, "X").replace(/[$][0-9,]+/g, "$")}`;
  const honest = new Set(all.filter((t) => !slip(t)).map(shape));
  for (const t of all.filter(slip)) assert.ok(honest.has(shape(t)), shape(t));
});

// --- Ordinary tickets ---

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
  for (const t of plain) assert.equal(impossible(t), t.right === "bug", `${t.bug ?? t.right}: ${t.why}`);
  assert.equal(new Set(calls("bug").map((t) => t.bug)).size, Object.keys(Tickets.BUGS).length);
});
test("the tax on the screen is 15% of the profit, or what a loss saves", () => {
  for (const t of plain.filter((x) => x.right !== "bug" && !x.retirement)) {
    near(t.view.tax, t.view.rows.reduce((sum, r) => sum + r.gain, 0) * 0.15);
  }
});

// --- Tickets with a note ---

test("split: a price cut that comes with extra shares is a bug, and a real one is a trade", () => {
  for (const t of noted("split")) {
    assert.equal(t.right, /twice as many shares/.test(t.note) ? "bug" : "trade");
    assert.ok(!fine(t, "before", 0) && fine(t, "after", t.view.tax));
  }
  // Yesterday: 20% duck. Halve its price and only the account that lost money shrinks.
  assert.equal(Math.round((10 / 90) * 100), 11);
});
test("wash: the loss counts once 30 days have passed", () => {
  for (const t of noted("wash")) {
    assert.equal(t.right, t.days > 30 ? "trade" : "hold");
    assert.ok(t.note.includes(`${t.days} days`));
    assert.ok(fine(t, "before", 0) && fine(t, "after", t.view.tax));
    near(t.view.tax, t.view.rows.reduce((sum, r) => sum + r.gain, 0) * 0.15);
  }
});
test("each note goes both ways and looks the same apart from the note", () => {
  for (const kind of ["split", "wash"]) {
    assert.equal(new Set(noted(kind).map((t) => t.right)).size, 2);
    assert.equal(new Set(noted(kind).map((t) => JSON.stringify(t.view))).size, 1);
  }
});
test("no wording is broken", () => {
  for (const t of all) for (const text of [t.why, t.ai.claim]) assert.ok(text && !/undefined|NaN|null|-\$|[.][.]/.test(text), text);
});
