// What a midnight sounds like. Nothing here is a recording: every note is made on the telephone from plain waves, in one key (D, five notes), so that whatever follows whatever, it fits.
// instrument(ac): the sounds themselves, on any audio clock (the film of the page renders the same ones without a loudspeaker). ears(): when the page may be heard at all:
// only once somebody has touched it, never with the switch off, and silent while the page lies in the background.
const ROOT = 293.66, FIVE = [0, 2, 4, 7, 9], st = (n) => ROOT * 2 ** (n / 12), deg = (i) => st(12 * Math.floor(i / 5) + FIVE[((i % 5) + 5) % 5]);
export function instrument(ac, to = ac.destination, loud = 0.9) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sr = ac.sampleRate;
  // a room with a long soft echo, and a hand on the volume so that nothing is ever harsh
  const press = ac.createDynamicsCompressor(), end = ac.createGain(), room = ac.createConvolver(), back = ac.createGain(); press.threshold.value = -16; press.ratio.value = 5; press.attack.value = 0.004; press.release.value = 0.22; end.gain.value = loud; back.gain.value = 0.9; room.connect(back).connect(press).connect(end).connect(to);
  { const n = Math.round(sr * 2.9), b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 0.55 * Math.exp(-t * 1.1) + 0.06; y += k * ((rnd() * 2 - 1) - y); d[i] = t < 0.012 ? 0 : y * Math.exp(-t * 2.1) * Math.min(1, (t - 0.012) / 0.03) * (1 - t / 2.9); } } room.buffer = b; }
  const noise = (() => { const n = sr * 2, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; return b; })();
  let bus = null; const fresh = () => { const dry = ac.createGain(), wet = ac.createGain(); dry.connect(press); wet.connect(room); bus = { dry, wet }; }; fresh();
  const out = (node, pan, wet) => { let n = node; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(bus.dry); if (wet > 0) { const w = ac.createGain(); w.gain.value = wet; n.connect(w).connect(bus.wet); } };
  const swell = (g, t, a, v, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const tone = (t, f, v, d, { a = 0.005, type = 'sine', pan = 0, wet = 0.4, f0 = 0, bend = 0.06, off = 0 } = {}) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; if (f0) { o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f, t + bend); } else o.frequency.value = f; o.detune.value = off; swell(g, t, a, v, d); o.connect(g); out(g, pan, wet); o.start(t); o.stop(t + a + d + 0.05); };
  // a small bell of glass: one clear note, and two that are gone at once
  const bell = (t, f, v, d, pan = 0, wet = 0.5) => { tone(t, f, v, d, { pan, wet }); tone(t, f * 2.756, v * 0.2, d * 0.3, { pan, wet }); tone(t, f * 5.404, v * 0.06, d * 0.14, { pan, wet }); };
  const air = (t, d, f0, f1, v, { a = 0.3, q = 0.8, pan = 0, wet = 0.35 } = {}) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d * 0.6); swell(g, t, a, v, d); s.connect(b).connect(g); out(g, pan, wet); s.start(t, rnd()); s.stop(t + a + d + 0.05); };
  const pad = (t, fs, v, d, { a = 0.25, from = 700, top = 2200, type = 'triangle', wet = 0.6 } = {}) => { const g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = 0.4; l.frequency.setValueAtTime(from, t); l.frequency.linearRampToValueAtTime(top, t + a); l.frequency.exponentialRampToValueAtTime(Math.max(200, from * 0.6), t + a + d); swell(g, t, a, v, d); l.connect(g); out(g, 0, wet); for (const f of fs) for (const c of [-5, 5]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = c; o.connect(l); o.start(t); o.stop(t + a + d + 0.05); } };
  const dust = (t, n, over, lo, hi, v) => { for (let i = 0; i < n; i++) tone(t + over * rnd() ** 1.5, deg(Math.round(lo + (hi - lo) * rnd())), v * (0.4 + 0.6 * rnd()), 0.35 + 0.5 * rnd(), { pan: rnd() * 1.5 - 0.75, wet: 0.7 }); };
  let held = null;
  const I = {
    // the last three seconds, and the ring that closes
    tick(t) { bell(t, st(12), 0.11, 0.35, 0, 0.35); },
    round(t, d = 1.9) { pad(t, [st(-12), st(-5), st(0)], 0.035, 0.5, { a: d, from: 260, top: 1700 }); air(t, 0.3, 500, 3200, 0.018, { a: d, q: 1.1 }); },
    close(t) { bell(t, st(0), 0.13, 2.4); bell(t + 0.02, st(7), 0.07, 2); tone(t, st(-12), 0.1, 1.5, { a: 0.01 }); },
    // while a finger gathers the light (c: how much, 0..1): one voice that climbs, a second a fifth above it, and the glitter that runs in. below 0: the finger has gone
    gather(t, c) {
      if (c < 0) { if (!held) return; const h = held; held = null; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, 0.05); for (const n of h.n) n.stop(t + 0.4); return; }
      if (!held) { const g = ac.createGain(), l = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(), e = ac.createOscillator(), w = ac.createGain(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), m = ac.createGain(); g.gain.value = 0; l.type = 'lowpass'; l.frequency.value = 400; a.type = b.type = 'triangle'; b.detune.value = 6; e.frequency.value = 5; w.gain.value = 0; e.connect(w); w.connect(a.detune); w.connect(b.detune); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 3; m.gain.value = 0; s.connect(f).connect(m).connect(g); a.connect(l); b.connect(l); l.connect(g); out(g, 0, 0.45); for (const n of [a, b, e, s]) n.start(t); held = { g, l, a, b, e, w, f, m, n: [a, b, e, s], step: 0 }; }
      const h = held, f = st(-12) * 2 ** (c * 1.0), set = (p, v, k = 0.04) => p.setTargetAtTime(v, t, k); set(h.g.gain, 0.015 + 0.06 * c); set(h.a.frequency, f); set(h.b.frequency, f * 1.5); set(h.l.frequency, 350 + 2600 * c * c); set(h.e.frequency, 4 + 7 * c); set(h.w.gain, 6 + 16 * c); set(h.f.frequency, 1500 + 4200 * c); set(h.m.gain, 0.35 * c);
      for (; h.step < 5 && c >= 0.16 + h.step * 0.17; h.step++) bell(t, deg(5 + h.step), 0.03 + 0.008 * h.step, 0.5, h.step % 2 ? 0.35 : -0.35);
    },
    // the light crosses one more year on its way to the bark
    climb(t, i) { bell(t, deg(6 + i), 0.11 + 0.014 * i, 0.55, (i % 2 ? 1 : -1) * 0.1 * i, 0.55); tone(t, deg(1 + i), 0.07, 0.3, { type: 'triangle' }); air(t, 0.12, 1800 + 500 * i, 3000 + 900 * i, 0.02, { a: 0.02, q: 2 }); },
    // it bursts: a soft push from below and a breath of air; big: how much of both
    burst(t, k, big = 1) {
      if (k === 7) { tone(t, st(-24), 0.16, 1.2, { a: 1.9, wet: 0.5 }); air(t, 0.7, 900, 140, 0.05, { a: 1.4, q: 0.7 }); I.gather(t, -1); return; }      // the rarest: first everything goes dark, and then there is nothing at all
      tone(t, 46, 0.3 * big, 0.5, { f0: 150, bend: 0.16, a: 0.006, wet: 0.15 }); tone(t, st(-12), 0.16 * big, 0.4, { f0: st(4), bend: 0.12, type: 'triangle', wet: 0.3 }); air(t, 0.9 * big, 700, 5200, 0.17 * big, { a: 0.04, q: 0.6 }); pad(t, [st(0), st(7), st(12)], 0.085 * big, big > 1 ? 2.4 : 1.0, { a: 0.03, from: 1600, top: 3400 }); dust(t + 0.1, Math.round(9 * big), (big > 1 ? 2.2 : 1.3) * big, 10, 18, 0.03);
    },
    // and sets into a piece. Each of the eight has a voice of its own
    set(t, k) {
      if (k === 0) [12, 16, 19].forEach((n, i) => bell(t + i * 0.085, st(n), 0.15 - i * 0.02, 1.5, (i - 1) * 0.3));
      else if (k === 1) { pad(t, [st(-5), st(0), st(4), st(11)], 0.085, 2.2, { a: 0.2, from: 900, top: 2000, type: 'sawtooth' }); bell(t, st(16), 0.12, 1.6, -0.3); bell(t + 0.16, st(11), 0.10, 1.8, 0.3); }
      else if (k === 2) { pad(t, [st(7), st(12), st(14), st(19)], 0.07, 3.2, { a: 0.5, from: 800, top: 4200 }); [19, 23, 26, 31].forEach((n, i) => tone(t + i * 0.12, st(n), 0.035, 2.4, { a: 0.4, pan: (i - 1.5) * 0.45, off: i * 3, wet: 0.9 })); dust(t + 0.2, 20, 2.4, 13, 21, 0.028); }
      else if (k === 3) { for (let i = 0; i < 7; i++) { bell(t + i * 0.07, deg(5 + i), 0.12, 1.1, (i - 3) * 0.2); bell(t + 0.62 + i * 0.07, deg(16 - i), 0.055, 1.1, (3 - i) * 0.25, 0.9); } tone(t, st(-12), 0.09, 1.6, { a: 0.02 }); }
      else if (k === 4) [[0, 21], [0.11, 26], [0.19, 19], [0.34, 28], [0.47, 24]].forEach(([d, n], i) => tone(t + d, st(n), 0.19 - i * 0.015, 0.26, { f0: st(n - 11), bend: 0.045, pan: [-0.3, 0.4, 0, -0.5, 0.25][i], wet: 0.8 }));
      else if (k === 5) { [7, 14, 19].forEach((n, i) => { tone(t, st(n), 0.075 - i * 0.01, 2.3, { a: 0.55, off: 0, pan: -0.3, wet: 0.8 }); tone(t, st(n), 0.075 - i * 0.01, 2.3, { a: 0.55, off: 7, pan: 0.3, wet: 0.8 }); }); bell(t + 0.62, st(24), 0.08, 1.8); }
      else if (k === 6) { tone(t, st(-24), 0.16, 3.4, { a: 0.3, wet: 0.5 }); pad(t, [st(-5), st(0), st(7), st(14)], 0.06, 3.6, { a: 0.5, from: 500, top: 2600 }); for (let i = 0; i < 15; i++) bell(t + i * 0.055, deg(3 + i), 0.075, 1.2, i / 7 - 1, 0.9); dust(t + 0.8, 24, 3, 14, 22, 0.026); }
      else { [-12, 0, 7, 12, 19].forEach((n, i) => bell(t + i * 0.03, st(n), 0.13 - i * 0.014, 4, (i - 2) * 0.25, 1)); pad(t + 0.1, [st(-12), st(-5), st(4), st(9)], 0.08, 4.2, { a: 0.8, from: 400, top: 3000 }); air(t, 2.4, 400, 6000, 0.05, { a: 0.5, q: 0.5 }); dust(t + 1, 26, 3, 12, 22, 0.028); }
    },
    // the envelope that is lifted open
    paper(t) { air(t, 0.16, 2600, 4200, 0.07, { a: 0.03, q: 1.3, wet: 0.1 }); tone(t, 120, 0.1, 0.1, { f0: 190, bend: 0.05, wet: 0.05 }); air(t + 0.42, 0.34, 1500, 5200, 0.06, { a: 0.12, q: 1, wet: 0.15 }); },
    // somebody does not want to wait for the end of it
    cut(t) { I.gather(t, -1); const b = bus; fresh(); for (const g of [b.dry, b.wet]) { g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + 0.09); } setTimeout(() => { b.dry.disconnect(); b.wet.disconnect(); }, 400); },
  };
  return I;
}
export function ears(on = true) {
  const C = typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext; let ac = null, I = null, rest = 0;
  const sleep = () => { clearTimeout(rest); rest = setTimeout(() => { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }, 9000); };      // a clock that runs for nothing costs the battery
  const wake = () => { if (!C || !on || document.hidden) return; try { if (!ac) { ac = new C(); I = instrument(ac); } if (ac.state !== 'running') ac.resume().catch(() => {}); sleep(); } catch { ac = null; } };
  if (C) { for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden && ac) ac.suspend().catch(() => {}); }); }
  return {
    can: !!C, get on() { return on; }, get state() { return ac ? ac.state : ''; },
    set(v) { on = v; if (v) wake(); else if (ac) { I.cut(ac.currentTime); ac.suspend().catch(() => {}); } },
    // after: in how many seconds
    play(name, after = 0, ...a) { if (on && typeof window !== 'undefined' && window.__heard) window.__heard(name, after, a); if (!on || !ac || document.hidden) return; try { if (ac.state !== 'running') ac.resume().catch(() => {}); I[name](ac.currentTime + 0.008 + after, ...a); sleep(); } catch { /* without sound, then */ } },
  };
}
