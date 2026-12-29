// Things that go wrong in real life: blocked storage, damaged saves, resizing, graphics restarts.
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, openStepped } = require('./helpers');

before(start);
after(stop);

test('works when the browser blocks storage', async () => {
  const page = await openStepped(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    });
  });
  await page.click('#play-button');
  assert.deepEqual(
    await page.evaluate(() => {
      swallowOrb(orbs[0]);
      endGame();
      return [state, bestScore];
    }),
    ['over', 1],
  );
  await page.close();
});

test('ignores damaged saves', async () => {
  const page = await openStepped(() => {
    for (const key of ['best', 'world', 'snake', 'lights', 'close', 'seen'])
      localStorage.setItem(`blackice.${key}`, 'garbage');
  });
  await page.click('#play-button');
  assert.deepEqual(
    await page.evaluate(() => [bestScore, furthestWorld, totalLights, chosenSnake, cards.length]),
    [0, 0, 0, 0, 0],
  );
  await page.close();
});

test('explains itself when WebGL 2 is missing', async () => {
  const page = await openStepped(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  assert.match(await page.textContent('#instructions'), /needs WebGL 2/);
  assert.equal(await page.isVisible('#play-button'), false);
  await page.close();
});

test('comes back after the graphics restart', async () => {
  const page = await openStepped();
  const reloaded = page.waitForEvent('load');
  await page.evaluate(() => {
    const extension = gl.getExtension('WEBGL_lose_context');
    extension.loseContext();
    setTimeout(() => extension.restoreContext(), 300);
  });
  await reloaded;
  assert.deepEqual(await page.evaluate(() => [state, gl.isContextLost()]), ['ready', false]);
  await page.close();
});

test('keeps everything in reach when the window changes size', async () => {
  const page = await openStepped();
  await page.click('#play-button');
  for (const [width, height] of [
    [1400, 500],
    [380, 700],
    [300, 300],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => canvas.width === w, width, { polling: 50 });
    assert.deepEqual(
      await page.evaluate(() => {
        step(5);
        return [orbs.every((orb) => orb.x <= worldWidth && orb.y <= worldHeight), gl.getError()];
      }),
      [true, 0],
    );
  }
  await page.close();
});

test('a very long game stays within its limits', async () => {
  const page = await openStepped();
  await page.click('#play-button');
  const result = await page.evaluate(() => {
    sunriseThisGame = true;
    for (let i = 0; i < 400; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    return [
      snake.length + snake.pendingGrowth <= MAX_LENGTH + 46,
      snake.pulses.length <= 8,
      orbs.length <= 2,
    ];
  });
  assert.deepEqual(result, [true, true, true]);
  await page.close();
});

test('pauses when the window loses focus', async () => {
  const page = await openStepped();
  await page.click('#play-button');
  await page.keyboard.down('ArrowUp');
  assert.deepEqual(
    await page.evaluate(() => {
      dispatchEvent(new Event('blur'));
      return [state, heldKeys.size];
    }),
    ['pause', 0],
  );
  await page.close();
});

test('starts even when the window has no size at first', async () => {
  const page = await openStepped(() => {
    window.realWidth = innerWidth;
    window.realHeight = innerHeight;
    innerWidth = innerHeight = 0;
  });
  const result = await page.evaluate(() => {
    step(30);
    innerWidth = realWidth;
    innerHeight = realHeight;
    dispatchEvent(new Event('resize'));
    startGame();
    step(30);
    return [state, canvas.width, gl.getError()];
  });
  assert.deepEqual(result, ['play', 700, 0]);
  await page.close();
});
