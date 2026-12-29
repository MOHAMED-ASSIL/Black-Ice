// The journey through the night. Every few lights, the world changes.
'use strict';

const LIGHTS_PER_WORLD = 7;

// look: how strongly each effect shows (0 to 1) and the colour of the light on the snake and snow.
// Everything else is that world's twist.
const WORLDS = [
  {
    name: 'Black ice',
    note: 'The night begins',
    score: MOONLIGHT,
    look: { aurora: 0, storm: 0, lake: 0, dawn: 0, red: 1, green: 1, blue: 1 },
  },
  {
    name: 'Northern lights',
    note: 'Your glow lasts twice as long',
    score: CLAIR_DE_LUNE,
    look: { aurora: 1, storm: 0, lake: 0, dawn: 0, red: 0.78, green: 1.08, blue: 1.05 },
    glowFade: 0.5,
  },
  {
    name: 'Blizzard',
    note: 'The wind pushes you sideways',
    score: PRELUDE_C_MINOR,
    look: { aurora: 0, storm: 1, lake: 0, dawn: 0, red: 0.9, green: 0.97, blue: 1.08 },
    wind: 62,
  },
  {
    name: 'Frozen lake',
    note: 'The lights slide across the ice',
    score: GYMNOPEDIE,
    look: { aurora: 0.12, storm: 0, lake: 1, dawn: 0, red: 0.82, green: 1, blue: 1.2 },
    lightSpeed: 62,
  },
  {
    name: 'Dawn',
    note: 'Blue lights come twice as often',
    score: ARABESQUE,
    look: { aurora: 0, storm: 0, lake: 0, dawn: 1, red: 1.3, green: 1, blue: 0.88 },
    bonusEvery: 3,
  },
];

let startWorld = 0;
let world = 0;
let furthestWorld = clamp(Number(loadSetting('blackice.world')) || 0, 0, WORLDS.length - 1);
// The look on screen right now. It drifts toward the current world's look.
const look = { ...WORLDS[0].look };

const worldForLights = (lights) => (startWorld + Math.floor(lights / LIGHTS_PER_WORLD)) % WORLDS.length;

function enterWorld(index, announce) {
  if (index !== world && music) music.play(WORLDS[index].score);
  world = index;
  if (state === 'play' && !zen && world > furthestWorld) {
    furthestWorld = world;
    saveSetting('blackice.world', furthestWorld);
  }
  if (!announce) return;
  expectVisitor();
  playGlassNotes(6, 0.16);
  showCard(WORLDS[world].name, WORLDS[world].note);
}

// Large text near the top of the screen. Cards wait for the one before to finish.
let cards = [];
function showCard(title, note) {
  cards.push([title, note]);
  if (cards.length === 1) nextCard();
}

function nextCard() {
  const card = $('world-card');
  card.classList.remove('show');
  if (!cards.length) return;
  const name = document.createElement('strong');
  name.textContent = cards[0][0];
  card.replaceChildren(name, cards[0][1]);
  void card.offsetWidth; // restarts the animation
  card.classList.add('show');
}

$('world-card').onanimationend = () => {
  cards.shift();
  nextCard();
};

function clearCards() {
  cards = [];
  nextCard();
}

let lastWind = 0;
function updateLook(dt) {
  const target = WORLDS[world].look;
  if (windGain && Math.abs(look.storm - lastWind) > 0.05) {
    lastWind = look.storm;
    windGain.gain.setTargetAtTime(0.018 + 0.075 * look.storm, audio.currentTime, 0.4);
  }
  for (const key in look) look[key] += (target[key] - look[key]) * Math.min(1, dt * 0.8);
}

// Gusts rise and fall. The snow shows them, so they never come as a surprise.
const gust = () => 0.35 + 0.65 * Math.max(0, Math.sin(time * 0.9)) ** 2;
const windSpeed = () => (state === 'play' ? (WORLDS[world].wind || 0) * look.storm * gust() : 0);
