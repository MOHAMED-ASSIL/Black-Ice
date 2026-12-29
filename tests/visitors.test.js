// The rare visitors and the photo album.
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

const startIn = (page, index) =>
  page.evaluate((index) => {
    furthestWorld = WORLDS.length - 1;
    seenSnakes.add(3);
    startWorld = index;
    enterWorld(index);
    startGame();
    bodyClearance = () => 100;
  }, index);

for (const [width, height] of [
  [700, 480],
  [375, 667],
])
  check(`every visitor crosses the whole screen and leaves, at ${width} x ${height}`, async (page) => {
    await page.setViewportSize({ width, height });
    for (let index = 0; index < 5; index++) {
      await startIn(page, index);
      const seen = await page.evaluate((index) => {
        visitorWait = 0;
        step(1);
        const kind = visitor.kind;
        const outsideFirst = !isVisitorInView();
        let first = null;
        let last = null;
        let turn = 0;
        while (visitor) {
          if (isVisitorInView()) {
            first ??= visitor.x / worldWidth;
            last = visitor.x / worldWidth;
          }
          // drawing now and then is enough to notice graphics errors
          if (turn++ % 8 === 0) step(12);
          else advance(12);
        }
        leaveGame();
        return [kind, outsideFirst, Math.abs(last - first) > 0.7, gl.getError()];
      }, index);
      assert.deepEqual(seen, [index, true, true, 0]);
    }
  });

check('a photo of a visitor goes into the album and stays there', async (page) => {
  await startIn(page, 2);
  await page.evaluate(() => {
    sendVisitor(2);
    step(200);
  });
  assert.equal(await page.textContent('#world-card strong'), 'A visitor');
  await page.keyboard.press(' ');
  const still = await page.evaluate(() => {
    const { x } = visitor;
    step(30);
    return visitor.x === x;
  });
  assert.equal(still, true);
  await page.click('text=Take a photo');
  await page.waitForFunction(() => document.body.dataset.view === 'photo', null, { polling: 50 });
  assert.equal(await page.textContent('#photo-note'), 'Arctic fox, now in your album.');

  await page.reload();
  await page.click('text=Album: 1 of 5');
  assert.deepEqual(await page.locator('#album figcaption span').allTextContents(), [
    'Not seen yet',
    'Not seen yet',
    'Arctic fox',
    'Not seen yet',
    'Not seen yet',
  ]);
  assert.equal(await page.locator('#album img').evaluate((img) => img.naturalWidth), 320);
  await page.click('#album-done');
  assert.equal(await page.isVisible('#play-button'), true);
});

check('a photo without a visitor on the screen changes nothing', async (page) => {
  await startIn(page, 0);
  const caught = await page.evaluate(() => {
    const nobody = addToAlbum();
    sendVisitor(0);
    return [nobody, addToAlbum(), albumCount()];
  });
  assert.deepEqual(caught, [null, null, 0]);
});

check('visitors are rare, and rarer once photographed', async (page) => {
  const [fresh, known] = await page.evaluate(() => {
    const share = () => {
      let count = 0;
      for (let i = 0; i < 4000; i++) {
        realExpectVisitor();
        if (visitorWait < 100) count++;
      }
      return count / 4000;
    };
    const fresh = share();
    album[0] = 'data:image/jpeg';
    return [fresh, share()];
  });
  assert.ok(Math.abs(fresh - 0.35) < 0.05 && Math.abs(known - 0.12) < 0.04, `${fresh}, ${known}`);
});

check('visitors come in zen mode, and damaged pictures are ignored', async (page) => {
  await page.evaluate(() => {
    localStorage.setItem('blackice.album.1', 'garbage');
    zen = true;
  });
  await startIn(page, 4);
  assert.equal(
    await page.evaluate(() => {
      visitorWait = 0;
      step(2);
      return visitor.kind;
    }),
    4,
  );
  await page.reload();
  assert.equal(await page.evaluate(() => albumCount()), 0);
});

check('a visitor stays on course when the window changes size, and after losing', async (page) => {
  await startIn(page, 1);
  const share = () => page.evaluate(() => [visitor.x / worldWidth, visitor.y / worldHeight]);
  await page.evaluate(() => {
    sendVisitor(1);
    step(240);
  });
  const before = await share();
  await page.setViewportSize({ width: 380, height: 700 });
  await page.waitForFunction(() => canvas.width === 380, null, { polling: 50 });
  const after = await share();
  assert.ok(Math.hypot(after[0] - before[0], after[1] - before[1]) < 0.001);
  assert.deepEqual(
    await page.evaluate(() => {
      endGame();
      step(30);
      const stillThere = visitor !== null;
      step(400);
      return [stillThere, visitor];
    }),
    [true, null],
  );
});
