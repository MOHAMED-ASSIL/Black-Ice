// The constellation and score, the ghost of your best game, the sunrise, and starting over.
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, openStepped } = require('./helpers');

before(start);
after(stop);

const check = (name, run) =>
  test(name, async () => {
    const page = await openStepped();
    await run(page);
    await page.close();
  });

// Swallows lights one after another without moving.
const swallow = (page, lights) =>
  page.evaluate((lights) => {
    for (let i = 0; i < lights; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    return [state, WORLDS[world].name];
  }, lights);

const startAtDawn = (page) =>
  page.evaluate(() => {
    furthestWorld = startWorld = 4;
    startGame();
  });

check('the score shows when it changes and then fades', async (page) => {
  await page.click('#play-button');
  const opacity = () => page.evaluate(() => Number(getComputedStyle($('score')).opacity));
  assert.equal(await opacity(), 0);
  await swallow(page, 1);
  await page.waitForFunction(() => getComputedStyle($('score')).opacity > 0.8, null, { polling: 50 });
  await page.waitForFunction(() => getComputedStyle($('score')).opacity === '0', null, { polling: 50 });
  assert.equal(await page.textContent('#score'), '1');
});

check('each light becomes a star, and the seventh completes the constellation', async (page) => {
  await page.click('#play-button');
  const shape = () =>
    page.evaluate(() => [
      document.querySelectorAll('.star.filled').length,
      document.querySelectorAll('.link.filled').length,
      $('progress').classList.contains('complete'),
    ]);
  assert.deepEqual(await shape(), [0, 0, false]);
  await swallow(page, 1);
  assert.deepEqual(await shape(), [1, 0, false]);
  await swallow(page, 5);
  assert.deepEqual(await shape(), [6, 5, false]);
  await swallow(page, 1);
  assert.deepEqual(await shape(), [0, 0, true]);
  await page.waitForFunction(() => !$('progress').classList.contains('complete'), null, { polling: 50 });
  await swallow(page, 1);
  assert.deepEqual(await shape(), [1, 0, false]);
});

check('the best game returns as a ghost, also after closing the page', async (page) => {
  await page.click('#play-button');
  assert.equal(await page.evaluate(() => ghostTrail().length), 0);
  const recorded = await page.evaluate(() => {
    bodyClearance = () => 100;
    wantedAngle = 0;
    const seen = [];
    for (let i = 0; i < 30; i++) {
      seen.push([mod(snake.x, worldWidth), mod(snake.y, worldHeight)]);
      step(6);
    }
    if (!score) addPoints(1);
    endGame();
    return seen;
  });
  await page.reload();
  await page.click('#play-button');
  const distance = await page.evaluate((recorded) => {
    bodyClearance = () => 100;
    let worst = 0;
    recorded.slice(0, 28).forEach(([x, y], i) => {
      const at = ghostAt(i * 0.1 + 0.001);
      const gap = Math.hypot(wrapDelta(at[0] - x, worldWidth), wrapDelta(at[1] - y, worldHeight));
      worst = Math.max(worst, gap);
    });
    return worst;
  }, recorded);
  assert.ok(distance < 12, `the ghost was ${distance} away from the course`);
  const ended = await page.evaluate(() => {
    step(220);
    return [ghostAt(runTime), [...document.querySelectorAll('#popups span')].map((p) => p.textContent)];
  });
  assert.equal(ended[0], null);
  assert.ok(ended[1].includes('Your ghost ended here'));
});

check('a lower score does not replace the ghost', async (page) => {
  await page.click('#play-button');
  const scores = await page.evaluate(() => {
    const play = (points) => {
      startGame();
      step(60);
      score = points;
      endGame();
      step(400);
      return ghost.score;
    };
    leaveGame();
    return [play(9), play(4), play(12)];
  });
  assert.deepEqual(scores, [9, 9, 12]);
});

check('a damaged ghost is ignored', async (page) => {
  const lengths = await page.evaluate(() =>
    ['garbage', '5:', '5:!!', ':AAAA', '5:AAAAA'].map((text) => {
      saveSetting('blackice.ghost', text);
      return loadGhost().course.length;
    }),
  );
  assert.deepEqual(lengths, [0, 0, 0, 0, 1]);
});

check('zen mode has no ghost and no sunrise', async (page) => {
  await page.evaluate(() => (zen = true));
  await startAtDawn(page);
  await page.evaluate(() => step(120));
  assert.deepEqual(await swallow(page, 7), ['play', 'Black ice']);
  assert.equal(await page.evaluate(() => course.length), 0);
});

check('finishing Dawn brings the sunrise, and the same game goes on afterwards', async (page) => {
  await startAtDawn(page);
  assert.deepEqual(await swallow(page, 6), ['play', 'Dawn']);
  assert.deepEqual(await swallow(page, 1), ['sunrise', 'Dawn']);
  const before = await page.evaluate(() => score);

  // keys still held from the game must not skip it
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press(' ');
  await page.evaluate(() => step(60));
  assert.equal(await page.evaluate(() => state), 'sunrise');
  assert.equal(await page.isVisible('#play-button'), false);

  await page.evaluate(() => step(400));
  assert.match(await page.textContent('#end-text'), /^You crossed the night\. 7 lights, \d+ points\.$/);
  await page.click('#play-button');
  assert.deepEqual(
    await page.evaluate(() => {
      step(3);
      return [state, WORLDS[world].name, orbs.length, orbsEaten, score];
    }),
    ['play', 'Black ice', 1, 7, before],
  );
});

check('later sunrises need all five worlds in one game, and come once', async (page) => {
  await startAtDawn(page);
  await swallow(page, 7);
  await page.reload();
  await startAtDawn(page);
  assert.deepEqual(await swallow(page, 7), ['play', 'Black ice']);
  await page.evaluate(() => {
    leaveGame();
    startWorld = 0;
    startGame();
  });
  assert.deepEqual(await swallow(page, 35), ['sunrise', 'Dawn']);
  await page.evaluate(() => {
    step(420);
    startGame();
  });
  assert.deepEqual(await swallow(page, 35), ['play', 'Black ice']);
});

check('the game can be left, photographed or closed during the sunrise', async (page) => {
  await startAtDawn(page);
  await swallow(page, 7);
  await page.evaluate(() => step(420));
  await page.click('text=Take a photo');
  await page.waitForFunction(() => document.body.dataset.view === 'photo', null, { polling: 50 });
  await page.click('#photo-back');
  await page.click('text=Leave game');
  assert.deepEqual(
    await page.evaluate(() => {
      step(5);
      return [state, orbs.length, bestScore > 0, ghost.score === bestScore];
    }),
    ['ready', 1, true, true],
  );
});

check('start again begins a new game at once and keeps the best score', async (page) => {
  await page.evaluate(() => {
    furthestWorld = startWorld = 2;
    startGame();
    step(60);
  });
  await swallow(page, 9);
  await page.keyboard.press(' ');
  const points = await page.evaluate(() => score);
  await page.click('text=Start again');
  assert.deepEqual(
    await page.evaluate(() => {
      step(5);
      return [state, score, orbsEaten, snake.length < 350, orbs.length, WORLDS[world].name, flow < 0.1];
    }),
    ['play', 0, 0, true, 1, 'Blizzard', true],
  );
  assert.equal(await page.evaluate(() => bestScore), points);
  assert.equal(await page.evaluate(() => rival.length > 5), true); // the game just left is now the ghost
});

const fillProgress = (page) =>
  page.evaluate(() => {
    const picture = document.createElement('canvas').toDataURL('image/jpeg');
    const saved = {
      best: 90,
      world: 4,
      snake: 1,
      lights: 80,
      close: 3,
      seen: '0,1,2,3',
      sunrise: 1,
      mute: 1,
    };
    for (const key in saved) localStorage.setItem(`blackice.${key}`, saved[key]);
    localStorage.setItem('blackice.ghost', '90:AAAAAAAA');
    localStorage.setItem('blackice.album.2', picture);
    localStorage.setItem('something-else', 'stays');
  });

check('erasing progress asks first, then keeps only the sound setting', async (page) => {
  await page.click('text=Album: 0 of 5');
  assert.equal(await page.isVisible('#erase-open'), false); // nothing to erase yet
  await fillProgress(page);
  await page.reload();

  // keeping everything, with the button and with Escape
  await page.click('text=Album: 1 of 5');
  await page.click('#erase-open');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'erase-keep');
  await page.click('#erase-keep');
  assert.equal(await page.isVisible('#album-pages'), true);
  await page.click('#erase-open');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => localStorage.length), 11);

  await page.click('text=Album: 1 of 5');
  await page.click('#erase-open');
  await Promise.all([page.waitForEvent('load'), page.click('#erase-confirm')]);
  assert.deepEqual(
    await page.evaluate(() => [
      Object.keys(localStorage).sort(),
      earnedSnakes().length,
      bestScore,
      sunriseSeen,
    ]),
    [['blackice.mute', 'something-else'], 1, 0, false],
  );
  assert.equal(await page.isVisible('text=Album: 0 of 5'), true);
});
