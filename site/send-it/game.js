{
  const { SPRITES, CLIENTS, sprite, raccoon, money, render } = Shared;
  const { BAND, MAX_ERROR, POINT, SIZES, ROUNDS } = Tickets;
  const $ = (id) => document.getElementById(id);
  const GAUGE_MAX = 50; // the gauges run from 0% to 50% of the account

  // --- State ---

  let round, index, results, size;
  let step; // "choose", then maybe "size", then "done"

  function newRound() {
    round = Tickets.newRound();
    results = []; // true for each good call
    open(0);
  }
  function open(next) {
    index = next;
    size = 1;
    step = "choose";
  }

  // --- Drawing ---

  const clamp = (n) => Math.min(100, Math.max(0, (n / GAUGE_MAX) * 100));
  const whole = (n) => `${Math.round(n)}%`;
  const decimal = (n) => `${n.toFixed(1)}%`;
  const change = (from, to) => (from === to ? from : `${from} to ${to}`);

  function order(row) {
    const name = Tickets.nameOf(row.stock);
    if (row.move > 0) return `<li><span>Buy ${money(row.move * POINT)} of ${name}</span></li>`;
    const result = `${money(Math.abs(row.gain))} ${row.gain < 0 ? "loss" : "profit"}`;
    return `<li><span>Sell ${money(-row.move * POINT)} of ${name}</span>
      <small>${result}, held ${row.longTerm ? "over" : "under"} a year</small></li>`;
  }

  function holding(row, graded) {
    const tone = graded ? (row.ok ? "good-text" : "bad-text") : "";
    return `<div class="holding">
      <span>${Tickets.nameOf(row.stock)}</span>
      <div class="gauge" role="img" aria-label="Allowed: ${row.target - BAND}% to ${row.target + BAND}%">
        <i class="zone" style="left:${clamp(row.target - BAND)}%;width:${clamp(2 * BAND)}%"></i>
        <i class="was" style="left:${clamp(row.before)}%"></i>
        <i class="now" style="left:${clamp(row.after)}%"></i>
      </div>
      <span class="${tone}">${change(whole(row.before), whole(row.after))}</span>
    </div>`;
  }

  function numbers(view, start, graded) {
    const fine = (v) => v.rows.filter((r) => r.ok).length;
    const tone = (ok) => (graded ? (ok ? "good-text" : "bad-text") : "");
    return [
      ["Tracking error", change(decimal(start.error), decimal(view.error)), `Max ${MAX_ERROR}%`, view.limits.error],
      ["Tax", money(view.tax), `Max ${money(view.budget)}`, view.limits.tax],
      ["In range", change(fine(start), fine(view)), `Out of ${view.rows.length}`, view.limits.range],
    ].map(([label, value, limit, ok]) => `<div><dt>${label}</dt><dd class="${tone(ok)}">${value}<small>${limit}</small></dd></div>`).join("");
  }

  function drawTicket() {
    const t = round[index];
    const view = step === "choose" || size === 1 ? t.view : Tickets.preview(t, size);
    const graded = step === "size" || (step === "done" && t.right === "adjust");
    render($("portrait"), sprite(CLIENTS[t.sprite]));
    $("client").textContent = t.client;
    $("account").textContent = `${t.retirement ? "Retirement" : "Taxed"}, $100,000`;
    render($("orders"), [...view.rows].filter((r) => r.move).sort((a, b) => a.move - b.move).map(order).join("") || "<li>No trade</li>");
    render($("holdings"), view.rows.map((r) => holding(r, graded)).join(""));
    render($("numbers"), numbers(view, Tickets.preview(t, 0), graded));
    $("choices").hidden = step !== "choose";
    $("sizer").hidden = step !== "size";
    $("result").hidden = step !== "done";
    $("send").disabled = !view.ok;
    if (step !== "done") return;
    const good = results[index];
    render($("raccoon"), raccoon(good ? "sad" : "happy"));
    $("verdict").className = good ? "good-text" : "bad-text";
    $("verdict").textContent = good ? (t.right === "adjust" ? "Fixed it" : "Good call") : `The answer was ${t.right}`;
    $("why").textContent = t.why;
    $("next").textContent = index + 1 < ROUNDS ? "Next" : "Finish";
  }

  function drawEnd() {
    const correct = results.filter(Boolean).length;
    const stars = Tickets.stars(correct);
    const missed = [...new Set(round.filter((_, i) => !results[i]).map((t) => t.right))];
    $("end-title").textContent = `${correct} of ${ROUNDS} right`;
    render($("stars"), [1, 2, 3].map((i) => `<span class="${i <= stars ? "" : "off"}">${sprite(SPRITES.STAR)}</span>`).join(""));
    render($("lessons"), missed.map((call) => `<li>${Tickets.RULES[call]}</li>`).join(""));
  }

  function draw() {
    const over = index >= ROUNDS;
    render($("progress"), round.map((_, i) => {
      const state = i < results.length ? (results[i] ? "good" : "bad") : i === index ? "now" : "";
      const label = { good: "right", bad: "wrong", now: "now" }[state] ?? "to do";
      return `<li class="${state}" aria-label="Trade ${i + 1}: ${label}"></li>`;
    }).join(""));
    $("ticket").hidden = over;
    $("end").hidden = !over;
    if (over) drawEnd();
    else drawTicket();
  }

  // --- Moves ---

  function show(id) {
    draw();
    $(id).focus({ preventScroll: true });
    $(id).scrollIntoView({ block: "nearest" });
  }
  function finish(good) {
    results.push(good);
    step = "done";
    show("result");
  }

  for (const call of Tickets.CALLS) {
    $(call).addEventListener("click", () => {
      const { right } = round[index];
      if (call !== right || call !== "adjust") {
        finish(call === right);
        return;
      }
      step = "size";
      $("size").value = SIZES.indexOf(1);
      show("sizer");
    });
  }
  $("size").addEventListener("input", (e) => {
    size = SIZES[e.target.value];
    draw();
  });
  $("send").addEventListener("click", () => finish(true));
  $("next").addEventListener("click", () => {
    open(index + 1);
    show(index < ROUNDS ? "client" : "end-title");
  });
  $("again").addEventListener("click", () => {
    newRound();
    show("client");
  });

  newRound();
  draw();
}
