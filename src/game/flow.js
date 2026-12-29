// Starting, pausing, scoring and ending a game.
'use strict';

const CLOSE_CALL_POINTS = 2;
// From this much flow, ordinary lights are worth double.
const DOUBLE_POINTS_FLOW = 0.75;

// Changes the game state. The CSS shows and hides screens using the body class.
const setState = (m) => {
  state = m;
  updateMusicMood();
  document.body.className = m;
  showMenu();
  document.body.classList.toggle('zen', zen && (m === 'play' || m === 'pause'));
  $('play-button').textContent = m === 'ready' ? 'Play' : m === 'over' ? 'Play again' : 'Keep going';
};

// The endings play out before a click or key can begin the next game.
function canStart() {
  if (state === 'over') return snake.shattered;
  if (state === 'sunrise') return sunriseTime > SUNRISE_SECONDS;
  return state !== 'play';
}

let earnedBefore = [];

function resetLength() {
  snake.length = Math.min(snake.length, START_LENGTH);
  snake.pendingGrowth = 0;
}

function startGame() {
  if (openView()) setView(null);
  if (!canStart()) return;
  startAudio();
  wantedAngle = null;
  heldKeys.clear();
  if (mouse) mouse.on = false;
  const fresh = state === 'ready' || state === 'over';
  const afterSunrise = state === 'sunrise';
  if (state === 'over') {
    spawnSnake();
    orbs = [createOrb(0)];
  }
  if (fresh) {
    enterWorld(startWorld);
    earnedBefore = earnedSnakes();
    score = 0;
    orbsEaten = 0;
    closeCalls = 0;
    closeCallStage = 'armed';
    slowTimer = 0;
    flowHold = 0;
    frostDistance = -99;
    $('score').textContent = 0;
    $('score').classList.remove('show');
    lastGap = Infinity;
    overlapAllowed = true;
    resetLength();
    sunriseThisGame = false;
    visitor = null;
    expectVisitor();
    startCourse();
    showProgress();
    clearCards();
  }
  setState('play');
  if (afterSunrise) {
    overlapAllowed = true;
    orbs = [createOrb(0)];
    enterWorld(worldForLights(orbsEaten), true);
  }
  welcomeNewSnakes();
  $('play-button').blur();
}

function togglePause() {
  if (state === 'play') setState('pause');
  else if (state === 'pause') startGame();
}

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Saves what this game achieved. Returns whether it is a new best score.
function recordResult() {
  if (zen) return false;
  saveGhost();
  if (score <= bestScore) return false;
  bestScore = score;
  saveSetting('blackice.best', bestScore);
  return true;
}

// Back to the title from the pause menu.
function leaveGame() {
  recordResult();
  goToTitle();
}

// A new game straight from the pause menu.
function restartGame() {
  recordResult();
  spawnSnake();
  orbs = [createOrb(0)];
  flow = 0;
  setState('ready');
  startGame();
}

function goToTitle() {
  if (state === 'over') {
    spawnSnake();
    frostDistance = -99;
  }
  slowTimer = 0;
  resetLength();
  orbs = orbs.filter((orb) => orb.kind === 0);
  setState('ready');
  if (!orbs.length) orbs = [createOrb(0)];
  enterWorld(startWorld);
}

function endGame() {
  slowTimer = 0;
  snake.mouth = 0;
  const isBest = recordResult();
  setState('over');
  timeSinceEnd = 0;
  frostDistance = 0;
  playFreezeSound();
  emitSparks(snake.x, snake.y, 46, 190, 0);
  $('end-title').textContent = isBest ? 'Your best yet' : 'Frozen';
  $('end-text').textContent =
    `${count(score, 'point')} from ${count(orbsEaten, 'light')}` +
    (closeCalls ? ` and ${count(closeCalls, 'close call')}` : '') +
    (isBest || !bestScore ? '' : `. Your best is ${bestScore}`);
  const newSnakes = earnedSnakes().filter((kind) => !earnedBefore.includes(kind));
  $('end-news').textContent = newSnakes.length
    ? `You earned the ${newSnakes.map((kind) => kind.name.toLowerCase()).join(' and the ')}`
    : '';
}

// After the ice has covered the whole body, it breaks apart.
function updateEnding(dt, body) {
  timeSinceEnd += dt;
  frostDistance += dt * Math.max(620, snake.length * 1.4);
  if (!snake.shattered && frostDistance > snake.length + 330) {
    shatterSnake(body);
    snake.shattered = true;
    snake.shatterTime = timeSinceEnd;
    playFreezeSound();
    playGlassNotes(6, 0.2);
  }
  if (snake.shattered && timeSinceEnd > snake.shatterTime + 0.35) document.body.classList.add('done');
}

