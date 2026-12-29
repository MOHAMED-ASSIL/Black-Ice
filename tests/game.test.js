// Plays the game: rules, worlds, snakes, zen mode and photos.
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, stop, open, openStepped } = require('./helpers');

before(start);
after(stop);

for (const file of ['index.html', 'dist/black-ice.html']) {
  test(`${file}: start, score, pause, lose and restart`, async () => {
    const { page, errors } = await open(file);
    assert.equal(await page.evaluate(() => state), 'ready');

    await page.click('#play-button');
    assert.equal(await page.evaluate(() => state), 'play');

    // Compares in one step, because the snake may already have swallowed a light by itself.
    const gained = await page.evaluate(() => {
      const before = [score, snake.pulses.length];
      swallowOrb(orbs.find((orb) => orb.kind === 0));
      return [score - before[0], snake.pulses.length - before[1], snake.pendingGrowth > 0];
    });
    assert.deepEqual(gained, [1, 1, true]);
    assert.ok(await page.evaluate(() => $('score').textContent === String(score)));

    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => state), 'pause');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => state), 'play');

    // Turn in a tight circle with a long body until the snake meets itself.
    await page.evaluate(() => {
      snake.length = 900;
      if (mouse) mouse.on = false;
      const timer = setInterval(() => {
        wantedAngle = snake.heading + 1.4;
        if (state !== 'over') return;
        clearInterval(timer);
        // Pressed inside the page, so a slow machine cannot delay it until the ice has shattered.
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        window.stateAfterEnter = state;
      }, 16);
    });
    await page.waitForFunction(() => window.stateAfterEnter, null, { timeout: 20000 });
    assert.equal(await page.evaluate(() => stateAfterEnter), 'over');
    await page.waitForFunction(() => document.body.classList.contains('done'));

    await page.click('#play-button');
    assert.deepEqual(
      await page.evaluate(() => [state, score, snake.shattered, bodyClearance(sampleBody()) > 0]),
      ['play', 0, false, true],
    );
    assert.deepEqual(errors, []);
    await page.close();
  });
}

test('flow rises with quick lights, doubles their value, then fades', async () => {
  const page = await openStepped();
  const result = await page.evaluate(() => {
    startGame();
    const points = [];
    for (let i = 0; i < 6; i++) {
      const before = score;
      swallowOrb(orbs.find((orb) => orb.kind === 0));
      points.push(score - before);
      step(6);
    }
    const peak = flow;
    // Keep going straight and stay alive while flow drains.
    orbs = [];
    step(60 * 10);
    return { points, peak, later: flow, state };
  });
  assert.deepEqual(result.points, [1, 1, 1, 1, 1, 2]);
  assert.ok(result.peak > 0.9);
  assert.equal(result.later, 0);
  assert.equal(result.state, 'play');
  await page.close();
});

test('a close call slows time and pays once, only after getting clear', async () => {
  const page = await openStepped();
  const result = await page.evaluate(() => {
    startGame();
    step(30);
    const log = [];
    checkCloseCall(10);
    for (let i = 0; i < 12; i++) updateSlowMotion(1 / 60);
    log.push(score, timeScale < 0.4);
    checkCloseCall(12);
    checkCloseCall(30);
    log.push(score, closeCalls);
    checkCloseCall(10); // still too near to count again
    checkCloseCall(30);
    log.push(score);
    for (let i = 0; i < 120; i++) updateSlowMotion(1 / 60);
    log.push(timeScale > 0.95);
    checkCloseCall(60);
    checkCloseCall(10);
    checkCloseCall(30);
    log.push(score);
    return log;
  });
  assert.deepEqual(result, [0, true, 2, 1, 2, true, 4]);
  await page.close();
});

test('the camera converts between screen and world both ways', async () => {
  const page = await openStepped();
  const error = await page.evaluate(() => {
    camera = { x: 300, y: 500, zoom: 1.4 };
    const [x, y] = screenToWorld(0.3, 0.8);
    const [sx, sy] = worldToScreen(x, y);
    return Math.hypot(sx - 0.3, sy - 0.8);
  });
  assert.ok(error < 1e-9);
  await page.close();
});

