// Letter cards: tap one to learn a money word.
const meaning = document.getElementById("meaning");
const letters = document.querySelectorAll(".letter");

for (const letter of letters) {
  letter.addEventListener("click", () => {
    for (const other of letters) other.setAttribute("aria-pressed", String(other === letter));
    const word = document.createElement("b");
    word.textContent = letter.dataset.word;
    const text = document.createElement("span");
    text.append(word, letter.dataset.meaning);
    meaning.replaceChildren(text);
  });
}

// News ticker: print the list twice so the slide can loop.
const wire = document.getElementById("wire");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const item of [...wire.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    wire.append(copy);
  }
}

// Each tool says "in progress" until its page is really there, then turns itself on.
// To add a tool, copy an <article data-page="folder/"> in index.html.
async function turnOnIfReady(tool) {
  const page = tool.dataset.page;
  const found = await fetch(`${page}index.html`, { method: "HEAD" }).then(
    (response) => response.ok,
    () => false,
  );
  if (!found) return;

  const badge = tool.querySelector(".badge");
  badge.textContent = "Playable";
  badge.classList.replace("badge-progress", "badge-playable");

  const link = document.createElement("a");
  link.className = "btn btn-red";
  link.href = page;
  link.textContent = tool.dataset.action;
  link.setAttribute("aria-label", `${tool.dataset.action} ${tool.querySelector("h3").textContent}`);
  tool.querySelector(".tool-text").append(link);
}

document.querySelectorAll("[data-page]").forEach(turnOnIfReady);

// Card pictures, one character per pixel.
const INKS = {
  K: "#26262f",
  W: "#ffffff",
  S: "#e8b48a",
  T: "#c98a60",
  L: "#b9dcf2",
  R: "#e0503f",
  B: "#2b4f86",
  N: "#3987e5",
  G: "#f0b23a",
  P: "#8a6bc9",
};

const SPRITES = {
  legend: [
    "....KKKKKKKK....",
    "...KWWWWWWWWK...",
    "..KWWWWWWWWWWK..",
    ".KWWSSSSSSSSWWK.",
    ".KWSSSSSSSSSSWK.",
    ".KWKKKKSSKKKKWK.",
    ".KSKLLKKKKLLKSK.",
    ".KSKLLKSSKLLKSK.",
    ".KSKKKKSSKKKKSK.",
    "..KSSSSTTSSSSK..",
    "..KSSSSSSSSSSK..",
    "..KSSKSSSSKSSK..",
    "...KSSKKKKSSK...",
    "..KKKSSSSSSKKK..",
    ".KBBBWWRRWWBBBK.",
    "KBBBBBWRRWBBBBBK",
    "KBBBBBBRRBBBBBBK",
    "KBBBBBBRRBBBBBBK",
  ],
  scales: [
    ".......KK.......",
    "......KGGK......",
    ".KKKKKKGGKKKKKK.",
    ".KGGGGGGGGGGGGK.",
    ".KKKKKKGGKKKKKK.",
    ".K.K..KGGK..K.K.",
    "KRRRK.KGGK..K.K.",
    "KRRRK.KGGK.K...K",
    "KNNNK.KGGK.KPPPK",
    "KKKKK.KGGK.KKKKK",
    ".KKK..KGGK..KKK.",
    "......KGGK......",
    "......KGGK......",
    ".....KGGGGK.....",
    "...KKGGGGGGKK...",
    "...KKKKKKKKKK...",
  ],
  lots: [
    "...........KKKKK",
    "...........KRRRK",
    "...........KRRRK",
    "...........KKKKK",
    "......KKKKKKNNNK",
    "......KRRRKKNNNK",
    "......KRRRKKNNNK",
    "......KKKKKKKKKK",
    ".KKKKKKNNNKKGGGK",
    ".KRRRKKNNNKKGGGK",
    ".KKKKKKKKKKKGGGK",
    ".KNNNKKGGGKKKKKK",
    ".KNNNKKGGGKKPPPK",
    ".KKKKKKKKKKKPPPK",
    ".KGGGKKPPPKKPPPK",
    ".KKKKKKKKKKKKKKK",
  ],
};

for (const canvas of document.querySelectorAll("[data-sprite]")) {
  const rows = SPRITES[canvas.dataset.sprite];
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const context = canvas.getContext("2d");
  rows.forEach((row, y) => {
    [...row].forEach((ink, x) => {
      if (ink === ".") return;
      context.fillStyle = INKS[ink];
      context.fillRect(x, y, 1, 1);
    });
  });
}
