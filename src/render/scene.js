// Draws one complete frame.
'use strict';

const meshData = new Float32Array(7 * 2 * 4000);
const dotData = new Float32Array(6 * 12000);
const orbUniforms = new Float32Array(6);
const pulseUniforms = new Float32Array(8);

// Uploads a strip of [x, y, distance, tangent x, tangent y, half-width] points.
function uploadRibbon(pts, n) {
  let k = 0;
  for (let i = 0; i < n; i++)
    for (const v of [-1, 1]) {
      const p = pts[n - 1 - i]; // tail first, so the head is drawn on top
      meshData[k++] = p[0];
      meshData[k++] = p[1];
      meshData[k++] = v;
      meshData[k++] = p[2];
      meshData[k++] = p[3];
      meshData[k++] = p[4];
      meshData[k++] = p[5];
    }
  gl.bindVertexArray(snakeMesh.v);
  gl.bindBuffer(gl.ARRAY_BUFFER, snakeMesh.b);
  gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, k), gl.DYNAMIC_DRAW);
}

// Draws round points, each [x, y, size, opacity, hardness, warm].
// A hardness above 1 draws an ice shard at that angle.
function drawDots(list) {
  let k = 0;
  for (const p of list) {
    for (let j = 0; j < 6; j++) dotData[k++] = p[j];
    if (k > dotData.length - 6) break;
  }
  gl.useProgram(dotShader.p);
  gl.uniform2f(dotShader.u.world, worldWidth, worldHeight);
  gl.uniform1f(dotShader.u.px, pixelScale);
  gl.uniform3fv(dotShader.u.orb, orbUniforms);
  gl.bindVertexArray(dotMesh.v);
  gl.bindBuffer(gl.ARRAY_BUFFER, dotMesh.b);
  gl.bufferData(gl.ARRAY_BUFFER, dotData.subarray(0, k), gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.POINTS, 0, k / 6);
}

function drawScene(body, withGhost = state === 'play' || state === 'pause') {
  gl.clear(gl.COLOR_BUFFER_BIT);
  applyCamera();
  orbUniforms.fill(0);
  orbs.forEach((o) => {
    const i = o.kind * 3;
    orbUniforms[i] = o.x;
    orbUniforms[i + 1] = o.y;
    orbUniforms[i + 2] = o.p;
  });
  pulseUniforms.fill(-1);
  snake.pulses.forEach((p, i) => {
    pulseUniforms[i] = p;
  });
  gl.useProgram(snowShader.p);
  gl.bindVertexArray(quadMesh.v);
  gl.bindTexture(gl.TEXTURE_2D, trackTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trackCanvas);
  gl.uniform2f(snowShader.u.world, worldWidth, worldHeight);
  gl.uniform3fv(snowShader.u.orb, orbUniforms);
  gl.uniform4f(snowShader.u.air, look.aurora, look.storm, look.lake, look.dawn);
  gl.uniform1f(snowShader.u.time, time);
  gl.uniform1f(snowShader.u.sun, sun);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  drawDots(grains.map((g) => [g.x, g.y, g.s, g.a * g.f, 0.2, 0]));
  drawLights(1);
  if (look.lake > 0.02) drawFish();
  const flying = visitor && VISITORS[visitor.kind].flying;
  if (visitor && !flying) drawVisitor();
  if (withGhost && !zen) drawDots(ghostTrail());
  if (!snake.shattered) drawSnake(bendHead(body));
  if (flying) drawVisitor();
  if (look.storm > 0.02) drawStorm();
  drawLights(0.55);
  drawParticles();
}

