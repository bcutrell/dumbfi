// Letter cards: tap one to learn a money word.
const meaning = document.getElementById("meaning");
const letters = document.querySelectorAll(".letter");

function explain(letter) {
  const word = document.createElement("b");
  word.textContent = letter.dataset.word;
  const text = document.createElement("span");
  text.append(word, letter.dataset.meaning);
  return text;
}

// Invisible copies of every answer hold the space open, so a tap never moves the page.
for (const letter of letters) {
  const spacer = explain(letter);
  spacer.className = "spacer";
  spacer.setAttribute("aria-hidden", "true");
  meaning.append(spacer);
}

let shown;
for (const letter of letters) {
  letter.addEventListener("click", () => {
    for (const other of letters) other.setAttribute("aria-pressed", String(other === letter));
    shown?.remove();
    shown = explain(letter);
    meaning.append(shown);
  });
}

// News ticker: print the list twice so the slide can loop. The red label pauses it.
const wire = document.getElementById("wire");
const wirePause = document.getElementById("wire-pause");
wirePause.addEventListener("click", () => {
  const paused = wirePause.getAttribute("aria-pressed") !== "true";
  wirePause.setAttribute("aria-pressed", String(paused));
  wire.classList.toggle("paused", paused);
});
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (const item of [...wire.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    wire.append(copy);
  }
} else {
  wirePause.disabled = true; // nothing is moving, so there is nothing to pause
}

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
  machine: [
    ".......KK.......",
    "......KRRK......",
    ".......KK.......",
    "..KKKKKKKKKKKK..",
    "..KLLLLLLLLLLK..",
    "..KLKKKKKKKKLK..",
    "KKKLKNNKKNNKLKKK",
    "KGKLKNNKKNNKLKGK",
    "KGKLKKKKKKKKLKGK",
    "KKKLKKGGGGKKLKKK",
    "..KLKKKKKKKKLK..",
    "..KLLLLLLLLLLK..",
    "..KKKKKKKKKKKK..",
    "....KPPKKPPK....",
    "....KPPKKPPK....",
    "....KKKKKKKK....",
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
