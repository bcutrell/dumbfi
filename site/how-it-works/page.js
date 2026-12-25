// The sausage machine: shows the game's own saved returns, one link per month.
import { MARKET } from "../games/showdown/js/data.js";

const $ = (id) => document.getElementById(id);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Sources match the script that builds data.js.
const INGREDIENTS = {
  stocks: { name: "Stocks", source: "Vanguard 500 Index Fund (VFINX), dividends included. From Yahoo Finance." },
  tech: { name: "Tech", source: "Nasdaq Composite index, without dividends. From Yahoo Finance." },
  bonds: { name: "Long bonds", source: "Vanguard Long-Term Treasury Fund (VUSTX), dividends included. From Yahoo Finance." },
  mediumBonds: {
    name: "Medium bonds",
    source: "Vanguard Intermediate-Term Treasury Fund (VFITX), dividends included. From Yahoo Finance.",
    early: { before: 1992, source: "The medium-term Treasury fund did not exist yet, so this is the long-term one (VUSTX) in a fake mustache. From Yahoo Finance." },
  },
  gold: {
    name: "Gold",
    source: "Gold futures (GC=F). From Yahoo Finance.",
    early: { before: 2001, source: "The London afternoon gold price on the last trading day of each month, copied from published tables." },
  },
  oil: { name: "Oil", source: "West Texas crude, the price for a barrel handed over straight away. From the US Energy Information Administration, by way of a public copy on GitHub." },
  cash: { name: "Cash", source: "The 13-week US Treasury bill rate at the start of each month. From Yahoo Finance." },
  berkshire: { name: "Berkshire (Buffett)", source: "Berkshire Hathaway class A shares (BRK-A). From Yahoo Finance." },
  ark: { name: "ARK (Wood)", source: "ARK Innovation ETF (ARKK), dividends included. From Yahoo Finance. It launched in late 2014, so earlier years are missing." },
};

function percent(x) {
  const size = Math.abs(x * 100).toFixed(1);
  return size === "0.0" ? "0.0%" : `${x > 0 ? "+" : "-"}${size}%`;
}

const ingredient = $("ingredient");
const year = $("year");
ingredient.append(...Object.entries(INGREDIENTS).map(([id, { name }]) => new Option(name, id)));
year.append(...Object.keys(MARKET).map((y) => new Option(y, y)));

function crank() {
  const { name, source, early } = INGREDIENTS[ingredient.value];
  for (const option of year.options) option.disabled = !MARKET[option.value][ingredient.value];
  if (year.selectedOptions[0].disabled) year.value = [...year.options].find((o) => !o.disabled).value;

  const months = MARKET[year.value][ingredient.value];
  const out = months.reduce((money, r) => money * (1 + r), 100);
  $("result").textContent = `$100 of ${name} in, $${Math.round(out)} out.`;
  $("links").replaceChildren(...months.map((r, i) => {
    const link = document.createElement("li");
    link.className = percent(r) === "0.0%" ? "" : r > 0 ? "up" : "down";
    const month = document.createElement("span");
    month.textContent = MONTHS[i];
    const change = document.createElement("b");
    change.textContent = percent(r);
    link.append(month, " ", change);
    return link;
  }));
  $("source").textContent = `Source: ${early && Number(year.value) < early.before ? early.source : source}`;
}

ingredient.value = "oil";
year.value = "2020";
$("controls").addEventListener("change", crank);
$("controls").addEventListener("submit", (event) => event.preventDefault());
crank();
