// Send It? tickets: a trade for a whole account, and whether it should go out.
// The answer always comes from the same three limits, checked in this order:
//   bug     the numbers can't be right
//   hold    everything is within its limits already
//   trade   something isn't, and this trade fixes it
//   adjust  something isn't, and this trade is the wrong size to fix it
// Pure functions, no page. Everything here is invented.
const Tickets = (() => {
  const node = typeof module !== "undefined";
  const T = node ? require("../rebalance/tax-lots.js") : TaxLots;
  const { taxBill } = node ? require("../rebalance/desk.js") : Desk;
  const { money } = node ? require("../rebalance/shared.js") : Shared;

  const CALLS = ["trade", "hold", "adjust", "bug"];
  const ROUNDS = 8;
  const POINT = 1000; // every account is $100,000, so 1% is $1,000
  const BAND = 5; // each holding can be this many points from its target
  const MAX_ERROR = 2; // tracking error limit, in percent
  const BUDGETS = [500, 1000, 1500];
  const STOCKS = ["MOON", "DUCK", "SOCK", "NAPS"];
  // How much each one swings in a year, and how much they move together.
  const SWING = { MOON: 0.3, DUCK: 0.25, SOCK: 0.2, NAPS: 0.15 };
  const TOGETHER = 0.3;

  const PEOPLE = [
    ["gnome", "Larry the Lawn Gnome"], ["gnome", "Sherry, Head Gnome"],
    ["ghost", "Linda, Also a Ghost"], ["ghost", "The Late Mr. Pibb"],
    ["pirate", "First Mate Crumbs"], ["pirate", "Dread Pirate Susan"],
    ["vampire", "Countess Pivot Table"], ["vampire", "Vlad from Accounting"],
    ["yeti", "Greg Yeti"], ["yeti", "Big Kevin"],
    ["wizard", "Pam, Deputy Wizard"], ["wizard", "Merlin's Landlord"],
  ];

  const { sum } = T;
  const NAMES = { MOON: "Moon Cheese", DUCK: "Rubber Duck", SOCK: "Lost Sock", NAPS: "Nap Pods" };
  const nameOf = (stock) => NAMES[stock];

  // --- The three numbers ---

  // How far the account's yearly return is likely to drift from its target
  // mix's, in percent: the size of the gaps, weighed by how risky each one is.
  function trackingError(gaps) {
    const parts = gaps.map((gap, i) => gap * SWING[STOCKS[i]]);
    return Math.sqrt(sum(parts.flatMap((a, i) => parts.map((b, j) => a * b * (i === j ? 1 : TOGETHER)))));
  }

  // What the account looks like with the trade at this size, where 1 is as proposed.
  function preview(ticket, size = 1) {
    const rows = ticket.rows.map((row) => {
      const move = row.move * size;
      return { ...row, move, after: row.before + move, gain: row.move < 0 ? -move * POINT * row.profit : 0 };
    });
    const bill = taxBill(rows.filter((r) => r.move < 0).map((r) => ({ gain: r.gain, longTerm: r.longTerm })));
    return check({
      rows, budget: ticket.budget,
      tax: ticket.retirement ? 0 : bill.tax,
      error: trackingError(rows.map((r) => r.after - r.target)),
    });
  }

  const inRange = (weight, target) => Math.abs(weight - target) <= BAND + 1e-9;

  function check(view) {
    const rows = view.rows.map((r) => ({ ...r, ok: inRange(r.after, r.target) }));
    const limits = {
      range: rows.every((r) => r.ok),
      error: view.error <= MAX_ERROR + 1e-9,
      tax: view.tax <= view.budget + 1e-9,
    };
    return { ...view, rows, limits, ok: limits.range && limits.error && limits.tax };
  }

  // The right call when the numbers can be trusted.
  function judge(ticket) {
    if (preview(ticket, 0).ok) return "hold";
    return preview(ticket).ok ? "trade" : "adjust";
  }

  // --- Making tickets ---

  const SIZES = Array.from({ length: 21 }, (_, i) => i / 10); // the sizes the slider can pick

  function draft(dice) {
    const targets = dice.shuffle([30, 30, 20, 20]);
    const x = dice.pick([2, 3, 4, 6, 7, 8, 9]);
    const gaps = dice.shuffle(dice.pick([[x, -x, 0, 0], [x, -x, 0, 0], [x, 1, -x - 1, 0], [5, 4, -5, -4], [4, 2, -3, -3]]));
    const scale = dice.pick([1, 1, 1, 0.5, 2]); // too small and too big on purpose, now and then
    return {
      retirement: dice.random() < 0.2,
      budget: dice.pick(BUDGETS),
      rows: STOCKS.map((stock, i) => ({
        stock, target: targets[i], before: targets[i] + gaps[i], move: -gaps[i] * scale || 0,
        profit: dice.pick([0.6, 0.5, 0.4, 0.25, -0.2]), // part of a sale's price that is profit
        longTerm: dice.random() < 0.6,
      })),
    };
  }

  // Leaves out close calls, so a ticket never hangs on a rounding error.
  function clear(ticket) {
    const [before, after] = [preview(ticket, 0), preview(ticket)];
    if (ticket.rows.some((r) => !Number.isInteger(r.move))) return false;
    if ([before, after].some((v) => Math.abs(v.error - MAX_ERROR) < 0.15)) return false;
    if (Math.abs(after.tax - ticket.budget) < 50) return false;
    const call = judge(ticket);
    // Trading for free, or for a useful loss, isn't clearly wrong, so holds always cost tax.
    if (call === "hold") return after.tax >= 100;
    if (call === "adjust") return SIZES.filter((s) => preview(ticket, s).ok).length >= 3;
    return true;
  }

  function make(call, dice) {
    for (;;) {
      const ticket = draft(dice);
      if (judge(ticket) === call && clear(ticket)) return ticket;
    }
  }

  // Ways to break a good trade. Each changes what the screen says, and explains itself.
  const BUGS = {
    missingMoney({ view }, dice) {
      const extra = dice.pick([5, 6, 8]);
      const buy = view.rows.find((r) => r.move > 0);
      buy.move += extra;
      buy.after += extra;
      const [sold, bought] = [-1, 1].map((side) => sum(view.rows.map((r) => Math.max(0, r.move * side))) * POINT);
      return `It sells ${money(sold)} but buys ${money(bought)}. Where's the rest coming from?`;
    },
    wrongWay({ view }) {
      const sale = view.rows.find((r) => r.move < 0);
      sale.after = sale.before - sale.move;
      return `It sells ${nameOf(sale.stock)}, but the holding gets bigger.`;
    },
    oversold({ view }, dice) {
      const sale = view.rows.find((r) => r.move < 0);
      const buy = view.rows.find((r) => r.move > 0);
      const extra = sale.before + dice.pick([4, 6]) + sale.move;
      sale.move -= extra;
      sale.after -= extra;
      sale.gain = -sale.move * POINT * sale.profit;
      buy.move += extra;
      buy.after += extra;
      return `It sells ${money(-sale.move * POINT)} of ${nameOf(sale.stock)}. The account only has ${money(sale.before * POINT)}.`;
    },
    taxedLoss({ view, ticket }) {
      for (const r of view.rows.filter((x) => x.move < 0)) r.gain = -Math.abs(r.gain);
      view.tax = ticket.budget * 0.6;
      return `Every sale is at a loss, so the tax should be $0. It says ${money(view.tax)}.`;
    },
    taxedRetirement({ view, ticket }) {
      ticket.retirement = true;
      view.tax = ticket.budget * 0.6;
      return `Sales in a retirement account aren't taxed. It says ${money(view.tax)}.`;
    },
  };

  function makeBug(name, dice) {
    let ticket;
    do ticket = make("trade", dice); while (ticket.retirement);
    const view = preview(ticket);
    const why = BUGS[name]({ view, ticket }, dice);
    view.error = trackingError(view.rows.map((r) => r.after - r.target));
    return { ...ticket, bug: name, view: check(view), why };
  }

  // --- Why ---

  const RULES = {
    trade: "Something's off and the trade fixes it? Send it.",
    hold: "If nothing's off, don't pay tax to tidy up.",
    adjust: "Right idea, wrong size? Fix the size.",
    bug: "Check the numbers before you trust them.",
  };

  // What is wrong with a view, worst first, in a few words.
  function problems(view) {
    const out = view.rows.filter((r) => !r.ok)
      .map((r) => `${nameOf(r.stock)} is too ${r.after > r.target ? "high" : "low"}`);
    if (out.length) return out[0];
    if (!view.limits.error) return "Tracking error is over the limit";
    return view.limits.tax ? null : "The tax is over budget";
  }

  function explain(ticket) {
    const [before, after] = [preview(ticket, 0), preview(ticket)];
    if (ticket.right === "hold") return `Everything was already within its limits. This would waste ${money(after.tax)} on tax.`;
    if (ticket.right === "trade") return `${problems(before)}. This fixes it ${after.tax ? `for ${money(after.tax)}, within the tax budget` : "with no tax"}.`;
    return `${problems(before)}, so it needs a trade. As proposed, ${problems(after).replace(/^The|^Tracking/, (w) => w.toLowerCase())}.`;
  }

  // --- A round of eight ---

  // At least one of each call, and the rest at random, so counting doesn't help.
  function newRound(random = Math.random) {
    const shuffle = (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    const dice = { random, shuffle, pick: (list) => list[Math.floor(random() * list.length)] };
    // Two of each to draw the other four from, so no call comes up more than three times.
    const extra = shuffle([...CALLS, ...CALLS]).slice(0, ROUNDS - CALLS.length);
    const first = dice.pick(["trade", "hold"]); // the two plain ones make a kinder start
    const calls = [...CALLS, ...extra];
    calls.splice(calls.indexOf(first), 1);
    const people = shuffle(PEOPLE);
    const bugs = shuffle(Object.keys(BUGS));
    return [first, ...shuffle(calls)].map((right, i) => {
      const ticket = right === "bug" ? makeBug(bugs.pop(), dice) : make(right, dice);
      const full = { ...ticket, right, sprite: people[i][0], client: people[i][1] };
      return { ...full, view: ticket.view ?? preview(full), why: ticket.why ?? explain(full) };
    });
  }

  const stars = (correct) => (correct === ROUNDS ? 3 : correct >= 6 ? 2 : correct >= 4 ? 1 : 0);

  return { CALLS, RULES, BUGS, SIZES, POINT, BAND, MAX_ERROR, ROUNDS, trackingError, preview, judge, problems, newRound, stars, nameOf };
})();

if (typeof module !== "undefined") module.exports = Tickets;
