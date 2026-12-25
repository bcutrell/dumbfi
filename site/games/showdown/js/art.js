// Original pixel art. Each sprite is a list of "color x y w h" blocks,
// painted in order onto a small square grid.

const C = {
  K: '#26262f', W: '#ffffff', L: '#d8dde0', G: '#9aa5ab', D: '#5c6870',
  S: '#f2c49b', s: '#d99a6c', R: '#e0503f', r: '#a83229', B: '#3987e5', b: '#24559a',
  Y: '#f0b23a', y: '#b8781c', N: '#3fa66b', n: '#27704a', O: '#d9702b', P: '#8a6bc9', p: '#5b4391',
  T: '#8a5a3a', t: '#5f3b25', C: '#f3ead7', c: '#d9c9a5', M: '#1c2b30', H: '#f7a8a0',
};

const SPRITES = {
  // Portraits, 24 x 24
  buffett: [24, `B 0 0 24 24|b 0 17 24 7
    K 5 18 14 6|K 3 20 18 4|W 10 17 4 7|R 11 18 2 6
    S 7 5 10 12|S 6 9 12 4|s 8 16 8 1|S 9 17 6 1
    L 6 3 12 3|W 7 2 10 2|L 5 4 2 6|L 17 4 2 6|W 8 4 3 1|W 14 3 3 2
    G 8 7 3 1|G 13 7 3 1|K 7 8 4 3|K 13 8 4 3|W 8 9 2 1|W 14 9 2 1|K 11 9 2 1|B 9 9 1 1|B 14 9 1 1
    s 11 11 2 2|K 9 14 6 1|R 10 15 4 1|K 8 13 1 1|K 15 13 1 1
    R 19 14 4 7|W 19 16 4 2|L 19 13 4 1|W 21 9 1 4`],
  dalio: [24, `P 0 0 24 24|p 0 17 24 7
    Y 1 2 5 5|Y 3 0 1 9|Y 0 4 8 1|W 16 3 7 3|W 18 1 4 3|L 16 5 7 1|B 17 7 1 2|B 20 8 1 2|B 22 7 1 2
    M 5 18 14 6|M 3 20 18 4|L 10 17 4 4|S 11 17 2 3
    S 7 5 10 11|S 6 9 12 3|S 8 16 8 1|s 9 16 6 1
    G 7 3 10 3|G 6 5 2 5|G 16 5 2 5|L 8 3 7 1|D 6 8 1 2|D 17 8 1 2
    D 8 8 3 1|D 13 8 3 1|W 8 9 3 2|W 13 9 3 2|K 9 9 1 2|K 14 9 1 2
    s 11 10 2 3|K 9 14 6 1|s 8 13 1 1|s 15 13 1 1`],
  bogle: [24, `N 0 0 24 24|Y 0 16 24 8|y 2 18 3 1|y 8 21 3 1|y 19 19 4 1|Y 1 12 6 5|Y 17 11 7 6|y 3 14 2 1|y 19 13 3 1
    b 5 18 14 6|b 4 20 16 4|W 9 17 6 5|r 11 18 2 6
    S 7 4 10 12|S 6 8 12 4|S 9 16 6 1|s 9 16 6 1
    L 6 4 2 6|L 16 4 2 6|L 7 2 9 2|W 8 2 6 1|S 8 4 8 2
    G 8 7 3 1|G 13 7 3 1|y 7 8 4 3|y 13 8 4 3|W 8 9 2 1|W 14 9 2 1|y 11 9 2 1|K 9 9 1 1|K 14 9 1 1
    s 11 11 2 2|K 9 14 6 1|W 10 14 4 1|s 8 13 1 1|s 15 13 1 1`],
  wood: [24, `p 0 0 24 24|M 0 19 24 5|W 2 3 1 1|W 20 9 1 1|Y 5 1 1 1|W 1 13 1 1
    L 19 2 3 6|R 20 0 1 2|R 18 6 1 3|R 22 6 1 3|B 20 3 1 2|Y 19 8 3 2|O 20 10 1 2
    t 5 4 14 14|t 7 2 10 3|T 7 3 9 1|t 4 8 2 9|t 18 8 2 9
    R 5 19 14 5|R 4 20 16 4|S 10 16 4 5|s 10 17 4 1
    S 8 6 8 10|S 7 8 10 6|t 7 5 5 3|t 12 5 5 2|T 8 4 5 1
    K 7 9 4 3|K 13 9 4 3|W 8 10 2 1|W 14 10 2 1|K 11 10 2 1|K 9 10 1 1|K 14 10 1 1
    s 11 12 2 1|R 10 14 4 1|r 9 13 1 1|r 14 13 1 1`],
  monkey: [24, `O 0 0 24 24
    W 15 0 9 9|R 16 1 7 7|W 17 2 5 5|R 18 3 3 3|Y 19 4 1 1
    K 5 18 14 6|K 4 20 16 4|W 10 18 4 3|R 9 18 2 3|R 13 18 2 3|R 11 19 2 1
    t 6 4 12 13|t 7 3 10 2|t 3 8 4 5|t 17 8 4 5|s 4 9 2 3|s 18 9 2 3
    s 8 7 8 9|s 7 11 10 5|S 8 12 8 4
    W 8 8 3 3|W 13 8 3 3|K 9 9 2 2|K 13 9 2 2
    t 11 12 1 1|t 13 12 1 1|K 9 14 6 1|W 10 14 4 1
    G 0 14 5 1|B 0 13 2 3|K 5 14 2 1|t 3 15 4 3`],

  // Icons, 16 x 16
  stocks: [16, `N 2 9 3 5|N 6 6 3 8|N 10 3 3 11|n 4 9 1 5|n 8 6 1 8|n 12 3 1 11|K 1 14 14 1
    W 1 6 2 1|W 3 5 2 1|W 5 3 2 1|W 7 2 2 1|W 9 1 3 1`],
  tech: [16, `C 2 1 12 9|c 2 9 12 1|M 3 2 10 6|N 4 3 4 1|N 4 5 6 1|N 11 6 1 1|c 6 10 4 1|C 1 11 14 3|K 3 12 7 1|R 12 12 1 1|c 1 14 14 1`],
  bonds: [16, `C 3 1 10 12|c 3 12 10 1|c 12 1 1 12|b 5 3 6 1|G 5 5 6 1|G 5 7 6 1|G 5 9 3 1|R 9 9 4 4|Y 10 10 2 2|R 9 13 1 2|R 12 13 1 2`],
  gold: [16, `Y 5 3 6 3|W 5 3 6 1|y 4 5 8 2|Y 1 9 6 3|W 1 9 6 1|y 0 11 8 3|Y 9 9 6 3|W 9 9 6 1|y 8 11 8 3|W 13 1 1 3|W 12 2 3 1`],
  oil: [16, `R 3 2 10 12|G 3 1 10 1|r 11 2 2 12|H 4 2 1 12|G 2 4 12 1|G 2 10 12 1|G 3 14 10 1|K 7 5 2 1|K 6 6 4 3|K 7 9 2 1|W 7 7 1 1`],
  cash: [16, `n 1 4 14 9|N 1 3 14 9|C 3 5 10 5|N 6 5 4 5|W 7 6 2 3|n 2 4 1 1|n 13 4 1 1|n 2 10 1 1|n 13 10 1 1`],
  panic: [16, `Y 3 1 10 14|Y 1 3 14 10|Y 2 2 12 12|W 4 4 3 4|W 9 4 3 4|K 5 5 1 2|K 10 5 1 2|K 5 9 6 5|R 6 11 4 3|S 0 8 3 5|S 13 8 3 5|B 13 2 1 2|B 2 2 1 2`],
  yolo: [16, `L 6 3 4 8|L 7 1 2 2|W 7 3 1 7|R 7 0 2 2|B 7 5 2 2|R 4 8 2 4|R 10 8 2 4|O 6 11 4 2|Y 7 11 2 4|O 7 14 1 2|W 1 2 1 1|W 13 5 1 1|W 2 12 1 1`],
  reset: [16, `Y 7 1 2 12|y 8 1 1 12|Y 2 3 12 1|G 2 4 1 4|G 13 4 1 4|G 4 5 1 2|G 11 5 1 2|B 0 8 6 2|B 1 10 4 1|B 10 8 6 2|B 11 10 4 1|y 4 13 8 2`],
  hold: [16, `T 0 2 2 13|T 14 2 2 13|N 0 0 4 3|N 12 0 4 3|C 2 7 12 2|C 3 9 10 2|C 5 11 6 1|S 3 5 3 3|K 4 6 1 1|B 6 5 6 3|O 11 6 2 2|W 6 1 3 1|W 7 2 1 1|W 6 3 3 1|W 10 0 2 1`],
  lock: [16, `G 5 2 6 1|G 4 3 2 5|G 10 3 2 5|Y 3 7 10 8|y 3 14 10 1|K 7 9 2 2|K 7 11 2 2`],
  trophy: [16, `Y 4 1 8 6|W 5 1 1 5|Y 5 7 6 2|Y 7 9 2 3|y 5 12 6 1|y 4 13 8 2|Y 2 2 2 1|Y 1 3 1 2|Y 2 5 2 1|Y 12 2 2 1|Y 14 3 1 2|Y 12 5 2 1`],

  // Strategies, 16 x 16
  classic: [16, `C 1 8 14 4|C 4 5 8 3|c 1 11 14 1|B 5 6 3 2|B 9 6 2 2|K 3 11 3 3|K 10 11 3 3|G 4 12 1 1|G 11 12 1 1|Y 14 9 1 1|R 1 9 1 1`],
  index: [16, `Y 2 6 12 8|Y 4 4 8 2|Y 6 2 4 2|y 4 7 2 1|y 9 6 3 1|y 6 10 3 1|y 11 11 2 1|y 3 12 2 1|y 7 4 2 1|W 11 1 3 1|W 12 2 1 1|W 11 3 3 1`],
  techbro: [16, `M 3 3 10 12|D 3 3 2 12|D 11 3 2 12|D 5 5 1 1|D 5 8 1 1|D 5 11 1 1|B 5 2 6 3|S 7 1 2 3|Y 8 5 1 10|D 4 6 8 1|D 4 9 8 1|D 4 12 8 1|R 10 7 2 1`],
  bunker: [16, `L 4 2 8 12|G 4 2 8 1|G 4 13 8 1|D 5 2 6 1|r 4 5 8 6|R 4 5 7 6|C 6 7 2 2|C 8 8 2 2|T 6 8 1 1|T 9 9 1 1|W 5 3 1 10`],
  sampler: [16, `L 1 3 14 10|L 3 1 10 14|W 3 3 10 10|Y 4 4 3 3|N 8 3 4 3|R 4 8 3 3|T 8 7 3 2|B 9 10 3 2|O 11 6 2 2`],
};

// Moves that buy one asset borrow its picture.
const SAME_AS = { dip: 'stocks', nerds: 'tech', boring: 'bonds', shiny: 'gold', goo: 'oil' };

function paint(name) {
  const [size, blocks] = SPRITES[SAME_AS[name] ?? name];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  for (const block of blocks.split('|').flatMap((line) => line.split('\n'))) {
    if (!block.trim()) continue;
    const [color, ...box] = block.trim().split(' ');
    ctx.fillStyle = C[color];
    ctx.fillRect(...box.map(Number));
  }
  return canvas;
}

/** A canvas holding the sprite. Decorative: the text beside it carries the meaning. */
export function sprite(name, className = '') {
  const canvas = paint(name);
  canvas.className = `sprite ${className}`;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
