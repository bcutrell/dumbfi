(function () {
  "use strict";

  const { TARGET_WEIGHTS, TICKERS, buildSnapshots, gainColor, infoBar, signed, dollars } = TaxLots;
  const snapshots = buildSnapshots(DUMBFI_PRICES);
  const last = snapshots.length - 1;
  const $ = (id) => document.getElementById(id);
  const css = getComputedStyle(document.documentElement);
  const [LINE, TEXT, GREEN, GOLD, INK] =
    ["--line", "--text", "--gain", "--gold", "--ink"].map((v) => css.getPropertyValue(v).trim());

  const state = { day: last, lots: false, targets: false };
  const charts = [];

  const bagName = (lot) => `${lot.ticker} ${lot.lotIndex + 1}`;
  const cents = (x) => "$" + x.toFixed(2);
  const swatch = (color) => `<span class="swatch" style="background:${color}"></span>`;
  const longDate = (iso) =>
    new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });

  function line(x1, y1, x2, y2, color, extra = "") {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${extra}/>`;
  }

  // Shared frame: gridlines, y labels, quarter labels, crosshair, pointer handling.
  function drawChart(host, { height, yMin, yMax, yStep, label, marks }) {
    const width = host.clientWidth;
    const pad = { l: 38, r: 60, t: 10, b: 32 };
    const plotW = width - pad.l - pad.r;
    const plotH = height - pad.t - pad.b;
    const xEdge = (i) => pad.l + Math.round((i / snapshots.length) * plotW);
    const xMid = (i) => pad.l + ((i + 0.5) / snapshots.length) * plotW;
    const y = (v) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * plotH;

    let grid = "";
    for (let v = yMin; v <= yMax; v += yStep) {
      grid += line(pad.l, y(v), width - pad.r, y(v), LINE);
      grid += `<text class="muted" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    let quarter = "";
    snapshots.forEach((s, i) => {
      const q = `Q${Math.ceil(Number(s.date.slice(5, 7)) / 3)}`;
      if (q === quarter) return;
      quarter = q;
      const text = width > 560 ? `${s.date.slice(0, 4)} ${q}` : q;
      grid += line(xEdge(i), pad.t + plotH, xEdge(i), pad.t + plotH + 6, TEXT);
      grid += `<text class="muted" x="${xEdge(i)}" y="${height - 8}">${text}</text>`;
    });

    host.innerHTML =
      `<svg height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">` +
      grid + marks({ xEdge, xMid, y, right: width - pad.r, left: pad.l }) +
      `<g class="cross">${line(0, pad.t, 0, pad.t + plotH, INK, 'stroke-width="5"')}${line(0, pad.t, 0, pad.t + plotH, TEXT, 'stroke-width="2"')}</g></svg>`;

    const svg = host.firstChild;
    const pick = (e) => {
      const px = e.clientX - svg.getBoundingClientRect().left - pad.l;
      setDay(Math.max(0, Math.min(last, Math.floor((px / plotW) * snapshots.length))));
    };
    svg.addEventListener("pointermove", pick);
    svg.addEventListener("pointerdown", pick);
    charts.push((day) => svg.querySelector(".cross").setAttribute("transform", `translate(${xMid(day)} 0)`));
  }

  function mainMarks({ xEdge, y, left, right }) {
    // One entry per stacked series: a stock, or a single bag of it.
    const series = state.lots
      ? snapshots[0].lots.map((lot, i) => ({
          name: bagName(lot), ticker: lot.ticker,
          at: (s) => ({ weight: s.lots[i].weight, gain: s.lots[i].gainPct }),
        }))
      : TICKERS.map((t) => ({ name: t, ticker: t, at: (s) => ({ weight: s.weights[t], gain: s.gains[t] }) }));

    let out = '<g class="bars">';
    const floors = snapshots.map(() => 0);
    for (const { name, ticker, at } of series) {
      snapshots.forEach((s, i) => {
        const { weight, gain } = at(s);
        const top = y((floors[i] + weight) * 100);
        const bottom = y(floors[i] * 100);
        out += `<rect x="${xEdge(i)}" y="${top + 1}" width="${xEdge(i + 1) - xEdge(i)}" height="${bottom - top - 1}" fill="${gainColor(ticker, gain)}"/>`;
        if (i === last) out += `<text x="${right + 8}" y="${(top + bottom) / 2 + 4}">${name}</text>`;
        floors[i] += weight;
      });
    }
    out += "</g>";

    if (state.targets) {
      let total = 0;
      for (const t of TICKERS) {
        total += TARGET_WEIGHTS[t] * 100;
        const text = `${t} target ${Math.round(TARGET_WEIGHTS[t] * 100)}%`;
        const ty = y(total);
        out += line(left, ty, right, ty, INK, 'stroke-width="6"');
        out += line(left, ty, right, ty, GOLD, 'stroke-width="2" stroke-dasharray="8 6"');
        out += `<text class="target" x="${left + 6}" y="${ty + 18}">${text}</text>`;
      }
    }
    return out;
  }

  function returnMarks({ xMid, y, left, right }) {
    let path = `M${xMid(0)} ${y(snapshots[0].returnPct)}`;
    snapshots.slice(1).forEach((s, i) => { path += `H${xMid(i + 1)}V${y(s.returnPct)}`; });
    const end = snapshots[last].returnPct;
    return line(left, y(0), right, y(0), TEXT) +
      `<path d="${path}" fill="none" stroke="${GREEN}" stroke-width="2"/>` +
      `<text x="${right + 8}" y="${y(end) + 4}">${signed(end, 1)}%</text>`;
  }

  function drawCharts() {
    charts.length = 0;
    $("main-title").textContent = state.lots ? "Allocation by lot (%)" : "Portfolio allocation (%)";
    drawChart($("main-chart"), {
      height: innerWidth < 600 ? 380 : 520, yMin: 0, yMax: 100, yStep: 20, marks: mainMarks,
      label: `Stacked bars: how the portfolio splits between ${state.lots ? "tax lots" : "stocks"} each day of 2024`,
    });
    const returns = snapshots.map((s) => s.returnPct);
    drawChart($("return-chart"), {
      height: 260, yStep: 10, marks: returnMarks,
      yMin: Math.floor(Math.min(...returns) / 10) * 10,
      yMax: Math.ceil(Math.max(...returns) / 10) * 10,
      label: `Line: portfolio return since the first day, ending at ${signed(returns[last], 2)}%`,
    });
    charts.forEach((move) => move(state.day));
  }

  function age(lot) {
    if (lot.daysHeld < 0) return "not bought yet";
    const days = lot.daysHeld === 1 ? "1 day" : `${lot.daysHeld} days`;
    return `${days}, ${lot.isLongTerm ? "long" : "short"} term`;
  }

  function showDay() {
    const s = snapshots[state.day];
    $("info").innerHTML = Object.entries(infoBar(s))
      .map(([key, value]) => `<div><dt>${key in TARGET_WEIGHTS ? swatch(gainColor(key, 0)) : ""}${key}</dt><dd>${value}</dd></div>`)
      .join("");
    $("table-date").textContent = longDate(s.date);
    $("lots").innerHTML = s.lots.map((lot) => `<tr class="${lot.daysHeld < 0 ? "unborn" : ""}">
      <td>${swatch(gainColor(lot.ticker, lot.gainPct))}${bagName(lot)}</td><td>${lot.shares}</td>
      <td>${cents(lot.costBasis)}</td><td>${cents(lot.price)}</td><td>${dollars(lot.value)}</td>
      <td>${dollars(lot.gain)} (${signed(lot.gainPct, 1)}%)</td><td>${age(lot)}</td></tr>`).join("");
    const slider = $("day");
    slider.value = state.day;
    slider.setAttribute("aria-valuetext", longDate(s.date));
  }

  function setDay(day) {
    if (day === state.day) return;
    state.day = day;
    showDay();
    charts.forEach((move) => move(day));
  }

  function drawBags() {
    $("bags").innerHTML = snapshots[last].lots.filter((l) => l.ticker === "AAPL").map((lot) => `<div class="card">
      <svg viewBox="0 0 16 20" aria-hidden="true">
        <path fill="${gainColor("AAPL", 0)}" d="M1 1h2v1h2V1h2v1h2V1h2v1h2V1h2v19H1z"/>
        <path fill="${INK}" opacity=".35" d="M1 4h14v1H1zM13 5h2v15h-2z"/>
        <path fill="#fff" d="M3 7h9v10h-1v1h-1v-1H9v1H8v-1H7v1H6v-1H5v1H4v-1H3z"/>
        <path fill="${INK}" d="M7 6h1v2H7zM4 9h7v1H4zM4 11h4v1H4zM4 13h6v1H4z"/>
      </svg>
      <b>${cents(lot.costBasis)}</b>${lot.shares} shares<br>${longDate(lot.purchaseDate).replace(/, \d+$/, "")}</div>`).join("");
  }

  function writeBirthday() {
    const oldest = Math.max(...snapshots[last].lots.map((l) => l.daysHeld));
    $("birthday").innerHTML = `<strong>Nobody gets a birthday cake:</strong> a bag here turns long term after more than 365 days. ` +
      `The prices stop on ${longDate(snapshots[last].date)}, when the oldest bags are ${oldest} days old. ` +
      `So every bag stays short term all year, ${366 - oldest} sleeps from the good tax rate. Painful.`;
  }

  $("day").max = last;
  $("day").addEventListener("input", (e) => setDay(Number(e.target.value)));
  for (const [id, key] of [["show-lots", "lots"], ["show-targets", "targets"]]) {
    state[key] = $(id).checked; // browsers may restore ticks on reload
    $(id).addEventListener("change", (e) => { state[key] = e.target.checked; drawCharts(); });
  }

  drawBags();
  writeBirthday();
  showDay();
  let drawnWidth = 0;
  new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width || entry.contentRect.width === drawnWidth) return;
    drawnWidth = entry.contentRect.width;
    drawCharts();
  }).observe($("main-chart"));
})();
