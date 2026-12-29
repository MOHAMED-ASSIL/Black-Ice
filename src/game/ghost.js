// The ghost: a faint streak that repeats the course of your best game while you play.
'use strict';

const GHOST_STEP = 0.1; // seconds between two recorded positions
const GHOST_TRAIL = 2.2; // seconds of course visible behind the ghost
const MAX_GHOST_POINTS = 9000; // fifteen minutes
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Seconds played in this game, the course so far, and the ghost it runs against.
let runTime = 0;
let course = [];
let rival = [];

// Positions run from 0 to 1, so a ghost fits every window. Each one is saved as two characters per axis.
const encodeCourse = (points) =>
  points
    .flat()
    .map((value) => {
      const n = Math.floor(value * 4096);
      return DIGITS[n >> 6] + DIGITS[n & 63];
    })
    .join('');

const decodeCourse = (text) =>
  (text.match(/.{4}/g) || []).map((part) => {
    const [a, b, c, d] = [...part].map((digit) => DIGITS.indexOf(digit));
    return [(a * 64 + b) / 4096, (c * 64 + d) / 4096];
  });

function loadGhost() {
  const [, points, text] = /^(\d+):([A-Za-z0-9+/]+)$/.exec(loadSetting('blackice.ghost') || '') || [];
  return text ? { score: Number(points), course: decodeCourse(text) } : { score: 0, course: [] };
}
let ghost = loadGhost();

function startCourse() {
  runTime = 0;
  course = [];
  rival = ghost.course;
}

function saveGhost() {
  if (score <= ghost.score) return;
  ghost = { score, course };
  saveSetting('blackice.ghost', `${score}:${encodeCourse(course)}`);
}

function updateGhost(dt) {
  if (state !== 'play' || zen) return;
  const end = (rival.length - 1) * GHOST_STEP;
  const wasRunning = runTime < end;
  runTime += dt;
  while (course.length * GHOST_STEP <= runTime && course.length < MAX_GHOST_POINTS)
    course.push([mod(snake.x / worldWidth, 1), mod(snake.y / worldHeight, 1)]);
  if (!wasRunning || runTime < end) return;
  const [x, y] = rival[rival.length - 1];
  emitSparks(x * worldWidth, y * worldHeight, 26, 90, 0);
  showPopup('Your ghost ended here', x * worldWidth, y * worldHeight);
}

// Where the ghost was at a moment of its game, or null.
function ghostAt(t) {
  const i = Math.floor(t / GHOST_STEP);
  if (i < 0 || i + 1 >= rival.length) return null;
  const [x, y] = rival[i];
  const dx = wrapDelta(rival[i + 1][0] - x, 1);
  const dy = wrapDelta(rival[i + 1][1] - y, 1);
  if (Math.hypot(dx * worldWidth, dy * worldHeight) > 90) return null; // it jumped, after a sunrise
  const u = t / GHOST_STEP - i;
  return [mod(x + dx * u, 1) * worldWidth, mod(y + dy * u, 1) * worldHeight];
}

// Soft dots, close enough together to look like one streak.
function ghostTrail() {
  const dots = [];
  for (let age = 0; age < GHOST_TRAIL; age += 0.02) {
    const at = ghostAt(runTime - age);
    const strength = (1 - age / GHOST_TRAIL) ** 1.5;
    if (at) dots.push([...at, 12 + 16 * strength, 0.1 * strength, 0, 0]);
  }
  const head = ghostAt(runTime);
  if (head) dots.push([...head, 30, 0.3, 0, 0], [...head, 10, 0.4, 0, 0]);
  return dots;
}
