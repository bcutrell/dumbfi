// Screens and input. The rules live in engine.js, the words in content.js.

import { sprite } from './art.js';
import { startBackground } from './background.js';
import { MONTHS, drawChart, percent } from './chart.js';
import { ASSETS, ASSET_IDS, LEGENDS, MOVES, STRATEGIES, YEARS } from './content.js';
import { MARKET } from './data.js';
import {
  START_CASH, canDouble, difficulty, isLocked, isOver, newGame, offers, play, previewMove, summary,
} from './engine.js';
import { isMuted, setMuted, sound } from './sound.js';

const app = document.getElementById('app');
const live = document.getElementById('live');
const setColors = startBackground(document.getElementById('felt'));

const FELT = {
  green: [[0.12, 0.29, 0.27], [0.086, 0.2, 0.227]],
  win: [[0.72, 0.5, 0.14], [0.45, 0.24, 0.1]],
  lose: [[0.42, 0.13, 0.13], [0.16, 0.1, 0.17]],
};
const felt = (name) => setColors(...FELT[name]);

const money = (x) => `$${Math.round(x).toLocaleString('en-US')}`;
const surname = (id) => (LEGENDS[id].random ? 'Monkey' : LEGENDS[id].name.split(' ').at(-1));
const share = (x) => `${Math.round(x * 100)}%`;
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [k, v] of Object.entries(value)) node.style.setProperty(k, v);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key === 'cls' ? 'class' : key, value);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}

let keys = {};
function show(screen, shortcuts = {}) {
  keys = shortcuts;
  app.replaceChildren(screen);
  scrollTo(0, 0);
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (document.querySelector('dialog[open]')) return;
  const action = keys[event.key.toLowerCase()];
  if (action) {
    event.preventDefault();
    action();
  }
});

// Which legends have been beaten, and in which years.
let trophies = {};
try {
  trophies = JSON.parse(localStorage.getItem('showdown-trophies')) ?? {};
} catch { /* no saved trophies */ }
const beaten = (legendId, year) => Boolean(trophies[legendId]?.includes(String(year)));
function award(legendId, year) {
  if (beaten(legendId, year)) return;
  trophies[legendId] = [...(trophies[legendId] ?? []), String(year)];
  try {
    localStorage.setItem('showdown-trophies', JSON.stringify(trophies));
  } catch { /* the glory was real even if it was not saved */ }
}

const choice = { legendId: null, strategyId: null, year: null };

function titleScreen() {
  felt('green');
  const words = ['BEAT THE', 'LEGENDS'].map((line, row) =>
    el('div', { 'aria-hidden': 'true' }, [...line].map((c, i) =>
      c === ' ' ? ' ' : el('span', { style: { '--i': i + row * 3 } }, c))));
  const total = Object.values(trophies).flat().length;
  const start = () => {
    sound.click();
    legendScreen();
  };
  const button = el('button', { cls: 'btn', onclick: start }, 'PLAY');
  show(
    el('section', { cls: 'title' },
      el('h1', { 'aria-label': 'Beat the Legends' }, words),
      el('div', { cls: 'fan' }, Object.keys(LEGENDS).map((id, i) =>
        el('div', { cls: 'mini', style: { '--i': i } }, sprite(id)))),
      el('p', {}, 'You get $1,000,000 and one year from history. Read a headline each month, play a card, and try to finish richer than a legend.'),
      button,
      total > 0 && el('p', { cls: 'muted' }, `Trophies: ${total}`),
      el('p', { cls: 'muted' }, 'A game, not investment advice. Nobody pictured is involved with it or endorses it.')),
  );
  button.focus({ preventScroll: true });
}

function pickScreen({ step, title, hint, cards, back, small = false }) {
  const shortcuts = { escape: back };
  cards.forEach((card, i) => {
    card.style.setProperty('--i', i);
    card.style.setProperty('--tilt', `${i % 2 ? -1.5 : 1.5}deg`);
    shortcuts[String(i + 1)] = () => card.click();
    sound.deal(i);
  });
  show(
    el('section', { cls: 'pick' },
      el('div', { cls: 'steps' }, `Step ${step} of 3`),
      el('h2', { tabindex: -1 }, title),
      el('p', {}, hint),
      el('div', { cls: small ? 'cards small' : 'cards' }, cards),
      el('button', { cls: 'btn dark small', onclick: back }, 'Back')),
    shortcuts,
  );
  app.querySelector('h2').focus({ preventScroll: true });
}

