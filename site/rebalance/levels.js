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
    story: "Moon cheese had a big year and now it's too much of Gary's portfolio. Get every pile back within its limits.",
    lesson: "You only have to get inside the limit, not hit the target exactly. Selling less means less tax, but the pile may drift out again sooner.",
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
    story: "Brenda has been dead for 200 years, so she's in no hurry. She bought her cheese at three different times, and one lot looks cheaper to sell than it is.",
    lesson: "The priciest lot has the smallest gain per share, but not always the smallest tax bill. Lots held a year or less are taxed at the higher rate.",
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
    story: "The Captain wants $10,000 for a hot tub on his boat. That comes out first, and the limits apply to what's left.",
    lesson: "Losses cancel gains. Selling a loser along with a winner raises cash and lowers the bill.",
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
    story: "The Count wants $12,000 for a coffin upgrade. Some of his money is locked in a fund until next year.",
    lesson: "You can't trade a locked holding, but it still counts toward the total. When cash leaves, it becomes a bigger share of what's left.",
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
    story: "Yolanda's socks are down, so she has a loss to use. But she bought more socks 12 days ago.",
    lesson: "If you sell at a loss and buy the same shares within 30 days, before or after, that's a wash sale. The loss doesn't count now. It gets added to the cost of the new shares.",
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
    story: "Doug needs $15,000 for a tower roof. He has tight limits, a locked timeshare, socks he just bought, and a cheese lot that's about a week short of the lower tax rate.",
    lesson: "Real portfolios often have all of these problems at once. Check the limits, the locked money, how long you've held each lot, and recent purchases before you sell.",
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
