// The headline sources page: every headline in the game, linked to where it was checked.

import { startBackground } from './background.js';
import { MONTHS } from './chart.js';
import { YEARS } from './content.js';
import { el } from './dom.js';
import { SOURCES } from './sources.js';

startBackground(document.getElementById('felt'));

const sourceName = (url) => {
  if (url.includes('/datasets/oil-prices/')) return 'EIA daily oil prices';
  return new URL(url).hostname.replace(/^(www|en|proof)\./, '');
};

const years = document.getElementById('years');
const list = document.getElementById('list');

for (const [year, { name, headlines }] of Object.entries(YEARS)) {
  years.append(el('a', { cls: 'chip-link', href: `#y${year}` }, year));
  list.append(el('section', { cls: 'panel', id: `y${year}` },
    el('h2', {}, `${year}: ${name}`),
    el('ol', {}, ...headlines.map(({ text, sub }, month) => el('li', {},
      el('span', { cls: 'when' }, MONTHS[month]),
      el('div', {},
        el('h3', {}, text),
        sub && el('p', {}, sub),
        el('p', { cls: 'links' }, ...SOURCES[year][month].map((url) =>
          el('a', { href: url, rel: 'noopener' }, sourceName(url))))))))));
}

// The sections did not exist when the browser first looked for the one in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