// Small text that rises from a point in the world and fades.
function showPopup(text, x, y) {
  const [left, top] = worldToScreen(x, y);
  const popup = document.createElement('span');
  popup.textContent = text;
  popup.style.left = `${clamp(left * 100, 8, 92)}%`;
  popup.style.top = `${clamp(top * 100, 12, 94)}%`;
  popup.onanimationend = () => popup.remove();
  $('popups').append(popup);
}

// The score shows for a moment when it changes, then leaves the screen to the snake.
let scoreTimer;
function addPoints(points) {
  score += points;
  $('score').textContent = score;
  $('score').classList.add('show');
  clearTimeout(scoreTimer);
  scoreTimer = setTimeout(() => $('score').classList.remove('show'), 1300);
}

function addFlow(amount) {
  flow = Math.min(1, flow + amount);
  flowHold = 2.2;
}

// Flow holds for a moment after each light, then drains.
let lastMusicFlow = 0;
function updateFlow(dt) {
  if (state === 'sunrise') flow = Math.min(1, flow + dt * 0.3);
  else if (state !== 'play') flow = Math.max(0, flow - dt * 0.9);
  else if ((flowHold -= dt) < 0) flow = Math.max(0, flow - dt * 0.15 * (WORLDS[world].glowFade || 1));
  if (music && Math.abs(flow - lastMusicFlow) > 0.04) {
    lastMusicFlow = flow;
    music.setFlow(flow);
    updateMusicMood();
  }
}

// Ends the game when the head touches the body.
function checkTouch(body) {
  lastGap = bodyClearance(body);
  if (overlapAllowed) {
    overlapAllowed = lastGap < 22;
    closeCallStage = 'armed';
  } else if (lastGap < 0) endGame();
  else checkCloseCall(lastGap);
}

// Skimming past your own body slows time. You are paid only once you are safely clear.
function checkCloseCall(gap) {
  if (closeCallStage === 'armed' && gap < 15) {
    closeCallStage = 'near';
    slowTimer = 0.6;
    updateMusicMood();
  } else if (closeCallStage === 'near' && gap > 22) {
    closeCallStage = 'done';
    closeCalls++;
    if (closeCalls > mostCloseCalls) {
      mostCloseCalls = closeCalls;
      saveSetting('blackice.close', mostCloseCalls);
    }
    addPoints(CLOSE_CALL_POINTS);
    addFlow(0.22);
    emitSparks(snake.x, snake.y, 22, 150, 0);
    playGlassNotes(3, 0.24);
    showPopup(`Close! +${CLOSE_CALL_POINTS}`, snake.x, snake.y - 34);
    welcomeNewSnakes();
  } else if (closeCallStage === 'done' && gap > 48) closeCallStage = 'armed';
}

function updateSlowMotion(dt) {
  if (slowTimer > 0 && (slowTimer -= dt) <= 0) {
    slowTimer = 0;
    updateMusicMood();
  }
  timeScale += ((slowTimer > 0 ? 0.32 : 1) - timeScale) * Math.min(1, dt * (slowTimer > 0 ? 16 : 5));
}

// Scores a light, grows the snake and sends the glow down its body.
function swallowOrb(orb) {
  emitSparks(orb.x, orb.y, orb.kind ? 40 : 24, 150, !orb.kind);
  const playing = state === 'play';
  if (playing) {
    orbsEaten++;
    showProgress();
    if (!zen) {
      totalLights++;
      saveSetting('blackice.lights', totalLights);
      const points = orb.kind ? 5 : flow >= DOUBLE_POINTS_FLOW ? 2 : 1;
      addPoints(points);
      if (points > 1) showPopup(`+${points}`, orb.x, orb.y - 24);
    }
    addFlow(orb.kind ? 0.3 : 0.16);
    if (snake.length + snake.pendingGrowth < (zen ? MAX_ZEN_LENGTH : MAX_LENGTH)) snake.pendingGrowth += 46;
    playOrbChime(orb.kind);
    if (isSunriseDue()) startSunrise();
    else {
      if (worldForLights(orbsEaten) !== world) enterWorld(worldForLights(orbsEaten), true);
      welcomeNewSnakes();
    }
  }
  snake.pulses.push(20);
  if (snake.pulses.length > 8) snake.pulses.shift();
  if (state === 'sunrise') {
    orbs = [];
    return;
  }
  orbs = orbs.filter((other) => other !== orb);
  if (!orb.kind) orbs.unshift(createOrb(0));
  if (playing && orbsEaten % (WORLDS[world].bonusEvery || 6) === 0 && orbs.length < 2)
    orbs.push(createOrb(1));
}
