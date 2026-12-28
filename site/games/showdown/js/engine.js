// The rules of the game. No page, no pictures, so tests can run it in Node.

import { ASSET_IDS, LEGENDS, MOVES, STRATEGIES, YEARS } from './content.js';

export const START_CASH = 1_000_000;
export const FEE = 0.001; // 0.1% of whatever changes hands, as in the first DumbFi game
export const DOUBLES = 3; // double-downs per year
const EVEN = 0.0005; // returns closer than this show as the same number

const fill = (weights) => Object.fromEntries(ASSET_IDS.map((id) => [id, weights[id] ?? 0]));

/** Small seeded random generator, so the monkey's year can be replayed. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isLocked(legendId, year) {
  return Number(year) < (LEGENDS[legendId].firstYear ?? 0);
}

/** The mix a move would leave you with. Does not charge fees or change anything. */
export function previewMove(weights, moveId, { doubled = false, start } = {}) {
  const move = MOVES[moveId];
  if (move.hold) return { ...weights };
  if (move.reset) return fill(start);

  const sources = (move.from ?? ASSET_IDS).filter((id) => id !== move.to);
  const available = sources.reduce((sum, id) => sum + weights[id], 0);
  const shifted = Math.min(move.amount * (doubled ? 2 : 1), available);
  const next = { ...weights };
  if (available <= 0) return next;
  for (const id of sources) next[id] -= (shifted * weights[id]) / available;
  next[move.to] += shifted;
  return next;
}

const canDouble = (moveId) => Boolean(MOVES[moveId].amount);

/** Share of the portfolio that has to be sold to get from one mix to another. */
export const turnover = (before, after) =>
  ASSET_IDS.reduce((sum, id) => sum + Math.max(0, before[id] - after[id]), 0);

/** Let one month happen to a mix. Returns its growth and the drifted mix. */
export function grow(weights, returns) {
  let growth = 0;
  for (const [id, w] of Object.entries(weights)) growth += w * (1 + (w ? returns[id] : 0));
  const drifted = Object.fromEntries(
    Object.entries(weights).map(([id, w]) => [id, w ? (w * (1 + returns[id])) / growth : 0]),
  );
  return { growth, weights: drifted };
}

const returnsFor = (market, year, month) =>
  Object.fromEntries(Object.entries(market[year]).map(([id, months]) => [id, months[month]]));

/** The legend's portfolio value at the start and after each month. */
export function legendPath(market, legendId, year, seed) {
  const legend = LEGENDS[legendId];
  const values = [START_CASH];
  const random = seededRandom(seed);
  const pick = () => ASSET_IDS[Math.floor(random() * ASSET_IDS.length)];
  let mix = legend.mix ?? fill({ [pick()]: 0.5 });
  if (legend.random) mix[pick()] += 0.5;

  for (let month = 0; month < 12; month++) {
    let fee = 0;
    if (legend.random && month > 0) {
      const to = pick();
      const before = mix;
      mix = Object.fromEntries(ASSET_IDS.map((id) => [id, before[id] * 0.75]));
      mix[to] += 0.25;
      fee = turnover(before, mix) * FEE;
    }
    const step = grow(mix, returnsFor(market, year, month));
    values.push(values[month] * (1 - fee) * step.growth);
    mix = step.weights;
  }
  return values;
}

/** 'won', 'lost' or 'tied'. Gaps smaller than `margin` are ties. */
export const outcome = (gap, margin = EVEN) => (Math.abs(gap) < margin ? 'tied' : gap > 0 ? 'won' : 'lost');

/** How tough a legend's year was: how many of the six assets did they beat? */
export function difficulty(market, legendId, year) {
  if (LEGENDS[legendId].random) return 'Random';
  const theirs = legendPath(market, legendId, year, 1).at(-1) / START_CASH;
  // The margin keeps rounding from letting Bogle beat stocks, which he owns.
  const beat = ASSET_IDS.filter((id) => outcome(theirs - market[year][id].reduce((v, r) => v * (1 + r), 1), 1e-9) === 'won').length;
  return beat === 6 ? 'Brutal' : beat === 5 ? 'Hard' : beat >= 3 ? 'Fair' : 'Easy';
}

