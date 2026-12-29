// The ending: after Dawn, the sun comes up. Then the night can begin again.
'use strict';

const SUNRISE_SECONDS = 6.5; // before the buttons appear

let sunriseSeen = loadSetting('blackice.sunrise') === '1';
let sunriseThisGame = false;
let sunriseTime = 0;
// How far the sun is up, from 0 to 1.
let sun = 0;

// The first time you finish Dawn, and later once in every game that crosses all five worlds.
const isSunriseDue = () =>
  !zen &&
  !sunriseThisGame &&
  world === WORLDS.length - 1 &&
  worldForLights(orbsEaten) !== world &&
  (!sunriseSeen || orbsEaten >= LIGHTS_PER_WORLD * WORLDS.length);

function startSunrise() {
  sunriseSeen = true;
  sunriseThisGame = true;
  saveSetting('blackice.sunrise', '1');
  sunriseTime = 0;
  slowTimer = 0;
  $('end-title').textContent = 'Morning';
  $('end-text').textContent =
    `You crossed the night. ${count(orbsEaten, 'light')}, ${count(score, 'point')}.`;
  $('end-news').textContent = '';
  clearCards();
  setState('sunrise');
  playGlassNotes(8, 0.2);
}

function updateSunrise(dt) {
  sun += ((state === 'sunrise' ? 1 : 0) - sun) * Math.min(1, dt * (state === 'sunrise' ? 0.45 : 1.2));
  if (state !== 'sunrise') return;
  sunriseTime += dt;
  if (sunriseTime > SUNRISE_SECONDS) document.body.classList.add('done');
}
