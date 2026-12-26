// Screens and input. The rules live in engine.js, the words in content.js.

import { sprite } from './art.js';
import { startBackground } from './background.js';
import { MONTHS, drawChart, percent } from './chart.js';
import { ASSETS, ASSET_IDS, LEGENDS, MOVES, STRATEGIES, YEARS } from './content.js';
import { MARKET } from './data.js';
import {
  EVEN, START_CASH, canDouble, difficulty, isLocked, isOver, newGame, offers, outcome, play, previewMove, summary,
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

// Takes up the room of its biggest alternative, so swapping the text never moves
// what is around it. The alternatives are invisible.
const steady = (content, alternatives) =>
  el('span', { cls: 'steady' }, el('span', {}, content), alternatives.map((alt) => el('span', { cls: 'ghost' }, alt)));
const longest = (texts) => texts.reduce((a, b) => (b.length > a.length ? b : a));

let keys = {};
function show(screen, shortcuts = {}) {
  // Between turns the page stays where it is, unless that would hide the news.
  const top = app.querySelector('.game') && screen.matches('.game') ? scrollY : 0;
  keys = shortcuts;
  app.replaceChildren(screen);
  scrollTo(0, top);
  const news = top > 0 && screen.querySelector('.news').getBoundingClientRect().top;
  if (news < 0) scrollBy(0, news - 10);
}
addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (document.querySelector('dialog[open]')) return;
  // Enter and Space already press whichever button or link has the focus.
  if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('button, a')) return;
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
  let at = 0;
  const words = [['TRUST', 'ME', 'BRO'], ['BACKTESTS']].map((line) =>
    el('div', { 'aria-hidden': 'true' }, line.flatMap((word) => [
      el('b', {}, [...word].map((c) => el('span', { style: { '--i': at++ } }, c))), ' '])));
  const total = Object.values(trophies).flat().length;
  const start = () => {
    sound.click();
    legendScreen();
  };
  const button = el('button', { cls: 'btn', onclick: start }, 'PLAY');
  show(
    el('section', { cls: 'title' },
      el('h1', { 'aria-label': 'Trust Me Bro Backtests' }, words),
      el('div', { cls: 'fan' }, Object.keys(LEGENDS).map((id, i) =>
        el('div', { cls: 'mini', style: { '--i': i } }, sprite(id)))),
      el('p', {}, 'You start with $1,000,000 in a real year. Play one card a month and finish with more money than your opponent.'),
      button,
      total > 0 && el('p', { cls: 'muted' }, `Trophies: ${total}`),
      el('p', { cls: 'muted' }, 'This is not financial advice.')),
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
    hint: 'Each one invests differently.',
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
    hint: 'You get one headline a month.',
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
      el('span', { cls: 'text' }, locked ? `${surname(legendId)}'s fund didn't exist yet.` : info.blurb),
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
  const { months } = summary(game);
  const you = game.values.at(-1);
  const legend = game.legend[game.values.length - 1];
  const lead = (you - legend) / START_CASH;
  const showing = resolved ? game.month - 1 : game.month;
  const even = outcome(lead) === 'tied';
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
        el('i', { cls: months[i] ?? (i === showing ? 'now' : '') })))),
    score('You', you, 'var(--you)'),
    score(surname(game.legendId), legend, 'var(--legend)'),
    el('div', { cls: `lead ${even ? '' : lead > 0 ? 'up' : 'down'}` },
      steady(
        even ? 'Dead even' : `${lead > 0 ? '▲ Ahead' : '▼ Behind'} by ${money(Math.abs(you - legend))}`,
        [`▼ Behind by ${money(START_CASH)}`])));
}

