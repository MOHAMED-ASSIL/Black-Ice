// The seven lights of each world, shown as the seven stars of the Big Dipper.
'use strict';

// From the end of the handle to the far corner of the bowl.
const DIPPER = [
  [6, 14],
  [34, 6],
  [57, 17],
  [82, 26],
  [89, 50],
  [127, 52],
  [134, 24],
];
const SHINE_TIME = 1700; // milliseconds the finished constellation stays

function drawConstellation() {
  const line = ([x1, y1], [x2, y2], name) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pathLength="1" class="${name}" />`;
  const pairs = DIPPER.slice(1).map((star, i) => [DIPPER[i], star]);
  const closing = [DIPPER[6], DIPPER[3]]; // completes the bowl
  const star = ([x, y]) => `<g class="star" style="transform-origin: ${x}px ${y}px">
      <circle cx="${x}" cy="${y}" r="11" fill="url(#star-glow)" />
      <circle cx="${x}" cy="${y}" r="2.4" />
    </g>`;
  $('progress').innerHTML = `<svg viewBox="0 0 140 60">
    <radialGradient id="star-glow">
      <stop offset="0" stop-color="#ffa54a" stop-opacity="0.8" />
      <stop offset="1" stop-color="#ff9a3c" stop-opacity="0" />
    </radialGradient>
    ${[...pairs, closing].map(([a, b]) => line(a, b, 'outline')).join('')}
    ${pairs.map(([a, b]) => line(a, b, 'link')).join('')}
    ${line(...closing, 'link closing')}
    ${DIPPER.map(star).join('')}
  </svg>`;
}

// Lights one star for each light swallowed in this world. After the last, the whole shape shines.
let shineTimer;
function showProgress() {
  const lit = orbsEaten % LIGHTS_PER_WORLD;
  const progress = $('progress');
  progress.querySelectorAll('.star').forEach((star, i) => star.classList.toggle('filled', i < lit));
  progress.querySelectorAll('.link').forEach((link, i) => link.classList.toggle('filled', i < lit - 1));
  clearTimeout(shineTimer);
  progress.classList.toggle('complete', orbsEaten > 0 && lit === 0);
  shineTimer = setTimeout(() => progress.classList.remove('complete'), SHINE_TIME);
}

drawConstellation();
