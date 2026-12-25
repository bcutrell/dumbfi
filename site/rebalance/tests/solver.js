// Tries every possible answer to a level and returns the cheapest legal one.
// Ties go to the answer that trades the least.
const Desk = require("../desk.js");

function solve(level) {
  const game = Desk.open(level);
  const lots = game.holdings.filter((h) => !h.locked).flatMap((h) => h.lots);
  const total = game.start - game.request;
  const money = (percent) => (percent / 100) * total;
  const [cashLow, cashHigh] = Desk.limits(level.cash).map(money);
  let best = null;
  const legal = [];

  const count = (Desk.QUARTERS + 1) ** lots.length;
  for (let n = 0; n < count; n++) {
    const sells = {};
    for (let i = 0, rest = n; i < lots.length; i++, rest = Math.floor(rest / 5)) {
      if (rest % 5) sells[lots[i].id] = rest % 5;
    }

    // Fewest and most $1,000 buys each holding could take and stay in its limits.
    let cash = level.cash.start - game.request;
    let turnover = 0;
    let possible = true;
    const room = [];
    for (const h of game.holdings) {
      const before = h.lots.reduce((v, l) => v + l.shares * h.price, 0);
      const sold = h.lots.reduce((v, l) => v + (l.shares * h.price * (sells[l.id] ?? 0)) / 4, 0);
      const [low, high] = Desk.limits(h).map(money);
      const after = before - sold;
      cash += sold;
      turnover += sold;
      const least = Math.max(0, Math.ceil((low - after) / Desk.BUY_STEP - 1e-9));
      const most = h.locked || sold ? 0 : Math.max(0, Math.floor((high - after) / Desk.BUY_STEP + 1e-9));
      if (after > high + 1e-6 || least > most) { possible = false; break; }
      room.push({ ticker: h.ticker, least, most, targetGap: money(h.target) - after });
    }
    if (!possible) continue;

    const least = room.reduce((v, r) => v + r.least, 0);
    const most = room.reduce((v, r) => v + r.most, 0);
    const steps = Math.max(least, Math.ceil((cash - cashHigh) / Desk.BUY_STEP - 1e-9));
    if (steps > most || cash - steps * Desk.BUY_STEP < cashLow - 1e-6) continue;

    turnover += steps * Desk.BUY_STEP;
    // Spare buys go wherever is furthest below target.
    const bought = Object.fromEntries(room.map((r) => [r.ticker, r.least]));
    const gap = (r) => r.targetGap - bought[r.ticker] * Desk.BUY_STEP;
    for (let extra = steps - least; extra > 0; extra--) {
      const open = room.filter((r) => bought[r.ticker] < r.most);
      bought[open.sort((x, y) => gap(y) - gap(x))[0].ticker]++;
    }
    const buys = Object.fromEntries(Object.entries(bought).filter(([, n]) => n > 0));
    const { tax } = Desk.settle(game, { sells, buys }).bill;
    legal.push(tax);
    if (!best || tax < best.tax - 1e-6 || (tax < best.tax + 1e-6 && turnover < best.turnover)) {
      best = { tax, turnover, moves: { sells, buys } };
    }
  }
  return { ...best, legal };
}

module.exports = solve;
