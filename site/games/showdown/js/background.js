// A slow, chunky, swirling felt table. Standalone: startBackground(canvas).
// Returns setColors(a, b), which fades to two new [r, g, b] colors (0 to 1).

const FRAGMENT = `
precision mediump float;
uniform vec2 size; uniform float time; uniform vec3 a; uniform vec3 b;
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * size) / size.y;
  float r = length(uv);
  float angle = atan(uv.y, uv.x) + 1.6 * (1.0 - r) + time * 0.04;
  vec2 p = vec2(cos(angle), sin(angle)) * r * 5.0;
  for (int i = 1; i < 5; i++) {
    float f = float(i);
    p += vec2(sin(p.y * 0.9 + time * 0.17 + f), cos(p.x * 0.8 - time * 0.13 + f * 1.7)) * 0.75;
  }
  float v = 0.5 + 0.5 * sin(p.x + p.y * 0.6);
  v = floor(v * 7.0) / 7.0;
  vec3 color = mix(a, b, v) * (1.08 - 0.45 * r);
  gl_FragColor = vec4(color, 1.0);
}`;

export function startBackground(canvas, { pixel = 5 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return () => {}; // the plain CSS background shows instead

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['size', 'time', 'a', 'b'].map((n) => [n, gl.getUniformLocation(program, n)]));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let now = [[0.12, 0.29, 0.27], [0.086, 0.2, 0.227]];
  let goal = now;
  let last = 0;

  function draw(ms) {
    now = now.map((color, i) => color.map((c, j) => c + (goal[i][j] - c) * (still.matches ? 1 : 0.06)));
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.time, still.matches ? 40 : 40 + ms / 1000);
    gl.uniform3fv(at.a, now[0]);
    gl.uniform3fv(at.b, now[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    canvas.width = Math.ceil(innerWidth / pixel);
    canvas.height = Math.ceil(innerHeight / pixel);
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(last);
  }
  function frame(ms) {
    // 30 frames a second is plenty for something this slow.
    if (ms - last > 32 && !still.matches) {
      last = ms;
      draw(ms);
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);

  return (a, b) => {
    goal = [a, b];
    if (still.matches) draw(last);
  };
}
