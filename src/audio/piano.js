// A synthesised felt piano. No recordings are used.
'use strict';

const SAMPLE_RATE = 44100;
const pianoSamples = new Map();

function renderPianoNote(midi) {
  // one struck note: slightly stretched overtones, each dying away at its own speed, two strings per ear
  const f0 = 440 * 2 ** ((midi - 69) / 12);
  const n = (SAMPLE_RATE * 6) | 0;
  const out = [new Float32Array(n), new Float32Array(n)];
  const B = 0.00028 * (f0 / 220) ** 0.6;
  const long = 5.2 * (220 / f0) ** 0.45;
  out.forEach((d, ch) => {
    for (let h = 1; h <= 40; h++) {
      const f = h * f0 * Math.sqrt(1 + B * h * h);
      if (f > 7000) break;
      const amp = h ** -1.15 * Math.abs(Math.sin(Math.PI * h * 0.121) / 0.37) * Math.exp(-(f - f0) / 1050);
      if (amp < 0.0006) continue;
      for (const [g, T, c] of [
        [0.72, (long * 0.34) / (1 + 0.22 * h), -0.35],
        [0.28, (long * 1.25) / (1 + 0.16 * h), 0.4],
      ]) {
        const w = (TAU * f * 2 ** ((c + ch * 0.25) / 1200)) / SAMPLE_RATE;
        const r = Math.exp(-1 / (T * SAMPLE_RATE));
        const k = 2 * r * Math.cos(w);
        const r2 = r * r;
        let y1 = 0;
        let y0 = amp * g * r * Math.sin(w);
        for (let i = 0; i < n; i++) {
          d[i] += y0;
          const y = k * y0 - r2 * y1;
          y1 = y0;
          y0 = y;
        }
      }
    }
    let l = 0;
    for (let i = 0; i < n; i++) {
      if (i < 3000) {
        l += (rand(-1, 1) - l) * 0.045;
        d[i] += l * 0.16 * Math.exp(-i / 520);
      }
      const at = Math.min(1, i / 260);
      const rel = Math.min(1, (n - i) / 14000);
      d[i] *= (0.5 - 0.5 * Math.cos(Math.PI * at)) * rel * 0.3;
    }
  });
  return out;
}

// The piano renders every third note and shifts the pitch for those between.
const nearestSample = (m) => Math.round((m - 36) / 3) * 3 + 36;

// Notes for the opening piece come first, so the music can start while the rest are prepared.
const samplesFor = (score) => [...new Set(score.notes.map((n) => nearestSample(n.midi)))];
const openingSamples = [...new Set([...samplesFor(MOONLIGHT), 84, 87, 90, 93, 96])];
const neededSamples = [
  ...new Set([
    ...openingSamples,
    ...[CLAIR_DE_LUNE, PRELUDE_C_MINOR, GYMNOPEDIE, ARABESQUE].flatMap(samplesFor),
  ]),
];

// Rendering takes a second or two, so it happens in a background worker while the title is showing.
(function preparePiano() {
  const oneByOne = () => {
    const midi = neededSamples.find((m) => !pianoSamples.has(m));
    if (midi == null) return;
    pianoSamples.set(midi, renderPianoNote(midi));
    setTimeout(oneByOne, 12);
  };
  try {
    const code = `const TAU = Math.PI * 2, SAMPLE_RATE = ${SAMPLE_RATE}, rand = ${rand};
      ${renderPianoNote}
      onmessage = (e) => {
        for (const midi of e.data) {
          const channels = renderPianoNote(midi);
          postMessage([midi, channels], channels.map((c) => c.buffer));
        }
      };`;
    const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    worker.onmessage = (e) => {
      pianoSamples.set(...e.data);
      if (pianoSamples.size === neededSamples.length) worker.terminate();
    };
    worker.onerror = oneByOne;
    worker.postMessage(neededSamples);
  } catch (e) {
    oneByOne();
  }
})();
