// Plays the score with gentle, human timing in a large echoing hall.
// The melody, strings and glass each have their own volume, so the music can open up as you play well.
'use strict';

class Music {
  constructor(context, output, score) {
    this.context = context;
    this.buffers = new Map();
    this.chord = [1, 4, 8];
    this.flow = 0;

    this.tone = context.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 3400;
    this.tone.Q.value = 0.3;
    this.volume = context.createGain();
    this.volume.gain.value = 0.0001;
    this.level = context.createGain();
    this.level.gain.value = 0.7; // leaves room for chimes without distortion
    this.tone.connect(this.volume).connect(this.level).connect(output);

    this.wet = context.createGain();
    this.wet.gain.value = 0.6;
    this.wet.connect(this.createHall()).connect(this.tone);
    this.dry = context.createGain();
    this.dry.gain.value = 0.8;
    this.dry.connect(this.tone);

    this.play(score);
  }

  // Starts a piece on its own set of volumes while the one before it fades away.
  play(score) {
    const now = this.context.currentTime;
    if (this.stage) {
      for (const out of [this.stage.dry, this.stage.wet]) {
        out.gain.setTargetAtTime(0, now, 0.8);
        setTimeout(() => out.disconnect(), 9000);
      }
    }
    const bus = (level, ...targets) => {
      const gain = this.context.createGain();
      gain.gain.value = level;
      for (const target of targets) gain.connect(target);
      return gain;
    };
    const dry = bus(1, this.dry);
    const wet = bus(1, this.wet);
    this.stage = { dry, wet };
    this.piano = bus(1, dry, wet);
    this.melody = bus(0.8, dry, wet);
    this.strings = bus(0.15, wet);
    this.glass = bus(0, wet);
    this.effects ||= bus(1, this.dry, this.wet);

    this.score = score;
    this.index = 0;
    this.harmony = -1;
    this.nextTime = now + (this.started ? 1.6 : 0.25);
    this.started = true;
    this.upcomingChords = [];
    this.setFlow(this.flow);
  }