function legendScreen() {
  felt('green');
  pickScreen({
    step: 1,
    title: 'Pick your opponent',
    hint: 'Each one invests their own way, all year long.',
    back: titleScreen,
    cards: Object.entries(LEGENDS).map(([id, legend]) =>
      el('button', {
        cls: 'card',
        onclick: () => {
          choice.legendId = id;
          sound.click();
          strategyScreen();
        },
      },
      el('span', { cls: 'name' }, legend.name),
      el('span', { cls: 'art full' }, sprite(id)),
      el('span', { cls: 'tag' }, legend.tag),
      el('span', { cls: 'text' }, legend.blurb),
      trophies[id]?.length && el('span', { cls: 'stamp' }, `Beaten ×${trophies[id].length}`))),
  });
}

function strategyScreen() {
  pickScreen({
    step: 2,
    title: 'Pick your starting strategy',
    hint: LEGENDS[choice.legendId].how,
    back: legendScreen,
    cards: Object.entries(STRATEGIES).map(([id, strategy]) =>
      el('button', {
        cls: 'card',
        onclick: () => {
          choice.strategyId = id;
          sound.click();
          yearScreen();
        },
      },
      el('span', { cls: 'name' }, strategy.name),
      el('span', { cls: 'art' }, sprite(id)),
      el('span', { cls: 'text' }, strategy.blurb),
      el('span', { cls: 'tag' }, Object.entries(strategy.weights)
        .map(([asset, w]) => `${share(w)} ${ASSETS[asset].name.toLowerCase()}`).join(', ')))),
  });
}

function yearScreen() {
  const { legendId } = choice;
  pickScreen({
    step: 3,
    small: true,
    title: 'Pick your year',
    hint: 'You will live it one headline at a time.',
    back: strategyScreen,
    cards: Object.entries(YEARS).map(([year, info]) => {
      const locked = isLocked(legendId, year);
      return el('button', {
        cls: 'card',
        disabled: locked,
        onclick: () => {
          choice.year = year;
          sound.play();
          startGame();
        },
      },
      el('span', { cls: 'name big' }, year),
      el('span', { cls: 'art' }, sprite(locked ? 'lock' : info.icon)),
      el('span', { cls: 'tag' }, info.name),
      el('span', { cls: 'text' }, locked ? `${surname(legendId)}'s fund did not exist yet.` : info.blurb),
      !locked && el('span', { cls: `grade ${difficulty(MARKET, legendId, year).toLowerCase()}` }, difficulty(MARKET, legendId, year)),
      beaten(legendId, year) && el('span', { cls: 'stamp' }, 'Beaten'));
    }),
  });
}

function startGame() {
  felt('green');
  turnScreen(newGame(MARKET, { ...choice, seed: Math.floor(Math.random() * 2 ** 31) }));
}

const lines = (game, withLazy = false) => {
  const played = game.values.length;
  return [
    { name: 'You', label: 'You', color: 'var(--you)', values: game.values },
    {
      name: LEGENDS[game.legendId].name,
      label: surname(game.legendId),
      color: 'var(--legend)',
      values: game.legend.slice(0, played),
    },
    withLazy && { name: 'Your start, untouched', label: 'No trades', color: '#b9c9c9', values: game.lazy.values, dashed: true },
  ].filter(Boolean);
};

function chartBox(game, withLazy) {
  const series = lines(game, withLazy);
  const plot = el('div');
  drawChart(plot, series, innerWidth < 900 ? { width: 500, height: 300 } : { height: withLazy ? 280 : 190 });
  return el('div', { cls: 'chart-box' },
    el('div', { cls: 'legend' }, series.map((s) =>
      el('span', {}, el('i', { style: { background: s.color } }), s.name))),
    plot);
}

