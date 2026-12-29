// A gentle camera that leans in for close calls and for the ending.
'use strict';

function updateCamera(dt) {
  const zoom = reducedMotion ? 1 : state === 'over' ? 1.45 : slowTimer > 0 ? 1.08 : 1;
  camera.zoom += (zoom - camera.zoom) * Math.min(1, dt * (state === 'over' ? 1.6 : slowTimer > 0 ? 7 : 2.4));
  const x = mod(snake.x, worldWidth);
  const y = mod(snake.y, worldHeight);
  const follow = camera.zoom < 1.004 ? 1 : Math.min(1, dt * 3);
  camera.x += (x - camera.x) * follow;
  camera.y += (y - camera.y) * follow;
}

// Tells every shader where the camera is and what the light is like.
function applyCamera() {
  const x = (camera.x / worldWidth) * 2 - 1;
  const y = 1 - (camera.y / worldHeight) * 2;
  for (const shader of [snowShader, dotShader, glowShader, snakeShader, fishShader, visitorShader]) {
    gl.useProgram(shader.p);
    gl.uniform3f(shader.u.cam, x, y, camera.zoom);
    gl.uniform3f(shader.u.moon, look.red + 0.35 * sun, look.green + 0.12 * sun, look.blue);
  }
}

// Positions on screen run from 0 to 1.
const worldToScreen = (x, y) => [
  (mod(x, worldWidth) * camera.zoom - camera.x * (camera.zoom - 1)) / worldWidth,
  (mod(y, worldHeight) * camera.zoom - camera.y * (camera.zoom - 1)) / worldHeight,
];
const screenToWorld = (x, y) => [
  (x * worldWidth + camera.x * (camera.zoom - 1)) / camera.zoom,
  (y * worldHeight + camera.y * (camera.zoom - 1)) / camera.zoom,
];