  // The hall echo: five seconds of noise that fades and darkens.
  createHall() {
    const rate = this.context.sampleRate;
    const length = rate * 5;
    const impulse = this.context.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const t = i / rate;
        smooth += (rand(-1, 1) - smooth) * (0.06 + 0.5 * Math.exp(-t * 1.5));
        data[i] = smooth * Math.exp(-t * 1.4) * Math.min(1, t / 0.03);
      }
    }
    const hall = this.context.createConvolver();
    hall.buffer = impulse;
    return hall;
  }

  playPiano(midi, time, loudness, hold, bus = this.piano) {
    const sample = nearestSample(midi);
    if (!pianoSamples.has(sample)) return;
    let buffer = this.buffers.get(sample);
    if (!buffer) {
      const channels = pianoSamples.get(sample);
      buffer = this.context.createBuffer(2, channels[0].length, SAMPLE_RATE);
      channels.forEach((data, ch) => buffer.copyToChannel(data, ch));
      this.buffers.set(sample, buffer);
      pianoSamples.set(sample, true); // the buffer holds its own copy now
    }
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    const pan = this.context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** ((midi - sample) / 12);
    filter.type = 'lowpass';
    filter.frequency.value = 700 + loudness * 3800 + Math.max(0, midi - 60) * 45;
    pan.pan.value = clamp((midi - 62) / 60, -0.45, 0.45);
    gain.gain.setValueAtTime(loudness, time);
    gain.gain.setTargetAtTime(0, time + hold, 0.3);
    source.connect(filter).connect(gain).connect(pan).connect(bus);
    source.start(time);
    source.stop(time + hold + 2);
  }

  playStrings(notes, time, length) {
    notes.forEach((midi, i) => {
      const gain = this.context.createGain();
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 760;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.03, time + length * 0.5);
      gain.gain.setValueAtTime(0.03, time + length * 0.8);
      gain.gain.linearRampToValueAtTime(0, time + length * 1.5);
      filter.connect(gain).connect(this.strings);
      for (const [type, cents] of [
        ['triangle', -5 + i],
        ['sawtooth', 5 - i],
      ]) {
        const osc = this.context.createOscillator();
        osc.type = type;
        osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        osc.detune.value = cents;
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + length * 1.55);
      }
    });
  }

  playGlass(midi, time, loudness) {
    const pitch = 440 * 2 ** ((midi - 69) / 12);
    for (const [ratio, level, decay] of [
      [1, 1, 0.9],
      [2.76, 0.22, 0.28],
    ]) {
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.frequency.value = pitch * ratio;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(loudness * level, time + 0.008);
      gain.gain.setTargetAtTime(0, time + 0.008, decay);
      osc.connect(gain).connect(this.glass);
      osc.start(time);
      osc.stop(time + decay * 6);
    }
  }

  // At each change of harmony, note which chord is coming and let the strings hold it.
  startHarmony(from, ticks, time, length) {
    const notes = this.score.notes.filter((n) => n.tick < from + ticks && n.tick + n.length > from);
    const accompaniment = notes.filter((n) => n.voice !== 'melody');
    const chord = [...new Set((accompaniment.length ? accompaniment : notes).map((n) => n.midi % 12))];
    this.upcomingChords.push([time, chord]);
    const lowest = Math.min(...notes.map((n) => n.midi));
    const root = lowest < 48 ? lowest + 12 : lowest;
    this.playStrings([root, ...chord.slice(0, 3).map((n) => n + 48)], time, length);
  }

  // Queues notes a little ahead of the clock.
  run(until) {
    const now = this.context.currentTime;
    if (this.nextTime < now) this.nextTime = now + 0.1;
    while (this.nextTime < until) {
      const { notes, barTicks, pedalTicks, beatTicks, secondsPerTick, totalTicks } = this.score;
      const note = notes[this.index];
      const next = notes[this.index + 1];
      const step = note.tick % barTicks;
      // breathe at the bar lines and slow down over the last four bars
      const ending = Math.max(0, note.tick - (totalTicks - 4 * barTicks)) / barTicks;
      const nearBarLine = step >= barTicks * 0.92 || step < barTicks * 0.08;
      const tick = secondsPerTick * (1 + ending * 0.1) * (nearBarLine ? 1.05 : 1);
      const time = this.nextTime + rand(0, 0.01);

      const harmonyTicks = pedalTicks || barTicks / 2;
      const harmony = Math.floor(note.tick / harmonyTicks);
      if (harmony !== this.harmony) {
        this.harmony = harmony;
        this.startHarmony(harmony * harmonyTicks, harmonyTicks, this.nextTime, harmonyTicks * tick);
      }
      const onBeat = note.tick % beatTicks === 0;
      if (note.voice === 'ripple') {
        const height = clamp((note.midi - 56) / 26, 0, 1);
        const loudness = 0.19 + height * 0.09 + (onBeat ? 0.035 : 0) + rand(-0.018, 0.018);
        const pedal = pedalTicks ? pedalTicks - (note.tick % pedalTicks) : 0;
        this.playPiano(note.midi, time, loudness, Math.min(5, Math.max(note.length, pedal) * tick) + 0.12);
        if (onBeat && this.flow > 0.3) this.playGlass(Math.min(note.midi + 24, 100), time, 0.045);
      } else if (note.voice === 'bass') {
        this.playPiano(note.midi, time, 0.33 + rand(-0.02, 0.02), Math.min(5, note.length * tick));
      } else {
        this.playPiano(
          note.midi,
          time,
          0.47 + rand(-0.02, 0.03),
          Math.min(5, note.length * tick),
          this.melody,
        );
        if (this.flow > 0.05) this.playGlass(Math.min(note.midi + 12, 100), time, 0.09);
      }

      if (next) {
        this.nextTime += (next.tick - note.tick) * tick;
        this.index++;
      } else {
        this.nextTime += Math.min(6, note.length * tick) + 5;
        this.index = 0;
        this.harmony = -1;
      }
    }
  }

  // Pitch classes (0 to 11) of the harmony sounding right now.
  currentChord() {
    while (this.upcomingChords.length && this.upcomingChords[0][0] <= this.context.currentTime + 0.05)
      this.chord = this.upcomingChords.shift()[1];
    return this.chord;
  }

  // flow 0: distant and bare. flow 1: full melody, strings and glass.
  setFlow(flow) {
    this.flow = flow;
    const now = this.context.currentTime;
    this.melody.gain.setTargetAtTime(0.8 + 0.4 * flow, now, 0.5);
    this.strings.gain.setTargetAtTime(0.15 + 0.85 * flow, now, 0.8);
    this.glass.gain.setTargetAtTime(flow, now, 0.5);
  }

  shape(volume, cutoff, seconds) {
    const now = this.context.currentTime;
    this.volume.gain.setTargetAtTime(volume, now, seconds);
    this.tone.frequency.setTargetAtTime(cutoff, now, seconds);
  }
}
