// The Exception Desk's tickets: accounts the machine got stuck on.
// There are eight kinds, one idea each. Every kind can go either way, so the
// answer has to come from the numbers and not from memory.
// Pure functions, no page. Everything here is invented.
const Exceptions = (() => {
  const node = typeof module !== "undefined";
  const T = node ? require("./tax-lots.js") : TaxLots;
  const { COMPANIES, money, count, plural } = node ? require("./shared.js") : Shared;

  const CALLS = 3; // investigations a day, one for each ticket with a gap in it
  const TARGET = 30;
  const LOW = 25;
  const HIGH = 35;
  const YEAR = 365;
  const WASH_DAYS = 30;
  const RATES = T.DEFAULT_TAX_RATES;

  const PEOPLE = [
    ["gnome", "Larry the Lawn Gnome"], ["gnome", "Sherry, Head Gnome"],
    ["ghost", "Linda, Also a Ghost"], ["ghost", "The Late Mr. Pibb"],
    ["pirate", "First Mate Crumbs"], ["pirate", "Dread Pirate Susan"],
    ["vampire", "Countess Pivot Table"], ["vampire", "Vlad from Accounting"],
    ["yeti", "Greg Yeti, Yolanda's Ex"], ["yeti", "Big Kevin"],
    ["wizard", "Pam, Deputy Wizard"], ["wizard", "Merlin's Landlord"],
  ];
  const STOCKS = ["MOON", "DUCK", "NAPS"];

  const longTerm = (days) => days > YEAR;
  const taxOn = (gain, days) => Math.max(0, gain) * (longTerm(days) ? RATES.longTerm : RATES.shortTerm);
  const inRange = (weight) => weight >= LOW && weight <= HIGH;
  const percent = (n) => `${count(n)}%`;
  const RANGE = `${LOW}% to ${HIGH}%`;

  // --- The eight kinds ---
  //
  // Each takes the answer to aim for and some dice, and returns a ticket:
  //   plan     what the machine wants to do
  //   facts    [label, value] rows. A null value is the gap in the file.
  //   found    what an investigation turns up
  //   right    "trade" or "hold", worked out from the numbers
  //   why      the reason, with this ticket's numbers in it
  //   rule     the idea to remember
  //   waste    tax paid for nothing if a "hold" ticket is traded
  //   data     the raw numbers, for the tests
  const KINDS = {
    range(want, dice) {
      const stock = dice.pick(STOCKS);
      const weight = want === "hold" ? dice.pick([33, 34, 35]) : dice.pick([38, 40, 42]);
      const amount = (weight - TARGET) * 1000;
      const gain = amount / 2;
      const right = inRange(weight) ? "hold" : "trade";
      const tax = taxOn(gain, 3 * YEAR);
      return {
        stock, right, waste: tax, data: { weight },
        plan: `Sell ${money(amount)} of ${COMPANIES[stock].name}`,
        facts: [["Share of portfolio", percent(weight)], ["Allowed range", RANGE], ["Tax if sold", money(tax)]],
        found: `The range tops out at ${HIGH}%. This is at ${percent(weight)}.`,
        why: right === "hold"
          ? `${percent(weight)} is inside the range. Selling would cost ${money(tax)} in tax to fix nothing.`
          : `${percent(weight)} is over the ${HIGH}% limit, so it's time to trim it.`,
        rule: "Only trade when something is outside its range.",
      };
    },

    birthday(want, dice) {
      const stock = dice.pick(STOCKS);
      const story = want === "hold" ? "soon" : dice.pick(["past", "loss", "retirement"]);
      const days = story === "past" ? dice.pick([368, 372, 380]) : dice.pick([345, 352, 358]);
      const retirement = story === "retirement";
      const weight = dice.pick([37, 38]);
      const amount = (weight - TARGET) * 1000;
      const gain = amount * (story === "loss" ? -0.25 : 0.5);
      const wait = YEAR + 1 - days;
      const saved = retirement ? 0 : taxOn(gain, days) - taxOn(gain, YEAR + 1);
      const right = saved > 0 ? "hold" : "trade";
      const reasons = {
        soon: `In ${plural(wait, "day")} the tax rate drops from 35% to 15%. Waiting saves ${money(saved)}.`,
        past: `It's been more than a year, so the lower 15% rate already applies. Nothing to wait for.`,
        loss: `It's down, so there's no gain to tax. Waiting for a lower rate gets you nothing.`,
        retirement: `Sales inside a retirement account aren't taxed, so there's no lower rate to wait for.`,
      };
      return {
        stock, right, waste: saved, data: { days, gain, retirement },
        plan: `Sell ${money(amount)} of ${COMPANIES[stock].name}`,
        facts: [
          ["Account", retirement ? "Retirement" : "Regular, taxed"],
          ["Share of portfolio", `${percent(weight)}. Allowed: ${RANGE}`],
          ["Bought", `${days} days ago`],
          [gain < 0 ? "Loss if sold" : "Profit if sold", money(Math.abs(gain))],
        ],
        found: retirement ? "It's a retirement account. The raccoon isn't allowed in."
          : gain < 0 ? "There's no profit here, so there's no tax on it."
            : wait > 0 ? `The lower tax rate starts in ${plural(wait, "day")}.` : "The lower tax rate already applies.",
        why: reasons[story],
        rule: "Profits are taxed less after a year. If that's days away, wait.",
      };
    },

    newMoney(want, dice) {
      const stock = dice.pick(STOCKS);
      const weight = dice.pick([37, 38, 39]);
      const needed = (weight / HIGH) * 100 - 100; // deposit that dilutes it to the limit, in % of the portfolio
      const deposit = (want === "hold" ? Math.ceil(needed) + dice.pick([3, 5]) : dice.pick([1, 2])) * 1000;
      const after = (weight * 1000) / (100000 + deposit) * 100;
      const amount = (weight - TARGET) * 1000;
      const tax = taxOn(amount / 2, 2 * YEAR);
      const right = inRange(after) ? "hold" : "trade";
      return {
        stock, right, waste: tax, data: { weight, deposit },
        plan: `Sell ${money(amount)} of ${COMPANIES[stock].name}`,
        facts: [
          ["Share of portfolio", `${percent(weight)} of $100,000. Allowed: ${RANGE}`],
          ["Arriving tomorrow", `${money(deposit)} to invest in other things`],
          ["Tax if sold", money(tax)],
        ],
        found: `After the deposit it would be ${percent(after)} of the portfolio.`,
        why: right === "hold"
          ? `The new money takes it down to ${percent(after)}, back in range, with no sale and no tax.`
          : `The new money only takes it down to ${percent(after)}. It's still over, so you have to sell some.`,
        rule: "New money can rebalance a portfolio without selling anything.",
      };
    },

    shelter(want, dice) {
      const stock = dice.pick(STOCKS);
      const retirement = want === "hold";
      const loss = dice.pick([2000, 3000, 4000]);
      const profit = loss + dice.pick([1000, 3000]);
      const saved = retirement ? 0 : loss * RATES.longTerm;
      const right = saved > 0 ? "trade" : "hold";
      return {
        stock, right, waste: 0, data: { retirement, loss },
        plan: `Sell ${COMPANIES[stock].name} for the loss, and buy ${COMPANIES.SOCK.name} instead`,
        facts: [
          ["Account", retirement ? "Retirement" : "Regular, taxed"],
          ["Loss if sold", money(loss)],
          ["Taxed profit this year", retirement ? "None" : `${money(profit)}, at 15%`],
          ["Other accounts", "None"],
        ],
        found: retirement ? "Retirement account. No tax on sales, so nothing for a loss to cancel."
          : `There's ${money(profit)} of taxed profit for this loss to cancel.`,
        why: right === "trade"
          ? `The ${money(loss)} loss cancels ${money(loss)} of profit, which saves ${money(saved)} in tax.`
          : "Sales in a retirement account aren't taxed, so the loss has nothing to cancel.",
        rule: "Losses can cut your tax bill, but not inside a retirement account.",
      };
    },

    charity(want, dice) {
      const stock = dice.pick(STOCKS);
      const amount = dice.pick([5000, 6000, 8000]);
      const paid = want === "hold" ? amount * 0.2 : amount * 1.5;
      const gain = amount - paid;
      const tax = taxOn(gain, 6 * YEAR);
      const right = gain > 0 ? "hold" : "trade";
      return {
        stock, right, waste: tax, data: { gain },
        plan: `Sell ${money(amount)} of ${COMPANIES[stock].name} and give the cash to a raccoon shelter`,
        facts: [
          ["Account", "Regular, taxed"],
          ["Bought", `6 years ago for ${money(paid)}`],
          ["Worth now", money(amount)],
          ["The shelter takes", "Cash or shares"],
        ],
        found: gain > 0 ? "The shelter can sell donated shares and pay no tax." : "The shares are down. Only the owner can use that loss.",
        why: right === "hold"
          ? `Don't sell. Give the shares themselves, and nobody pays the ${money(tax)} tax.`
          : `Sell first. That way the owner keeps the ${money(-gain)} loss to use on their taxes, and the shelter still gets ${money(amount)}.`,
        rule: "Donate winners as shares. Sell losers first and donate the cash.",
      };
    },

    split(want, dice) {
      const isSplit = want === "hold";
      const total = isSplit ? 100000 : 85000; // a real crash shrinks the portfolio, a split doesn't
      const seen = 15000 / 85000 * 100; // the machine never heard about the extra shares
      const weight = (isSplit ? 30000 : 15000) / total * 100;
      const right = inRange(weight) ? "hold" : "trade";
      const news = dice.pick(["Somebody invented the square bathtub.", "The ducks were found to be hollow."]);
      return {
        stock: "DUCK", right, waste: 0, gap: true, data: { weight },
        plan: `Buy ${money(7000)} of ${COMPANIES.DUCK.name} with spare cash`,
        facts: [
          ["Price yesterday", "$100"], ["Price today", "$50"],
          ["Share of portfolio", `${percent(seen)}, says the machine. Allowed: ${RANGE}`],
          ["Why it fell", null],
        ],
        found: isSplit ? "It's a 2-for-1 stock split. Everyone now has twice as many shares at half the price."
          : `It's a real drop. ${news}`,
        why: right === "hold"
          ? `Twice the shares at half the price is the same money. It's still ${percent(weight)}, right on target.`
          : `The drop is real, so it's only ${percent(weight)} of the portfolio. Buying some gets it back in range.`,
        rule: "A stock split changes the price but not what you own.",
      };
    },

    cash(want, dice) {
      const weight = dice.pick([18, 20, 24]);
      const amount = (weight - 5) * 1000;
      const needed = want === "hold";
      const spend = dice.pick(["a hot tub, due Friday", "a used submarine, due Friday"]);
      return {
        stock: "CASH", right: needed ? "hold" : "trade", waste: 0, gap: true, data: { needed },
        plan: `Invest ${money(amount)} of cash`,
        facts: [
          ["Cash", `${percent(weight)}. Allowed: 0% to 10%`],
          ["Arrived", `Yesterday, ${money(amount)}`],
          ["What it's for", null],
        ],
        found: needed ? `It's for ${spend}.` : "It's a birthday present from Grandma. No plans for it.",
        why: needed ? "It's spent in a few days. If the market dips first, there goes the money."
          : "Nobody needs it soon, and idle cash misses out on any growth. Put it to work.",
        rule: "Money you need soon stays in cash. The rest gets invested.",
      };
    },

    wash(want, dice) {
      const loss = dice.pick([2000, 3000, 4000]);
      const days = want === "hold" ? dice.pick([6, 12, 21]) : dice.pick([45, 60, 90]);
      const right = days <= WASH_DAYS ? "hold" : "trade";
      return {
        stock: "SOCK", right, waste: 0, gap: true, data: { days },
        plan: `Sell ${COMPANIES.SOCK.name} for the loss, and buy ${COMPANIES.NAPS.name} instead`,
        facts: [
          ["Account", "Regular, taxed"],
          ["Loss if sold", money(loss)],
          ["Taxed profit this year", `${money(loss + 2000)}, at 15%`],
          ["Socks bought in their other account", null],
        ],
        found: `Their other account bought just as many sock shares ${days} days ago.`,
        why: right === "hold"
          ? `That's a wash sale. They bought the same thing ${days} days ago, so the loss wouldn't count now. Try again in ${plural(WASH_DAYS + 1 - days, "day")}.`
          : `${days} days is past the 30-day limit, so the loss counts. It saves ${money(loss * RATES.longTerm)} in tax.`,
        rule: "A loss doesn't count now if you buy the same thing within 30 days, even in another account.",
      };
    },
  };

  // --- A day at the desk ---

  function shuffle(list, random) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // One ticket of each kind, half of them trades and half holds. The plainest
  // kind goes first, as a warm-up.
  function newDay(random = Math.random) {
    const dice = { pick: (list) => list[Math.floor(random() * list.length)] };
    const [first, ...rest] = Object.keys(KINDS);
    const kinds = [first, ...shuffle(rest, random)];
    const answers = shuffle(kinds.map((_, i) => (i % 2 ? "trade" : "hold")), random);
    const people = shuffle(PEOPLE, random);
    return kinds.map((kind, i) => ({
      kind, sprite: people[i][0], client: people[i][1], ...KINDS[kind](answers[i], dice),
    }));
  }

  // answers: ["trade" | "hold"], in ticket order
  function score(tickets, answers) {
    const correct = answers.filter((a, i) => a === tickets[i].right).length;
    const waste = T.sum(answers.map((a, i) => (a === "trade" && tickets[i].right === "hold" ? tickets[i].waste : 0)));
    const missed = tickets.length - correct;
    return { correct, waste, stars: missed === 0 ? 3 : missed <= 2 ? 2 : missed <= 4 ? 1 : 0 };
  }

  return { CALLS, KINDS, newDay, score };
})();

if (typeof module !== "undefined") module.exports = Exceptions;
