(function () {
  "use strict";

  const { DATES, LOTS, BRICK, lotAt } = TaxLots;
  const $ = (id) => document.getElementById(id);
  const dollars = (x) => "$" + Math.abs(x).toLocaleString("en-US");
  const day = (iso, options = { month: "short", day: "numeric" }) =>
    new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...options });

  const state = { lot: LOTS[0], month: DATES.length - 1 };
  const everyMonth = LOTS.flatMap((lot) => DATES.map((_, m) => lotAt(lot, m)).filter(Boolean));
  const ROWS = Math.max(...everyMonth.map((s) => s.kept + s.gained + s.lost)) + 1;

  const BAG = `<svg viewBox="0 0 16 20" aria-hidden="true">
    <path fill="var(--c)" d="M1 1h2v1h2V1h2v1h2V1h2v1h2V1h2v19H1z"/>
    <path fill="var(--ink)" opacity=".35" d="M1 4h14v1H1zM13 5h2v15h-2z"/>
    <path fill="#fff" d="M3 7h9v10h-1v1h-1v-1H9v1H8v-1H7v1H6v-1H5v1H4v-1H3z"/>
    <path fill="var(--ink)" d="M7 6h1v2H7zM4 9h7v1H4zM4 11h4v1H4zM4 13h6v1H4z"/></svg>`;

  function change(profit) {
    return profit === 0 ? "even" : `${profit > 0 ? "up" : "down"} ${dollars(profit)}`;
  }

  function drawBags() {
    $("bags").innerHTML = LOTS.map((lot, i) => `
      <button type="button" class="card ${lot.stock.toLowerCase()}" data-lot="${i}">
        ${BAG}<b>${lot.name}</b><span>${lot.shares} shares</span><span>${day(lot.bought)}</span><span>$${Math.round(lot.price)} each</span>
      </button>`).join("");
  }

  function drawGraph() {
    const { lot } = state;
    const graph = $("graph");
    const stock = lot.stock.toLowerCase();
    graph.className = `graph ${stock}`;
    graph.style.setProperty("--rows", ROWS);
    $("key-paid").className = `brick ${stock}`;

    let html = "";
    for (let row = 0; row <= ROWS; row += 5) {
      html += `<span class="tick" style="--at:${row}">$${(row * BRICK).toLocaleString("en-US")}</span>`;
    }
    DATES.forEach((date, month) => {
      const s = lotAt(lot, month);
      const name = day(date, { month: "short" });
      const label = s ? `worth ${dollars(s.worth)}, ${change(s.profit)}` : "not bought yet";
      const bricks = s
        ? [["lost", s.lost], ["gained", s.gained], ["", s.kept]]
            .filter(([, n]) => n)
            .map(([kind, n]) => `<span class="brick ${kind}" style="--n:${n}"></span>`).join("")
        : "";
      html += `<button type="button" class="month" data-month="${month}" aria-label="${name}: ${label}">
        <span class="stack">${bricks}</span><span class="name">${name[0]}<i>${name.slice(1)}</i></span></button>`;
    });
    const { kept, lost } = lotAt(lot, DATES.length - 1);
    html += `<span class="paid-line" style="--at:${kept + lost}"></span>`;
    graph.innerHTML = html;
  }

  function quip(s) {
    if (s.profit < 0) return "No profit, so no tax. The loss can cancel profit from another bag.";
    if (s.profit === 0) return "No profit, so no tax.";
    if (!s.daysToLongTerm) return "Held for more than a year, so it gets the lower rate.";
    return `Wait ${s.daysToLongTerm} more days for the 15% rate, and the same profit costs ${dollars(s.taxIfLongTerm)}.`;
  }

  function drawReceipt() {
    const { lot, month } = state;
    const s = lotAt(lot, month);
    $("receipt-title").textContent = lot.name;
    $("when").textContent = day(DATES[month], { month: "long", day: "numeric", year: "numeric" });
    const lines = [["You paid", s?.paid], ["Worth now", s?.worth], [s?.profit < 0 ? "Loss" : "Profit", s?.profit]];
    $("lines").innerHTML = lines.map(([label, x]) => `<div><dt>${label}</dt><dd>${s ? dollars(x) : "--"}</dd></div>`).join("");
    $("total-label").textContent = s?.tax ? `Tax at ${s.rate * 100}%` : "Tax";
    $("total").textContent = s ? dollars(s.tax) : "--";
    $("peek").textContent = s ? `${lot.name}, ${day(DATES[month], { month: "short" })}: ${dollars(s.tax)} tax` : `${lot.name}: not bought yet`;
    $("quip").textContent = s ? quip(s) : `You haven't bought this yet. You buy it on ${day(lot.bought, { month: "long", day: "numeric" })}.`;
  }

  function showPicks() {
    document.querySelectorAll("[data-lot]").forEach((b) => b.setAttribute("aria-pressed", LOTS[b.dataset.lot] === state.lot));
    document.querySelectorAll("[data-month]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.month) === state.month));
    drawReceipt();
  }

  $("bags").addEventListener("click", (e) => {
    const button = e.target.closest("[data-lot]");
    if (!button) return;
    state.lot = LOTS[button.dataset.lot];
    drawGraph();
    showPicks();
  });
  $("graph").addEventListener("click", (e) => {
    const button = e.target.closest("[data-month]");
    if (!button) return;
    state.month = Number(button.dataset.month);
    showPicks();
  });

  drawBags();
  drawGraph();
  showPicks();
})();
