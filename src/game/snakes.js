// The snakes you can play as, and how each one is earned.
'use strict';

let totalLights = Number(loadSetting('blackice.lights')) || 0;
let mostCloseCalls = Number(loadSetting('blackice.close')) || 0;

// The scales of each snake are painted in src/render/shaders/snake.js, by position in this list.
// glow: colour of the light between the scales. lip: colour of the mouth's edge.
const SNAKES = [
  {
    name: 'Green tree python',
    glow: [0.04, 0.95, 0.62],
    lip: [0.62, 0.7, 0.24],
    earned: () => true,
  },
  {
    name: 'Ivory python',
    glow: [1, 0.62, 0.14],
    lip: [0.95, 0.8, 0.55],
    earned: () => totalLights >= 75,
    goal: () => `Swallow 75 lights over all your games. ${totalLights} so far`,
  },
  {
    name: 'Coral snake',
    glow: [1, 0.2, 0.08],
    lip: [0.75, 0.55, 0.14],
    earned: () => mostCloseCalls >= 3,
    goal: () => 'Make 3 close calls in one game',
  },
  {
    name: 'Blue viper',
    glow: [0.1, 0.6, 1],
    lip: [0.2, 0.6, 0.75],
    earned: () => furthestWorld >= WORLDS.length - 1,
    goal: () => 'Reach the last world, Dawn',
  },
];

let chosenSnake = Number(loadSetting('blackice.snake')) || 0;
if (!SNAKES[chosenSnake] || !SNAKES[chosenSnake].earned()) chosenSnake = 0;

const earnedSnakes = () => SNAKES.filter((kind) => kind.earned());

// Snakes whose arrival has already been shown, as a list of positions such as "0,2".
const seenSnakes = new Set(
  [0, ...(loadSetting('blackice.seen') || '').split(',').map(Number)].filter((n) => SNAKES[n]),
);

// The moment a snake is earned, you become it.
function welcomeNewSnakes() {
  if (zen) return;
  SNAKES.forEach((kind, index) => {
    if (!kind.earned() || seenSnakes.has(index)) return;
    seenSnakes.add(index);
    saveSetting('blackice.seen', [...seenSnakes].join());
    chosenSnake = index;
    saveSetting('blackice.snake', index);
    showCard(kind.name, 'You earned a new snake');
    for (const [x, y] of sampleBody().filter((_, i) => i % 6 === 0)) emitSparks(x, y, 3, 90, 1);
    playGlassNotes(6, 0.22);
  });
}
