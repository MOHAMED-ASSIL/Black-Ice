// Sound output: music, wind, and effects tuned to the current chord.
'use strict';

let audio;
let windGain;
let masterGain;
let music;

// Muffles the music when paused or frozen.
const updateMusicMood = () => {
  if (!music) return;
  if (state === 'over') music.shape(0.45, 600, 0.5);
  else if (state === 'sunrise') music.shape(1.2, 6800, 1.6);
  else if (state === 'pause') music.shape(0.35, 1000, 0.25);
  else if (slowTimer > 0) music.shape(0.8, 520, 0.06);
  else music.shape(1, 3400 + flow * 2600, 0.6);
};

// Browsers only allow sound after a click or key press, so this runs on the first one.
const startAudio = () => {
  try {
    if (!audio) {
      audio = new (window.AudioContext || webkitAudioContext)();
      masterGain = audio.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      const lim = audio.createDynamicsCompressor();
      lim.threshold.value = -10;
      lim.ratio.value = 6;
      masterGain.connect(lim).connect(audio.destination);
      const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
      const d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        l = l * 0.985 + rand(-1, 1) * 0.015;
        d[i] = l * 6 * Math.min(1, i / 8000, (d.length - i) / 8000);
      }
      const s = audio.createBufferSource();
      const f = audio.createBiquadFilter();
      windGain = audio.createGain();
      s.buffer = b;
      s.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 380;
      windGain.gain.value = 0.018;
      s.connect(f).connect(windGain).connect(masterGain);
      s.start();
      music = new Music(audio, masterGain, WORLDS[world].score);
      updateMusicMood();
      setInterval(() => {
        if (audio.state === 'running' && openingSamples.every((midi) => pianoSamples.has(midi)))
          music.run(audio.currentTime + 1.3);
      }, 120);
    }
    audio.resume().catch(() => {});
  } catch (e) {}
};

// Rings notes from the chord the music is playing right now.
const playOrbChime = (big) => {
  if (!music || muted) return;
  const ch = [...new Set(music.currentChord())].map((m) => m + 84).sort((a, b) => a - b);
  const t = audio.currentTime;
  const i = orbsEaten % ch.length;
  (big ? ch : [ch[i], ch[(i + 1) % ch.length]]).forEach((m, k) =>
    music.playPiano(m, t + k * 0.085, big ? 0.34 : 0.4 - k * 0.12, 2.6, music.effects),
  );
};

// A few high glass notes, for close calls and the final shatter.
const playGlassNotes = (count, loudness) => {
  if (!music || muted) return;
  const chord = music.currentChord();
  for (let i = 0; i < count; i++)
    music.playPiano(
      84 + chord[i % chord.length] + (i > 3 ? 12 : 0),
      audio.currentTime + i * 0.05,
      loudness,
      1.6,
      music.effects,
    );
};

// Cracking ice when the game ends.
const playFreezeSound = () => {
  if (!music || muted) return;
  const b = audio.createBuffer(1, audio.sampleRate * 0.7, audio.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++)
    d[i] = rand(-1, 1) * (rand() < 0.02 + 0.3 * Math.exp(-i / 1500) ? 1 : 0.05) * (1 - i / d.length) ** 2;
  const s = audio.createBufferSource();
  const f = audio.createBiquadFilter();
  const g = audio.createGain();
  f.type = 'bandpass';
  f.frequency.value = 2400;
  g.gain.value = 0.13;
  s.buffer = b;
  s.connect(f).connect(g);
  g.connect(masterGain);
  g.connect(music.wet);
  s.start();
};
