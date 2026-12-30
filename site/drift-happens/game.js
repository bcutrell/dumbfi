{
  const { CLIENTS, sprite, starRow, money, render } = Shared;
  const { BAND, MAX_ERROR, MAX_TAX, POINT, SIZES, ROUNDS } = Tickets;
  const $ = (id) => document.getElementById(id);
  const GAUGE_MAX = 50; // the gauges run from 0% to 50% of the account

  const CALL_NAMES = { trade: "Trade", hold: "Hold", adjust: "Adjust", bug: "Bug" };
  const ROBOT = ["....rr....", "....gg....", ".gggggggg.", ".gkkkkkkg.", "ggkbkkbkgg", "ggkkkkkkgg", ".gkMMMMkg.", ".gggggggg.", "..dd..dd..", "..dd..dd.."];
  const MOUTHS = { calm: "bbbb", happy: "nnnn", sad: "krrk" };
  const robot = (mood) => sprite(ROBOT.map((row) => row.replace("MMMM", MOUTHS[mood])));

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

  function holding(row, graded) {
    const tone = graded ? (row.ok ? "good-text" : "bad-text") : "";
    const order = row.move ? `<small>${row.move < 0 ? "Sell" : "Buy"} ${money(Math.abs(row.move) * POINT)}</small>` : "";
    return `<div class="holding ${row.move ? "moving" : ""}">
      <span>${Tickets.nameOf(row.stock)}${order}</span>
      <div class="gauge" role="img" aria-label="Allowed: ${row.target - BAND}% to ${row.target + BAND}%">
        <i class="zone" style="left:${clamp(row.target - BAND)}%;width:${clamp(2 * BAND)}%"></i>
        <i class="was" style="left:${clamp(row.before)}%"></i>
        <i class="now" style="left:${clamp(row.after)}%"></i>
      </div>
      <span class="${tone}">${change(whole(row.before), whole(row.after))}</span>
    </div>`;
  }

  function numbers(view, start, graded) {
    const tone = (ok) => (graded ? (ok ? "good-text" : "bad-text") : "");
    const gain = view.rows.reduce((sum, r) => sum + r.gain, 0);
    const taxed = gain < 0 ? `On a ${money(-gain)} loss` : `On a ${money(gain)} profit. Max ${money(MAX_TAX)}`;
    return [
      ["Tracking error", change(decimal(start.error), decimal(view.error)), `Max ${MAX_ERROR}% off target`, view.limits.error],
      ["Tax", view.tax < 0 ? `Saves ${money(-view.tax)}` : money(view.tax), taxed, view.limits.tax],
    ].map(([label, value, limit, ok]) => `<div><dt>${label}</dt><dd class="${tone(ok)}">${value}<small>${limit}</small></dd></div>`).join("");
  }

  function drawTicket() {
    const t = round[index];
    const view = step === "choose" || size === 1 ? t.view : Tickets.preview(t, size);
    const graded = step === "size" || (step === "done" && t.right === "adjust");
    render($("portrait"), sprite(CLIENTS[t.sprite]));
    $("client").textContent = t.client;
    $("account").textContent = t.retirement ? "$100,000 in a retirement account" : "$100,000";
    render($("holdings"), view.rows.map((r) => holding(r, graded)).join(""));
    render($("numbers"), numbers(view, Tickets.preview(t, 0), graded));
    $("note").hidden = !t.note;
    $("note").textContent = t.note ?? "";
    $("ai-call").textContent = `${CALL_NAMES[t.ai.call]}.`;
    $("ai-claim").textContent = t.ai.claim;
    $("choices").hidden = step !== "choose";
    $("sizer").hidden = step !== "size";
    $("result").hidden = step !== "done";
    $("send").disabled = !view.ok;
    const aiRight = t.ai.call === t.right;
    render($("robot"), robot(step !== "done" ? "calm" : aiRight ? "happy" : "sad"));
    if (step !== "done") return;
    const good = results[index];
    $("verdict").className = good ? "good-text" : "bad-text";
    $("verdict").textContent = good ? (aiRight ? "Good call" : "You caught it") : aiRight ? "The AI was right" : "The AI was wrong too";
    $("why").textContent = t.why;
    $("next").textContent = index + 1 < ROUNDS ? "Next" : "Finish";
  }

  function drawEnd() {
    const correct = results.filter(Boolean).length;
    const slips = round.map((t, i) => (t.ai.call === t.right ? null : results[i])).filter((x) => x !== null);
    $("end-title").textContent = `${correct} of ${ROUNDS} right`;
    render($("stars"), starRow(Tickets.stars(correct)));
    $("summary").textContent = `The AI was wrong ${slips.length} times. You caught ${slips.filter(Boolean).length}.`;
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

  // Scrolls as little as it takes to see all of it, or the top if it doesn't fit.
  function show(id, all = id) {
    draw();
    $(id).focus({ preventScroll: true });
    $(all).scrollIntoView({ block: "nearest" });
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
    show(index < ROUNDS ? "client" : "end-title", index < ROUNDS ? "ticket" : "end");
  });
  $("again").addEventListener("click", () => {
    newRound();
    show("client", "ticket");
  });

  newRound();
  draw();
}
