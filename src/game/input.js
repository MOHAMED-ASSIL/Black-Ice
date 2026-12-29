// Mouse, touch-drag and keyboard. Whichever was used last steers.
'use strict';

const KEY_DIRECTIONS = {
  ArrowUp: 'u',
  ArrowDown: 'd',
  ArrowLeft: 'l',
  ArrowRight: 'r',
  w: 'u',
  s: 'd',
  a: 'l',
  d: 'r',
};
const directionOf = (e) => KEY_DIRECTIONS[e.key] || KEY_DIRECTIONS[e.key.toLowerCase()];

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (openView()) {
    if (e.key === 'Escape') setView(null);
    return;
  }
  const direction = directionOf(e);
  const key = e.key.toLowerCase();
  if (direction) {
    e.preventDefault();
    if (state !== 'play') {
      if (e.repeat) return; // still held from the game before
      startGame();
    }
    if (mouse) mouse.on = false;
    heldKeys.add(direction);
  } else if (key === ' ' || key === 'enter') {
    if (e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    if (e.repeat) return;
    if (state === 'play') togglePause();
    else startGame();
  } else if (e.repeat) return;
  else if (key === 'escape' || key === 'p') togglePause();
  else if (key === 'm') $('sound-button').click();
});

addEventListener('keyup', (e) => {
  heldKeys.delete(directionOf(e));
});

addEventListener('blur', () => {
  heldKeys.clear();
  if (state === 'play') togglePause();
});

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    if (mouse && Math.hypot(e.movementX, e.movementY) < 1) return;
    mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight, on: true };
  } else if (touchDrag && e.pointerId === touchDrag.id) {
    const x = e.clientX - touchDrag.x;
    const y = e.clientY - touchDrag.y;
    const d = Math.hypot(x, y);
    if (d > 10) {
      touchDrag.a = wantedAngle = Math.atan2(y, x);
      if (d > 55) {
        touchDrag.x = e.clientX - (x / d) * 55;
        touchDrag.y = e.clientY - (y / d) * 55;
      }
    }
  }
});

canvas.addEventListener('pointerdown', (e) => {
  startAudio();
  if (openView() || e.button) return;
  if (canStart()) startGame();
  if (e.pointerType === 'mouse') return;
  touchDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: null };
  if (mouse) mouse.on = false;
});

for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, (e) => {
    if (touchDrag && touchDrag.id === e.pointerId) touchDrag = null;
  });

$('play-button').onclick = startGame;

$('pause-button').onclick = () => {
  togglePause();
  $('pause-button').blur();
};

const updateSoundButton = () => {
  $('sound-wave').style.display = muted ? 'none' : '';
  $('sound-button').setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.15);
};

$('sound-button').onclick = () => {
  muted = !muted;
  saveSetting('blackice.mute', muted ? '1' : '0');
  startAudio();
  updateSoundButton();
  $('sound-button').blur();
};

updateSoundButton();

$('instructions').textContent += matchMedia('(pointer:coarse)').matches
  ? ' Drag anywhere to steer.'
  : ' Steer with your mouse or the arrow keys.';

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') togglePause();
  if (audio) document.hidden ? audio.suspend() : audio.resume().catch(() => {});
});

addEventListener('resize', resizeWorld);

// Closing the page in the middle of a game still counts.
addEventListener('pagehide', recordResult);
