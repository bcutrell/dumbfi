import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ASSET_IDS, LEGENDS, LESSONS, MOVES, STRATEGIES, YEARS } from '../js/content.js';
import { MARKET } from '../js/data.js';
import { SOURCES } from '../js/sources.js';
import {
  FEE, START_CASH, difficulty, grow, isLocked, isOver, legendPath, lessonId, newGame, offers, outcome, play, previewMove, summary,
} from '../js/engine.js';

const near = (a, b, tolerance = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} is not close to ${b}`);
const total = (mix) => Object.values(mix).reduce((a, b) => a + b, 0);
const flat = (returns) => ({
  2008: Object.fromEntries(
    [...ASSET_IDS, 'berkshire', 'mediumBonds'].map((id) => [id, Array(12).fill(returns[id] ?? 0)]),
  ),
});
const compound = (months) => months.reduce((v, r) => v * (1 + r), 1) - 1;

test('content is complete', () => {
  for (const [year, { headlines, icon }] of Object.entries(YEARS)) {
    assert.equal(headlines.length, 12, year);
    assert.ok(MOVES[icon], year);
    for (const { text, moves } of headlines) {
      assert.equal(new Set(moves).size, 3, text);
      for (const id of moves) assert.ok(MOVES[id] && id !== 'hold', `${text}: ${id}`);
    }
  }
  for (const s of Object.values(STRATEGIES)) near(total(s.weights), 1);
  near(total(LEGENDS.dalio.mix), 1);
});

test('market data covers every year a player can pick', () => {
  for (const year of Object.keys(YEARS)) {
    const needed = [...ASSET_IDS, 'mediumBonds', 'berkshire'];
    if (!isLocked('wood', year)) needed.push('ark');
    for (const id of needed) {
      const months = MARKET[year][id];
      assert.equal(months?.length, 12, `${year} ${id}`);
      for (const r of months) assert.ok(Number.isFinite(r) && r > -0.7 && r < 1.2, `${year} ${id} ${r}`);
    }
  }
});

test('a move shifts the right amount and keeps the mix at 100%', () => {
  const mix = { stocks: 0.6, tech: 0, bonds: 0.4, gold: 0, oil: 0, cash: 0 };
  const after = previewMove(mix, 'shiny');
  near(after.gold, 0.25);
  near(after.stocks, 0.45);
  near(total(after), 1);
  near(previewMove(mix, 'shiny', { doubled: true }).gold, 0.5);
});

test('panic only sells risky things, and never more than you own', () => {
  const mix = { stocks: 0.3, tech: 0, bonds: 0.7, gold: 0, oil: 0, cash: 0 };
  const after = previewMove(mix, 'panic');
  near(after.stocks, 0);
  near(after.bonds, 0.7);
  near(after.cash, 0.3);
  const safe = { ...mix, stocks: 0, bonds: 1 };
  assert.deepEqual(previewMove(safe, 'panic'), safe);
});

test('no mix goes negative or loses money to rounding', () => {
  for (const moveId of Object.keys(MOVES)) {
    for (const s of Object.values(STRATEGIES)) {
      const mix = Object.fromEntries(ASSET_IDS.map((id) => [id, s.weights[id] ?? 0]));
      const after = previewMove(mix, moveId, { doubled: true, start: s.weights });
      near(total(after), 1);
      for (const w of Object.values(after)) assert.ok(w >= -1e-12);
    }
  }
});

test('growth and drift', () => {
  const step = grow({ stocks: 0.5, cash: 0.5 }, { stocks: 0.2, cash: 0 });
  near(step.growth, 1.1);
  near(step.weights.stocks, 0.6 / 1.1);
});

test('trading charges the fee, and doing nothing is free', () => {
  const market = flat({});
  const game = newGame(market, { legendId: 'buffett', strategyId: 'index', year: 2008 });
  const moveId = offers(game).find((id) => MOVES[id].amount === 0.25 && id !== 'dip');
  near(play(market, game, moveId).values[1], START_CASH * (1 - 0.25 * FEE), 1e-6);
  near(play(market, game, 'hold').values[1], START_CASH);
});

test('double downs run out', () => {
  const market = flat({});
  let game = newGame(market, { legendId: 'buffett', strategyId: 'sampler', year: 2008 });
  while (!isOver(game)) game = play(market, game, offers(game)[0], true);
  assert.equal(game.doubles, 0);
  assert.equal(game.log.filter((t) => t.doubled).length, 3);
  assert.throws(() => play(market, game, 'hold'));
});

test('doing nothing all year in the index ties with Bogle', () => {
  for (const year of Object.keys(YEARS)) {
    let game = newGame(MARKET, { legendId: 'bogle', strategyId: 'index', year });
    while (!isOver(game)) game = play(MARKET, game, 'hold');
    const result = summary(game);
    near(result.you, result.legend);
    near(result.you, result.lazy);
    near(result.you, compound(MARKET[year].stocks));
    assert.equal(result.verdict, 'tied');
    assert.deepEqual(result.months, Array(12).fill('tied'));
    assert.equal(result.best, null);
  }
});

test('an outcome is won, lost or tied', () => {
  assert.deepEqual([0.01, -0.01, 0.0004, 0].map((gap) => outcome(gap)), ['won', 'lost', 'tied', 'tied']);
});

test('Buffett follows Berkshire, and Dalio follows his recipe', () => {
  const buffett = legendPath(MARKET, 'buffett', 2008, 1);
  near(buffett.at(-1) / START_CASH - 1, compound(MARKET[2008].berkshire));
  const dalio = legendPath(MARKET, 'dalio', 2008, 1);
  const held = Object.entries(LEGENDS.dalio.mix)
    .reduce((sum, [id, w]) => sum + w * (1 + compound(MARKET[2008][id])), 0);
  near(dalio.at(-1) / START_CASH, held);
});

test('the monkey is random but repeatable', () => {
  const run = (seed) => legendPath(MARKET, 'monkey', 2020, seed);
  assert.deepEqual(run(7), run(7));
  assert.notDeepEqual(run(7), run(8));
  for (let seed = 0; seed < 50; seed++) assert.equal(run(seed).every(Number.isFinite), true);
});

test('Cathie Wood is locked before her fund existed', () => {
  assert.equal(isLocked('wood', 2008), true);
  assert.equal(isLocked('wood', 2020), false);
  assert.throws(() => newGame(MARKET, { legendId: 'wood', strategyId: 'index', year: 2008 }));
});

test('market data matches the published returns for the year', () => {
  const published = [
    [1987, 'stocks', 0.047], [2008, 'stocks', -0.37], [2013, 'stocks', 0.322], [2022, 'stocks', -0.182],
    [2000, 'tech', -0.393], [2023, 'tech', 0.434], [2008, 'berkshire', -0.318], [2020, 'berkshire', 0.024],
    [2022, 'ark', -0.67], [2013, 'gold', -0.28],
  ];
  for (const [year, id, expected] of published) near(compound(MARKET[year][id]), expected, 0.005);
});

test('difficulty reflects how the legend did that year', () => {
  assert.equal(difficulty(MARKET, 'buffett', 2000), 'Brutal');
  assert.equal(difficulty(MARKET, 'buffett', 1999), 'Easy');
  assert.equal(difficulty(MARKET, 'monkey', 2008), 'Random');
  assert.equal(difficulty(MARKET, 'bogle', 2008), 'Easy'); // owning stocks is not beating them
});

test('every headline has a source', () => {
  assert.deepEqual(Object.keys(SOURCES), Object.keys(YEARS));
  for (const [year, { headlines }] of Object.entries(YEARS)) {
    assert.equal(SOURCES[year].length, headlines.length, year);
    for (const links of SOURCES[year]) {
      assert.ok(links.length > 0);
      for (const url of links) assert.equal(new URL(url).protocol, 'https:');
    }
  }
});

test('the lesson fits what the player did', () => {
  const year = (pick, options = {}) => {
    let game = newGame(MARKET, { legendId: 'bogle', strategyId: 'classic', year: 2020, ...options });
    while (!isOver(game)) game = play(MARKET, game, pick(offers(game)));
    return game;
  };
  assert.equal(lessonId(year(() => 'hold')), 'still');
  assert.equal(lessonId(year((dealt) => (dealt.includes('panic') ? 'panic' : 'hold'))), 'panic');
  assert.equal(lessonId(year((dealt) => (dealt.includes('reset') ? 'reset' : 'hold'))), 'rebalance');
  // Every year, opponent-free: whatever is played, there is a line to show.
  for (const y of Object.keys(YEARS)) {
    for (const strategyId of Object.keys(STRATEGIES)) {
      for (let slot = 0; slot < 4; slot++) {
        const game = year((dealt) => dealt[slot], { year: y, strategyId });
        const id = lessonId(game);
        assert.ok(LESSONS[id], `${y} ${strategyId} ${slot}: ${id}`);
        const { you, lazy } = summary(game);
        if (id === 'won' || id === 'oneCard') assert.ok(you > lazy);
        if (id === 'lost' || id === 'panic') assert.ok(you < lazy);
      }
    }
  }
});
