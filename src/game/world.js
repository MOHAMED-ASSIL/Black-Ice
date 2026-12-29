// World size, resizing, and the snake's first position.
'use strict';

const randomSpot = () => ({ x: rand(worldWidth), y: rand(worldHeight) });

const screenResolution = () => Math.min(devicePixelRatio || 1, 2) * quality;

// Sets how many canvas pixels to draw for each pixel of the page.
function setResolution(scale) {
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  gl.viewport(0, 0, canvas.width, canvas.height);
  pixelScale = canvas.width / worldWidth;
  bakeSnow();
}

// Fits the canvas to the window. The playing area stays the same size on every screen shape.
function resizeWorld() {
  const w = innerWidth;
  const h = innerHeight;
  const area = w < 600 ? 360000 : 620000;
  if (!grains.length) createSnow(area);
  if (!w || !h) return; // the window is hidden for now
  const oldWidth = worldWidth;
  const oldHeight = worldHeight;
  worldWidth = Math.sqrt((area * w) / h);
  worldHeight = area / worldWidth;
  setResolution(screenResolution());
  const scaleX = worldWidth / oldWidth;
  const scaleY = worldHeight / oldHeight;
  for (const thing of [...orbs, ...grains, ...flakes, ...fish]) {
    thing.x *= scaleX;
    thing.y *= scaleY;
  }
  if (snake) scaleSnake(scaleX, scaleY);
  scaleVisitor(scaleX, scaleY);
}

function createSnow(area) {
  grains = Array.from({ length: Math.round(area / 2600) }, () => ({
    ...randomSpot(),
    s: 0.9 + rand() ** 3 * 2.4, // size
    a: 0.13 + rand() ** 2.5 * 0.5, // opacity
    f: 1, // how far it has faded in
  }));
  // z: how near the flake is, p: where it is in its sway, rarity: the rarest only fall in a blizzard
  flakes = Array.from({ length: reducedMotion ? 60 : Math.round(area / 1450) }, () => ({
    ...randomSpot(),
    z: rand() ** 2.4,
    p: rand(TAU),
    vx: 0,
    vy: 0,
    rarity: rand(),
  }));
}

function spawnSnake() {
  const x = worldWidth * 0.5;
  const y = worldHeight * 0.56;
  snake = {
    x,
    y,
    heading: 0,
    direction: 0,
    turnSpeed: 0,
    speed: 150,
    wavePhase: 0,
    length: START_LENGTH,
    pendingGrowth: 0,
    path: [],
    pulses: [],
    tongue: 0,
    look: 0,
    mouth: 0,
    appear: 0, // how much of the body has emerged so far
    shattered: false,
  };
  for (let i = START_LENGTH; i >= 0; i--) {
    const u = -i * 2;
    snake.path.push([x + u, y + Math.sin(u * 0.026) * 13]);
  }
  snake.y = snake.path[START_LENGTH][1];
  lastTrackX = null;
  lastGap = Infinity;
}

// Keeps the snake's course the same shape when the window changes, so no part lands on another.
function scaleSnake(scaleX, scaleY) {
  if (scaleX === 1 && scaleY === 1) return;
  snake.x *= scaleX;
  snake.y *= scaleY;
  const path = [];
  let length = 0;
  for (const [x, y] of snake.path) {
    const last = path[path.length - 1];
    const distance = last ? Math.hypot(x * scaleX - last[0], y * scaleY - last[1]) : 0;
    if (last && distance < 2) continue;
    path.push([x * scaleX, y * scaleY]);
    length += distance;
  }
  snake.path = path;
  // if the course got shorter, the tail draws in and grows back
  if (length < snake.length) {
    snake.pendingGrowth += snake.length - length;
    snake.length = length;
  }
  lastTrackX = null;
  overlapAllowed = true;
}
