// The six clients. Everything here is invented.
//
// lots:   [shares, cost per share, age], where age is "30m" (months) or "12d" (days)
// target, band: percent of the portfolio, so 30 and 5 means "between 25% and 35%"
// good:   the biggest tax bill that still earns two stars
// best:   the raccoon's own answer. sells = quarters of each lot, buys = $1,000 steps.
//         tests/levels.test.js checks every possible answer to prove it can't be beaten.
const LEVELS = [
  {
    id: "gnome",
    client: "Gary the Garden Gnome",
    title: "Too much cheese",
    story: "Moon cheese had a big year and now it's hogging Gary's portfolio. Get every pile back between its limits.",
    lesson: "Limits, not bullseyes. Trading only to the edge of the limit is a smaller sale, so it's a smaller bill. The catch: the pile can wander out again sooner.",
    cash: { start: 2000, target: 5, band: 5 },
    holdings: [
      { ticker: "MOON", target: 30, band: 5, lots: [[200, 40, "36m"], [200, 80, "20m"]] },
      { ticker: "DUCK", target: 30, band: 5, lots: [[600, 45, "26m"]] },
      { ticker: "SOCK", target: 35, band: 5, lots: [[1400, 18, "15m"]] },
    ],
    good: 300,
    best: { sells: { "MOON-1": 1 }, buys: { SOCK: 2 } },
  },
  {
    id: "ghost",
    client: "Brenda, a Ghost",
    title: "Age before beauty",
    story: "Brenda has been dead for 200 years and is in no hurry. Her cheese lots are different ages, and one looks cheaper to sell than it is.",
    lesson: "Selling the priciest lot first gives the smallest gain, but not always the smallest bill. A lot held a year or less is taxed at the higher rate.",
    cash: { start: 2000, target: 3, band: 3 },
    holdings: [
      { ticker: "MOON", target: 28, band: 4, lots: [[160, 50, "30m"], [100, 85, "5m"], [120, 70, "13m"]] },
      { ticker: "DUCK", target: 25, band: 4, lots: [[440, 41, "22m"]] },
      { ticker: "SOCK", target: 25, band: 4, lots: [[1000, 17, "18m"]] },
      { ticker: "NAPS", target: 22, band: 4, lots: [[450, 36, "14m"]] },
    ],
    good: 440,
    best: { sells: { "MOON-2": 2 }, buys: { SOCK: 2 } },
  },
  {
    id: "pirate",
    client: "Captain Soggybeard",
    title: "The hot tub fund",
    story: "The Captain wants $10,000 today for a hot tub on a boat. The money leaves first, then the limits are measured on what's left.",
    lesson: "Losses cancel gains. Selling a loser next to a winner can raise the cash and shrink the bill at the same time.",
    request: { amount: 10000, item: "hot tub" },
    cash: { start: 3000, target: 3, band: 3 },
    holdings: [
      { ticker: "MOON", target: 28, band: 5, lots: [[160, 40, "40m"], [200, 75, "9m"]] },
      { ticker: "DUCK", target: 25, band: 5, lots: [[80, 62, "18m"], [440, 35, "30m"]] },
      { ticker: "SOCK", target: 24, band: 5, lots: [[900, 16, "16m"]] },
      { ticker: "NAPS", target: 20, band: 5, lots: [[425, 33, "24m"]] },
    ],
    good: 700,
    best: { sells: { "MOON-1": 2, "DUCK-0": 4 }, buys: { SOCK: 2 } },
  },
  {
    id: "vampire",
    client: "Count Spreadsheet",
    title: "The haunted timeshare",
    story: "The Count wants $12,000 for a coffin upgrade. A chunk of his money is in a fund that won't let anyone out until next year.",
    lesson: "A locked holding still counts. You can't trade it, but it takes up room, and it takes up more when cash leaves. Everything else has to work around it.",
    request: { amount: 12000, item: "coffin upgrade" },
    cash: { start: 4000, target: 3, band: 3 },
    holdings: [
      { ticker: "HAUNT", target: 12, band: 5, locked: true, lots: [[140, 90, "8m"]] },
      { ticker: "MOON", target: 28, band: 4, lots: [[120, 5, "90m"], [160, 70, "14m"]] },
      { ticker: "DUCK", target: 28, band: 4, lots: [[320, 30, "28m"], [240, 44, "6m"]] },
      { ticker: "SOCK", target: 30, band: 4, lots: [[800, 13, "33m"], [700, 19, "10m"]] },
    ],
    good: 460,
    best: { sells: { "MOON-1": 1, "DUCK-1": 1, "SOCK-1": 1 }, buys: {} },
  },
  {
    id: "yeti",
    client: "Yolanda Yeti",
    title: "Laundry day",
    story: "Yolanda's socks are down, so there's a juicy loss to use. But she bought more socks 12 days ago, and the tax code noticed.",
    lesson: "That's a wash sale. Sell at a loss with matching shares bought within 30 days, before or after, and the loss doesn't count now. It's added to the new shares' cost instead.",
    cash: { start: 1000, target: 3, band: 3 },
    holdings: [
      { ticker: "MOON", target: 27, band: 4, lots: [[200, 55, "25m"], [180, 72, "7m"]] },
      { ticker: "DUCK", target: 21, band: 4, lots: [[160, 58, "11m"], [280, 40, "19m"]] },
      { ticker: "SOCK", target: 25, band: 4, lots: [[600, 28, "15m"], [600, 19, "12d"]] },
      { ticker: "NAPS", target: 25, band: 4, lots: [[375, 37, "17m"]] },
    ],
    good: 670,
    best: { sells: { "MOON-0": 1, "MOON-1": 1, "DUCK-0": 2 }, buys: { NAPS: 9 } },
  },
  {
    id: "wizard",
    client: "Doug, Regional Wizard",
    title: "The full raccoon",
    story: "Doug needs $15,000 for a tower roof. He has tight limits, a haunted timeshare, fresh socks and a cheese lot that's a week short of its first birthday.",
    lesson: "Real portfolios have all of it at once. There's rarely a perfect trade, just one you can explain.",
    request: { amount: 15000, item: "tower roof" },
    cash: { start: 5000, target: 3, band: 3 },
    holdings: [
      { ticker: "HAUNT", target: 11, band: 3, locked: true, lots: [[110, 80, "20m"]] },
      { ticker: "MOON", target: 27, band: 3, lots: [[160, 60, "358d"], [160, 45, "50m"]] },
      { ticker: "DUCK", target: 24, band: 3, lots: [[200, 57, "8m"], [240, 38, "21m"]] },
      { ticker: "SOCK", target: 22, band: 3, lots: [[500, 26, "14m"], [500, 18, "20d"]] },
      { ticker: "NAPS", target: 14, band: 3, lots: [[300, 42, "13m"]] },
    ],
    good: 770,
    best: { sells: { "MOON-1": 2, "DUCK-0": 1 }, buys: {} },
  },
];

if (typeof module !== "undefined") module.exports = LEVELS;
