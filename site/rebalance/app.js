{
  const T = TaxLots;
  const $ = (id) => document.getElementById(id);
  const CASH = "CASH";

  // --- Pixel art: one character per pixel, "." is see-through ---

  const PALETTE = {
    k: "#1b1b22", w: "#ffffff", g: "#8f97a3", d: "#4a505b", y: "#f7d51d", o: "#e08a1e",
    b: "#4db5f5", p: "#c69af0", r: "#e76e55", n: "#92cc41", l: "#d7dbe0",
  };

  const SPRITES = {
    MOON: ["...yyyy...", "..yyyyyy..", ".yyoyyyyy.", ".yyyyyoyy.", "yyyyyyyyyy", "yoyyyyyyoy", ".yyyyoyyy.", ".yyyyyyyy.", "..yyoyyy..", "...yyyy..."],
    DUCK: ["...rrr....", "..rrrrr...", "..rkrrr...", "ooorrrr...", "..rrrr...r", ".rrrrrrrrr", "rrrrrrrrrr", "rrrwwrrrrr", ".rrrrrrrr.", "..rrrrrr.."],
    SOCK: ["..wwwwww..", "..bbbbbb..", "..wwwwww..", "..bbbbbb..", "..bbbbbb..", "..bbbbbbb.", ".bbbbbbbbb", "wwbbbbbbbw", "wwbbbbbbww", ".wwbbbbww."],
    NAPS: ["......www.", "....w..w..", ".....www..", "..........", "pppppppppp", "pwwwpppppp", "pwwwpppppp", "pppppppppp", "kk......kk", "kk......kk"],
    CASH: ["..........", "...nnnn...", "..nnwwnn..", "...nnnn...", "llllllllll", "lblblblblb", "llllllllll", "llllllllll", "dddddddddd", "dd......dd"],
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

  // --- The pretend world ---

  const COMPANIES = {
    MOON: { name: "Moon Cheese Co.", color: "#f7d51d", price: 120 },
    DUCK: { name: "Rubber Duck Holdings", color: "#e76e55", price: 45 },
    SOCK: { name: "Lost Sock Recovery", color: "#4db5f5", price: 20 },
    NAPS: { name: "Nap Pods Unlimited", color: "#c69af0", price: 60 },
    CASH: { name: "Under the mattress", color: "#92cc41", price: 1 },
  };

  const NEWS = [
    { id: "calm", label: "Calm Tuesday", text: "Nothing happened. Analysts baffled.", moves: {} },
    { id: "cheese", label: "Cheese boom", text: "Moon confirmed as cheddar. Moon Cheese Co. up 60%.", moves: { MOON: 1.6 } },
    { id: "bath", label: "Bath ban", text: "Nation switches to showers. Rubber Duck Holdings down 60%.", moves: { DUCK: 0.4 } },
    { id: "socks", label: "Sock miracle", text: "Every missing sock found behind one dryer. Lost Sock Recovery doubles.", moves: { SOCK: 2 } },
    { id: "oops", label: "Everything oops", text: "Market trips over own shoelaces. All stocks down 45%.", moves: { MOON: 0.55, DUCK: 0.55, SOCK: 0.55, NAPS: 0.55 } },
  ];

  const SELECTORS = [
    { id: "fifo", select: T.fifo, label: "Oldest first", note: "Also called FIFO" },
    { id: "lifo", select: T.lifo, label: "Newest first", note: "Also called LIFO" },
    { id: "highest", select: T.highestCostFirst, label: "Priciest first", note: "Highest cost goes first" },
  ];

  const START = new Date(Date.UTC(2025, 5, 2));
  const START_TARGETS = { MOON: 25, DUCK: 30, SOCK: 25, NAPS: 20, CASH: 0 };
  const DARE = 300;

  function addMonths(date, months) {
    const d = new Date(date);
    d.setUTCMonth(d.getUTCMonth() + months);
    return d;
  }
  const lot = (shares, costBasis, monthsAgo) =>
    ({ shares, costBasis, purchaseDate: addMonths(START, -monthsAgo) });

  // State is never changed in place, so undo can keep old copies.
  const freshState = () => ({
    lots: {
      MOON: [lot(40, 30, 30), lot(30, 105, 14), lot(30, 70, 5)],
      DUCK: [lot(60, 50, 20), lot(60, 38, 8)],
      SOCK: [lot(100, 26, 16), lot(80, 16, 10)],
      NAPS: [lot(30, 40, 26), lot(20, 58, 3)],
      CASH: [],
    },
    targets: START_TARGETS,
    selector: "fifo",
    news: "calm",
    asOf: START,
    tab: 0,
    settled: null, // the last bill, shown until something changes
    rebalances: 0,
    won: false,
  });

  let state = freshState();
  let history = [];

  // --- Derived values ---

  function prices(s) {
    const { moves } = NEWS.find((n) => n.id === s.news);
    return Object.fromEntries(
      Object.entries(COMPANIES).map(([t, c]) => [t, c.price * (moves[t] ?? 1)]));
  }
  const holdings = (s) =>
    Object.keys(COMPANIES).map((ticker) => ({ ticker, targetWeight: s.targets[ticker] / 100, lots: s.lots[ticker] }));
  const config = (s, selector = s.selector) => ({
    taxRates: T.DEFAULT_TAX_RATES,
    lotSelector: SELECTORS.find((x) => x.id === selector).select,
    asOf: s.asOf,
    minTradeSize: 1,
  });
  const tradesFor = (s, selector) => T.rebalance(holdings(s), prices(s), config(s, selector));

  // --- Formatting ---

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const money = (n) => `${Math.round(n) < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  const count = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  const showDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  function age(from, to) {
    let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
    if (to.getUTCDate() < from.getUTCDate()) months -= 1;
    return months < 1 ? "just bought" : `held ${plural(months, "month")}`;
  }

  // --- Drawing ---

  // Built once, then updated, so a slider keeps focus while it is dragged.
  $("holdings").innerHTML = Object.entries(COMPANIES).map(([t, c]) => `
    <div class="holding" style="--c:${c.color}">
      ${sprite(SPRITES[t])}
      <div class="name"><span>${c.name}</span><small id="now-${t}"></small></div>
      <div class="dial">
        <div class="track">
          <div class="own"><i id="own-${t}"></i></div>
          ${t === CASH ? "" : `<input type="range" id="target-${t}" min="0" max="100" step="5" aria-label="Target for ${c.name}">`}
        </div>
        <span class="move" id="move-${t}"></span>
      </div>
    </div>`).join("");
  $("selectors").innerHTML = SELECTORS.map((s) => `
    <button type="button" class="choice" id="pick-${s.id}">
      <span>${s.label}<small>${s.note}</small></span>
      <span class="bill" id="bar-${s.id}"><i></i></span><b id="bill-${s.id}"></b>
    </button>`).join("");
  $("news").innerHTML = NEWS.map((n) => `<button type="button" class="choice" id="news-${n.id}">${n.label}</button>`).join("");

  function drawHoldings(trades) {
    const p = prices(state);
    const weights = T.currentWeights(holdings(state), p);
    for (const t of Object.keys(COMPANIES)) {
      const now = (weights[t] ?? 0) * 100;
      const amount = trades.find((x) => x.ticker === t)?.amount ?? 0;
      $(`now-${t}`).textContent = `have ${Math.round(now)}%, want ${state.targets[t]}%`;
      $(`own-${t}`).style.width = `${now}%`;
      const move = $(`move-${t}`);
      const [less, more] = t === CASH ? ["Take out", "Stash"] : ["Sell", "Buy"];
      move.textContent = amount === 0 ? "Leave alone" : `${amount < 0 ? less : more} ${money(Math.abs(amount))}`;
      move.className = `move ${amount < 0 ? "sell" : amount > 0 ? "buy" : ""}`;
      const slider = $(`target-${t}`);
      if (slider) {
        slider.value = state.targets[t];
        slider.setAttribute("aria-valuetext", `${state.targets[t]}%`);
      }
    }
    const off = Object.values(T.drift(holdings(state), p)).reduce((sum, d) => sum + Math.abs(d), 0) / 2;
    $("wonk").textContent = trades.length
      ? `Wonkiness: ${Math.round(off * 100)}% of your money is in the wrong pile.`
      : "Wonkiness: none. Everything is where you want it.";
  }

  function billLines(trades) {
    return trades.filter((t) => t.amount < 0 && t.ticker !== CASH)
      .map((t) => ({ name: COMPANIES[t.ticker].name, tax: t.taxCost }));
  }

  function quip(tax, lines, settled) {
    if (settled) return tax > 0 ? "Pleasure doing business. Mostly mine." : "You got away this time.";
    if (!lines.length) return "No sales, no snacks. I'll wait.";
    if (Math.round(tax) < 0) return "Losses? A coupon?! This is a dark day.";
    if (tax < 100) return "That's it? I have kits to feed.";
    if (tax < 500) return "Ooh. Shiny. Don't mind if I do.";
    return "JACKPOT! I'm getting a bigger bin!";
  }

  function drawBill(trades) {
    const settled = state.settled;
    const lines = settled ? settled.lines : billLines(trades);
    const tax = settled ? settled.tax : T.totalTaxCost(trades);
    const rounded = Math.round(tax);
    $("raccoon").innerHTML = raccoon(rounded < 0 ? "sad" : rounded >= 100 ? "happy" : "calm");
    $("quip").textContent = quip(tax, lines, settled);
    $("lines").innerHTML = lines.length
      ? lines.map((l) => `<div><dt>${l.name}</dt><dd>${money(l.tax)}</dd></div>`).join("")
      : "<div><dt>Nothing sold</dt><dd>$0</dd></div>";
    $("total-label").textContent = rounded < 0 ? "Tax coupon" : settled ? "You paid" : "You'd owe";
    $("total").textContent = money(Math.abs(tax));
    $("stamp").hidden = !settled;
    $("go").disabled = trades.length === 0;
    $("go").textContent = trades.length ? "Rebalance!" : "All balanced";
    $("tab").textContent = money(state.tab);
  }

  function drawSelectors() {
    const bills = SELECTORS.map((s) => T.totalTaxCost(tradesFor(state, s.id)));
    const biggest = Math.max(1, ...bills.map(Math.abs));
    SELECTORS.forEach((s, i) => {
      $(`pick-${s.id}`).setAttribute("aria-pressed", state.selector === s.id);
      $(`bill-${s.id}`).textContent = money(bills[i]);
      $(`bar-${s.id}`).className = `bill ${bills[i] < 0 ? "coupon" : ""}`;
      $(`bar-${s.id}`).firstElementChild.style.width = `${(Math.abs(bills[i]) / biggest) * 100}%`;
    });
  }

  function drawLots(trades) {
    const p = prices(state);
    const c = config(state);
    $("lots").innerHTML = holdings(state).filter((h) => h.ticker !== CASH).map((h) => {
      const trade = trades.find((t) => t.ticker === h.ticker);
      const plan = trade?.amount < 0 ? T.planSale(h, p[h.ticker], -trade.shares, c) : [];
      const items = h.lots.map((l) => {
        const sold = plan.find((x) => x.lot === l)?.shares ?? 0;
        const gain = T.unrealizedGain(l, p[h.ticker]);
        const rate = T.isLongTerm(l, state.asOf) ? "15% rate" : "35% rate";
        const result = Math.round(gain) === 0 ? "no gain" : `${gain > 0 ? "up" : "down"} ${money(Math.abs(gain))}`;
        return `<li>${count(l.shares)} shares bought at ${money(l.costBasis)}, now ${money(p[h.ticker])}
          <div class="pile"><i style="width:${(sold / l.shares) * 100}%"${sold ? "" : " hidden"}></i></div>
          <small>${age(l.purchaseDate, state.asOf)}, ${rate}, ${result}${sold ? `, selling ${count(sold)}` : ""}</small></li>`;
      }).join("");
      return `<div style="--c:${COMPANIES[h.ticker].color}"><h3>${COMPANIES[h.ticker].name}</h3><ul>${items || "<li>None left.</li>"}</ul></div>`;
    }).join("");
  }

  function draw() {
    const trades = tradesFor(state);
    drawHoldings(trades);
    drawBill(trades);
    drawSelectors();
    drawLots(trades);
    for (const n of NEWS) $(`news-${n.id}`).setAttribute("aria-pressed", state.news === n.id);
    $("headline").textContent = NEWS.find((n) => n.id === state.news).text;
    $("date").textContent = showDate(state.asOf);
    $("undo").disabled = history.length === 0;
    $("challenge").classList.toggle("won", state.won);
    $("dare").textContent = state.won
      ? "You did it! The raccoon is telling everyone you cheated. (You didn't. You waited.)"
      : `From a fresh start, with the starting targets and a calm market, make your first rebalance cost less than ${money(DARE)}. Hint: naps are a strategy.`;
  }

  // --- Moves ---

  function change(patch) {
    history.push(state);
    state = { ...state, settled: null, ...patch };
    $("message").textContent = "";
    draw();
  }

  function setTarget(ticker, wanted) {
    const others = Object.entries(state.targets)
      .filter(([t]) => t !== ticker && t !== CASH).reduce((sum, [, v]) => sum + v, 0);
    const value = Math.min(wanted, 100 - others);
    if (value !== state.targets[ticker]) {
      change({ targets: { ...state.targets, [ticker]: value, [CASH]: 100 - others - value } });
    } else {
      draw();
    }
    if (wanted > value) $("message").textContent = "That's all 100%. Lower another target to free some up.";
  }

  function rebalance() {
    const trades = tradesFor(state);
    if (!trades.length) return;
    const tax = T.totalTaxCost(trades);
    const after = T.applyTrades(holdings(state), prices(state), trades, config(state));
    const sameTargets = Object.keys(START_TARGETS).every((t) => state.targets[t] === START_TARGETS[t]);
    const dared = state.rebalances === 0 && state.news === "calm" && sameTargets && tax < DARE;
    change({
      lots: Object.fromEntries(after.map((h) => [h.ticker, h.lots])),
      tab: state.tab + tax,
      settled: { tax, lines: billLines(trades) },
      rebalances: state.rebalances + 1,
      won: state.won || dared,
    });
  }

  for (const t of Object.keys(COMPANIES)) {
    $(`target-${t}`)?.addEventListener("input", (e) => setTarget(t, Number(e.target.value)));
  }
  for (const s of SELECTORS) $(`pick-${s.id}`).addEventListener("click", () => change({ selector: s.id }));
  for (const n of NEWS) $(`news-${n.id}`).addEventListener("click", () => change({ news: n.id }));
  $("go").addEventListener("click", rebalance);
  $("wait").addEventListener("click", () => change({ asOf: addMonths(state.asOf, 1) }));
  $("undo").addEventListener("click", () => {
    state = history.pop() ?? state;
    $("message").textContent = "";
    draw();
  });
  $("reset").addEventListener("click", () => change(freshState()));

  draw();
}
