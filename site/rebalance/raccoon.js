// The raccoon's notes: one plain reason for every trade, and for every pile
// left alone. The facts come from Desk; only the wording lives here.
const Raccoon = (() => {
  const node = typeof module !== "undefined";
  const D = node ? require("./desk.js") : Desk;
  const { COMPANIES, money, count, plural } = node ? require("./shared.js") : Shared;

  const percent = (n) => `${count(n)}%`;
  const age = (text) => plural(parseInt(text, 10), text.endsWith("d") ? "day" : "month");

  function why(game, result, row) {
    const { target } = row.holding;
    const [low, high] = row.limits;
    const item = game.level.request?.item;
    const short = result.rows
      .filter((r) => r.bought && r.weightBefore < r.limits[0]).map((r) => COMPANIES[r.holding.ticker].name);
    const reasons = {
      OVER_LIMIT: `It was ${percent(row.weightBefore)} of the money and the limit is ${high}%. Too much of a good thing.`,
      UNDER_LIMIT: `It was ${percent(row.weightBefore)} of the money and the floor is ${low}%. It needed a snack.`,
      RAISE_CASH: item ? `The ${item} needs cash, so this pile chipped in.` : "Cash was below its floor, so this pile chipped in.",
      FUND_BUY: `This pays for ${short.join(" and ")}, which was below its floor.`,
      USE_LOSS: "We didn't need the cash. We wanted the loss, because it cancels gains elsewhere.",
      CLOSER: `It was already inside its limits. This just moves it closer to its ${target}% target.`,
      SPARE_CASH: "There was too much cash lying around, and this pile was below target.",
      SPARE_CASH_AWAY: "There was too much cash lying around, so it went here, even though this pile didn't need it.",
      NO_REASON: "I can't find a reason for this one. It was fine before you touched it.",
      HOLD: "Inside its limits. Leaving it alone is a decision too.",
      STILL_OUT: `Still outside its limits at ${percent(row.weight)}.`,
      LOCKED: "Locked until next year. I tried the window.",
    };
    const code = D.reason(result, row);
    const traded = row.sold || row.bought;
    const miss = traded && !row.ok ? ` Now it's at ${percent(row.weight)}, which is outside its limits.` : "";
    return { code, text: reasons[code] + miss };
  }

  function lotNote(result, row, piece) {
    const { lot, shares, fullGain, longTerm, washed, disallowed } = piece;
    const start = `${count(shares)} shares bought ${age(lot.age)} ago at ${money(lot.costBasis)}`;
    if (fullGain > 0) {
      const wait = longTerm ? 0 : D.daysToLongTerm(lot);
      const soon = wait > 0 && wait <= 31 ? ` In ${plural(wait, "more day")} it would have been 15%.` : "";
      return `${start}: up ${money(fullGain)}, taxed at ${longTerm ? 15 : 35}%.${soon}`;
    }
    if (fullGain === 0) return `${start}: no gain, no tax.`;
    if (washed > 0) {
      const some = washed < shares ? `${money(disallowed)} of that doesn't` : "that doesn't";
      return `${start}: down ${money(-fullGain)}, but ${some} count now. You bought more in the last 30 days, so it's a wash sale.`;
    }
    const gains = result.rows.some((r) => r.pieces.some((p) => p.gain > 0));
    return `${start}: down ${money(-fullGain)}. ${gains ? "That cancels gains elsewhere." : "Nothing to cancel, so it's saved for later."} Buy it back within 30 days and it's a wash sale.`;
  }

  // [{ ticker, action: "Sell $5,000", code, why, lots: [text] }], trades first.
  function notes(game, result) {
    return result.rows.map((row) => {
      const { code, text } = why(game, result, row);
      return {
        ticker: row.holding.ticker,
        action: row.sold ? `Sell ${money(row.sold)}` : row.bought ? `Buy ${money(row.bought)}` : "No trade",
        code, why: text,
        lots: row.pieces.map((piece) => lotNote(result, row, piece)),
      };
    }).sort((a, b) => (a.action === "No trade") - (b.action === "No trade"));
  }

  return { notes, age, percent };
})();

if (typeof module !== "undefined") module.exports = Raccoon;
