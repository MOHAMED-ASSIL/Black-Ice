// Shared game state. The world wraps around: leaving one edge enters the opposite one.
'use strict';

// Resolution multiplier, lowered automatically on slow machines.
let quality = 1;
let slowFrames = 0;
let worldWidth = 1000;
let worldHeight = 640;
let pixelScale = 1;
let time = 0;
// 'ready' | 'play' | 'pause' | 'over' | 'sunrise'
let state = 'ready';
let score = 0;
let bestScore = +loadSetting('blackice.best') || 0;
let muted = loadSetting('blackice.mute') === '1';
const BODY_RADIUS = 16;
const HEAD_LENGTH = 52;
const START_LENGTH = 340;
const MAX_LENGTH = 8000;
const MAX_ZEN_LENGTH = 900;
// Set by spawnSnake(). path holds every point the head has passed.
let snake;
let orbs = [];
// Loose powder on the ground
let grains = [];
let flakes = [];
let sparks = [];
// How far the ice has spread from the head after losing.
let frostDistance = -99;
let timeSinceEnd = 0;
let orbsEaten = 0;
// 0 to 1. Rises when you play well and fades when you hesitate. Drives the glow and the music.
let flow = 0;
let flowHold = 0;
let closeCalls = 0;
// Latest distance between the head and the body.
let lastGap = Infinity;
// True after a start or a resize, until the snake is clear of itself. Such an overlap is not the player's fault.
let overlapAllowed = false;
// 'armed' | 'near' | 'done'. A new close call needs some distance first.
let closeCallStage = 'armed';
// Real seconds of slow motion left, and the current speed of time.
let slowTimer = 0;
let timeScale = 1;
// Centre in world units. zoom 1 shows the whole world.
let camera = { x: 500, y: 320, zoom: 1 };
// Zen mode: no score and no losing.
let zen = false;
let wantedAngle = null;
let heldKeys = new Set();
let touchDrag = null;
let mouse = null;