function sidebar(game, resolved) {
  const { monthsWon } = summary(game);
  const you = game.values.at(-1);
  const legend = game.legend[game.values.length - 1];
  const lead = (you - legend) / START_CASH;
  const showing = resolved ? game.month - 1 : game.month;
  const even = Math.abs(lead) < 0.0005;
  const score = (name, value, color) =>
    el('div', { cls: 'score', style: { '--c': color } },
      el('small', {}, name),
      el('b', {}, money(value)),
      el('small', {}, `${percent(value / START_CASH - 1)} this year`));

  return el('aside', { cls: 'panel side' },
    el('div', { cls: 'versus' }, sprite(game.legendId),
      el('div', {}, el('small', { cls: 'muted' }, 'Versus'), el('div', {}, LEGENDS[game.legendId].name))),
    el('div', { cls: 'month' },
      el('b', {}, MONTHS[showing]),
      `${game.year}`,
      el('div', { cls: 'pips', 'aria-hidden': 'true' }, MONTHS.map((_, i) =>
        el('i', { cls: i < monthsWon.length ? (monthsWon[i] ? 'won' : 'lost') : i === showing ? 'now' : '' })))),
    score('You', you, 'var(--you)'),
    score(surname(game.legendId), legend, 'var(--legend)'),
    el('div', { cls: `lead ${even ? '' : lead > 0 ? 'up' : 'down'}` },
      even ? 'Dead even' : `${lead > 0 ? '▲ Ahead' : '▼ Behind'} by ${money(Math.abs(you - legend))}`));
}

function mixPanel(weights, turn) {
  const cells = {};
  const node = el('div', { cls: turn ? 'mix scored' : 'mix', role: 'group', 'aria-label': 'Your portfolio' }, ASSET_IDS.map((id, i) => {
    const now = el('span', {}, share(weights[id]));
    const bar = el('i', { style: { width: share(weights[id]) } });
    cells[id] = { now, bar };
    const r = turn?.returns[id];
    return el('div', { cls: 'asset', title: ASSETS[id].blurb },
      sprite(id), el('span', {}, ASSETS[id].name), now,
      el('div', { cls: 'bar' }, bar),
      turn && el('span', { cls: `pop ${r >= 0 ? 'up' : 'down'}`, style: { '--i': i } }, percent(r)));
  }));
  const preview = (after) => {
    for (const id of ASSET_IDS) {
      const changed = after && share(after[id]) !== share(weights[id]);
      cells[id].now.textContent = changed ? `${share(weights[id]).slice(0, -1)}→${share(after[id])}` : share(weights[id]);
      cells[id].now.className = changed ? 'next' : '';
      cells[id].bar.style.width = share((after ?? weights)[id]);
    }
  };
  return { node, preview };
}

function turnScreen(game) {
  const news = YEARS[game.year].headlines[game.month];
  const mix = mixPanel(game.weights);
  let doubled = false;

  const cards = offers(game).map((id, i) => {
    const move = MOVES[id];
    const text = el('span', { cls: 'text' }, move.blurb);
    const look = () => mix.preview(previewMove(game.weights, id, { doubled: doubled && canDouble(id), start: game.start }));
    const card = el('button', {
      cls: 'card',
      style: { '--i': i, '--tilt': `${i % 2 ? -2 : 2}deg` },
      onclick: () => {
        sound.play();
        resultScreen(play(MARKET, game, id, doubled));
      },
      onpointerenter: look,
      onfocus: look,
      onpointerleave: () => mix.preview(null),
      onblur: () => mix.preview(null),
    },
    el('span', { cls: 'key', 'aria-hidden': 'true' }, String(i + 1)),
    el('span', { cls: 'name' }, move.name),
    el('span', { cls: 'art' }, sprite(id)),
    text);
    sound.deal(i);
    return { id, card, text };
  });

  const double = el('button', {
    cls: 'double',
    'aria-pressed': 'false',
    disabled: game.doubles === 0,
    onclick: () => {
      doubled = !doubled;
      sound.click();
      double.setAttribute('aria-pressed', String(doubled));
      for (const { id, text } of cards) {
        const { amount, blurb } = MOVES[id];
        text.textContent = doubled && amount
          ? blurb.replace(share(amount), share(Math.min(1, amount * 2)))
          : blurb;
      }
    },
  }, el('b', {}, '×2'), ' Double down', el('br'), `${game.doubles} left`);

  const headline = el('h2', { tabindex: -1 }, news.text);
  show(
    el('section', { cls: 'game' },
      sidebar(game, false),
      el('div', { cls: 'table' },
        el('div', { cls: 'news' }, el('div', {},
          el('div', { cls: 'kicker' }, `The Daily Dumb · Start of ${LONG_MONTHS[game.month]} ${game.year}`),
          headline,
          el('p', {}, news.sub))),
        chartBox(game),
        mix.node,
        el('div', { cls: 'hand' }, cards.map((c) => c.card), double))),
    { ...Object.fromEntries(cards.map((c, i) => [String(i + 1), () => c.card.click()])), d: () => double.click() },
  );
  headline.focus({ preventScroll: true });
}

