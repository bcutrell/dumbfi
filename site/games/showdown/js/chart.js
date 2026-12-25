// The race chart: two or three lines, one shared scale, percent since January.

const NS = 'http://www.w3.org/2000/svg';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const percent = (x, digits = 1) => {
  const text = Math.abs(x * 100).toFixed(digits);
  return `${Number(text) === 0 ? '' : x > 0 ? '+' : '-'}${text}%`;
};

function svg(tag, attributes, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
}

/** series: [{ name, label, color, values, dashed }] where values start at the same number. */
export function drawChart(host, series, { width = 930, height = 200 } = {}) {
  const pad = { left: 62, right: 112, top: 16, bottom: 32 };
  const gain = (s, i) => s.values[i] / s.values[0] - 1;
  const all = series.flatMap((s) => s.values.map((_, i) => gain(s, i)));
  let low = Math.min(0, ...all);
  let high = Math.max(0, ...all);
  const step = [0.02, 0.05, 0.1, 0.2, 0.5, 1].find((s) => (high - low) / s <= 4) ?? 2;
  low = Math.min(Math.floor(low / step) * step, -step);
  high = Math.max(Math.ceil(high / step) * step, step);

  const x = (i) => pad.left + (i / 12) * (width - pad.left - pad.right);
  const y = (v) => pad.top + ((high - v) / (high - low)) * (height - pad.top - pad.bottom);

  const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', class: 'chart' });
  const last = series[0].values.length - 1;
  root.setAttribute(
    'aria-label',
    `Gain since January. ${series.map((s) => `${s.name}: ${percent(gain(s, last))}`).join('. ')}.`,
  );

  for (let i = Math.round(low / step); i <= Math.round(high / step); i++) {
    const v = i * step;
    svg('line', { x1: pad.left, x2: width - pad.right, y1: y(v), y2: y(v), class: i === 0 ? 'zero' : 'grid' }, root);
    svg('text', { x: pad.left - 8, y: y(v) + 6, class: 'tick end' }, root).textContent = percent(v, 0);
  }
  MONTHS.forEach((m, i) => {
    svg('text', { x: x(i + 0.5), y: height - 8, class: 'tick middle' }, root).textContent = m[0];
  });

  // Keep the end labels from sitting on top of each other.
  const labels = series.map((s) => ({ s, y: y(gain(s, last)) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 20);
  const overflow = labels.at(-1).y - (height - pad.bottom - 12);
  if (overflow > 0) for (const l of labels) l.y -= overflow;

  for (const s of [...series].reverse()) {
    const points = s.values.map((_, i) => `${x(i)},${y(gain(s, i))}`).join(' ');
    svg('polyline', { points, class: 'line', stroke: s.color, 'stroke-dasharray': s.dashed ? '4 6' : 'none' }, root);
    svg('rect', { x: x(last) - 5, y: y(gain(s, last)) - 5, width: 10, height: 10, fill: s.color, class: 'dot' }, root);
  }
  for (const l of labels) {
    svg('text', { x: x(last) + 12, y: l.y + 6, class: 'label' }, root).textContent = l.s.label;
  }

  const cross = svg('line', { y1: pad.top, y2: height - pad.bottom, class: 'cross', visibility: 'hidden' }, root);
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  const hide = () => {
    tip.hidden = true;
    cross.setAttribute('visibility', 'hidden');
  };
  root.addEventListener('pointermove', (event) => {
    const box = root.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * width;
    const i = Math.max(0, Math.min(last, Math.round(((at - pad.left) / (width - pad.left - pad.right)) * 12)));
    cross.setAttribute('x1', x(i));
    cross.setAttribute('x2', x(i));
    cross.setAttribute('visibility', 'visible');
    const title = document.createElement('div');
    title.textContent = i === 0 ? 'Start of January' : `End of ${MONTHS[i - 1]}`;
    tip.replaceChildren(
      title,
      ...series.map((s) => {
        const row = document.createElement('div');
        const key = document.createElement('i');
        key.style.background = s.color;
        const value = document.createElement('b');
        value.textContent = percent(gain(s, i));
        row.append(key, value, ` ${s.name}`);
        return row;
      }),
    );
    tip.hidden = false;
    const left = (x(i) / width) * box.width;
    tip.style.left = `${left > box.width / 2 ? left - tip.offsetWidth - 14 : left + 14}px`;
  });
  root.addEventListener('pointerleave', hide);

  host.replaceChildren(root, tip);
}

export { MONTHS };
