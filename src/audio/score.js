// Turns the note text in src/audio/scores/ into a list of notes to play.
'use strict';

const NOTE_STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiNumber = (name) =>
  NOTE_STEPS[name[0]] + (name[1] === '#' ? 1 : 0) + 12 * (Number(name.slice(-1)) + 1);

// barTicks: ticks in a bar. pedalTicks: how long accompaniment notes ring on (0 plays them as written).
// beatTicks: which notes get a gentle accent. Returns notes as { tick, midi, length, voice }.
function readScore({ bars, barTicks, ...settings }) {
  const notes = [];
  bars.forEach((lanes, bar) =>
    lanes.forEach((text, lane) => {
      for (const part of text ? text.split(' | ') : []) {
        const [timing, ...names] = part.split(' ');
        const [at, length] = timing.split(':').map(Number);
        const voice = ['ripple', 'bass', 'melody'][lane];
        for (const name of names)
          notes.push({ tick: bar * barTicks + at, midi: midiNumber(name), length, voice });
      }
    }),
  );
  notes.sort((a, b) => a.tick - b.tick);
  return { ...settings, barTicks, notes, totalTicks: bars.length * barTicks };
}
