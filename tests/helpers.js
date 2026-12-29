// Opens the game in a real browser. Used by every test file.
'use strict';

const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

let browser;
const start = async () => {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
};
const stop = () => browser && browser.close();

async function open(file) {
  const page = await browser.newPage({ viewport: { width: 700, height: 480 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https:/, (route) => route.abort()); // the game must also work offline
  await page.goto(pathToFileURL(path.join(__dirname, '..', file)).href);
  return { page, errors };
}

// Replaces the browser's clock so that tests run the same way on fast and slow machines.
async function openStepped(prepare) {
  const page = await browser.newPage({ viewport: { width: 700, height: 480 } });
  await page.route(/^https:/, (route) => route.abort());
  await page.addInitScript(() => {
    let now = 0;
    let frame;
    // Preparing the piano is heavy work that these tests do not need. It has a test of its own.
    window.Worker = class {
      postMessage() {}
    };
    // Rare visitors come by chance, so only the tests about them let them in.
    addEventListener('DOMContentLoaded', () => {
      window.realExpectVisitor = expectVisitor;
      expectVisitor = () => {};
    });
    performance.now = () => now;
    window.requestAnimationFrame = (callback) => (frame = callback);
    // Runs the whole game for each frame without drawing. Drawing hundreds of frames in one go
    // leaves the browser busy long after the test has moved on.
    window.advance = (frames, milliseconds = 1000 / 60) => {
      const draw = drawScene;
      drawScene = () => {};
      for (let i = 0; i < frames; i++) frame((now += milliseconds));
      drawScene = draw;
    };
    // The same, but draws the last frame.
    window.step = (frames, milliseconds = 1000 / 60) => {
      advance(frames - 1, milliseconds);
      frame((now += milliseconds));
    };
  });
  if (prepare) await page.addInitScript(prepare);
  await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
  return page;
}

module.exports = { start, stop, open, openStepped };