const REACTIONS = {
  up: ['Look at you go.', 'Someone call the newspapers.', 'Frame this one.', 'Genius. Or luck. Say genius.'],
  down: ['Character building.', 'It is only money. A lot of it.', 'We do not talk about this one.', 'The spreadsheet is crying.'],
  even: ['A perfectly shaped shrug.'],
};

function resultScreen(game) {
  const turn = game.log.at(-1);
  const at = game.values.length - 1;
  const mine = game.values[at] / game.values[at - 1] - 1;
  const theirs = game.legend[at] / game.legend[at - 1] - 1;
  const gap = mine - theirs;
  const mood = Math.abs(gap) < 0.0005 ? 'even' : gap > 0 ? 'up' : 'down';
  const move = MOVES[turn.moveId];
  const traded = turn.moveId !== 'hold' && Math.abs(turn.edge) >= 1;
  const next = () => {
    sound.click();
    if (isOver(game)) endScreen(game);
    else turnScreen(game);
  };
  const button = el('button', { cls: 'btn blue', onclick: next }, isOver(game) ? 'See results' : `On to ${MONTHS[game.month]}`);
  const quip = REACTIONS[mood][game.month % REACTIONS[mood].length];
  const heading = `You ${percent(mine)} · ${surname(game.legendId)} ${percent(theirs)}`;

  show(
    el('section', { cls: 'game' },
      sidebar(game, true),
      el('div', { cls: 'table' },
        el('div', { cls: 'news' }, el('div', {},
          el('div', { cls: 'kicker' }, `End of ${LONG_MONTHS[turn.month]} · You played ${move.name}${turn.doubled ? ' ×2' : ''}`),
          el('h2', {}, heading),
          el('p', {},
            mood !== 'even' && el('span', { cls: mood === 'up' ? 'good' : 'bad' }, mood === 'up' ? '▲ Month won. ' : '▼ Month lost. '),
            traded
            ? `That card ${turn.edge > 0 ? 'made' : 'cost'} you ${money(Math.abs(turn.edge))} compared with doing nothing. `
            : '', quip)), button),
        chartBox(game),
        mixPanel(turn.mix, turn).node)),
    { enter: next, ' ': next },
  );
  live.textContent = `${heading}. You have ${money(game.values[at])}.`;
  ASSET_IDS.forEach((id, i) => setTimeout(() => sound.score(turn.returns[id] >= 0, i), i * 110));
  button.focus({ preventScroll: true });
}

function lesson(game, result) {
  if (result.trades === 0) return 'You did nothing for a year. Many professionals charge extra for that.';
  const gap = result.you - result.lazy;
  const points = `${Math.abs(gap * 100).toFixed(1)} points`;
  if (Math.abs(gap) < 0.0005) return 'All that clicking, and you landed where you would have anyway.';
  return gap > 0
    ? `Your trades beat leaving your starting mix alone by ${points}. Could be skill. Play again to find out.`
    : `Leaving your starting mix alone would have done ${points} better. This happens to professionals too.`;
}

