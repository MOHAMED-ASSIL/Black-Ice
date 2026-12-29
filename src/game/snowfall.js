// Falling flakes, loose powder and sparks.
'use strict';

// Throws out a burst of small particles.
function emitSparks(x, y, n, sp, warm) {
  for (let i = 0; i < n; i++) {
    const a = rand(TAU);
    const v = sp * rand() ** 0.6;
    sparks.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      l: rand(0.4, 1.1),
      s: rand(1.2, 3.4),
      w: warm ? 1 : 0,
    });
  }
}

// A faint cloud of breath in the cold air.
function breathe() {
  const x = Math.cos(snake.direction + snake.look);
  const y = Math.sin(snake.direction + snake.look);
  for (let i = 0; i < 9; i++) {
    const speed = snake.speed * 0.75 + rand(10, 70);
    sparks.push({
      x: snake.x + x * 8,
      y: snake.y + y * 8,
      vx: x * speed + rand(-16, 16),
      vy: y * speed + rand(-16, 16),
      l: rand(0.7, 1.5),
      s: rand(5, 9),
      w: 0,
      opacity: 0.085,
      growth: rand(16, 30),
    });
  }
}

// The frozen snake bursts into ice and powder.
function shatterSnake(body) {
  for (const [x, y, s] of body) {
    const width = bodyWidth(s);
    for (let i = 0; i < (s < 90 ? 2 : 5); i++) {
      const angle = rand(TAU);
      const out = rand();
      const shard = rand() < 0.3;
      const speed = 15 + rand() ** 2 * (shard ? 260 : 150);
      sparks.push({
        x: x + Math.cos(angle) * width * out,
        y: y + Math.sin(angle) * width * out,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 12,
        l: rand(0.7, 2.4),
        s: shard ? rand(7, 18) : rand(1, 3.2),
        w: 0,
        hardness: shard ? 1.01 + rand(0.98) : 0.2,
        spin: shard ? rand(-0.35, 0.35) : 0,
      });
    }
  }
}

function updateSnowfall(dt) {
  const hx = snake.x - Math.cos(snake.direction) * 24;
  const hy = snake.y - Math.sin(snake.direction) * 24;
  const cx = Math.cos(snake.direction);
  const cy = Math.sin(snake.direction);
  const moving = state !== 'over';
  for (const g of grains) {
    if (g.f < 1) g.f = Math.min(1, g.f + dt * 0.7);
    if (!moving) continue;
    const dx = wrapDelta(g.x - hx, worldWidth);
    const dy = wrapDelta(g.y - hy, worldHeight);
    if (dx * dx + dy * dy > 1800) continue;
    const lat = dx * -cy + dy * cx;
    const d = Math.hypot(dx, dy);
    if (d < 25) {
      const k = (lat < 0 ? -1 : 1) * (25 - d) * (0.45 + rand(0.35));
      g.x = mod(g.x - cy * k + cx * 0.6, worldWidth);
      g.y = mod(g.y + cx * k + cy * 0.6, worldHeight);
      if (rand() < dt * 3)
        sparks.push({
          x: g.x,
          y: g.y,
          vx: -cy * k * 5 + cx * 40,
          vy: cx * k * 5 + cy * 40,
          l: rand(0.3, 0.8),
          s: g.s,
          w: 0,
        });
    }
  }
  // fresh snow slowly covers old tracks
  for (let n = Math.floor(85 * dt + rand()); n > 0; n--)
    Object.assign(grains[Math.floor(rand(grains.length))], randomSpot(), { f: 0 });
  if (moving) {
    pressTrack(dt);
    if (rand() < snake.speed * dt * 0.16) {
      const sd = rand() < 0.5 ? -1 : 1;
      sparks.push({
        x: hx - cy * sd * 19,
        y: hy + cx * sd * 19,
        vx: -cy * sd * rand(20, 70) + cx * 30,
        vy: cx * sd * rand(20, 70) + cy * 30,
        l: rand(0.3, 0.9),
        s: rand(1, 2.6),
        w: 0,
      });
    }
  }
  for (const f of flakes) {
    const sp = 20 + f.z * 80;
    const dx = wrapDelta(f.x - snake.x, worldWidth);
    const dy = wrapDelta(f.y - snake.y, worldHeight);
    const d2 = dx * dx + dy * dy;
    if (moving && d2 < 5200) {
      const k = (1 - d2 / 5200) * snake.speed * 2.2 * dt;
      f.vx += (dx / Math.sqrt(d2 + 1) + cx * 0.6) * k;
      f.vy += (dy / Math.sqrt(d2 + 1) + cy * 0.6) * k;
    }
    f.vx *= 1 - dt * 1.8;
    f.vy *= 1 - dt * 1.8;
    if (!reducedMotion) {
      f.x +=
        (Math.sin(time * 0.35 + f.p) * 14 +
          9 +
          f.z * 26 +
          f.vx +
          look.storm * (170 + 330 * gust()) * (0.55 + f.z)) *
        dt;
      f.y += (sp * (1 + look.storm * 0.9) + f.vy) * dt;
    }
    if (f.y > worldHeight + 30) {
      f.y = -30;
      f.x = rand(worldWidth);
    }
    if (f.x > worldWidth + 30) f.x = -30;
    if (f.x < -30) f.x = worldWidth + 30;
  }
  for (const p of sparks) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 2.6;
    p.vy *= 1 - dt * 2.6;
    p.s += (p.growth || 0) * dt;
    if (p.spin) p.hardness = 1.01 + mod(p.hardness - 1.01 + p.spin * dt, 0.98);
    p.l -= dt;
  }
  sparks = sparks.filter((p) => p.l > 0).slice(-3500);
}
