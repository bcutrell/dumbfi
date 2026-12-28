{
  const { SPRITES, CLIENTS, sprite, raccoon, money, render } = Shared;
  const $ = (id) => document.getElementById(id);
  const ACCOUNTS = 1000;
  const COLUMNS = 100;
  const MACHINE = ["....rr....", "....gg....", ".gggggggg.", ".gkkkkkkg.", "ggkbkkbkgg", "ggkkkkkkgg", ".gkbbbbkg.", ".gggggggg.", "..dd..dd..", "..dd..dd.."];
  const COLORS = { waiting: "#f0b23a", now: "#ffffff", good: "#6fd79b", bad: "#ff8078" };

  // --- State ---

  let tickets, spots, answers, calls, looked, index;

  function newDay() {
    tickets = Exceptions.newDay();
    // Where the odd accounts sit among the thousand, one per stretch so none overlap.
    const stretch = COLUMNS / tickets.length;
    spots = tickets.map((_, i) => ({ x: Math.floor(i * stretch + 2 + Math.random() * (stretch - 4)), y: 1 + Math.floor(Math.random() * 8) }));
    answers = [];
    calls = Exceptions.CALLS;
    looked = new Set(); // tickets that were investigated
    index = 0;
  }

  const answered = () => answers.length > index;
  const isRight = (i) => answers[i] === tickets[i].right;

  // --- Drawing ---

  function drawAccounts() {
    const rows = ACCOUNTS / COLUMNS;
    const state = (i) => (i < answers.length ? (isRight(i) ? "good" : "bad") : i === index ? "now" : "waiting");
    render($("accounts"), `<svg viewBox="0 0 ${COLUMNS} ${rows}">
      <pattern id="cell" width="1" height="1" patternUnits="userSpaceOnUse"><rect width=".7" height=".7" fill="#3fa66b" opacity=".55"/></pattern>
      <rect width="${COLUMNS}" height="${rows}" fill="url(#cell)"/>
      ${spots.map(({ x, y }, i) => `<rect x="${x - 0.7}" y="${y - 0.7}" width="2.1" height="2.1" fill="${COLORS[state(i)]}" stroke="#1c2b30" stroke-width=".4"/>`).join("")}
    </svg>`);
  }

  function drawTicket() {
    const t = tickets[index];
    const open = looked.has(index);
    render($("portrait"), sprite(CLIENTS[t.sprite]));
    $("number").textContent = `Ticket ${index + 1} of ${tickets.length}`;
    $("ticket-title").textContent = t.client;
    $("plan").textContent = t.plan;
    render($("facts"), t.facts.map(([label, value]) =>
      `<div class="${value === null ? "gap" : ""}"><dt>${label}</dt><dd>${value ?? (open ? "See below" : "Nobody checked")}</dd></div>`).join(""));
    $("found").textContent = !open ? "" : t.gap ? t.found : `It was all in the file. ${t.found}`;
    $("choices").hidden = answered();
    $("help").hidden = answered() || index > 0;
    $("investigate").disabled = open || calls === 0;
    $("investigate").textContent = `Investigate (${calls} left)`;
    $("result").hidden = !answered();
    if (!answered()) return;
    const right = isRight(index);
    const guessed = t.gap && !open;
    $("verdict").className = right ? "good" : "bad";
    $("verdict").textContent = right ? (guessed ? "Lucky guess" : "Good call") : `Should've been a ${t.right}`;
    $("why").textContent = `${guessed ? `${t.found} ` : ""}${t.why}`;
    $("rule").textContent = t.rule;
    $("next").textContent = index + 1 < tickets.length ? "Next ticket" : "Close the desk";
  }

  function quip(waste) {
    if (!answers.length) return "Trade everything. Trust me.";
    const last = answers.length - 1;
    const t = tickets[last];
    if (!isRight(last)) return answers[last] === "trade" && t.waste ? `${money(t.waste)}! For me?` : "The machine and I are laughing at you.";
    return waste ? "I'm still chewing on that last one." : "You're no fun.";
  }

  function drawTally({ correct, waste }) {
    render($("raccoon"), raccoon(waste ? "happy" : answers.length > 3 ? "sad" : "calm"));
    $("quip").textContent = quip(waste);
    render($("tally"), [["Good calls", `${correct} of ${answers.length}`], ["Investigations left", calls]]
      .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join(""));
    $("waste").textContent = money(waste);
  }

  function drawEnd({ correct, stars }) {
    render($("stars"), [1, 2, 3].map((i) => `<span class="${i <= stars ? "" : "off"}">${sprite(SPRITES.STAR)}</span>`).join(""));
    const missed = tickets.filter((_, i) => !isRight(i));
    $("summary").textContent = `${correct} of ${tickets.length} good calls. ${missed.length ? "Here's what to remember for next time." : "The machine would like your autograph."}`;
    render($("review"), missed.map((t) => `<li>${sprite(CLIENTS[t.sprite])}<div><h3>${t.client}</h3><p>${t.rule}</p></div></li>`).join(""));
  }

  function draw() {
    const result = Exceptions.score(tickets, answers);
    const done = index >= tickets.length;
    $("ticket").hidden = done;
    $("end").hidden = !done;
    drawAccounts();
    drawTally(result);
    if (done) drawEnd(result);
    else drawTicket();
  }

  // --- Moves ---

  function show(id) {
    $(id).focus({ preventScroll: true });
    $(id).scrollIntoView({ block: "nearest" });
  }

  function answer(choice) {
    answers.push(choice);
    draw();
    show("result");
  }

  $("trade").addEventListener("click", () => answer("trade"));
  $("hold").addEventListener("click", () => answer("hold"));
  $("investigate").addEventListener("click", () => {
    looked.add(index);
    calls -= 1;
    draw();
  });
  $("next").addEventListener("click", () => {
    index += 1;
    draw();
    show(index < tickets.length ? "ticket-title" : "end-title");
  });
  $("again").addEventListener("click", () => {
    newDay();
    draw();
    show("ticket-title");
  });

  render($("machine"), sprite(MACHINE));
  newDay();
  draw();
}
