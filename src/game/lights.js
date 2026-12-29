// The lights: where they appear, how they drift, and when the snake reaches them.
'use strict';

const SWALLOW_DISTANCE = 25;

// Creates a light in open space. kind 0 is a normal light, kind 1 is the blue bonus.
function createOrb(kind) {
  let best = null;
  let bestRoom = -1;
  for (let i = 0; i < 24; i++) {
    const x = rand(50, worldWidth - 50);
    const y = rand(state === 'ready' ? worldHeight * 0.5 : 80, worldHeight - 50);
    const distanceTo = (px, py) => Math.hypot(wrapDelta(x - px, worldWidth), wrapDelta(y - py, worldHeight));
    let room = Math.min(260, distanceTo(snake.x, snake.y));
    for (let j = 0; j < snake.path.length; j += 8) room = Math.min(room, 2.2 * distanceTo(...snake.path[j]));
    if (room > bestRoom) {
      bestRoom = room;
      best = { x, y };
    }
  }
  // p: brightness, a: direction of drift, life: seconds left
  return { ...best, kind, p: 0, a: rand(TAU), life: kind ? 9 : 1e9 };
}

function updateOrbs(dt) {
  const drift = 9 + look.lake * ((WORLDS[world].lightSpeed || 9) - 9);
  for (const orb of [...orbs]) {
    orb.life -= dt;
    if (orb.life <= 0) {
      orbs = orbs.filter((other) => other !== orb);
      continue;
    }
    const brightness = Math.min(1, orb.life / 1.5);
    orb.p += (brightness - orb.p) * Math.min(1, dt * 3);
    orb.a += rand(-1, 1) * dt * (4 - 3 * look.lake);
    const speed = orb.kind ? 46 : drift;
    orb.x = mod(orb.x + Math.cos(orb.a) * speed * dt, worldWidth);
    orb.y = mod(orb.y + Math.sin(orb.a) * speed * dt, worldHeight);
    const dx = wrapDelta(orb.x - snake.x, worldWidth);
    const dy = wrapDelta(orb.y - snake.y, worldHeight);
    if (state !== 'over' && Math.hypot(dx, dy) < SWALLOW_DISTANCE) swallowOrb(orb);
  }
}
