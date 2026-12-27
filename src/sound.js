// Sound for the motion: a music box, a barrel organ and a toy car, all made in the browser.
// Every note is tied to a moment of the motion, so the tune slows down when the carousel does.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hertz = name => { const [, n, s, o] = /^([A-G])(#|b)?(\d)$/.exec(name); return 440 * 2 ** ((SEMI[n] + (s === '#' ? 1 : s === 'b' ? -1 : 0) + 12 * (+o + 1) - 69) / 12); };
// One word per step: a note name, or a dot that lets the note before it ring on
function line(text) {
  const out = [];
  text.replace(/\|/g, ' ').trim().split(/\s+/).forEach((w, i) => { if (w === '.') { if (out.length) out.at(-1).len++; } else if (w !== '-') out.push({ at: i, len: 1, f: w.split('+').map(hertz) }); });
  return out;
}

// Beethoven, "Für Elise" (1810), opening, one octave up as a music box plays it. Steps are sixteenths.
const ELISE = 'E6 D#6 | E6 D#6 E6 B5 D6 C6 | A5 . . C5 E5 A5 | B5 . . E5 G#5 B5 | C6 . . E5 E6 D#6 | E6 D#6 E6 B5 D6 C6 | A5 . . C5 E5 A5 | B5 . . E5 C6 B5 | A5 . . .';
const ELISE_LOW = '- - | - - - - - - | A3 E4 A4 . . . | E3 E4 G#4 . . . | A3 E4 A4 . . . | - - - - - - | A3 E4 A4 . . . | E3 E4 G#4 . . . | A3 E4 A4 .';
// "Ah! vous dirai-je, maman" (French, 1761), sung in Turkey as "Daha dün annemizin". Steps are quarters.
const DAHA = 'C5 C5 G5 G5 | A5 A5 G5 . | F5 F5 E5 E5 | D5 D5 C5 . | G5 G5 F5 F5 | E5 E5 D5 . | G5 G5 F5 F5 | E5 E5 D5 . | C5 C5 G5 G5 | A5 A5 G5 . | F5 F5 E5 E5 | D5 D5 C5 .';
const DAHA_LOW = 'C3 E4+G4 E3 E4+G4 | F3 F4+A4 C3 E4+G4 | D3 F4+A4 C3 E4+G4 | G3 F4+B4 C3 E4+G4 | C3 E4+G4 D3 F4+A4 | C3 E4+G4 G3 D4+G4 | C3 E4+G4 D3 F4+A4 | C3 E4+G4 G3 D4+F4 | C3 E4+G4 E3 E4+G4 | F3 F4+A4 C3 E4+G4 | D3 F4+A4 C3 E4+G4 | G3 F4+B4 C3 E4+G4';
// "La cucaracha" (Spanish folk song), the classic musical car horn. Steps are eighths.
const HORN = ['C5 C5 C5 F5 . . A5 . | C5 C5 C5 F5 . . A5 . . . | F5 . F5 E5 E5 D5 D5 C5 . .', 'C5 C5 C5 E5 . . G5 . | C5 C5 C5 E5 . . G5 . . . | C6 . D6 C6 Bb5 A5 G5 F5 . .'];

// What to play for a model: events in seconds of motion time, and how fast the motor turns (0 to 1)
export function score({ sound, motion }) {
  if (!sound) return null;
  const events = [], T = motion.duration, put = (t, voice, f, len = 0, gain = 1) => events.push({ t, voice, f, len, gain });
  if (sound.kind === 'musicbox') {
    const turn = t => motion.at(t).a / (2 * Math.PI), steps = 96, half = 48;
    for (let i = 1, last = 0; i / 240 < T; i++) {                      // the ratchet clicks eight times a turn while it is wound
      const now = Math.floor(-turn(i / 240) * 8 + 1e-6); if (now > last) put(i / 240, 'click', 2600, 0, 0.5); last = now;
    }
    const notes = [0, half].flatMap(o => [...line(ELISE).map(n => ({ ...n, gain: 1 })), ...line(ELISE_LOW).map(n => ({ ...n, gain: 0.55 }))].map(n => ({ ...n, at: n.at + o })));
    notes.sort((a, b) => a.at - b.at);
    let i = Math.round(6 * 240);
    for (const n of notes) { while (i < T * 240 && 1 + turn(i / 240) / sound.turns < n.at / steps) i++; n.f.forEach(f => put(i / 240, 'comb', f, 0, n.gain)); }
    return { events, motor: null };
  }
  if (sound.kind === 'organ') {
    const step = T / 48;
    for (const n of line(DAHA)) n.f.forEach(f => put(n.at * step, 'pipe', f, n.len * step * 0.86, 1));
    for (const n of line(DAHA_LOW)) n.f.forEach(f => put(n.at * step, 'pipe', f, step * (n.f.length > 1 ? 0.4 : 0.7), n.f.length > 1 ? 0.3 : 0.55));
    return { events: events.sort((a, b) => a.t - b.t), motor: null };
  }
  const step = 0.15;
  HORN.forEach((h, k) => { for (const n of line(h)) n.f.forEach(f => put(sound.from + k * 5.1 + n.at * step, 'horn', f, n.len * step * 0.8, 1)); });
  if (sound.wind) for (let t = 0.2; t < sound.wind; t += 0.11) put(t, 'click', 1700, 0, 0.3);
  const at = t => motion.at(Math.min(T, Math.max(0, t))).x, speed = t => Math.max(0, (at(t + 0.03) - at(t - 0.03)) / 0.06);
  let top = 1; for (let t = 0; t < T; t += 0.1) top = Math.max(top, speed(t));
  return { events: events.filter(e => e.t < T).sort((a, b) => a.t - b.t), motor: t => speed(t) / top };
}

