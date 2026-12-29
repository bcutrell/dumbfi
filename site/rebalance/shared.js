// Pixel art, names, number formats and dice shared by Rebalance Rumble and Drift Happens
const Shared = (() => {
  // --- Pixel art: one character per pixel, "." is see-through ---

  const PALETTE = {
    k: "#1b1b22", w: "#ffffff", g: "#8f97a3", d: "#4a505b", y: "#f7d51d", o: "#e08a1e",
    b: "#4db5f5", p: "#c69af0", r: "#e76e55", n: "#92cc41", l: "#d7dbe0", s: "#eab38a",
  };

  const SPRITES = {
    MOON: ["...yyyy...", "..yyyyyy..", ".yyoyyyyy.", ".yyyyyoyy.", "yyyyyyyyyy", "yoyyyyyyoy", ".yyyyoyyy.", ".yyyyyyyy.", "..yyoyyy..", "...yyyy..."],
    DUCK: ["...rrr....", "..rrrrr...", "..rkrrr...", "ooorrrr...", "..rrrr...r", ".rrrrrrrrr", "rrrrrrrrrr", "rrrwwrrrrr", ".rrrrrrrr.", "..rrrrrr.."],
    SOCK: ["..wwwwww..", "..bbbbbb..", "..wwwwww..", "..bbbbbb..", "..bbbbbb..", "..bbbbbbb.", ".bbbbbbbbb", "wwbbbbbbbw", "wwbbbbbbww", ".wwbbbbww."],
    NAPS: ["......www.", "....w..w..", ".....www..", "..........", "pppppppppp", "pwwwpppppp", "pwwwpppppp", "pppppppppp", "kk......kk", "kk......kk"],
    HAUNT: ["....gg....", "...gggg...", "..gggggg..", ".gggggggg.", "gggggggggg", ".lyyllyyl.", ".lyyllyyl.", ".llllllll.", ".lllkklll.", ".lllkklll."],
    STAR: ["....yy....", "....yy....", "...yyyy...", "yyyyyyyyyy", ".yyyyyyyy.", "..yyyyyy..", "..yyyyyy..", ".yyyyyyyy.", ".yyy..yyy.", ".y......y."],
    CASH: ["..........", "...nnnn...", "..nnwwnn..", "...nnnn...", "llllllllll", "lblblblblb", "llllllllll", "llllllllll", "dddddddddd", "dd......dd"],
  };

  const CLIENTS = {
    gnome: ["....rr....", "...rrrr...", "..rrrrrr..", ".rrrrrrrr.", "..ssssss..", "..sksskss.", "..wssssw..", ".wwwwwwww.", "..wwwwww..", "...wwww..."],
    ghost: ["...wwww...", "..wwwwww..", ".wwwwwwww.", ".wkkwwkkw.", ".wkkwwkkw.", ".wwwwwwww.", ".wwwkkwww.", ".wwwkkwww.", ".wwwwwwww.", ".w.ww.ww.w"],
    pirate: ["..rrrrrr..", ".rrrwwrrr.", "rrrrwwrrrr", ".kkkkkkkk.", ".sskkssss.", ".sskksskss", ".ssssssss.", ".oossssoo.", ".oooooooo.", "..oooooo.."],
    vampire: ["..kkkkkk..", ".kkkkkkkk.", ".kklkklkk.", ".kllllllk.", ".lrrllrrl.", ".llllllll.", "rllkkkkllr", "rrlwllwlrr", "rrrllllrrr", "rrrrwwrrrr"],
    yeti: ["..wwwwww..", ".wwwwwwww.", "wwbbbbbbww", "wbbkbbkbbw", "wbbbbbbbbw", "wbwkkkkwbw", "wwbbbbbbww", "wwwwwwwwww", ".wwwwwwww.", "..ww..ww.."],
    wizard: [".....p....", "....ppp...", "...ppypp..", "..pppppp..", "pppppppppp", "..sksskss.", "..ssssss..", "..wwwwww..", "...wwww...", "....ww...."],
  };

  const RACCOON = [
    ".kk..........kk.",
    ".kgk........kgk.",
    ".kggkkkkkkkkggk.",
    ".kggggglgggggggk",
    ".kgggggglggggggk",
    "kgglllgggglllggk",
    "kglkkkkllkkkklgk",
    "klkkwwkllkwwkklk",
    "klkkwkkllkkwkklk",
    "kglkkkllllkkklgk",
    ".kgllllkkllllgk.",
    ".kglllllllllllk.",
    "..kgllMMMMllgk..",
    "...kkllllllkk...",
    "....kkkkkkkk....",
  ];
  const MOUTHS = { happy: "kwwk", calm: "kkkk", sad: "bkkb" };

  function sprite(rows) {
    const pixels = rows.flatMap((row, y) =>
      [...row].map((c, x) => PALETTE[c] && `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PALETTE[c]}"/>`));
    return `<svg class="sprite" viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true">${pixels.filter(Boolean).join("")}</svg>`;
  }
  const raccoon = (mood) => sprite(RACCOON.map((row) => row.replace("MMMM", MOUTHS[mood])));

  // Three stars, with the ones not earned grayed out.
  const starRow = (earned) =>
    [1, 2, 3].map((i) => `<span class="${i <= earned ? "" : "off"}">${sprite(SPRITES.STAR)}</span>`).join("");

  // --- Names and colors ---

  const COMPANIES = {
    MOON: { name: "Moon Cheese Co.", color: "#f7d51d" },
    DUCK: { name: "Rubber Duck Holdings", color: "#e76e55" },
    SOCK: { name: "Lost Sock Recovery", color: "#4db5f5" },
    NAPS: { name: "Nap Pods Unlimited", color: "#c69af0" },
    HAUNT: { name: "Haunted Timeshare Fund", color: "#b9c9c9" },
    CASH: { name: "Under the mattress", color: "#92cc41" },
  };

  // Clients for the games that deal a random day: [CLIENTS picture, name].
  const PEOPLE = [
    ["gnome", "Larry the Lawn Gnome"], ["gnome", "Sherry, Head Gnome"],
    ["ghost", "Linda, Also a Ghost"], ["ghost", "The Late Mr. Pibb"],
    ["pirate", "First Mate Crumbs"], ["pirate", "Dread Pirate Susan"],
    ["vampire", "Countess Pivot Table"], ["vampire", "Vlad from Accounting"],
    ["yeti", "Greg Yeti"], ["yeti", "Big Kevin"],
    ["wizard", "Pam, Deputy Wizard"], ["wizard", "Merlin's Landlord"],
  ];

  // --- Formats ---

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const money = (n) => `${Math.round(n) < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  const count = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

  // The lines of a receipt, from Desk.taxBill's answer plus whether anything was sold.
  function billLines(bill) {
    const lines = [];
    if (bill.shortTerm > 0) lines.push([`35% of ${money(bill.shortTerm)} gain`, money(bill.shortTax)]);
    if (bill.longTerm > 0) lines.push([`15% of ${money(bill.longTerm)} gain`, money(bill.longTax)]);
    if (bill.lossLeft > 0) lines.push(["Loss left for later", money(bill.lossLeft)]);
    if (!lines.length) lines.push([bill.sold ? "No gain, no tax" : "Nothing sold", "$0"]);
    return lines.map(([name, amount]) => `<div><dt>${name}</dt><dd>${amount}</dd></div>`).join("");
  }

  // --- Dice ---

  // Everything random goes through these, so tests can replay a game.
  function makeDice(random) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    const shuffle = (list) => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return { random, pick, shuffle };
  }

  // --- Page updates ---

  // Like setting innerHTML, but keeps every element that is still there, so
  // buttons don't lose their hover, focus or a press that is halfway through.
  const drawn = new WeakMap(); // element -> the html it shows
  function render(element, html) {
    if (drawn.get(element) === html) return;
    drawn.set(element, html);
    const template = document.createElement("template");
    template.innerHTML = html;
    updateChildren(element, template.content);
  }

  function updateChildren(from, to) {
    const old = [...from.childNodes];
    const wanted = [...to.childNodes];
    wanted.forEach((node, i) => (old[i] ? update(old[i], node) : from.append(node)));
    old.slice(wanted.length).forEach((node) => node.remove());
  }

  function update(from, to) {
    if (from.isEqualNode(to)) return;
    if (from.nodeName !== to.nodeName || from.id !== to.id) {
      from.replaceWith(to);
      return;
    }
    if (from.nodeType !== Node.ELEMENT_NODE) {
      from.data = to.data;
      return;
    }
    for (const { name } of [...from.attributes]) if (!to.hasAttribute(name)) from.removeAttribute(name);
    for (const { name, value } of to.attributes) if (from.getAttribute(name) !== value) from.setAttribute(name, value);
    updateChildren(from, to);
  }

  return {
    SPRITES, CLIENTS, COMPANIES, PEOPLE,
    sprite, raccoon, starRow, plural, money, count, billLines, makeDice, render,
  };
})();

if (typeof module !== "undefined") module.exports = Shared;
