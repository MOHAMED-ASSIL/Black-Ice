// Small helpers used everywhere.
'use strict';

const $ = (i) => document.getElementById(i);

const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
// rand() 0..1, rand(max) 0..max, rand(min, max)
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const TAU = Math.PI * 2;
const memoryFallback = {};
// Saved settings. Falls back to memory when storage is blocked.
const loadSetting = (k) => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return memoryFallback[k];
  }
};

const saveSetting = (k, v) => {
  memoryFallback[k] = v;
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
};

// Erases everything the game has saved, except one setting.
const eraseSettings = (kept) => {
  try {
    for (const k of Object.keys(localStorage))
      if (k.startsWith('blackice.') && k !== kept) localStorage.removeItem(k);
  } catch (e) {}
};

const mod = (v, m) => ((v % m) + m) % m;

// Shortest signed distance on a world that wraps around.
const wrapDelta = (d, m) => d - m * Math.round(d / m);
