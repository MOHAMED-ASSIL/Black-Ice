// Problems that once existed, so they cannot come back unnoticed.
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

const lose = (page) => page.evaluate(() => endGame());

check('holding an arrow key when you lose does not skip the end screen', async (page) => {
  await page.click('#play-button');
  await page.keyboard.down('ArrowUp');
  await lose(page);
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => step(15));
    await page.keyboard.down('ArrowUp');
  }
  assert.equal(await page.evaluate(() => state), 'over');
});

check('holding space pauses once', async (page) => {
  await page.click('#play-button');
  const seen = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.down(' ');
    seen.push(await page.evaluate(() => state));
  }
  assert.deepEqual(seen, ['pause', 'pause', 'pause', 'pause']);
});

check('shortcuts work with caps lock', async (page) => {
  await page.click('#play-button');
  await page.keyboard.press('P');
  assert.equal(await page.evaluate(() => state), 'pause');
  await page.keyboard.press('M');
  assert.equal(await page.evaluate(() => muted), true);
});

check('starting on top of yourself is not an instant loss', async (page) => {
  await page.evaluate(() => {
    zen = true;
    startGame();
    step(400);
    snake.path = [];
    for (let i = 900; i >= 0; i--)
      snake.path.push([500 + 32 * Math.cos(i / 16), 320 + 32 * Math.sin(i / 16)]);
    [snake.x, snake.y] = snake.path.at(-1);
    leaveGame();
    zen = false;
    startGame();
    step(3);
  });
  assert.equal(await page.evaluate(() => state), 'play');
});

check('turning the phone does not end the game', async (page) => {
  const lost = await page.evaluate(() => {
    let lost = 0;
    let tried = 0;
    for (let g = 0; g < 40; g++) {
      startGame();
      snake.length = 3000;
      mouse = null;
      innerWidth = 844;
      innerHeight = 390;
      resizeWorld();
      // a tidy winding course that never touches itself
      snake.path = [];
      let x = 0,
        y = 100 + g * 3;
      const pts = [];
      for (let i = 0; i < 1700; i++) pts.push([(x += 2), y + i * 0.1 + 9 * Math.sin(i / 18)]);
      snake.path = pts;
      [snake.x, snake.y] = pts.at(-1);
      snake.heading = snake.direction = 0;
      if (bodyClearance(sampleBody()) < 5) {
        leaveGame();
        continue;
      }
      tried++;
      innerWidth = 390;
      innerHeight = 844;
      dispatchEvent(new Event('resize'));
      step(2);
      if (state === 'over') {
        lost++;
        step(400);
        goToTitle();
      } else leaveGame();
    }
    return [lost, tried > 20];
  });
  assert.deepEqual(lost, [0, true]);
});

check('a slower device does not make the snow jump', async (page) => {
  const same = await page.evaluate(() => {
    step(2);
    const f = flakes[0];
    slowFrames = 61;
    const q = quality;
    step(1);
    return [quality < q, flakes[0] === f];
  });
  assert.deepEqual(same, [true, true]);
});

check('continuing before the photo is ready does not cover the game', async (page) => {
  await page.click('#play-button');
  await page.evaluate(() => {
    step(5);
    togglePause();
    takePhoto();
    startGame();
  });
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(await page.evaluate(() => document.body.dataset.view), undefined);
});

check('best score survives closing the page mid-game', async (page) => {
  await page.click('#play-button');
  await page.evaluate(() => {
    swallowOrb(orbs[0]);
    swallowOrb(orbs[0]);
  });
  await page.reload();
  assert.equal(await page.evaluate(() => bestScore), 2);
});

check('the snake stays sharp in very long games', async (page) => {
  const lapsAway = await page.evaluate(() => {
    zen = true;
    startGame();
    mouse = null;
    wantedAngle = 0;
    step(60 * 200);
    return Math.abs(snake.x) / worldWidth;
  });
  assert.ok(lapsAway < 12, `${lapsAway} laps away`);
});

check('score is visible while paused, like the constellation', async (page) => {
  await page.click('#play-button');
  await page.evaluate(() => togglePause());
  await page.waitForTimeout(900);
  assert.ok(await page.evaluate(() => +getComputedStyle($('score')).opacity > 0.5));
});