function endScreen(game) {
  const result = summary(game);
  const legend = LEGENDS[game.legendId];
  const gap = Math.abs(game.values.at(-1) - game.legend.at(-1));
  if (result.won) award(game.legendId, game.year);
  felt(result.won ? 'win' : 'lose');
  sound[result.won ? 'win' : 'lose']();

  const card = (turn, label) => turn && el('p', {},
    `${label}: ${MOVES[turn.moveId].name}${turn.doubled ? ' ×2' : ''} in ${LONG_MONTHS[turn.month]}, which ${turn.edge > 0 ? 'made' : 'cost'} ${money(Math.abs(turn.edge))} that month.`);
  const final = (name, value, color) => el('div', { cls: 'score', style: { '--c': color } },
    el('small', {}, name), el('b', {}, percent(value)), el('small', {}, money(START_CASH * (1 + value))));

  const recap = [
    `Beat the Legends: ${game.year} vs ${legend.name}`,
    result.monthsWon.map((won) => (won ? '🟩' : '🟥')).join(''),
    `Me ${percent(result.you)}, ${surname(game.legendId)} ${percent(result.legend)}. ${result.won ? 'I won.' : 'I lost.'}`,
  ].join('\n');
  const copy = el('button', {
    cls: 'btn dark small',
    onclick: async () => {
      try {
        await navigator.clipboard.writeText(recap);
        copy.textContent = 'Copied!';
      } catch {
        copy.textContent = 'Copy blocked by browser';
      }
    },
  }, 'Copy my result');

  const title = el('h2', { tabindex: -1 }, result.won ? 'YOU WIN!' : 'DEFEATED');
  show(
    el('section', { cls: 'end' },
      el('div', { cls: 'verdict' }, sprite(result.won ? 'trophy' : game.legendId),
        el('div', {}, title,
          el('p', {}, `You finished ${game.year} ${money(gap)} ${result.won ? 'ahead of' : 'behind'} ${legend.name}.`))),
      el('div', { cls: 'finals' },
        final('You', result.you, 'var(--you)'),
        final(legend.name, result.legend, 'var(--legend)'),
        final('Your start, untouched', result.lazy, '#b9c9c9')),
      chartBox(game, true),
      el('div', { cls: 'panel lessons' },
        el('h3', {}, 'What did we learn?'),
        el('p', {}, lesson(game, result)),
        card(result.best, 'Best card'),
        card(result.worst, 'Worst card'),
        el('p', { cls: 'muted' }, `Trading fees: ${money(game.fees)}. ${legend.how}`)),
      el('div', { cls: 'row' },
        el('button', { cls: 'btn', onclick: () => { sound.click(); startGame(); } }, 'Rematch'),
        el('button', { cls: 'btn blue', onclick: () => { sound.click(); felt('green'); yearScreen(); } }, 'New year'),
        el('button', { cls: 'btn blue', onclick: () => { sound.click(); legendScreen(); } }, 'New opponent'),
        copy),
      el('details', {}, el('summary', {}, 'Month by month'),
        el('div', { cls: 'scroll' }, el('table', {},
          el('thead', {}, el('tr', {}, ['Month', 'Card', 'You', surname(game.legendId), 'Card effect'].map((t) => el('th', { scope: 'col' }, t)))),
          el('tbody', {}, game.log.map((turn, i) => el('tr', {},
            el('td', {}, MONTHS[i]),
            el('td', {}, `${MOVES[turn.moveId].name}${turn.doubled ? ' ×2' : ''}`),
            el('td', {}, percent(game.values[i + 1] / game.values[i] - 1)),
            el('td', {}, percent(game.legend[i + 1] / game.legend[i] - 1)),
            el('td', {}, `${turn.edge < -0.5 ? '-' : ''}${money(Math.abs(turn.edge))}`)))))))),
  );
  title.focus({ preventScroll: true });
}

function setupAbout() {
  const about = document.getElementById('about');
  about.append(
    el('h2', {}, 'Are these numbers real?'),
    el('p', {}, 'Mostly, yes. Every month in the game is a real month of market history.'),
    el('ul', {},
      el('li', {}, 'Stocks and bonds are real Vanguard index and Treasury funds, with dividends.'),
      el('li', {}, 'Tech is the Nasdaq Composite, without its (small) dividends.'),
      el('li', {}, 'Gold and oil are the price of the stuff itself. You could not really keep a barrel under the bed, and real oil funds often did worse.'),
      el('li', {}, 'Cash earns the 3-month Treasury bill rate.'),
      ...Object.values(LEGENDS).map((l) => el('li', {}, `${l.name}: ${l.how}`)),
      el('li', {}, 'In 1987 the medium-term Treasury fund did not exist yet, so Dalio uses long-term Treasuries for that part.'),
      el('li', {}, 'Headlines describe real events, reworded by us. Each was public by the first few days of its month. The jokes are ours. ',
        el('a', { href: 'headlines.html' }, 'See the source for every headline')),
    ),
    el('p', {}, 'You pay a 0.1% fee on what you trade. No taxes. Winning here does not mean you should quit your job.'),
    el('form', { method: 'dialog' }, el('button', { cls: 'btn small' }, 'Got it')));
  document.getElementById('numbers').addEventListener('click', () => about.showModal());
}

const mute = document.getElementById('mute');
const labelMute = () => {
  mute.textContent = `Sound: ${isMuted() ? 'off' : 'on'}`;
};
mute.addEventListener('click', () => {
  setMuted(!isMuted());
  labelMute();
});
labelMute();
setupAbout();
titleScreen();