// The lights are drawn twice: on the ice, and more faintly over the snake.
function drawLights(strength) {
  gl.useProgram(glowShader.p);
  gl.bindVertexArray(quadMesh.v);
  const u = glowShader.u;
  gl.uniform2f(u.world, worldWidth, worldHeight);
  gl.uniform1f(u.rad, 170);
  for (const o of orbs) {
    gl.uniform3fv(u.tint, o.kind ? [0.5, 0.75, 1.2] : [1.25, 0.55, 0.16]);
    gl.uniform1f(u.power, o.p * strength * (1 + Math.sin(time * 3.1 + o.a) * 0.07));
    for (const x of [o.x - worldWidth, o.x, o.x + worldWidth])
      for (const y of [o.y - worldHeight, o.y, o.y + worldHeight]) {
        if (x < -170 || y < -170 || x > worldWidth + 170 || y > worldHeight + 170) continue;
        gl.uniform2f(u.at, x, y);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
  }
}

function drawFish() {
  gl.useProgram(fishShader.p);
  gl.bindVertexArray(quadMesh.v);
  const u = fishShader.u;
  gl.uniform1i(u.base, 1);
  gl.uniform2f(u.world, worldWidth, worldHeight);
  gl.uniform1f(u.amount, look.lake);
  for (const f of fish) {
    gl.uniform1f(u.phase, f.phase);
    gl.uniform1f(u.colour, f.colour);
    const edge = f.size * 1.4;
    for (const x of [f.x - worldWidth, f.x, f.x + worldWidth])
      for (const y of [f.y - worldHeight, f.y, f.y + worldHeight]) {
        if (x < -edge || y < -edge || x > worldWidth + edge || y > worldHeight + edge) continue;
        gl.uniform4f(u.fish, x, y, f.heading, f.size);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
  }
}

// Where each crane flies in the flock: behind and beside the first one, in lengths of a bird.
const FLOCK = [
  [0, 0],
  [-1.5, 1.3],
  [-1.4, -1.4],
  [-3, 2.7],
  [-2.9, -2.6],
  [-4.4, 4],
  [-4.5, -4.1],
];

function drawVisitor() {
  const { kind, x, y, heading, phase, left } = visitor;
  const { size, flying } = VISITORS[kind];
  const u = visitorShader.u;
  gl.useProgram(visitorShader.p);
  gl.bindVertexArray(quadMesh.v);
  gl.uniform1i(u.base, 1);
  gl.uniform2f(u.world, worldWidth, worldHeight);
  gl.uniform1i(u.kind, kind);
  gl.uniform1f(u.amount, kind === 3 ? look.lake : Math.min(1, left * 2));
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  // flying visitors throw a shadow on the ice, so the shadows of all come first
  for (const shadow of flying ? [0.45, 0] : [0]) {
    gl.uniform1f(u.shadow, shadow);
    const drop = shadow ? 34 : 0;
    (kind === 4 ? FLOCK : [[0, 0]]).forEach(([ahead, side], i) => {
      const dx = (ahead * cos - side * sin) * size * 0.9;
      const dy = (ahead * sin + side * cos) * size * 0.9;
      gl.uniform1f(u.phase, phase + i * 0.7);
      gl.uniform4f(u.place, x + dx + drop * 0.6, y + dy + drop, heading, size);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
}

let stormDrift = 0;
function drawStorm() {
  gl.useProgram(stormShader.p);
  gl.bindVertexArray(quadMesh.v);
  const u = stormShader.u;
  gl.uniform1i(u.base, 1);
  gl.uniform2f(u.world, worldWidth, worldHeight);
  gl.uniform2f(u.head, ...worldToScreen(snake.x, snake.y));
  gl.uniform1f(u.drift, stormDrift);
  gl.uniform1f(u.storm, look.storm);
  gl.uniform1f(u.gust, gust());
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

// Rebuilds the ribbon, then draws it once for every screen edge it crosses.
function drawSnake(body) {
  const n = body.length;
  const pts = body.map((p, i) => {
    const q = p[2] < 80 ? 9 : 2;
    const a = body[Math.max(0, i - q)];
    const b = body[Math.min(n - 1, i + q)];
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const d = Math.hypot(dx, dy) || 1;
    return [p[0], p[1], p[2], dx / d, dy / d, bodyWidth(p[2])];
  });
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const p of pts) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const m = 60;
  const offs = [];
  for (let i = Math.ceil((-m - x1) / worldWidth); i * worldWidth + x0 < worldWidth + m; i++)
    for (let j = Math.ceil((-m - y1) / worldHeight); j * worldHeight + y0 < worldHeight + m; j++) {
      const ox = i * worldWidth;
      const oy = j * worldHeight;
      if (
        pts.some(
          (p) =>
            p[0] + ox > -m && p[0] + ox < worldWidth + m && p[1] + oy > -m && p[1] + oy < worldHeight + m,
        )
      )
        offs.push([ox, oy]);
    }
  gl.useProgram(snakeShader.p);
  const u = snakeShader.u;
  gl.uniform2f(u.world, worldWidth, worldHeight);
  gl.uniform3fv(u.orb, orbUniforms);
  gl.uniform1fv(u.pulse, pulseUniforms);
  gl.uniform1f(u.frost, frostDistance);
  gl.uniform1f(u.len, snake.length);
  const each = (c) => {
    for (const o of offs) {
      gl.uniform2f(u.off, ...o);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, c);
    }
  };
  gl.uniform1f(u.flow, flow);
  gl.uniform1f(u.time, time);
  gl.uniform1f(u.appear, snake.appear);
  gl.uniform1f(u.dawn, look.dawn);
  gl.uniform1i(u.species, chosenSnake);
  gl.uniform3f(u.glow, ...SNAKES[chosenSnake].glow);
  gl.uniform3f(u.lipColour, ...SNAKES[chosenSnake].lip);
  uploadRibbon(pts, n);
  if (flow > 0.02) {
    // The glow is much wider than the body, so it needs an even, smooth outline: evenly spaced
    // points, and narrower on tight bends, where a wide ribbon would fold over itself.
    const even = pts.filter((p, i) => p[2] >= 90 || i % 3 === 0);
    const near = (i, reach) => [even[Math.max(0, i - reach)], even[Math.min(even.length - 1, i + reach)]];
    const directions = even.map((_, i) => {
      const [a, b] = near(i, 4);
      const length = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      return [(a[0] - b[0]) / length, (a[1] - b[1]) / length];
    });
    const limit = even.map((p, i) => {
      let width = p[5] * 4.2;
      for (const reach of [3, 8]) {
        const [ax, ay] = directions[Math.max(0, i - reach)];
        const [bx, by] = directions[Math.min(even.length - 1, i + reach)];
        const [a, b] = near(i, reach);
        const bend = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
        width = Math.min(width, ((b[2] - a[2]) / Math.max(bend, 0.001)) * 0.75);
      }
      return width;
    });
    const tight = limit.map((_, i) => Math.min(...limit.slice(Math.max(0, i - 5), i + 6)));
    const glow = even.map((p, i) => {
      const around = tight.slice(Math.max(0, i - 5), i + 6);
      return [p[0], p[1], p[2], ...directions[i], around.reduce((sum, w) => sum + w, 0) / around.length];
    });
    gl.uniform1i(u.mode, 4);
    gl.uniform1f(u.wide, 1);
    uploadRibbon(glow, glow.length);
    each(glow.length * 2);
    uploadRibbon(pts, n);
  }
  if (look.lake > 0.02) {
    gl.uniform1i(u.mode, 5);
    gl.uniform1f(u.wide, 0.95 * look.lake);
    for (const [ox, oy] of offs) {
      gl.uniform2f(u.off, ox + 15, oy + 26);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
    }
  }
  gl.uniform1i(u.mode, 1);
  gl.uniform1f(u.wide, 2.1);
  each(n * 2);
  const tg = snake.tongue;
  const [x, y, , dx, dy] = pts[1];
  if (snake.mouth > 0.03) {
    // the lower jaw shows past the snout
    const reach = 10 * snake.mouth;
    const jaw = [];
    for (let d = reach; d >= -26; d -= 1.5)
      jaw.push([x + dx * d, y + dy * d, 0, dx, dy, Math.min(12.5, bodyWidth(reach - d) * 0.94)]);
    gl.uniform1i(u.mode, 3);
    gl.uniform1f(u.wide, 1);
    uploadRibbon(jaw, jaw.length);
    each(jaw.length * 2);
    uploadRibbon(pts, n);
  }
  if (tg > 0.02) {
    const l = 21 * tg;
    const wv = Math.sin(time * 34) * 0.16;
    gl.uniform1i(u.mode, 2);
    gl.uniform1f(u.wide, 1);
    for (const s of [-1, 1]) {
      const at = (d, o) => [x + dx * d - dy * o, y + dy * d + dx * o];
      const q = [
        [0, 0, 1.3],
        [l * 0.6, wv * 6, 1.1],
        [l * 0.8, wv * 9 + s * 1.8 * tg, 0.9],
        [l, wv * 12 + s * 5 * tg, 0.3],
      ];
      uploadRibbon(
        q.map(([d, o, w]) => [...at(d, o), 0, dx, dy, w]),
        4,
      );
      each(8);
    }
    uploadRibbon(pts, n);
  }
  gl.uniform1i(u.mode, 0);
  gl.uniform1f(u.wide, 1.03);
  each(n * 2);
}

function drawParticles() {
  drawDots([
    ...sparks.map((p) => [
      mod(p.x, worldWidth),
      mod(p.y, worldHeight),
      p.s,
      Math.min(1, p.l * 1.8) * (p.opacity || 1),
      p.opacity ? 0 : p.hardness || 0.1,
      p.w,
    ]),
    ...flakes
      .filter((f) => f.rarity < 0.5 + 0.5 * look.storm)
      .map((f) => [
        f.x,
        f.y,
        (4 + f.z * 6 + Math.max(0, f.z - 0.7) * 60) * (1 + look.storm * 1.6),
        (f.z > 0.7 ? 0.34 - (f.z - 0.7) * 0.75 : 0.42 + f.z * 0.4) *
          (1 + look.storm * 0.35) *
          (1 - 0.6 * sun),
        look.storm > 0.05 ? -look.storm : 0,
        0,
      ]),
  ]);
}
