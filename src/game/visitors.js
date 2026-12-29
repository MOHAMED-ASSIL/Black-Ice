// Rare visitors. Each world has one, and a photo of it goes into the album.
'use strict';

// In the order of the worlds. seconds: time to cross the screen. flying ones pass above the snake.
const VISITORS = [
  { name: 'Shooting star', hint: 'Falls over the black ice', size: 230, seconds: 3.6, pace: 0 },
  {
    name: 'Snowy owl',
    hint: 'Hunts under the northern lights',
    size: 100,
    seconds: 8,
    pace: 6,
    flying: true,
  },
  { name: 'Arctic fox', hint: 'Runs through the blizzard', size: 116, seconds: 7.5, pace: 12 },
  { name: 'Narwhal', hint: 'Swims beneath the frozen lake', size: 190, seconds: 13, pace: 2.4 },
  { name: 'Cranes', hint: 'Fly home at dawn', size: 50, seconds: 10, pace: 5, flying: true },
];
const NEW_VISITOR_CHANCE = 0.35;
const KNOWN_VISITOR_CHANCE = 0.12;

// The album holds one small picture for each visitor you have photographed.
const album = VISITORS.map((_, index) => {
  const picture = loadSetting(`blackice.album.${index}`) || '';
  return picture.startsWith('data:image/jpeg') ? picture : null;
});
const albumCount = () => album.filter(Boolean).length;

let visitor = null;
let visitorWait = Infinity;

// Called on entering a world: decides whether its visitor will come, and when.
function expectVisitor() {
  const chance = album[world] ? KNOWN_VISITOR_CHANCE : NEW_VISITOR_CHANCE;
  visitorWait = rand() < chance ? rand(5.5, 10) : Infinity;
}

function sendVisitor(kind) {
  const { size, seconds } = VISITORS[kind];
  const fromLeft = rand() < 0.5;
  const margin = size * (kind === 4 ? 4.5 : 1.1);
  const startX = fromLeft ? -margin : worldWidth + margin;
  const endX = fromLeft ? worldWidth + margin : -margin;
  const startY = worldHeight * rand(0.25, 0.75);
  const endY = clamp(startY + worldHeight * rand(-0.35, 0.35), worldHeight * 0.2, worldHeight * 0.8);
  visitor = {
    kind,
    x: startX,
    y: startY,
    vx: (endX - startX) / seconds,
    vy: (endY - startY) / seconds,
    heading: Math.atan2(endY - startY, endX - startX),
    phase: 0,
    left: seconds,
  };
  playGlassNotes(4, 0.15);
  // a message that had to wait would come after the visitor has gone
  if (!albumCount() && !cards.length) showCard('A visitor', 'Pause and take its photo');
}

function updateVisitor(dt) {
  if (state === 'ready') visitor = null;
  if (state === 'play' && !visitor && (visitorWait -= dt) < 0) {
    visitorWait = Infinity;
    sendVisitor(world);
  }
  if (!visitor) return;
  visitor.x += visitor.vx * dt;
  visitor.y += visitor.vy * dt;
  visitor.phase += VISITORS[visitor.kind].pace * dt;
  visitor.left -= dt;
  if (visitor.kind === 2 && rand() < dt * 26) emitSparks(visitor.x, visitor.y, 2, 45, 0);
  if (visitor.left < 0) visitor = null;
}

// Keeps a visitor on its way when the window changes.
function scaleVisitor(scaleX, scaleY) {
  if (!visitor) return;
  visitor.x *= scaleX;
  visitor.y *= scaleY;
  visitor.vx *= scaleX;
  visitor.vy *= scaleY;
  visitor.heading = Math.atan2(visitor.vy, visitor.vx);
}

const isVisitorInView = () =>
  visitor && visitor.x > 0 && visitor.x < worldWidth && visitor.y > 0 && visitor.y < worldHeight;

// Cuts a small picture around the visitor out of the photo on the canvas. Returns the visitor's name.
function addToAlbum() {
  if (!isVisitorInView()) return null;
  const { kind } = visitor;
  const { name, size } = VISITORS[kind];
  const small = document.createElement('canvas');
  small.width = 320;
  small.height = 200;
  const [x, y] = worldToScreen(visitor.x, visitor.y);
  const width = Math.min(
    canvas.width,
    canvas.height * 1.6,
    (size * (kind === 0 || kind === 3 ? 2.6 : 3.4) * canvas.width) / worldWidth,
  );
  const height = width / 1.6;
  const left = clamp(x * canvas.width - width / 2, 0, canvas.width - width);
  const top = clamp(y * canvas.height - height / 2, 0, canvas.height - height);
  small.getContext('2d').drawImage(canvas, left, top, width, height, 0, 0, 320, 200);
  album[kind] = small.toDataURL('image/jpeg', 0.82);
  saveSetting(`blackice.album.${kind}`, album[kind]);
  return name;
}

function showAlbum() {
  if (state === 'over') goToTitle();
  $('album-pages').replaceChildren(
    ...VISITORS.map(({ name, hint }, index) => {
      const page = document.createElement('figure');
      const picture = document.createElement(album[index] ? 'img' : 'div');
      if (album[index]) {
        picture.src = album[index];
        picture.alt = `Your photo: ${name}`;
      }
      const caption = document.createElement('figcaption');
      const title = document.createElement('span');
      title.textContent = album[index] ? name : 'Not seen yet';
      const note = document.createElement('small');
      note.textContent = hint;
      caption.append(title, note);
      page.append(picture, caption);
      return page;
    }),
  );
  $('erase-open').hidden = !hasProgress();
  setView('album');
  $('album-done').focus();
}

$('album-done').onclick = () => setView(null);