export function newGame(market, { legendId, strategyId, year, seed = 1 }) {
  if (isLocked(legendId, year)) throw new Error(`${legendId} has no data for ${year}`);
  const start = fill(STRATEGIES[strategyId].weights);
  return {
    legendId,
    year,
    start,
    weights: start,
    month: 0,
    doubles: DOUBLES,
    fees: 0,
    values: [START_CASH],
    legend: legendPath(market, legendId, year, seed),
    lazy: { values: [START_CASH], weights: start },
    log: [],
  };
}

export const isOver = (game) => game.month >= 12;

export const offers = (game) => [...YEARS[game.year].headlines[game.month].moves, 'hold'];

/** Play one move, then live through the month. Returns a new game. */
export function play(market, game, moveId, doubled = false) {
  if (isOver(game)) throw new Error('The year is over');
  if (!offers(game).includes(moveId)) throw new Error(`${moveId} was not dealt this month`);
  const double = doubled && canDouble(moveId) && game.doubles > 0;

  const returns = returnsFor(market, game.year, game.month);
  const value = game.values.at(-1);
  const mix = previewMove(game.weights, moveId, { doubled: double, start: game.start });
  const fee = value * turnover(game.weights, mix) * FEE;
  const step = grow(mix, returns);
  const next = (value - fee) * step.growth;
  const untouched = value * grow(game.weights, returns).growth;
  const lazy = grow(game.lazy.weights, returns);

  return {
    ...game,
    weights: step.weights,
    month: game.month + 1,
    doubles: game.doubles - (double ? 1 : 0),
    fees: game.fees + fee,
    values: [...game.values, next],
    lazy: { values: [...game.lazy.values, game.lazy.values.at(-1) * lazy.growth], weights: lazy.weights },
    log: [
      ...game.log,
      {
        month: game.month,
        moveId,
        doubled: double,
        mix,
        returns,
        // What this one decision was worth that month, compared with not trading.
        edge: next - untouched,
      },
    ],
  };
}

/** The one thing this year taught, picked from what the player did. Words are in content.js. */
export function lessonId(game) {
  const { trades, best, worst, you, lazy } = summary(game);
  if (trades === 0) return 'still';
  const result = outcome(you - lazy);
  // Panicking often costs nothing that month: the price is the rebound you sit out later.
  const panicked = game.log.some((turn) => turn.moveId === 'panic');
  if (result === 'lost' && panicked && (!worst || worst.moveId === 'panic')) return 'panic';
  if (game.log.some((turn) => turn.moveId === 'reset')) return 'rebalance';
  if (result !== 'won') return result;
  const others = game.log.reduce((sum, turn) => sum + (turn === best ? 0 : turn.edge), 0);
  return best && best.edge > others ? 'oneCard' : 'won';
}

export function summary(game) {
  const total = (values) => values.at(-1) / START_CASH - 1;
  const trades = game.log.filter((turn) => turn.moveId !== 'hold');
  const byEdge = [...trades].sort((a, b) => b.edge - a.edge);
  return {
    you: total(game.values),
    legend: total(game.legend),
    lazy: total(game.lazy.values),
    verdict: outcome(game.values.at(-1) - game.legend.at(-1), 0.5), // within a dollar is a tie
    trades: trades.length,
    best: byEdge[0]?.edge > 0 ? byEdge[0] : null,
    worst: byEdge.at(-1)?.edge < 0 ? byEdge.at(-1) : null,
    months: game.values
      .slice(1)
      .map((v, i) => outcome(v / game.values[i] - game.legend[i + 1] / game.legend[i])),
  };
}
