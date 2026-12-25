// The rules of the levels: what a set of trades does to a client's portfolio,
// what the tax bill is, and why each trade makes sense (or doesn't).
// Pure functions, no page. Uses tax-lots.js for the lot math.
const Desk = (() => {
  const T = typeof module !== "undefined" ? require("./tax-lots.js") : TaxLots;

  const DAY_MS = 24 * 60 * 60 * 1000;
  const TODAY = new Date(Date.UTC(2025, 5, 2));
  const BUY_STEP = 1000;
  const QUARTERS = 4;
  const WASH_DAYS = 30;
  const EPS = 1e-9;
  const PRICES = { MOON: 100, DUCK: 50, SOCK: 20, NAPS: 40, HAUNT: 100 };

  const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);

  // --- Tax ---

  // US-style netting. Short-term and long-term each net first, then a loss on
  // one side cancels gains on the other. A leftover loss is saved for later.
  // pieces: [{ gain, longTerm }], where gain is what counts for tax now.
  function taxBill(pieces, rates = T.DEFAULT_TAX_RATES) {
    let shortTerm = sum(pieces.filter((p) => !p.longTerm).map((p) => p.gain));
    let longTerm = sum(pieces.filter((p) => p.longTerm).map((p) => p.gain));
    if (shortTerm * longTerm < 0) {
      const net = shortTerm + longTerm;
      const shortWins = Math.abs(shortTerm) > Math.abs(longTerm);
      [shortTerm, longTerm] = shortWins ? [net, 0] : [0, net];
    }
    const shortTax = Math.max(0, shortTerm) * rates.shortTerm;
    const longTax = Math.max(0, longTerm) * rates.longTerm;
    return {
      shortTerm, longTerm, shortTax, longTax,
      tax: shortTax + longTax,
      lossLeft: Math.max(0, -(shortTerm + longTerm)),
    };
  }

  // Shares sold at a loss don't count now if other shares of the same thing
  // were bought in the last 30 days and are being kept. (Rebuying within the
  // next 30 days would do it too, but each level is a single day.)
  // Each new share can only hold up one sold share, and the oldest sold lot goes
  // first. Returns lot id -> washed shares.
  function washedShares(holding, soldFrom) {
    const fresh = holding.lots
      .filter((l) => TODAY - l.purchaseDate <= WASH_DAYS * DAY_MS)
      .map((lot) => ({ lot, left: lot.shares - soldFrom(lot) }));
    const washed = {};
    for (const lot of T.fifo(holding.lots)) {
      washed[lot.id] = 0;
      if (lot.costBasis <= holding.price) continue;
      for (const match of fresh) {
        if (match.lot === lot) continue;
        const shares = Math.min(match.left, soldFrom(lot) - washed[lot.id]);
        match.left -= shares;
        washed[lot.id] += shares;
      }
    }
    return washed;
  }

  // --- Setting up a level ---

  function dateBefore(age) {
    const n = parseInt(age, 10);
    if (age.endsWith("d")) return new Date(TODAY - n * DAY_MS);
    const d = new Date(TODAY);
    d.setUTCMonth(d.getUTCMonth() - n);
    return d;
  }

  function open(level) {
    const holdings = level.holdings.map((h) => ({
      ...h,
      price: PRICES[h.ticker],
      lots: h.lots.map(([shares, costBasis, age], i) => ({
        id: `${h.ticker}-${i}`, shares, costBasis, purchaseDate: dateBefore(age), age,
      })),
    }));
    const start = level.cash.start + sum(holdings.map((h) => T.holdingValue(h, h.price)));
    return { level, holdings, request: level.request?.amount ?? 0, start };
  }

  const noMoves = () => ({ sells: {}, buys: {} });

  const limits = ({ target, band }) => [Math.max(0, target - band), target + band];
  const inside = (weight, [low, high]) => weight >= low - EPS && weight <= high + EPS;

  // --- What the trades do ---

  // moves: { sells: { lotId: quarters of the lot }, buys: { ticker: $1,000 steps } }
  function settle(game, moves) {
    const { level, holdings, request } = game;
    const total = game.start - request; // limits apply to what is left after the client is paid
    const percent = (value) => (value / total) * 100;
    const sharesSold = (lot) => (lot.shares * (moves.sells[lot.id] ?? 0)) / QUARTERS;

    const rows = holdings.map((h) => {
      const washedFrom = washedShares(h, sharesSold);
      const pieces = h.lots.filter((lot) => sharesSold(lot) > 0).map((lot) => {
        const shares = sharesSold(lot);
        const gainPerShare = h.price - lot.costBasis;
        const washed = washedFrom[lot.id];
        return {
          lot, shares, washed,
          longTerm: T.isLongTerm(lot, TODAY),
          fullGain: gainPerShare * shares,
          gain: gainPerShare * (shares - washed),
          disallowed: -gainPerShare * washed || 0,
        };
      });
      const sold = sum(pieces.map((p) => p.shares)) * h.price;
      const bought = (moves.buys[h.ticker] ?? 0) * BUY_STEP;
      const before = T.holdingValue(h, h.price);
      const after = before - sold + bought;
      return {
        holding: h, pieces, sold, bought, before, after,
        weightBefore: percent(before), weight: percent(after),
        limits: limits(h), ok: inside(percent(after), limits(h)),
      };
    });

    const cashBefore = level.cash.start - request;
    const cashAfter = cashBefore + sum(rows.map((r) => r.sold - r.bought));
    const cash = {
      before: cashBefore, after: cashAfter,
      weightBefore: percent(cashBefore), weight: percent(cashAfter),
      limits: limits(level.cash),
      ok: cashAfter >= -EPS && inside(percent(cashAfter), limits(level.cash)),
    };
    return {
      rows, cash, total,
      bill: { ...taxBill(rows.flatMap((r) => r.pieces)), sold: rows.some((r) => r.sold > 0) },
      ok: cash.ok && rows.every((r) => r.ok),
    };
  }

  // Why a trade can't be made, or null if it can.
  function blocked(game, moves, ticker, side) {
    const h = game.holdings.find((x) => x.ticker === ticker);
    if (h.locked) return "locked";
    const selling = h.lots.some((l) => moves.sells[l.id]);
    if (side === "buy" && selling) return "selling";
    if (side === "sell" && moves.buys[ticker]) return "buying";
    return null;
  }

  // Three stars for matching the raccoon, two for a decent bill, one for legal.
  function stars(level, result, par) {
    if (!result.ok) return 0;
    if (result.bill.tax <= par + 0.5) return 3;
    return result.bill.tax <= level.good ? 2 : 1;
  }

  // --- Reasons ---

  // One code per holding, picked from the facts in order of urgency.
  function reason(result, row) {
    const [low, high] = row.limits;
    const target = row.holding.target;
    const closer = Math.abs(row.weight - target) < Math.abs(row.weightBefore - target) - EPS;
    const { cash } = result;
    const others = result.rows.filter((r) => r !== row);
    const floorNeeds = others.some((r) => r.bought && r.weightBefore < r.limits[0] - EPS);

    if (row.holding.locked) return "LOCKED";
    if (row.sold) {
      if (row.weightBefore > high + EPS) return "OVER_LIMIT";
      // Without this sale there would still be enough cash, so the loss is the point.
      const spare = cash.weight - percentOf(result, row.sold) >= cash.limits[0] - EPS;
      const usesLoss = row.pieces.some((p) => p.gain < 0) && othersGain(result, row) > 0;
      if (spare && usesLoss) return "USE_LOSS";
      if (cash.before < 0 || cash.weightBefore < cash.limits[0] - EPS) return "RAISE_CASH";
      if (floorNeeds) return "FUND_BUY";
      if (usesLoss) return "USE_LOSS";
      return closer ? "CLOSER" : "NO_REASON";
    }
    if (row.bought) {
      if (row.weightBefore < low - EPS) return "UNDER_LIMIT";
      if (cash.weightBefore + sum(result.rows.map((r) => percentOf(result, r.sold))) > cash.limits[1] + EPS) {
        return closer ? "SPARE_CASH" : "SPARE_CASH_AWAY";
      }
      return closer ? "CLOSER" : "NO_REASON";
    }
    return row.ok ? "HOLD" : "STILL_OUT";
  }
  const percentOf = (result, value) => (value / result.total) * 100;
  const othersGain = (result, row) =>
    sum(result.rows.filter((r) => r !== row).flatMap((r) => r.pieces).map((p) => Math.max(0, p.gain)));

  // Days until a lot has been held for more than a year.
  const daysToLongTerm = (lot) => 366 - Math.round((TODAY - lot.purchaseDate) / DAY_MS);

  return {
    TODAY, BUY_STEP, QUARTERS, PRICES, WASH_DAYS,
    taxBill, open, noMoves, settle, blocked, stars, reason, daysToLongTerm, limits,
  };
})();

if (typeof module !== "undefined") module.exports = Desk;