check('losing with nothing does not boast a best of 0', async (page) => {
  await page.click('#play-button');
  await lose(page);
  assert.doesNotMatch(await page.textContent('#end-text'), /best is 0/);
});

check('opening a panel moves the keyboard into it', async (page) => {
  await page.evaluate(() => showChooser('snake'));
  assert.ok(await page.evaluate(() => $('chooser').contains(document.activeElement)));
});

check('the glow around the snake never folds over itself', async (page) => {
  const [checked, folds] = await page.evaluate(() => {
    startGame();
    bodyClearance = () => 100;
    let checked = 0;
    let folds = 0;
    gl.drawArrays = () => {}; // only the shape matters here, not the picture
    // Looks at the wide glow only. A fold is an outline that runs backwards along the body.
    uploadRibbon = (points, n) => {
      if (n < 20 || points[n >> 1][5] < 30) return;
      for (let i = 1; i < n; i++) {
        const [x1, y1, , dx1, dy1, w1] = points[i - 1];
        const [x2, y2, , dx2, dy2, w2] = points[i];
        for (const side of [-1, 1]) {
          const x = x2 - x1 - (dy2 * w2 - dy1 * w1) * side;
          const y = y2 - y1 + (dx2 * w2 - dx1 * w1) * side;
          checked++;
          if (x * dx2 + y * dy2 > 0.02) folds++;
        }
      }
    };
    for (let i = 0; i < 1200; i++) {
      flow = 1;
      wantedAngle = 1.6 * Math.sin(i / 70) + 0.7 * Math.sin(i / 23);
      step(1);
    }
    return [checked, folds];
  });
  assert.ok(checked > 10000);
  assert.equal(folds, 0);
});

check('the picture gets lighter only on devices where that helps', async (page) => {
  const sharpness = await page.evaluate(() => {
    const play = (frameLength) => {
      quality = 1;
      slowFrames = 0;
      canHelp = true;
      for (let i = 0; i < 60; i++) advance(15, frameLength());
      return quality;
    };
    return {
      fast: play(() => 8),
      batterySaver: play(() => 1000 / 30),
      slowGraphics: play(() => 12 + 34 * quality ** 2),
    };
  });
  assert.equal(sharpness.fast, 1);
  assert.equal(sharpness.batterySaver, 1);
  assert.ok(sharpness.slowGraphics < 0.8);
});

check('fresh snow falls equally fast on every screen', async (page) => {
  const [normal, fast] = await page.evaluate(() => {
    const refilled = (frames, frameLength) => {
      let count = 0;
      const assign = Object.assign;
      Object.assign = (target, ...rest) => {
        if (grains.includes(target)) count++;
        return assign(target, ...rest);
      };
      step(frames, frameLength);
      Object.assign = assign;
      return count;
    };
    return [refilled(1200, 1000 / 60), refilled(2400, 1000 / 120)];
  });
  assert.ok(Math.abs(fast / normal - 1) < 0.1, `${normal} and ${fast}`);
});

check('a close call cut short by the sunrise is not paid', async (page) => {
  const points = await page.evaluate(() => {
    furthestWorld = startWorld = 4;
    startGame();
    for (let i = 0; i < 6; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    closeCallStage = 'near';
    swallowOrb(orbs.find((orb) => orb.kind === 0));
    const before = score;
    step(420);
    startGame();
    orbs = [];
    bodyClearance = () => 100;
    step(20);
    return [state, score - before, closeCalls];
  });
  assert.deepEqual(points, ['play', 0, 0]);
});

check('the track follows the snake through the sunrise', async (page) => {
  const gaps = await page.evaluate(() => {
    furthestWorld = startWorld = 4;
    startGame();
    step(60);
    for (let i = 0; i < 7; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    // how far the end of the track is from the snake
    const gap = () => Math.round(Math.hypot(snake.x - lastTrackX, snake.y - lastTrackY));
    step(420);
    const during = gap();
    startGame();
    return [during, gap()];
  });
  assert.ok(Math.max(...gaps) < 40, `${gaps}`);
});