test('the piano is prepared in the background and plays the opening piece', async () => {
  const { page, errors } = await open('index.html');
  await page.click('#play-button');
  await page.waitForFunction(() => openingSamples.every((midi) => pianoSamples.has(midi)), null, {
    timeout: 90000, // slow machines need a while
  });
  await page.waitForFunction(() => music && music.index > 0 && music.buffers.size > 0);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the scores are complete', async () => {
  const { page } = await open('index.html');
  const result = await page.evaluate(() =>
    WORLDS.map(({ score }) => [
      score.totalTicks / score.barTicks,
      score.notes.length,
      score.notes.every((n, i) => n.length > 0 && n.midi > 20 && (!i || n.tick >= score.notes[i - 1].tick)),
    ]),
  );
  assert.deepEqual(result, [
    [69, 1144, true],
    [72, 1494, true],
    [38, 1091, true],
    [78, 455, true],
    [106, 1454, true],
  ]);
  await page.close();
});

test('the journey moves on every seven lights, and reached worlds can be chosen', async () => {
  const page = await openStepped();
  const swallow = (count) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
      return WORLDS[world].name;
    }, count);
  await page.evaluate(() => startGame());
  assert.equal(await swallow(6), 'Black ice');
  assert.equal(await swallow(1), 'Northern lights');
  assert.match(await page.textContent('#world-card'), /Northern lights/);
  assert.equal(await swallow(7), 'Blizzard');
  await page.evaluate(() => {
    endGame();
    step(300);
  });
  await page.click('text=World:');
  assert.equal(await page.locator('#chooser-options button:enabled').count(), 3);
  await page.click('#chooser-options button:nth-child(2)');
  await page.click('#chooser-done');
  await page.click('#play-button');
  assert.deepEqual(await page.evaluate(() => [state, WORLDS[world].name, orbsEaten]), [
    'play',
    'Northern lights',
    0,
  ]);
  assert.equal(await page.evaluate(() => localStorage.getItem('blackice.world')), '2');
  await page.close();
});

test('pausing never changes the world, wherever you started', async () => {
  const page = await openStepped();
  const wrong = await page.evaluate(() => {
    const wrong = [];
    furthestWorld = WORLDS.length - 1;
    for (startWorld = 0; startWorld < WORLDS.length; startWorld++) {
      startGame();
      sunriseThisGame = true; // the sunrise has its own tests
      for (let lights = 1; lights <= 36; lights++) {
        swallowOrb(orbs[lights % orbs.length]);
        const expected = (startWorld + Math.floor(lights / 7)) % WORLDS.length;
        const dots = document.querySelectorAll('#progress .star.filled').length;
        if (world !== expected || dots !== lights % 7) wrong.push([startWorld, lights, 'eating']);
        togglePause();
        togglePause();
        if (world !== expected || state !== 'play') wrong.push([startWorld, lights, 'after pause']);
      }
      leaveGame();
      if (world !== startWorld) wrong.push([startWorld, 'after leaving']);
    }
    return wrong;
  });
  assert.deepEqual(wrong, []);
  await page.close();
});