// The instruments. `ctx` can be a live or an offline audio context.
export function instruments(ctx) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), wet = ctx.createGain();
  master.connect(limit).connect(ctx.destination); room.connect(wet).connect(master); wet.gain.value = 0.35;
  const rate = ctx.sampleRate, noise = ctx.createBuffer(1, rate, rate), echo = ctx.createBuffer(2, rate * 0.7, rate);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  for (const c of [0, 1]) { const d = echo.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / rate * 9) * 0.18; }
  room.buffer = echo;
  const osc = (type, f, when, stop, out) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(out); o.start(when); o.stop(stop); return o; };
  const low = (f, out) => { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(out); return b; };
  const ring = (when, peak, decay, out) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, when + decay); g.connect(out); return g; };
  const held = (when, peak, len, soft, out) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + soft); g.gain.setValueAtTime(peak, when + Math.max(soft, len)); g.gain.linearRampToValueAtTime(0, when + Math.max(soft, len) + 0.06); g.connect(out); return g; };
  const both = ctx.createGain(); both.connect(master); both.connect(room);
  const voices = {
    comb(f, when, len, k) {                                            // a plucked steel tooth: a pure tone with a short, high ping
      const d = 1.9 * Math.min(1.6, Math.sqrt(700 / f));
      osc('sine', f, when, when + d, ring(when, 0.26 * k, d, both));
      osc('sine', f * 2.01, when, when + d * 0.5, ring(when, 0.04 * k, d * 0.5, both));
      osc('sine', f * 6.27, when, when + 0.16, ring(when, 0.05 * k, 0.16, both));
    },
    pipe(f, when, len, k) {
      const g = held(when, 0.13 * k, len, 0.018, both), l = low(Math.min(5200, f * 6), g), end = when + len + 0.1;
      osc('square', f, when, end, l); osc('triangle', f * 2.004, when, end, l);
    },
    horn(f, when, len, k) {
      const l = low(2300, held(when, 0.13 * k, len, 0.01, both)), end = when + len + 0.1;
      osc('sawtooth', f, when, end, l); osc('sawtooth', f * 1.26, when, end, l);
    },
    click(f, when, len, k) {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3;
      s.connect(b).connect(ring(when, 0.5 * k, 0.03, both)); s.start(when, Math.random() * 0.8, 0.05);
    },
  };
  // Friction motor: toothed whine plus rushing gears, both follow the speed
  const whine = ctx.createOscillator(), whineLevel = ctx.createGain(), rush = ctx.createBufferSource(), band = ctx.createBiquadFilter(), rushLevel = ctx.createGain();
  whine.type = 'sawtooth'; whineLevel.gain.value = rushLevel.gain.value = 0; rush.buffer = noise; rush.loop = true; band.type = 'bandpass'; band.Q.value = 1.2;
  whine.connect(low(1100, whineLevel)); whineLevel.connect(master); rush.connect(band).connect(rushLevel).connect(master); whine.start(); rush.start();
  const motor = (s, when = ctx.currentTime) => {
    whine.frequency.setTargetAtTime(60 + 330 * s, when, 0.05); band.frequency.setTargetAtTime(500 + 2200 * s, when, 0.05);
    whineLevel.gain.setTargetAtTime(0.04 * Math.sqrt(s), when, 0.05); rushLevel.gain.setTargetAtTime(0.11 * s, when, 0.05);
  };
  return { master, motor, play: (e, when) => voices[e.voice](e.f, when, e.len, e.gain) };
}

// Live player that follows the clock of the viewer
export function createPlayer() {
  let ctx = null, band = null, song = null, on = false, offset = null, next = 0;
  const AHEAD = 0.25;                                                  // notes are booked this early, so a slow frame does not disturb the rhythm
  return {
    get on() { return on; },
    load(model) { song = score(model); offset = null; if (band) band.motor(0); return !!song; },
    async toggle(want) {
      on = want;
      if (on && !ctx) {
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only on Safari: play even when the phone is on silent */ }
        ctx = new AudioContext(); band = instruments(ctx); band.master.gain.value = 0;
      }
      if (!ctx) return;
      offset = null;
      band.master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.04);
      if (on) await ctx.resume(); else band.motor(0);
    },
    tick(t, moving) {
      if (!on || !song || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (!moving) { if (offset !== null) band.motor(0); offset = null; return; }
      if (offset === null || Math.abs(now - t - offset) > 0.5) { offset = now - t; next = song.events.findIndex(e => e.t >= t); if (next < 0) next = song.events.length; }
      else { const slip = now - t - offset; offset += Math.abs(slip) > 0.06 ? slip : slip * 0.05; }
      while (next < song.events.length && song.events[next].t < t + AHEAD) { const e = song.events[next++]; band.play(e, Math.max(now, offset + e.t)); }
      if (song.motor) band.motor(song.motor(t));
    },
  };
}
