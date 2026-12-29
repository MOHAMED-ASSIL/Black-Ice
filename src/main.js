// Main loop. Loaded last.
'use strict';

let lastFrameTime = performance.now();
let nextTongueFlick = 1.5;
let nextBreath = 2;

// Lowers the resolution on slow machines, so the game stays smooth. Some devices are slow on purpose,
// such as phones saving battery. If two steps down did not help, the picture goes back to full sharpness.
let frameTime = 1 / 60;
let fullQualityTime = 0;
let canHelp = true;
function watchSpeed(dt) {
  if (!canHelp) return;
  frameTime += (dt - frameTime) * 0.08;
  slowFrames = document.hidden ? 0 : clamp(slowFrames + (dt > 0.024 ? 1 : -0.7), 0, 60);
  if (slowFrames < 60) return;
  slowFrames = 0;
  if (quality === 1) fullQualityTime = frameTime;
  if (quality < 0.6 && frameTime > fullQualityTime * 0.9) {
    quality = 1;
    canHelp = false;
  } else if (quality > 0.55) quality *= 0.75;
  else return;
  setResolution(screenResolution());
}

function updateTongue() {
  if (time > nextTongueFlick) nextTongueFlick = time + rand(1.6, 3.6);
  const wait = nextTongueFlick - time;
  if (state !== 'over') snake.tongue = clamp(Math.min(wait, 0.55 - wait) * 9, 0, 1);
}

// realDt is in real seconds. dt runs slower during slow motion.
function updateGame(realDt) {
  const dt = realDt * timeScale;
  time += dt;
  updateSlowMotion(realDt);
  updateFlow(dt);
  updateLook(realDt);
  updateSunrise(realDt);
  updateGhost(dt);
  updateVisitor(dt);
  updateFish(dt);
  stormDrift += dt * (0.3 + 0.7 * gust()) * 0.35;
  if (state === 'over') updateEnding(realDt, sampleBody());
  else {
    const steps = Math.max(1, Math.ceil(dt * 240));
    for (let i = 0; i < steps; i++) moveSnake(dt / steps);
    updateHead(dt);
    snake.appear += dt * 620;
    if (time > nextBreath) {
      nextBreath = time + rand(2.2, 3.4);
      breathe();
    }
  }
  updateTongue();
  updateOrbs(dt);
  updateSnowfall(dt);
}

function runFrame(now) {
  const realDt = clamp((now - lastFrameTime) / 1000, 0, 0.05);
  lastFrameTime = now;
  watchSpeed(realDt);
  if (state !== 'pause') updateGame(realDt);
  const body = sampleBody();
  if (state === 'play' && !zen) checkTouch(body);
  if (state !== 'pause') updateCamera(realDt);
  drawScene(body);
  requestAnimationFrame(runFrame);
}

resizeWorld();
spawnSnake();
orbs = [createOrb(0)];
showMenu();
requestAnimationFrame(runFrame);
