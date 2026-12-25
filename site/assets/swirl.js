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
  const context = canvas.getContext("2d");
  let image, pixels;

  function resize() {
    canvas.width = Math.ceil(innerWidth / PIXEL);
    canvas.height = Math.ceil(innerHeight / PIXEL);
    image = context.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
  }

  function paint(time) {
    const { width, height } = canvas;
    const scale = 5 / Math.max(width, height);
    let i = 0;
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        let x = (column - width / 2) * scale;
        let y = (row - height / 2) * scale;
        // Twist around the middle, then fold the space over itself a few times.
        const twist = 1.6 / (0.6 + Math.hypot(x, y)) + time * 0.05;
        const cos = Math.cos(twist);
        const sin = Math.sin(twist);
        [x, y] = [x * cos - y * sin, x * sin + y * cos];
        for (let fold = 1; fold < 4; fold++) {
          x += Math.sin(y * 1.4 + time * 0.12 + fold) * 0.6;
          y += Math.cos(x * 1.4 - time * 0.09 + fold) * 0.6;
        }
        const shade = (Math.sin(x * 1.3 + y) + 1) / 2;
        pixels[i++] = colors[Math.min(colors.length - 1, Math.floor(shade * colors.length))];
      }
    }
    context.putImageData(image, 0, 0);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let last = 0;

  function loop(now) {
    if (!still.matches && now - last >= FRAME_MS) {
      last = now;
      paint(now / 1000);
    }
    requestAnimationFrame(loop); // the browser pauses this in hidden tabs
  }

  addEventListener("resize", () => {
    resize();
    paint(last / 1000);
  });
  resize();
  paint(0);
  requestAnimationFrame(loop);
})();
