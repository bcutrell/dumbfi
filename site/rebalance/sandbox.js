{
  const T = TaxLots;
  const { SPRITES, sprite, raccoon, plural, money, count, billLines, render } = Shared;
  const $ = (id) => document.getElementById(id);
  const CASH = "CASH";

  // --- The pretend world ---

  const PRICES = { MOON: 120, DUCK: 45, SOCK: 20, NAPS: 60, CASH: 1 };
  const COMPANIES = Object.fromEntries(Object.keys(PRICES).map((t) => [t, Shared.COMPANIES[t]]));

  const NEWS = [
    { id: "calm", label: "Calm Tuesday", text: "Nothing happened. Analysts baffled.", moves: {} },
    { id: "cheese", label: "Cheese boom", text: "Moon confirmed as cheddar. Moon Cheese Co. up 60%.", moves: { MOON: 1.6 } },
    { id: "bath", label: "Bath ban", text: "Everyone switches to showers. Rubber Duck Holdings down 60%.", moves: { DUCK: 0.4 } },
    { id: "socks", label: "Sock miracle", text: "Every missing sock found behind one dryer. Lost Sock Recovery doubles.", moves: { SOCK: 2 } },
    { id: "oops", label: "Everything oops", text: "Nobody knows why. All stocks down 45%.", moves: { MOON: 0.55, DUCK: 0.55, SOCK: 0.55, NAPS: 0.55 } },
  ];

  const SELECTORS = [
    { id: "fifo", select: T.fifo, label: "Oldest first", note: "Also called FIFO" },
    { id: "lifo", select: T.lifo, label: "Newest first", note: "Also called LIFO" },
    { id: "highest", select: T.highestCostFirst, label: "Priciest first", note: "Highest cost goes first" },
  ];

  const START_TARGETS = { MOON: 25, DUCK: 30, SOCK: 25, NAPS: 20, CASH: 0 };
  const DARE = 300;

  function addMonths(date, months) {
    const d = new Date(date);
    d.setUTCMonth(d.getUTCMonth() + months);
    return d;
  }
  const lot = (shares, costBasis, monthsAgo) =>
    ({ shares, costBasis, purchaseDate: addMonths(Desk.TODAY, -monthsAgo) });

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
    asOf: Desk.TODAY,
    tab: 0,
    settled: null, // the last bill, shown until something changes
    rebalances: 0,
    won: false,
  });

  let state = freshState();
  let history = [];

  // --- Derived values ---

  function prices() {
    const { moves } = NEWS.find((n) => n.id === state.news);
    return Object.fromEntries(
      Object.entries(PRICES).map(([t, price]) => [t, price * (moves[t] ?? 1)]));
  }
  const holdings = () =>
    Object.keys(COMPANIES).map((ticker) => ({ ticker, targetWeight: state.targets[ticker] / 100, lots: state.lots[ticker] }));
  const config = (selector = state.selector) => ({
    lotSelector: SELECTORS.find((x) => x.id === selector).select,
    asOf: state.asOf,
    minTradeSize: 1,
  });
  const currentTrades = () => T.rebalance(holdings(), prices(), config());

  // Which shares of a holding the trades would sell: [{ lot, shares }].
  function planFor(holding, trades, selector) {
    const trade = trades.find((t) => t.ticker === holding.ticker);
    return trade?.amount < 0 ? T.planSale(holding, -trade.shares, config(selector)) : [];
  }

  // --- Formatting ---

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
    const p = prices();
    const weights = T.currentWeights(holdings(), p);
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
    const off = T.sum(Object.values(T.drift(holdings(), p)).map(Math.abs)) / 2;
    $("wonk").textContent = trades.length
      ? `Wonkiness: ${Math.round(off * 100)}% of your money is in the wrong place.`
      : "Wonkiness: none. Everything is where you want it.";
  }

  // Losses cancel gains across the whole rebalance before any tax is due.
  function billFor(trades, selector) {
    const p = prices();
    const pieces = holdings().filter((h) => h.ticker !== CASH).flatMap((h) =>
      planFor(h, trades, selector).map(({ lot, shares }) => ({
        gain: T.unrealizedGain({ ...lot, shares }, p[h.ticker]),
        longTerm: T.isLongTerm(lot, state.asOf),
      })));
    return { ...Desk.taxBill(pieces), sold: pieces.length > 0 };
  }

  function quip(bill, settled) {
    const { tax } = bill;
    if (settled) return tax > 0 ? "Pleasure doing business." : "You got away with it.";
    if (!bill.sold) return "Nothing sold yet. I'll wait.";
    if (bill.lossLeft > 0) return "No tax? This is a dark day.";
    if (tax < 100) return "That's it? I have kits to feed.";
    if (tax < 500) return "Don't mind if I do.";
    return "Jackpot! I need a bigger bin!";
  }

  function drawBill(trades) {
    const settled = state.settled;
    const bill = settled ?? billFor(trades);
    render($("raccoon"), raccoon(bill.lossLeft > 0 ? "sad" : bill.tax >= 100 ? "happy" : "calm"));
    $("quip").textContent = quip(bill, settled);
    render($("lines"), billLines(bill));
    $("total-label").textContent = settled ? "You paid" : "You'd owe";
    $("total").textContent = money(bill.tax);
    $("stamp").hidden = !settled;
    $("go").disabled = trades.length === 0;
    $("go").textContent = trades.length ? "Rebalance!" : "All balanced";
    $("tab").textContent = money(state.tab);
  }

  function drawSelectors(trades) {
    const bills = SELECTORS.map((s) => billFor(trades, s.id).tax);
    const biggest = Math.max(1, ...bills);
    SELECTORS.forEach((s, i) => {
      $(`pick-${s.id}`).setAttribute("aria-pressed", state.selector === s.id);
      $(`bill-${s.id}`).textContent = money(bills[i]);
      $(`bar-${s.id}`).firstElementChild.style.width = `${(bills[i] / biggest) * 100}%`;
    });
  }

  function drawLots(trades) {
    const p = prices();
    render($("lots"), holdings().filter((h) => h.ticker !== CASH).map((h) => {
      const plan = planFor(h, trades);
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
    }).join(""));
  }

  function draw() {
    const trades = currentTrades();
    drawHoldings(trades);
    drawBill(trades);
    drawSelectors(trades);
    drawLots(trades);
    for (const n of NEWS) $(`news-${n.id}`).setAttribute("aria-pressed", state.news === n.id);
    $("headline").textContent = NEWS.find((n) => n.id === state.news).text;
    $("date").textContent = showDate(state.asOf);
    $("undo").disabled = history.length === 0;
    $("challenge").classList.toggle("won", state.won);
    $("dare").textContent = state.won
      ? "You did it! The raccoon says you cheated."
      : `Start over, keep the starting targets and Calm Tuesday, and get your first rebalance under ${money(DARE)} in tax. Hint: take a nap.`;
  }

  // --- Moves ---

  function change(patch) {
    history.push(state);
    state = { ...state, settled: null, ...patch };
    $("message").textContent = "";
    draw();
  }

  function setTarget(ticker, wanted) {
    const others = T.sum(Object.keys(state.targets).filter((t) => t !== ticker && t !== CASH).map((t) => state.targets[t]));
    const value = Math.min(wanted, 100 - others);
    if (value !== state.targets[ticker]) {
      change({ targets: { ...state.targets, [ticker]: value, [CASH]: 100 - others - value } });
    } else {
      $(`target-${ticker}`).value = value; // put the slider back
    }
    if (wanted > value) $("message").textContent = "That's all 100%. Lower another target to free some up.";
  }

  function rebalance() {
    const trades = currentTrades();
    if (!trades.length) return;
    const bill = billFor(trades);
    const after = T.applyTrades(holdings(), prices(), trades, config());
    const sameTargets = Object.keys(START_TARGETS).every((t) => state.targets[t] === START_TARGETS[t]);
    const dared = state.rebalances === 0 && state.news === "calm" && sameTargets && bill.tax < DARE;
    change({
      lots: Object.fromEntries(after.map((h) => [h.ticker, h.lots])),
      tab: state.tab + bill.tax,
      settled: bill,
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
