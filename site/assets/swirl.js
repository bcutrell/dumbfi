// Paints the slow-moving card table behind every page.
// Usage: <canvas data-swirl></canvas>, or data-swirl="#hex,#hex,#hex" for other colors.
(() => {
  const canvas = document.querySelector("canvas[data-swirl]");
  if (!canvas) return;

  const colors = (canvas.dataset.swirl || "#16343a,#1a3f3f,#1f4a44")
    .split(",")
    .map((hex) => parseInt(hex.trim().slice(1), 16))
    .map((n) => (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)); // to ABGR

  const PIXEL = 6; // screen pixels per painted pixel
  const FRAME_MS = 90;
  const WORK_MS = 4; // the most time to take from the page at once
  const TURN = 4096; // steps in a full circle
  const STEP = TURN / (2 * Math.PI);
  const SINES = Float64Array.from({ length: TURN }, (_, i) => Math.sin(i / STEP));
  // Looked up, because a big screen needs about a million of these per painting.
  const sin = (angle) => SINES[Math.round(angle * STEP) & (TURN - 1)];
  const cos = (angle) => sin(angle + Math.PI / 2);

  const context = canvas.getContext("2d");
  let image, pixels;

  function resize() {
    canvas.width = Math.ceil(innerWidth / PIXEL);
    canvas.height = Math.ceil(innerHeight / PIXEL);
    image = context.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
  }

  // Stops between rows, so a big screen can be painted a bit at a time.
  function* paint(time) {
    const { width, height } = canvas;
    const scale = 5 / Math.max(width, height);
    let i = 0;
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        let x = (column - width / 2) * scale;
        let y = (row - height / 2) * scale;
        // Twist around the middle, then fold the space over itself a few times.
        const twist = 1.6 / (0.6 + Math.sqrt(x * x + y * y)) + time * 0.05;
        const c = cos(twist);
        const s = sin(twist);
        [x, y] = [x * c - y * s, x * s + y * c];
        for (let fold = 1; fold < 4; fold++) {
          x += sin(y * 1.4 + time * 0.12 + fold) * 0.6;
          y += cos(x * 1.4 - time * 0.09 + fold) * 0.6;
        }
        const shade = (sin(x * 1.3 + y) + 1) / 2;
        pixels[i++] = colors[Math.min(colors.length - 1, Math.floor(shade * colors.length))];
      }
      yield;
    }
    context.putImageData(image, 0, 0);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let last = 0;
  let painting = null; // the picture being worked on, if any

  function paintNow() {
    painting = null;
    for (const _ of paint(last / 1000));
  }

  function loop(now) {
    if (!painting && !still.matches && now - last >= FRAME_MS) {
      last = now;
      painting = paint(now / 1000);
    }
    const stop = performance.now() + WORK_MS;
    while (painting && performance.now() < stop) {
      if (painting.next().done) painting = null;
    }
    requestAnimationFrame(loop); // the browser pauses this in hidden tabs
  }

  addEventListener("resize", () => {
    resize();
    paintNow();
  });
  resize();
  paintNow();
  requestAnimationFrame(loop);
})();
