// Snake body, steering, movement and self-collision.
'use strict';

// Body half-width along the snake: [distance from the snout in head lengths, width]
const BODY_PROFILE = [
  [0, 0],
  [0.02, 0.26],
  [0.07, 0.47],
  [0.16, 0.66],
  [0.3, 0.84],
  [0.48, 1.0],
  [0.68, 1.13],
  [0.86, 1.05],
  [1.12, 0.86],
  [1.5, 0.8],
  [2.6, 0.97],
  [4, 1],
];
function bodyWidth(s) {
  const t = s / HEAD_LENGTH;
  let k = 1;
  if (t < 4) {
    let i = 1;
    while (BODY_PROFILE[i][0] < t) i++;
    const a = BODY_PROFILE[i - 1];
    const b = BODY_PROFILE[i];
    let u = (t - a[0]) / (b[0] - a[0]);
    if (i > 3) u = u * u * (3 - 2 * u);
    k = a[1] + (b[1] - a[1]) * u;
  }
  const e = clamp((snake.length - s) / (snake.length * 0.42), 0, 1);
  k *= s > HEAD_LENGTH * 1.4 ? Math.pow(e, 0.62) : 1;
  for (const p of snake.pulses) {
    const d = (s - p) / 22;
    k += 0.3 * Math.exp(-d * d) * Math.min(1, e * 2) * clamp((s - 34) / 46, 0, 1);
  }
  k *= 1 + 0.13 * snake.mouth * Math.exp(-(((s - 30) / 14) ** 2)); // jaws spread
  return k * BODY_RADIUS * (1 + 0.02 * Math.sin(time * 2 - s * 0.01));
}

function sampleBody() {
  // walk back along the travelled path, giving evenly spaced points
  const o = [];
  const p = snake.path;
  let i = p.length - 1;
  let x = snake.x;
  let y = snake.y;
  let s = 0;
  let next = 0;
  while (i >= 0 && next <= snake.length) {
    const dx = p[i][0] - x;
    const dy = p[i][1] - y;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) {
      i--;
      continue;
    }
    if (s + d < next) {
      s += d;
      x = p[i][0];
      y = p[i][1];
      i--;
      continue;
    }
    const u = (next - s) / d;
    o.push([x + dx * u, y + dy * u, next]);
    next += next < 90 ? 1.6 : 5;
  }
  return o;
}

// Turns toward the mouse, finger or keys. Before a game starts, it follows the light by itself.
function steerSnake(dt) {
  let t = null;
  if (state === 'play') {
    const kx = (heldKeys.has('r') ? 1 : 0) - (heldKeys.has('l') ? 1 : 0);
    const ky = (heldKeys.has('d') ? 1 : 0) - (heldKeys.has('u') ? 1 : 0);
    if (kx || ky) {
      t = Math.atan2(ky, kx);
      wantedAngle = t;
    } else if (touchDrag && touchDrag.a != null) t = touchDrag.a;
    else if (mouse && mouse.on) {
      const [mx, my] = screenToWorld(mouse.x, mouse.y);
      const dx = mx - mod(snake.x, worldWidth);
      const dy = my - mod(snake.y, worldHeight);
      if (Math.hypot(dx, dy) > 26) t = Math.atan2(dy, dx);
    } else t = wantedAngle;
  } else if (openView() === 'chooser') {
    // glide around the open upper half while a panel covers the lower half
    const x = worldWidth * (0.5 + 0.2 * Math.sin(time * 0.55));
    const y = worldHeight * (0.27 + 0.1 * Math.cos(time * 0.8));
    t = Math.atan2(wrapDelta(y - snake.y, worldHeight), wrapDelta(x - snake.x, worldWidth));
  } else if (state === 'sunrise') {
    t = -0.35 + 0.6 * Math.sin(time * 0.4); // a long, easy glide
  } else if (orbs[0]) {
    t = Math.atan2(wrapDelta(orbs[0].y - snake.y, worldHeight), wrapDelta(orbs[0].x - snake.x, worldWidth));
  }
  let turn = 0;
  if (t != null) {
    const d = Math.atan2(Math.sin(t - snake.heading), Math.cos(t - snake.heading));
    turn = clamp(d * 7, -1, 1) * (state === 'play' ? 4.3 + snake.speed * 0.004 : 2);
  }
  snake.turnSpeed += (turn - snake.turnSpeed) * Math.min(1, dt * 14);
  snake.heading += snake.turnSpeed * dt;
}

