{
  const { SPRITES, CLIENTS, COMPANIES, sprite, raccoon, money, count, billLines, render } = Shared;
  const { age, percent } = Raccoon;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = "dumbfi-rebalance-stars";
  const GAUGE_MAX = 50; // the gauges run from 0% to 50% of the portfolio

  // --- State ---

  let index = 0;
  let moves = Desk.noMoves();
  let warning = null; // { ticker, text } when a tap can't work, shown in that pile
  let sent = null; // null while playing, then "player" or "raccoon"
  const best = loadStars(); // most stars earned, by level id

  function loadStars() {
    try {
      return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {};
    } catch {
      return {}; // storage can be blocked; the game works without it
    }
  }
  function saveStars() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(best));
    } catch {
      // nothing to do
    }
  }

  const game = () => Desk.open(LEVELS[index]);
  const parFor = (g) => Desk.settle(g, g.level.best).bill.tax;

  // --- Drawing ---

  const starRow = (n) =>
    [1, 2, 3].map((i) => `<span class="${i <= n ? "" : "off"}">${sprite(SPRITES.STAR)}</span>`).join("");

  function drawClients() {
    render($("clients"), LEVELS.map((level, i) => `
      <button type="button" id="client-${i}" class="client" aria-pressed="${i === index}"
        aria-label="Client ${i + 1}: ${level.client}, ${best[level.id] ?? 0} of 3 stars">
        ${sprite(CLIENTS[level.id])}
        <span class="pixel">${i + 1}</span>
        <span class="stars">${starRow(best[level.id] ?? 0)}</span>
      </button>`).join(""));
  }

  function gauge(row) {
    const at = (n) => `${Math.min(100, Math.max(0, (n / GAUGE_MAX) * 100))}%`;
    const [low, high] = row.limits;
    return `<div class="gauge" aria-hidden="true">
      <i class="zone" style="left:${at(low)};width:calc(${at(high)} - ${at(low)})"></i>
      <i class="was" style="left:${at(row.weightBefore)}"></i>
      <i class="now ${row.ok ? "ok" : ""}" style="left:${at(row.weight)}"></i>
    </div>`;
  }

  function heading(name, row) {
    const moved = Math.abs(row.weight - row.weightBefore) > 0.05;
    return `<div class="name"><h3>${name}</h3>
      <span class="${row.ok ? "buy" : "sell"}">${moved ? `<span class="from">${percent(row.weightBefore)} to </span>` : ""}${percent(row.weight)}</span></div>
      ${gauge(row)}
      <p class="hint limits">${nextStep(row)}</p>`;
  }

  // What to do about a pile, so nobody has to read the rules first.
  function nextStep({ holding, weight, limits: [low, high], ok }) {
    if (ok) return `In range: ${low}% to ${high}%`;
    if (weight > high) return holding ? `Too high. Sell to ${high}% or less.` : "Too much cash. Buy something.";
    return holding ? `Too low. Buy to ${low}% or more.` : "Too little cash. Sell something.";
  }

  function lotCard(holding, lot) {
    const quarters = moves.sells[lot.id] ?? 0;
    const gain = TaxLots.unrealizedGain(lot, holding.price);
    const longTerm = TaxLots.isLongTerm(lot, Desk.TODAY);
    const rate = longTerm ? "15%" : "35%";
    const kind = gain < 0 ? "loss" : longTerm ? "low" : "high";
    const selling = quarters ? `Selling ${count((lot.shares * quarters) / Desk.QUARTERS)}` : `Keep ${lot.shares}`;
    const result = `${gain < 0 ? "Down" : "Up"} ${money(Math.abs(gain))}`;
    return `<button type="button" id="lot-${lot.id}" class="lot ${kind} ${quarters ? "picked" : ""}" ${holding.locked ? "disabled" : ""}
      aria-label="${lot.shares} shares held ${age(lot.age)}, bought at ${money(lot.costBasis)}. ${result}${gain < 0 ? "" : `, taxed at ${rate}`}. ${selling}.">
      <b class="pixel">${gain < 0 ? "Loss" : rate}</b>
      <span>${result}</span>
      <small>${age(lot.age)} old</small>
      <small>Paid ${money(lot.costBasis)}</small>
      <span class="pips">${[1, 2, 3, 4].map((i) => `<i class="${i <= quarters ? "on" : ""}"></i>`).join("")}</span>
      <small>${selling}</small>
    </button>`;
  }

  function pile(row) {
    const { holding } = row;
    const { ticker } = holding;
    const { name } = COMPANIES[ticker];
    const steps = moves.buys[ticker] ?? 0;
    const buy = holding.locked
      ? `<p class="lock">Locked until next year. No buying, no selling.</p>`
      : `<div class="stepper" role="group" aria-label="Buy ${name}">
          <button type="button" id="less-${ticker}" class="choice" aria-label="Buy $1,000 less" ${steps ? "" : "disabled"}>-</button>
          <span>Buy ${money(steps * Desk.BUY_STEP)}</span>
          <button type="button" id="more-${ticker}" class="choice" aria-label="Buy $1,000 more">+</button>
        </div>`;
    return `<article class="panel pile-row">
      ${sprite(SPRITES[ticker])}
      <div>${heading(name, row)}
        <div class="price"><p>${money(holding.price)} a share today</p>
          ${warning?.ticker === ticker ? `<p class="message">${warning.text}</p>` : ""}</div>
        <div class="hand">${holding.lots.map((lot) => lotCard(holding, lot)).join("")}${buy}</div>
      </div>
    </article>`;
  }

  function cashPile(result, request, item) {
    const { cash } = result;
    const need = request ? `<p>The ${item} takes ${money(request)}.</p>` : "";
    return `<article class="panel pile-row">
      ${sprite(SPRITES.CASH)}
      <div>${heading("Cash under the mattress", cash)}${need}<p>${cash.after < 0 ? `You're ${money(-cash.after)} short.` : `${money(cash.after)} left`}</p></div>
    </article>`;
  }

  function quip(result, par) {
    const { bill } = result;
    if (sent === "raccoon") return "Watch and learn. I do this with trash cans.";
    if (sent) {
      return { 3: "That's all I get?", 2: "Not bad. I've had bigger meals.", 1: "Delicious. Please never change." }[Desk.stars(LEVELS[index], result, par)];
    }
    if (!bill.sold) return "Tap a card. I'm hungry.";
    if (bill.tax === 0) return "Zero? I'm starving.";
    if (Desk.matchesPar(bill, par)) return "Is that it?";
    return bill.tax > LEVELS[index].good ? "A feast! Keep going." : "A light lunch.";
  }

  function drawReceipt(g, result) {
    const par = parFor(g);
    const { bill } = result;
    const all = [...result.rows, result.cash];
    const fine = all.filter((r) => r.ok).length;
    const earned = Desk.stars(g.level, result, par);
    render($("raccoon"), raccoon(bill.sold && Desk.matchesPar(bill, par) ? "sad" : bill.tax > g.level.good ? "happy" : "calm"));
    $("quip").textContent = quip(result, par);
    render($("lines"), billLines(bill));
    $("total").textContent = money(bill.tax);
    $("playing").hidden = Boolean(sent);
    $("result").hidden = !sent;
    $("rules").textContent = result.ok ? "Every pile is inside its limits." : `${fine} of ${all.length} piles inside their limits.`;
    $("send").disabled = !result.ok;
    $("peek").textContent = `Tax ${money(bill.tax)}. ${result.ok && !sent ? "Ready to send." : `${fine} of ${all.length} piles OK.`}`;
    if (!sent) return;
    render($("stars"), sent === "player" ? starRow(earned) : "");
    $("verdict").textContent = sent === "raccoon"
      ? `The lowest possible bill here is ${money(par)}.`
      : earned === 3 ? `${money(bill.tax)} is the lowest bill possible.`
        : `You fixed it, but the bill could have been ${money(par)}.`;
    $("lesson").textContent = g.level.lesson;
    $("next").textContent = index + 1 < LEVELS.length ? "Next client" : "Back to Gary";
    $("answer").hidden = sent === "raccoon" || earned === 3;
  }

  function noteTitle({ action, code, ticker }) {
    const { name } = COMPANIES[ticker];
    if (action !== "No trade") return `${action} of ${name}`;
    return code === "STILL_OUT" ? `Fix ${name}` : `Leave ${name} alone`;
  }

  function drawNotes(g, result) {
    render($("notes"), Raccoon.notes(g, result).map((n) => `<li>
      ${sprite(SPRITES[n.ticker])}
      <div><h3>${noteTitle(n)}</h3>
      <p>${n.why}</p>${n.lots.map((text) => `<p class="hint">${text}</p>`).join("")}</div></li>`).join(""));
  }

  function draw() {
    const g = game();
    const { level } = g;
    const result = Desk.settle(g, moves);
    drawClients();
    render($("portrait"), sprite(CLIENTS[level.id]));
    $("client-title").textContent = `${level.client}: ${level.title}`;
    $("story").textContent = level.story;
    // The piles that need fixing come first and locked ones last. This goes by
    // where they started, so no pile moves while you play.
    const piles = [
      { row: result.cash, html: cashPile(result, g.request, level.request?.item) },
      ...result.rows.map((row) => ({ row, html: pile(row) })),
    ];
    const place = ({ row: { holding, weightBefore, limits: [low, high] } }) =>
      holding?.locked ? 2 : weightBefore >= low && weightBefore <= high ? 1 : 0;
    render($("piles"), piles.sort((a, b) => place(a) - place(b)).map((p) => p.html).join(""));
    drawReceipt(g, result);
    drawNotes(g, result);
  }

  // --- Moves ---

  function warn(ticker, text) {
    warning = { ticker, text };
    draw();
    $("message").textContent = text; // read out by screen readers
  }
  function clearWarning() {
    warning = null;
    $("message").textContent = "";
  }

  function open(next) {
    index = next;
    moves = Desk.noMoves();
    sent = null;
    clearWarning();
    draw();
  }

  // Editing the raccoon's answer starts from an empty table, so it can't be sent
  // in as the player's own.
  function dropAnswer() {
    if (sent === "raccoon") moves = Desk.noMoves();
    sent = null;
  }

  function sell(lotId, ticker) {
    dropAnswer();
    if (Desk.blocked(game(), moves, ticker, "sell")) {
      warn(ticker, `Take your ${COMPANIES[ticker].name} buy back to $0 before selling.`);
      return;
    }
    const quarters = ((moves.sells[lotId] ?? 0) + 1) % (Desk.QUARTERS + 1);
    moves = { ...moves, sells: { ...moves.sells, [lotId]: quarters } };
    clearWarning();
    draw();
  }

  function buy(ticker, step) {
    dropAnswer();
    if (Desk.blocked(game(), moves, ticker, "buy")) {
      warn(ticker, `You're already selling ${COMPANIES[ticker].name}. Put those cards back before buying.`);
      return;
    }
    const steps = Math.max(0, (moves.buys[ticker] ?? 0) + step);
    moves = { ...moves, buys: { ...moves.buys, [ticker]: steps } };
    clearWarning();
    draw();
  }

  function showResult(who) {
    sent = who;
    draw();
    $("result").focus({ preventScroll: true });
    $("receipt").scrollIntoView({ block: "nearest" });
  }

  function send() {
    const g = game();
    const earned = Desk.stars(g.level, Desk.settle(g, moves), parFor(g));
    if (!earned) return;
    best[g.level.id] = Math.max(best[g.level.id] ?? 0, earned);
    saveStars();
    showResult("player");
  }

  $("clients").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) open(Number(button.id.replace("client-", "")));
  });
  $("piles").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const [kind, ticker, lot] = button.id.split("-");
    if (kind === "lot") sell(`${ticker}-${lot}`, ticker);
    else buy(ticker, kind === "more" ? 1 : -1);
  });
  $("send").addEventListener("click", send);
  $("clear").addEventListener("click", () => open(index));
  $("retry").addEventListener("click", () => open(index));
  $("next").addEventListener("click", () => {
    open((index + 1) % LEVELS.length);
    $("client-title").focus({ preventScroll: true });
    $("clients").scrollIntoView({ block: "start" });
  });
  $("answer").addEventListener("click", () => {
    moves = LEVELS[index].best;
    showResult("raccoon");
  });

  draw();
}