test('snakes are earned, announced, chosen and remembered', async () => {
  const page = await openStepped();
  const log = await page.evaluate(() => {
    totalLights = 70;
    startGame();
    const log = [];
    const wearing = () => log.push(SNAKES[chosenSnake].name);
    const nearMiss = () => [60, 10, 30].forEach(checkCloseCall);
    for (let i = 0; i < 4; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    wearing();
    swallowOrb(orbs.find((orb) => orb.kind === 0));
    wearing();
    log.push($('world-card').textContent);
    for (let i = 0; i < 3; i++) nearMiss();
    wearing();
    endGame();
    step(300);
    log.push($('end-news').textContent);
    return log;
  });
  assert.deepEqual(log, [
    'Green tree python',
    'Ivory python',
    'Ivory pythonYou earned a new snake',
    'Coral snake',
    'You earned the ivory python and the coral snake',
  ]);
  await page.click('text=Snake:');
  assert.equal(await page.locator('#chooser-options button:enabled').count(), 3);
  await page.click('#chooser-options button:nth-child(3)');
  await page.keyboard.press('Escape');
  await page.reload();
  assert.deepEqual(await page.evaluate(() => [SNAKES[chosenSnake].name, totalLights]), ['Coral snake', 75]);
  await page.close();
});

test('starting at the lake and reaching Dawn turns you into the blue viper at once', async () => {
  const page = await openStepped();
  const result = await page.evaluate(() => {
    furthestWorld = 3;
    startWorld = 3;
    startGame();
    const before = SNAKES[chosenSnake].name;
    for (let i = 0; i < 7; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    return [before, WORLDS[world].name, SNAKES[chosenSnake].name, state];
  });
  assert.deepEqual(result, ['Green tree python', 'Dawn', 'Blue viper', 'play']);
  await page.close();
});

test('a snake earned in an earlier version arrives when the next game starts, once', async () => {
  const page = await openStepped();
  await page.evaluate(() => localStorage.setItem('blackice.world', '4'));
  await page.reload();
  const result = await page.evaluate(() => {
    startGame();
    const first = SNAKES[chosenSnake].name;
    chosenSnake = 0;
    leaveGame();
    startGame();
    return [first, SNAKES[chosenSnake].name];
  });
  assert.deepEqual(result, ['Blue viper', 'Green tree python']);
  await page.close();
});

test('zen mode has no score, no losing and earns nothing', async () => {
  const page = await openStepped();
  await page.click('text=Zen mode:');
  await page.click('#play-button');
  const result = await page.evaluate(() => {
    snake.length = 900;
    for (let i = 0; i < 8; i++) swallowOrb(orbs.find((orb) => orb.kind === 0));
    let touched = false;
    for (let i = 0; i < 400; i++) {
      wantedAngle = snake.heading + 1.4;
      advance(1);
      touched ||= bodyClearance(sampleBody()) < 0;
    }
    return [touched, state, score, world, furthestWorld];
  });
  assert.deepEqual(result, [true, 'play', 0, 1, 0]);
  await page.keyboard.press('Space');
  await page.click('text=Leave game');
  assert.deepEqual(await page.evaluate(() => [state, world, totalLights, bestScore]), ['ready', 0, 0, 0]);
  await page.close();
});

test('a photo can be taken from the pause menu and saved', async () => {
  const page = await openStepped();
  await page.click('#play-button');
  await page.evaluate(() => step(60));
  const before = await page.evaluate(() => canvas.width);
  await page.keyboard.press('Space');
  await page.click('text=Take a photo');
  await page.waitForSelector('#photo-image[src^="blob:"]');
  await page.waitForFunction(() => $('photo-image').naturalWidth > 0, null, { polling: 100 });
  assert.deepEqual(await page.evaluate(() => [$('photo-image').naturalWidth, canvas.width]), [2560, before]);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#photo-save')]);
  assert.equal(download.suggestedFilename(), 'black-ice.jpg');
  await page.click('#photo-back');
  await page.click('#play-button');
  assert.equal(await page.evaluate(() => state), 'play');
  await page.close();
});

test('the wind only blows in the blizzard, and the journey loops after dawn', async () => {
  const page = await openStepped();
  const result = await page.evaluate(() => {
    startGame();
    const calm = windSpeed();
    enterWorld(2);
    orbs = [];
    step(240);
    const windy = windSpeed();
    startWorld = 4;
    return [calm, windy > 10, worldForLights(6), worldForLights(7), state];
  });
  assert.deepEqual(result, [0, true, 4, 0, 'play']);
  await page.close();
});