// Laps around the world add up, and very large positions would blur the scales. This takes whole laps off.
function removeLaps() {
  const x = Math.floor(snake.x / worldWidth) * worldWidth;
  const y = Math.floor(snake.y / worldHeight) * worldHeight;
  if (Math.abs(x) < worldWidth * 8 && Math.abs(y) < worldHeight * 8) return;
  snake.x -= x;
  snake.y -= y;
  snake.path = snake.path.map((point) => [point[0] - x, point[1] - y]);
  if (lastTrackX == null) return;
  lastTrackX -= x;
  lastTrackY -= y;
}

function moveSnake(dt) {
  const target = state !== 'play' ? 120 : zen ? 170 : Math.min(330, 205 + orbsEaten * 3);
  snake.speed += (target - snake.speed) * Math.min(1, dt * 2);
  steerSnake(dt);
  const st = snake.speed * dt;
  snake.wavePhase += st * 0.034;
  const a =
    snake.heading + Math.cos(snake.wavePhase) * 0.36 * (1 - Math.min(0.75, Math.abs(snake.turnSpeed) * 0.2));
  snake.direction = a;
  // the side-to-side wave is real motion, so the body slithers along its own track
  snake.x += Math.cos(a) * st + windSpeed() * dt;
  snake.y += Math.sin(a) * st + windSpeed() * 0.25 * dt;
  const l = snake.path[snake.path.length - 1];
  if (Math.hypot(l[0] - snake.x, l[1] - snake.y) > 2) {
    snake.path.push([snake.x, snake.y]);
    const max = ((snake.length + 160) / 1.9) | 0;
    if (snake.path.length > max + 200) {
      snake.path.splice(0, snake.path.length - max);
      removeLaps();
    }
  }
  if (snake.pendingGrowth > 0) {
    const g = Math.min(snake.pendingGrowth, st * 0.5);
    snake.pendingGrowth -= g;
    snake.length += g;
  }
  snake.pulses = snake.pulses.map((p) => p + dt * 330).filter((p) => p < snake.length);
}

// Smallest gap between the head and the body; below zero means they touch. The neck is skipped.
function bodyClearance(body) {
  const hx = snake.x - Math.cos(snake.direction) * 9;
  const hy = snake.y - Math.sin(snake.direction) * 9;
  let gap = Infinity;
  for (const [x, y, s] of body) {
    if (s < 125 || s > snake.length - 14) continue;
    const distance = Math.hypot(wrapDelta(x - hx, worldWidth), wrapDelta(y - hy, worldHeight));
    gap = Math.min(gap, distance - bodyWidth(s) * 0.82 - 8);
  }
  return gap;
}

// The head looks toward a nearby light, less so when the body is close, so near misses look fair.
// The mouth opens just before swallowing it.
function updateHead(dt) {
  let look = 0;
  let mouth = 0;
  let nearest = 230;
  for (const orb of orbs) {
    const dx = wrapDelta(orb.x - snake.x, worldWidth);
    const dy = wrapDelta(orb.y - snake.y, worldHeight);
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) - snake.direction;
    const side = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (distance > nearest || Math.abs(side) > 1.9) continue;
    nearest = distance;
    look = clamp(side * 0.35, -0.24, 0.24) * clamp((lastGap - 14) / 40, 0, 1);
    if (distance < 95 && Math.abs(side) < 1.1) mouth = 1;
  }
  snake.look += (look - snake.look) * Math.min(1, dt * 6);
  snake.mouth += (mouth - snake.mouth) * Math.min(1, dt * (mouth ? 13 : 10));
}

// Bends the first part of the body so the head can turn without changing the path.
function bendHead(body) {
  const neck = body.find((p) => p[2] >= 72);
  if (!neck) return body;
  return body.map((p) => {
    if (p[2] >= 72) return p;
    const angle = snake.look * (1 - p[2] / 72);
    const dx = p[0] - neck[0];
    const dy = p[1] - neck[1];
    return [
      neck[0] + dx * Math.cos(angle) - dy * Math.sin(angle),
      neck[1] + dx * Math.sin(angle) + dy * Math.cos(angle),
      p[2],
    ];
  });
}
