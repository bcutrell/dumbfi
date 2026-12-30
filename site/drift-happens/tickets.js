// Drift Happens tickets: a trade for a whole account, what the AI says about it,
// and what the right call is. The AI is scripted, and wrong on purpose now and then.
// Most answers come from the same three limits, checked in this order:
//   bug     the numbers can't be right
//   hold    everything is within its limits already
//   trade   something isn't, and this trade fixes it
//   adjust  something isn't, and this trade is the wrong size to fix it
// The last two tickets each come with a note, and the note decides those.
// Pure functions, no page. Everything here is invented.
const Tickets = (() => {
  const node = typeof module !== "undefined";
  const T = node ? require("../rebalance/tax-lots.js") : TaxLots;
  const { money } = node ? require("../rebalance/shared.js") : Shared;

  const CALLS = ["trade", "hold", "adjust", "bug"];
  const ROUNDS = 8;
  const POINT = 1000; // every account is $100,000, so 1% is $1,000
  const BAND = 5; // each holding can be this many points from its target
  const MAX_ERROR = 2; // tracking error limit, in percent
  const MAX_TAX = 500;
  const TAX_RATE = T.DEFAULT_TAX_RATES.longTerm; // everything here was held for over a year
  const STOCKS = ["MOON", "DUCK", "SOCK", "NAPS"];
  // How much each one swings in a year, and how much they move together.
  const SWING = { MOON: 0.3, DUCK: 0.25, SOCK: 0.2, NAPS: 0.15 };
  const TOGETHER = 0.3;

  // [picture in Shared.CLIENTS, name]
  const PEOPLE = [
    ["gnome", "Larry the Lawn Gnome"], ["gnome", "Sherry, Head Gnome"],
    ["ghost", "Linda, Also a Ghost"], ["ghost", "The Late Mr. Pibb"],
    ["pirate", "First Mate Crumbs"], ["pirate", "Dread Pirate Susan"],
    ["vampire", "Countess Pivot Table"], ["vampire", "Vlad from Accounting"],
    ["yeti", "Greg Yeti"], ["yeti", "Big Kevin"],
    ["wizard", "Pam, Deputy Wizard"], ["wizard", "Merlin's Landlord"],
  ];

  // Everything random goes through these, so tests can replay a round.
  function makeDice(random) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    const shuffle = (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return { random, pick, shuffle };
  }

  const { sum } = T;
  const NAMES = { MOON: "Moon Cheese", DUCK: "Rubber Duck", SOCK: "Lost Sock", NAPS: "Nap Pods" };
  const nameOf = (stock) => NAMES[stock];

  // --- Tax and tracking error ---

  // How far the account's yearly return is likely to drift from its target
  // mix's, in percent: the size of the gaps, weighed by how risky each one is.
  function trackingError(gaps) {
    const parts = gaps.map((gap, i) => gap * SWING[STOCKS[i]]);
    return Math.sqrt(sum(parts.flatMap((a, i) => parts.map((b, j) => a * b * (i === j ? 1 : TOGETHER)))));
  }

  // What the account looks like with the trade at this size, where 1 is as proposed.
  // Tax below zero is what a loss saves.
  function preview(ticket, size = 1) {
    const rows = ticket.rows.map((row) => {
      const move = row.move * size;
      return { ...row, move, after: row.before + move, gain: row.move < 0 ? -move * POINT * row.profit : 0 };
    });
    return check({
      rows,
      tax: ticket.retirement ? 0 : sum(rows.map((r) => r.gain)) * TAX_RATE,
      error: trackingError(rows.map((r) => r.after - r.target)),
    });
  }

  const inRange = (weight, target) => Math.abs(weight - target) <= BAND + 1e-9;

  function check(view) {
    const rows = view.rows.map((r) => ({ ...r, ok: inRange(r.after, r.target) }));
    const limits = {
      range: rows.every((r) => r.ok),
      error: view.error <= MAX_ERROR + 1e-9,
      tax: view.tax <= MAX_TAX + 1e-9,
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

  // Easy ones only move two holdings.
  function draft(dice, easy) {
    const targets = dice.shuffle([30, 30, 20, 20]);
    const x = dice.pick([2, 3, 4, 6, 7, 8, 9]);
    const pair = [x, -x, 0, 0];
    const gaps = dice.shuffle(easy ? pair : dice.pick([pair, [x, 1, -x - 1, 0], [5, 4, -5, -4], [4, 2, -3, -3]]));
    const scale = dice.pick([1, 1, 1, 0.5, 2]); // too small and too big on purpose, now and then
    return {
      retirement: dice.random() < 0.2,
      rows: STOCKS.map((stock, i) => ({
        stock, target: targets[i], before: targets[i] + gaps[i], move: -gaps[i] * scale || 0,
        profit: dice.pick([0.6, 0.5, 0.4, 0.25, -0.2]), // part of a sale's price that is profit
      })),
    };
  }

  // Leaves out close calls, so a ticket never hangs on a rounding error.
  function clear(ticket) {
    const [before, after] = [preview(ticket, 0), preview(ticket)];
    if (ticket.rows.some((r) => !Number.isInteger(r.move))) return false;
    if ([before, after].some((v) => Math.abs(v.error - MAX_ERROR) < 0.15)) return false;
    if (Math.abs(after.tax - MAX_TAX) < 50) return false;
    const call = judge(ticket);
    // Trading for free, or for a useful loss, isn't clearly wrong, so holds always cost tax.
    if (call === "hold") return after.tax >= 100;
    if (call === "adjust") return SIZES.filter((s) => preview(ticket, s).ok).length >= 3;
    return true;
  }

  function make(call, dice, easy) {
    for (;;) {
      const ticket = draft(dice, easy);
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
      return `it sells ${money(sold)} but buys ${money(bought)}, and that doesn't add up`;
    },
    wrongWay({ view }) {
      const sale = view.rows.find((r) => r.move < 0);
      sale.after = sale.before - sale.move;
      return `it sells ${nameOf(sale.stock)}, but the holding gets bigger`;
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
      return `it sells ${money(-sale.move * POINT)} of ${nameOf(sale.stock)}, but the account only has ${money(sale.before * POINT)}`;
    },
    taxedLoss({ view }) {
      for (const r of view.rows.filter((x) => x.move < 0)) r.gain = -Math.abs(r.gain);
      view.tax = 300;
      return "a sale at a loss isn't taxed";
    },
    taxedRetirement({ view, ticket }) {
      ticket.retirement = true;
      view.tax = 300;
      return "sales in a retirement account aren't taxed";
    },
  };

  function makeBug(name, dice) {
    let ticket;
    do ticket = make("trade", dice, true); while (ticket.retirement);
    const view = preview(ticket);
    const why = BUGS[name]({ view, ticket }, dice);
    view.error = trackingError(view.rows.map((r) => r.after - r.target));
    return { ...ticket, bug: name, view: check(view), because: why };
  }

  // --- Tickets with a note ---

  // Each comes in two versions that look the same apart from the note.
  const row = (stock, target, before, move, profit) => ({ stock, target, before, move, profit });
  const NOTES = {
    // The account hasn't been told about the extra shares, so its numbers are wrong.
    split(dice) {
      const split = dice.random() < 0.5;
      const news = split ? "but everyone got twice as many shares" : dice.pick(["because somebody invented the square bathtub", "because the ducks turned out to be hollow"]);
      return {
        right: split ? "bug" : "trade",
        rows: [row("MOON", 30, 34, -4, 0.4), row("DUCK", 20, 11, 7, 0), row("SOCK", 20, 22, 0, 0), row("NAPS", 30, 33, -3, 0.4)],
        note: `Rubber Duck was 20% yesterday. Today its price halved, ${news}.`,
        because: split ? "twice the shares at half the price is still 20%, not 11%. That's a stock split"
          : "the drop is real, and this gets Rubber Duck back in range",
        claims: { trade: "Rubber Duck is too low, and this fixes it.", bug: "Rubber Duck can't be at 11%." },
      };
    },
    wash(dice) {
      const days = dice.pick([6, 12, 21, 45, 60, 90]);
      const counts = days > 30;
      return {
        right: counts ? "trade" : "hold",
        rows: [row("MOON", 30, 30, 0, 0), row("DUCK", 20, 20, 0, 0), row("SOCK", 20, 24, -5, -0.6), row("NAPS", 30, 26, 5, 0)],
        days,
        note: `They last bought Lost Sock ${days} days ago. A loss doesn't count within 30 days of buying more.`,
        because: counts ? `${days} days is long enough, so the loss counts and saves $450 in tax`
          : `${days} days is too soon, so the loss doesn't count yet. That's a wash sale`,
        claims: { trade: "This loss saves $450 in tax.", hold: "The loss won't count yet." },
      };
    },
  };

  function makeNoted(name, dice) {
    return { retirement: false, kind: name, ...NOTES[name](dice) };
  }

  // --- What the AI says ---

  // The first thing wrong with a view, in a few words.
  function problem(view) {
    const off = view.rows.find((r) => !r.ok);
    if (off) return `${nameOf(off.stock)} is too ${off.after > off.target ? "high" : "low"}`;
    if (!view.limits.error) return "tracking error is too high";
    return view.limits.tax ? null : "the tax is too high";
  }

  // "Rubber Duck is too high" becomes "Rubber Duck ends up too high".
  const endsUp = (text) => text.replace(/^([A-Z].*) is/, "$1 ends up");
  const capital = (text) => text[0].toUpperCase() + text.slice(1);

  const noTax = () => "There shouldn't be any tax.";
  const BUG_CLAIMS = {
    missingMoney: () => "The buys and sells don't match.",
    wrongWay: (stock) => `${stock} goes the wrong way.`,
    oversold: (stock) => `It sells more ${stock} than the account has.`,
    taxedLoss: noTax,
    taxedRetirement: noTax,
  };

  // A right answer and a wrong one are worded the same way, so the only way to
  // tell them apart is to check the numbers.
  function claim(ticket, said, dice) {
    if (ticket.claims) return ticket.claims[said];
    const before = preview(ticket, 0);
    const widest = before.rows.reduce((a, b) => (Math.abs(b.after - b.target) > Math.abs(a.after - a.target) ? b : a));
    const sale = ticket.rows.find((r) => r.move < 0);
    const fake = dice.pick(ticket.view.tax > 0 ? ["missingMoney", "oversold", "taxedLoss"] : ["missingMoney", "oversold"]);
    return {
      trade: `${capital(problem(before) ?? `${nameOf(widest.stock)} is too ${widest.after > widest.target ? "high" : "low"}`)}, and this fixes it.`,
      hold: "Everything is within its limits.",
      adjust: `Good idea, but ${endsUp(problem(ticket.view) ?? "the tax is too high")}.`,
      bug: BUG_CLAIMS[ticket.bug ?? fake](nameOf(sale.stock)),
    }[said];
  }

  // The mistakes the AI can make on a ticket.
  function mistakes(ticket) {
    if (ticket.claims) return Object.keys(ticket.claims).filter((call) => call !== ticket.right);
    if (ticket.right === "trade") return ticket.view.tax > 0 ? ["hold", "adjust", "bug"] : ["hold", "bug"];
    return ticket.right === "adjust" ? ["trade", "hold"] : ["trade"];
  }

  // --- Why ---

  function because(ticket) {
    const [before, after] = [preview(ticket, 0), preview(ticket)];
    if (ticket.right === "hold") return `everything is within its limits, so this just wastes ${money(after.tax)} on tax`;
    if (ticket.right === "trade") {
      const cost = after.tax > 0 ? `for ${money(after.tax)} in tax` : after.tax < 0 ? `and saves ${money(-after.tax)} in tax` : "with no tax";
      return `${problem(before)}, and this fixes it ${cost}`;
    }
    const was = problem(before);
    const name = was.split(" is ")[0];
    return `${was}, but at this size ${endsUp(problem(after)).replace(`${name} ends`, "it ends")}`;
  }

  const PRO = { trade: "send it", hold: "leave it alone", adjust: "change the size", bug: "stop and flag it" };

  // --- A round of eight ---

  // Six ordinary tickets with at least one of each call, then one of each note.
  function newRound(random = Math.random) {
    const dice = makeDice(random);
    const first = dice.pick(["trade", "hold"]); // the two plain ones make a kinder start
    const rest = [...CALLS, ...dice.shuffle(CALLS).slice(0, 2)];
    rest.splice(rest.indexOf(first), 1);
    const bugs = dice.shuffle(Object.keys(BUGS));
    const plain = [first, ...dice.shuffle(rest)].map((right, i) => {
      const easy = i < 3;
      return right === "bug" ? { ...makeBug(bugs.pop(), dice), right } : { ...make(right, dice, easy), right };
    });
    const noted = dice.shuffle(Object.keys(NOTES)).map((name) => makeNoted(name, dice));

    // The AI gets the first one right, slips up early, then twice more.
    const early = dice.pick([1, 2]);
    const wrong = new Set([early, ...dice.shuffle([1, 2, 3, 4, 5, 6, 7].filter((i) => i !== early)).slice(0, 2)]);
    const people = dice.shuffle(PEOPLE);
    return [...plain, ...noted].map((t, i) => {
      const ticket = { ...t, view: t.view ?? preview(t) };
      const said = wrong.has(i) ? dice.pick(mistakes(ticket)) : ticket.right;
      return {
        ...ticket, sprite: people[i][0], client: people[i][1],
        ai: { call: said, claim: claim(ticket, said, dice) },
        why: `A pro would ${PRO[ticket.right]}: ${ticket.because ?? because(ticket)}.`,
      };
    });
  }

  // Agreeing with the AI every time gets five right, which is one star.
  const stars = (correct) => (correct === ROUNDS ? 3 : correct >= 6 ? 2 : correct >= 5 ? 1 : 0);

  return { CALLS, BUGS, SIZES, POINT, BAND, MAX_ERROR, MAX_TAX, ROUNDS, trackingError, preview, newRound, stars, nameOf };
})();

if (typeof module !== "undefined") module.exports = Tickets;