function mixPanel(weights, turn) {
  const cells = {};
  const node = el('div', { cls: 'mix', role: 'group', 'aria-label': 'Your portfolio' }, ASSET_IDS.map((id, i) => {
    const now = el('span', { cls: 'share' }, share(weights[id]));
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
      cells[id].now.className = changed ? 'share next' : 'share';
      cells[id].bar.style.width = share((after ?? weights)[id]);
    }
  };
  return { node, preview };
}

const newsText = (kicker, headline, body) => [
  el('span', { cls: 'kicker' }, kicker),
  headline,
  body && el('p', {}, body),
];

/** The newspaper, with room for any headline of the year and any result. */
function newsBox(game, ...content) {
  const ghost = (kicker, text, body) => newsText(kicker, el('h2', {}, text), body);
  return el('div', { cls: 'news' }, steady(newsText(...content), [
    ...YEARS[game.year].headlines.map(({ text, sub }, i) => ghost(headlineKicker(game.year, i), text, sub)),
    ghost(
      `End of ${longest(LONG_MONTHS)} · You played ${longest(MOVE_NAMES)} ×2`,
      `You ${percent(-0.1)} · ${surname(game.legendId)} ${percent(-0.1)}`,
      `▼ Month lost. That card made you ${money(100_000)} compared with doing nothing.`),
  ]));
}
const headlineKicker = (year, month) => `The Daily Dumb · Start of ${LONG_MONTHS[month]} ${year}`;

const MOVE_NAMES = Object.values(MOVES).map((move) => move.name);

function moveText({ amount, blurb }, doubled) {
  return doubled && amount ? blurb.replace(share(amount), share(Math.min(1, amount * 2))) : blurb;
}
const LONGEST_BLURB = longest(Object.values(MOVES).map((move) => moveText(move, true)));

function handCard(id, i, props, doubled = false) {
  const text = steady(moveText(MOVES[id], doubled), [LONGEST_BLURB]);
  const card = el('button', { cls: 'card', style: { '--i': i, '--tilt': `${i % 2 ? -2 : 2}deg` }, ...props },
    el('span', { cls: 'key', 'aria-hidden': 'true' }, String(i + 1)),
    el('span', { cls: 'name' }, steady(MOVES[id].name, [longest(MOVE_NAMES)])),
    el('span', { cls: 'art' }, sprite(id)),
    el('span', { cls: 'text' }, text));
  return { id, card, text: text.firstChild };
}

function turnScreen(game) {
  const news = YEARS[game.year].headlines[game.month];
  const mix = mixPanel(game.weights);
  let doubled = false;
  let showing = null; // the card whose new mix is on show

  const preview = (id) => {
    showing = id;
    mix.preview(id && previewMove(game.weights, id, { doubled: doubled && canDouble(id), start: game.start }));
  };

  const cards = offers(game).map((id, i) => {
    sound.deal(i);
    return handCard(id, i, {
      onclick: () => {
        sound.play();
        resultScreen(play(MARKET, game, id, doubled));
      },
      onpointerenter: () => preview(id),
      onfocus: () => preview(id),
      onpointerleave: () => preview(null),
      onblur: () => preview(null),
    });
  });

  const double = el('button', {
    cls: 'double',
    'aria-pressed': 'false',
    disabled: game.doubles === 0,
    onclick: () => {
      doubled = !doubled;
      sound.click();
      double.setAttribute('aria-pressed', String(doubled));
      for (const { id, text } of cards) text.textContent = moveText(MOVES[id], doubled);
      preview(showing);
    },
  }, el('b', {}, '×2'), ' Double down', el('br'), `${game.doubles} left`);

  const headline = el('h2', { tabindex: -1 }, news.text);
  show(
    el('section', { cls: 'game' },
      sidebar(game, false),
      el('div', { cls: 'table' },
        newsBox(game, headlineKicker(game.year, game.month), headline, news.sub),
        chartBox(game),
        mix.node,
        el('div', { cls: 'hand' }, cards.map((c) => c.card), double))),
    { ...Object.fromEntries(cards.map((c, i) => [String(i + 1), () => c.card.click()])), d: () => double.click() },
  );
  headline.focus({ preventScroll: true });
}

function resultScreen(game) {
  const turn = game.log.at(-1);
  const at = game.values.length - 1;
  const mine = game.values[at] / game.values[at - 1] - 1;
  const theirs = game.legend[at] / game.legend[at - 1] - 1;
  const month = outcome(mine - theirs);
  const move = MOVES[turn.moveId];
  const traded = turn.moveId !== 'hold' && Math.abs(turn.edge) >= 1;
  const next = () => {
    sound.click();
    if (isOver(game)) endScreen(game);
    else turnScreen(game);
  };
  const button = el('button', { cls: 'btn blue onward', onclick: next }, isOver(game) ? 'See results' : `On to ${MONTHS[game.month]}`);
  const heading = `You ${percent(mine)} · ${surname(game.legendId)} ${percent(theirs)}`;

  // The hand stays on the table with the played card raised.
  const hand = offers({ ...game, month: turn.month }).map((id, i) => handCard(id, i, {
    cls: id === turn.moveId ? 'card played' : 'card',
    disabled: true,
  }, turn.doubled).card);

  show(
    el('section', { cls: 'game' },
      sidebar(game, true),
      el('div', { cls: 'table' },
        newsBox(game,
          `End of ${LONG_MONTHS[turn.month]} · You played ${move.name}${turn.doubled ? ' ×2' : ''}`,
          el('h2', {}, heading),
          [
            month !== 'tied' && el('span', { cls: month === 'won' ? 'good' : 'bad' }, month === 'won' ? '▲ Month won. ' : '▼ Month lost. '),
            traded && `That card ${turn.edge > 0 ? 'made' : 'cost'} you ${money(Math.abs(turn.edge))} compared with doing nothing.`,
          ].filter(Boolean)),
        chartBox(game),
        mixPanel(turn.mix, turn).node,
        el('div', { cls: 'hand' }, hand, button))),
    { enter: next, ' ': next },
  );
  live.textContent = `${heading}. You have ${money(game.values[at])}.`;
  ASSET_IDS.forEach((id, i) => setTimeout(() => sound.score(turn.returns[id] >= 0, i), i * 110));
  button.focus({ preventScroll: true });
}

function lesson(game, result) {
  if (result.trades === 0) return 'You did nothing all year.';
  const gap = result.you - result.lazy;
  const points = `${Math.abs(gap * 100).toFixed(1)} points`;
  if (Math.abs(gap) < EVEN) return 'Your trades made no real difference.';
  return gap > 0
    ? `Your trades beat doing nothing by ${points}.`
    : `Doing nothing would have beaten your trades by ${points}.`;
}

const ENDINGS = {
  won: { title: 'YOU WIN!', recap: 'I won.', felt: 'win', sound: 'win', gap: (dollars) => `${dollars} ahead of` },
  lost: { title: 'DEFEATED', recap: 'I lost.', felt: 'lose', sound: 'lose', gap: (dollars) => `${dollars} behind` },
  tied: { title: "IT'S A TIE", recap: 'We tied.', felt: 'green', sound: 'play', gap: () => 'level with' },
};
const SQUARES = { won: '🟩', lost: '🟥', tied: '⬜' };

function endScreen(game) {
  const result = summary(game);
  const won = result.verdict === 'won';
  const ending = ENDINGS[result.verdict];
  const legend = LEGENDS[game.legendId];
  const gap = Math.abs(game.values.at(-1) - game.legend.at(-1));
  if (won) award(game.legendId, game.year);
  felt(ending.felt);
  sound[ending.sound]();

  const card = (turn, label) => turn && el('p', {},
    `${label}: ${MOVES[turn.moveId].name}${turn.doubled ? ' ×2' : ''} in ${LONG_MONTHS[turn.month]}, which ${turn.edge > 0 ? 'made' : 'cost'} ${money(Math.abs(turn.edge))} that month.`);
  const final = (name, value, color) => el('div', { cls: 'score', style: { '--c': color } },
    el('small', {}, name), el('b', {}, percent(value)), el('small', {}, money(START_CASH * (1 + value))));

  const recap = [
    `Trust Me Bro Backtests: ${game.year} vs ${legend.name}`,
    result.months.map((month) => SQUARES[month]).join(''),
    `Me ${percent(result.you)}, ${surname(game.legendId)} ${percent(result.legend)}. ${ending.recap}`,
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

  const title = el('h2', { tabindex: -1 }, ending.title);
  show(
    el('section', { cls: 'end' },
      el('div', { cls: 'verdict' }, sprite(won ? 'trophy' : game.legendId),
        el('div', {}, title,
          el('p', {}, `You finished ${game.year} ${ending.gap(money(gap))} ${legend.name}.`))),
      el('div', { cls: 'finals' },
        final('You', result.you, 'var(--you)'),
        final(legend.name, result.legend, 'var(--legend)'),
        final('Your start, untouched', result.lazy, '#b9c9c9')),
      chartBox(game, true),
      el('div', { cls: 'panel lessons' },
        el('h3', {}, 'How your trades did'),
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
    el('p', {}, 'Yes. Every month uses real market history, with a few shortcuts.'),
    el('ul', {},
      el('li', {}, 'Stocks and bonds are real Vanguard index and Treasury funds, with dividends.'),
      el('li', {}, 'Tech is the Nasdaq Composite, without its (small) dividends.'),
      el('li', {}, 'Gold and oil use market prices. Real oil funds often did worse.'),
      el('li', {}, 'Cash earns the 3-month Treasury bill rate.'),
      ...Object.values(LEGENDS).map((l) => el('li', {}, `${l.name}: ${l.how}`)),
      el('li', {}, "The medium-term Treasury fund didn't exist in 1987, so Dalio uses long-term Treasuries instead."),
      el('li', {}, 'Headlines are about real events, in our own words. Each one was public by the first few days of its month. ',
        el('a', { href: 'headlines.html' }, 'See the sources')),
    ),
    el('p', {}, "You pay a 0.1% fee on each trade and no taxes. The people pictured have nothing to do with this game."),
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
