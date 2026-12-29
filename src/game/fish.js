// Fish under the frozen lake. They drift toward the lights and dart away from the snake.
'use strict';

const fish = Array.from({ length: 9 }, () => ({
  x: rand(1000),
  y: rand(640),
  heading: rand(TAU),
  speed: 20,
  size: rand(20, 40),
  phase: rand(TAU),
  colour: rand(),
}));

function updateFish(dt) {
  if (look.lake < 0.02) return;
  for (const f of fish) {
    const away = [wrapDelta(f.x - snake.x, worldWidth), wrapDelta(f.y - snake.y, worldHeight)];
    const scared = Math.hypot(...away) < 120;
    let wanted = f.heading + Math.sin(time * 0.5 + f.phase) * 0.6;
    if (scared) wanted = Math.atan2(away[1], away[0]);
    else if (orbs[0]) {
      const dx = wrapDelta(orbs[0].x - f.x, worldWidth);
      const dy = wrapDelta(orbs[0].y - f.y, worldHeight);
      const distance = Math.hypot(dx, dy);
      // circle the light rather than crowd onto it
      if (distance < 300) wanted = Math.atan2(dy, dx) + (distance < 90 ? 1.7 : 0.3);
    }
    const turn = Math.atan2(Math.sin(wanted - f.heading), Math.cos(wanted - f.heading));
    f.heading += turn * Math.min(1, dt * (scared ? 5 : 0.9));
    f.speed += ((scared ? 170 : 22 + f.size * 0.3) - f.speed) * Math.min(1, dt * (scared ? 6 : 1.2));
    f.phase += dt * (3 + f.speed * 0.08);
    f.x = mod(f.x + Math.cos(f.heading) * f.speed * dt, worldWidth);
    f.y = mod(f.y + Math.sin(f.heading) * f.speed * dt, worldHeight);
  }
}
