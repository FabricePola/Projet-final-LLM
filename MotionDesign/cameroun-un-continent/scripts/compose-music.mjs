#!/usr/bin/env node
// Bande originale « Cameroun : un continent dans un pays » — 90 s.
// Composition originale, synthétisée entièrement ici (aucun échantillon, aucun
// service externe, aucun morceau existant) : balafon en synthèse modale, guitare
// en Karplus-Strong, basse, djembé, toms, grosse caisse, shaker, claps, cloches FM,
// nappe de cordes, réverbération Freeverb. Tout est déterministe (graine fixe).
//
//   node scripts/compose-music.mjs  →  assets/audio/soundtrack/bande-originale.wav
//
// Tempo 120 BPM : une mesure = 2 s, donc chaque changement de scène
// (8, 18, 28, 40, 50, 60, 72, 82 s) tombe sur un premier temps.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets/audio/soundtrack/bande-originale.wav');

const SR = 48000, DUR = 90, N = SR * DUR;
const BPM = 120, BEAT = 60 / BPM, BAR = 4 * BEAT, S16 = BEAT / 4;
const T = (bar, beat = 0) => bar * BAR + beat * BEAT;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = Math.PI * 2;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = rng(20261210);
const noise = () => rnd() * 2 - 1;
const hum = (t, ms = 4) => t + (rnd() - 0.5) * 2 * (ms / 1000); // léger jeu humain
const hv = (v, p = 0.08) => v * (1 + (rnd() - 0.5) * 2 * p);

// ---------------------------------------------------------------- bus
const L = new Float32Array(N), R = new Float32Array(N), SEND = new Float32Array(N);

// Dynamique générale par scène (progression demandée par le brief).
const DYN = [[0, 0.55], [7.5, 0.6], [8, 0.72], [17.5, 0.8], [18, 0.86], [28, 0.82], [40, 0.78],
  [48, 0.95], [50, 1.0], [58, 1.0], [60, 0.94], [72, 1.0], [82, 1.06], [90, 1.06]];
function dyn(t) {
  for (let i = 0; i < DYN.length - 1; i++) {
    const [a, va] = DYN[i], [b, vb] = DYN[i + 1];
    if (t >= a && t < b) return va + (vb - va) * (t - a) / (b - a);
  }
  return DYN[DYN.length - 1][1];
}

function put(sig, t0, gain = 1, pan = 0, send = 0.2) {
  const g = gain * dyn(t0);
  const a = (pan + 1) * Math.PI / 4, gl = Math.cos(a) * g, gr = Math.sin(a) * g;
  const i0 = Math.round(t0 * SR);
  for (let k = 0; k < sig.length; k++) {
    const i = i0 + k;
    if (i < 0) continue;
    if (i >= N) break;
    const s = sig[k];
    L[i] += s * gl; R[i] += s * gr; SEND[i] += s * g * send;
  }
}
function put2([sl, sr], t0, gain = 1, send = 0.3) {
  const g = gain * dyn(t0), i0 = Math.round(t0 * SR);
  for (let k = 0; k < sl.length; k++) {
    const i = i0 + k;
    if (i < 0) continue;
    if (i >= N) break;
    L[i] += sl[k] * g; R[i] += sr[k] * g; SEND[i] += (sl[k] + sr[k]) * 0.5 * g * send;
  }
}

// ---------------------------------------------------------------- DSP
class SVF { // filtre à variables d'état (TPT)
  constructor(fc, q = 0.707) { this.ic1 = 0; this.ic2 = 0; this.q = q; this.set(fc, q); }
  set(fc, q = this.q) {
    this.q = q;
    const g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR), k = 1 / q;
    this.k = k; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
  }
  run(x) {
    const v3 = x - this.ic2;
    const v1 = this.a1 * this.ic1 + this.a2 * v3;
    const v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
    this.ic1 = 2 * v1 - this.ic1; this.ic2 = 2 * v2 - this.ic2;
    this.lp = v2; this.bp = v1; this.hp = x - this.k * v1 - v2;
    return v2;
  }
}
function polyblep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}

// ---------------------------------------------------------------- instruments
// Balafon : lames accordées (partiels f, 3.93f, 9.4f) + calebasse et mirliton (bourdonnement).
function balafon(m, vel = 0.8, len = 1.4) {
  const f = mtof(m), n = Math.round(len * SR), out = new Float32Array(n);
  const d1 = 0.26 + 0.55 * Math.max(0, Math.min(1, (76 - m) / 26));
  const parts = [[1, 1, d1], [3.93, 0.34, d1 * 0.22], [9.4, 0.09, d1 * 0.07], [2.01, 0.05, d1 * 0.35]];
  const bright = 0.6 + 0.4 * vel;
  const bp = new SVF(Math.min(2 * f, 4000), 3);
  let lp = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    let s = 0;
    for (const [r, a, d] of parts) {
      const fr = f * r;
      if (fr > SR * 0.45) continue;
      s += a * (r === 1 ? 1 : bright) * Math.exp(-t / d) * Math.sin(TAU * fr * t);
    }
    const fund = Math.exp(-t / d1) * Math.sin(TAU * f * t);
    s += 0.5 * Math.abs(fund) * bp.run(noise()) * Math.exp(-t / 0.25);
    if (t < 0.01) { lp += 0.35 * (noise() - lp); s += 0.3 * lp * (1 - t / 0.01); }
    const att = Math.min(1, t / 0.001), rel = k > n - 480 ? (n - k) / 480 : 1;
    out[k] = s * att * rel * vel * 0.5;
  }
  return out;
}

// Guitare : Karplus-Strong accordé (passe-tout fractionnaire), position du médiator.
function pluck(m, vel = 0.6, len = 1.2, bright = 0.55, damp = 0.996, pick = 0.2) {
  const f = mtof(m), D = SR / f;
  let Nn = Math.floor(D - 0.5), fr = D - 0.5 - Nn;
  if (fr < 0.2) { Nn -= 1; fr += 1; }
  const c = (1 - fr) / (1 + fr);
  const buf = new Float32Array(Nn), ex = new Float32Array(Nn);
  let lp = 0;
  for (let i = 0; i < Nn; i++) { lp += bright * (noise() - lp); ex[i] = lp; }
  const pd = Math.max(1, Math.round(Nn * pick));
  let mean = 0, peak = 1e-6;
  for (let i = 0; i < Nn; i++) { buf[i] = ex[i] - (i >= pd ? ex[i - pd] : 0) * 0.9; mean += buf[i]; }
  mean /= Nn;
  for (let i = 0; i < Nn; i++) { buf[i] -= mean; peak = Math.max(peak, Math.abs(buf[i])); }
  for (let i = 0; i < Nn; i++) buf[i] /= peak;
  const n = Math.round(len * SR), out = new Float32Array(n);
  let idx = 0, prev = 0, apx = 0, apy = 0;
  for (let k = 0; k < n; k++) {
    const y = buf[idx];
    out[k] = y;
    const avg = damp * 0.5 * (y + prev); prev = y;
    const ap = c * avg + apx - c * apy; apx = avg; apy = ap;
    buf[idx] = ap; idx = (idx + 1) % Nn;
  }
  const rel = Math.min(n, Math.round(0.03 * SR));
  for (let k = 0; k < rel; k++) out[n - 1 - k] *= k / rel;
  const body = new SVF(2600, 0.7);
  for (let k = 0; k < n; k++) out[k] = body.run(out[k]) * vel * 0.45;
  return out;
}

function bass(m, vel = 0.7, dur = 0.45) {
  const f = mtof(m), n = Math.round((dur + 0.06) * SR), out = new Float32Array(n);
  const lp = new SVF(900, 0.8), inc = TAU * f / SR;
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.005) * Math.exp(-t / 0.8) * (t < dur ? 1 : Math.exp(-(t - dur) / 0.015));
    let s = Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph) + 0.25 * Math.sin(4 * ph) * Math.exp(-t / 0.04);
    s = Math.tanh(1.3 * s);
    out[k] = lp.run(s) * env * vel * 0.55;
    ph += inc;
  }
  return out;
}

function kick(vel = 0.8) {
  const n = Math.round(0.5 * SR), out = new Float32Array(n);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR, f = 48 + 110 * Math.exp(-t / 0.035);
    ph += TAU * f / SR;
    out[k] = (Math.sin(ph) * Math.exp(-t / 0.3) + 0.25 * noise() * Math.exp(-t / 0.004)) * vel * 0.9;
  }
  return out;
}

// Djembé : B = basse, T = ton ouvert, S = claqué.
function djembe(kind, vel = 0.6) {
  const n = Math.round(0.4 * SR), out = new Float32Array(n);
  const hp = new SVF(1800, 0.9), bpn = new SVF(kind === 'S' ? 3000 : 800, 1.2);
  let ph = 0, ph2 = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    let s;
    if (kind === 'B') {
      const f = 70 + 30 * Math.exp(-t / 0.02); ph += TAU * f / SR;
      bpn.run(noise());
      s = Math.sin(ph) * Math.exp(-t / 0.22) + 0.3 * bpn.bp * Math.exp(-t / 0.02);
    } else if (kind === 'T') {
      const f = 330 + 25 * Math.exp(-t / 0.01); ph += TAU * f / SR; ph2 += TAU * f * 1.58 / SR;
      bpn.run(noise());
      s = 0.8 * Math.sin(ph) * Math.exp(-t / 0.11) + 0.3 * Math.sin(ph2) * Math.exp(-t / 0.05) + 0.4 * bpn.bp * Math.exp(-t / 0.015);
    } else {
      hp.run(noise()); ph += TAU * 620 / SR; ph2 += TAU * 1130 / SR;
      s = 0.9 * hp.hp * Math.exp(-t / 0.035) + 0.35 * Math.sin(ph) * Math.exp(-t / 0.05) + 0.2 * Math.sin(ph2) * Math.exp(-t / 0.04);
    }
    out[k] = s * vel * 0.7;
  }
  return out;
}

// Tambour grave ; bend > 0 = glissé ascendant (tambour d'aisselle).
function tom(f0 = 95, vel = 0.7, bend = 0, len = 0.7) {
  const n = Math.round(len * SR), out = new Float32Array(n);
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = f0 * (1 + 0.25 * Math.exp(-t / 0.03)) * 2 ** (bend * Math.min(1, t / 0.14) / 12);
    ph += TAU * f / SR;
    const s = Math.sin(ph) * Math.exp(-t / 0.32) + 0.15 * Math.sin(2.7 * ph) * Math.exp(-t / 0.06) + 0.15 * noise() * Math.exp(-t / 0.008);
    out[k] = s * vel * 0.8;
  }
  return out;
}

function shaker(vel = 0.3, len = 0.1) {
  const n = Math.round(len * SR), out = new Float32Array(n), f = new SVF(5500, 0.7);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    f.run(noise());
    out[k] = f.hp * Math.min(1, t / 0.008) * Math.exp(-t / 0.035) * vel * 0.6;
  }
  return out;
}

function clap(vel = 0.5) {
  const n = Math.round(0.3 * SR), out = new Float32Array(n), f = new SVF(1400, 1.4);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    let env = 0;
    for (const o of [0, 0.011, 0.022]) if (t >= o) env = Math.max(env, Math.exp(-(t - o) / 0.006));
    if (t >= 0.022) env = Math.max(env, 0.6 * Math.exp(-(t - 0.022) / 0.11));
    f.run(noise());
    out[k] = f.bp * env * vel * 1.8;
  }
  return out;
}

// Cloche (synthèse FM) : double cloche de fer et carillon.
function bell(m, vel = 0.4, len = 0.9, ratio = 1.41, idx = 2.5, dec = 0.3) {
  const fc = mtof(m), fm = fc * ratio, n = Math.round(len * SR), out = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const t = k / SR, I = idx * Math.exp(-t / 0.08);
    const s = Math.sin(TAU * fc * t + I * Math.sin(TAU * fm * t));
    const rel = k > n - 240 ? (n - k) / 240 : 1;
    out[k] = s * Math.exp(-t / dec) * Math.min(1, t / 0.001) * rel * vel * 0.4;
  }
  return out;
}
const chime = (m, vel = 0.3) => bell(m, vel, 3.6, 3.5, 1.2, 1.3);

// Nappe de cordes : dents de scie désaccordées, filtre passe-bas, léger vibrato, stéréo.
function strings(midis, dur, vel = 0.3, opt = {}) {
  const att = opt.att ?? 0.5, rel = opt.rel ?? 0.9, fc0 = opt.fc ?? 1800, fc1 = opt.fc1 ?? fc0;
  const n = Math.round((dur + rel) * SR), oL = new Float32Array(n), oR = new Float32Array(n);
  const voices = [];
  for (const m of midis) for (let j = 0; j < 3; j++) {
    const c = [-7, 0, 7][j] + (rnd() - 0.5) * 3;
    voices.push({ f: mtof(m) * 2 ** (c / 1200), ph: rnd(), side: j - 1, vph: rnd() * TAU });
  }
  const fL = new SVF(fc0, 0.6), fR = new SVF(fc0, 0.6), norm = 1 / Math.sqrt(voices.length);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    if ((k & 31) === 0) {
      const fc = fc0 + (fc1 - fc0) * Math.min(1, t / Math.max(dur, 0.01));
      fL.set(fc); fR.set(fc);
    }
    let sl = 0, sr = 0;
    for (const v of voices) {
      const dt = v.f / SR * (1 + 0.0018 * Math.sin(TAU * 5.1 * t + v.vph) * Math.min(1, t / 0.6));
      v.ph += dt; if (v.ph >= 1) v.ph -= 1;
      const s = 2 * v.ph - 1 - polyblep(v.ph, dt);
      if (v.side < 0) { sl += s * 0.85; sr += s * 0.35; }
      else if (v.side > 0) { sr += s * 0.85; sl += s * 0.35; }
      else { sl += s * 0.6; sr += s * 0.6; }
    }
    const env = t < att ? (t / att) ** 1.5 : (t < dur ? 1 : Math.exp(-(t - dur) / (rel / 3.5)));
    oL[k] = fL.run(sl * norm) * env * vel;
    oR[k] = fR.run(sr * norm) * env * vel;
  }
  return [oL, oR];
}

function swell(len = 2, vel = 0.3, fa = 300, fb = 7000) { // montée de souffle
  const n = Math.round(len * SR), out = new Float32Array(n), f = new SVF(fa, 1.2);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    if ((k & 31) === 0) f.set(fa * (fb / fa) ** (t / len));
    f.run(noise());
    out[k] = f.bp * (t / len) ** 2 * vel;
  }
  return out;
}
function crash(vel = 0.4, len = 2.2) {
  const n = Math.round(len * SR), out = new Float32Array(n), f = new SVF(5200, 0.8), g = new SVF(8500, 2);
  for (let k = 0; k < n; k++) {
    const t = k / SR, x = noise();
    f.run(x); g.run(x);
    out[k] = (0.7 * f.hp + 0.4 * g.bp) * Math.exp(-t / 0.75) * Math.min(1, t / 0.002) * vel * 0.5;
  }
  return out;
}
function drone(midis, len, vel = 0.2) {
  const n = Math.round(len * SR), oL = new Float32Array(n), oR = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 2.5) * (t > len - 1.5 ? Math.max(0, (len - t) / 1.5) : 1);
    let sl = 0, sr = 0;
    midis.forEach((m, i) => {
      const f = mtof(m);
      sl += Math.sin(TAU * f * t + i) * (1 + 0.2 * Math.sin(TAU * 0.13 * t + i));
      sr += Math.sin(TAU * f * 1.002 * t + 2 * i) * (1 + 0.2 * Math.sin(TAU * 0.11 * t + i));
    });
    oL[k] = sl * env * vel / midis.length; oR[k] = sr * env * vel / midis.length;
  }
  return [oL, oR];
}

// ---------------------------------------------------------------- harmonie & thème
const CH = {
  D: { b: 38, q: [0, 4, 7], g: [62, 66, 69, 74, 78], p: [57, 62, 66, 69] },
  Bm: { b: 35, q: [0, 3, 7], g: [59, 62, 66, 71, 74], p: [54, 59, 62, 66] },
  G: { b: 43, q: [0, 4, 7], g: [59, 62, 67, 71, 74], p: [55, 59, 62, 67] },
  A: { b: 45, q: [0, 4, 7], g: [61, 64, 69, 73, 76], p: [57, 61, 64, 69] },
};
// Thème récurrent (ré majeur pentatonique), deux phrases de 4 mesures : [temps, note, durée].
const THEME_A = [
  [0, 69, 1.5], [1.5, 66, 0.5], [2, 69, 1], [3, 71, 1],
  [4, 69, 1.5], [5.5, 66, 0.5], [6, 64, 1], [7, 62, 1],
  [8, 64, 1], [9, 66, 0.5], [9.5, 69, 1.5], [11, 71, 0.5], [11.5, 69, 0.5],
  [12, 66, 1.5], [13.5, 64, 0.5], [14, 64, 2],
];
const THEME_B = [
  [0, 69, 1], [1, 71, 0.5], [1.5, 74, 1.5], [3, 76, 1],
  [4, 74, 1], [5, 71, 1], [6, 69, 1], [7, 66, 1],
  [8, 64, 1], [9, 66, 0.5], [9.5, 69, 1], [10.5, 71, 0.5], [11, 69, 1],
  [12, 64, 1], [13, 66, 1], [14, 62, 2],
];
const PROG = ['D', 'Bm', 'G', 'A'];

function balafonMelody(notes, t0, { vel = 0.8, oct = 0, pan = -0.25, roll = true, from = 0, to = 99 } = {}) {
  for (const [b, m, d] of notes) {
    if (b < from || b >= to) continue;
    const t = t0 + (b - from) * BEAT;
    put(balafon(m + oct, hv(vel)), hum(t), 1, pan, 0.25);
    if (roll && d >= 1.5) // note longue : roulement de mailloches, comme au balafon
      for (let r = 0.5; r < d - 0.25; r += 0.5) put(balafon(m + oct, hv(vel * 0.42)), hum(t + r * BEAT), 1, pan, 0.25);
  }
}
function guitarMelody(notes, t0, { vel = 0.6, oct = 0, pan = 0.3, from = 0, to = 99 } = {}) {
  for (const [b, m, d] of notes) {
    if (b < from || b >= to) continue;
    put(pluck(m + oct, hv(vel), Math.min(2.2, d * BEAT + 0.6), 0.6, 0.997, 0.22), hum(t0 + (b - from) * BEAT), 1, pan, 0.3);
  }
}
function stringMelody(notes, t0, { vel = 0.35, oct = 0, fc = 3200 } = {}) {
  for (const [b, m, d] of notes) put2(strings([m + oct, m + oct + 12], d * BEAT * 0.98, vel, { att: 0.07, rel: 0.5, fc }), t0 + b * BEAT, 1, 0.45);
}
function pad(chord, bar, bars = 1, vel = 0.22, fc = 1600, fc1 = fc, att = 0.5) {
  put2(strings(CH[chord].p, bars * BAR, vel, { att, rel: 0.9, fc, fc1 }), T(bar), 1, 0.5);
}
function bassRoots(chord, bar, pattern = [[0, 0, 1.8]], vel = 0.6) { // [temps, intervalle, durée]
  for (const [b, iv, d] of pattern) put(bass(CH[chord].b + iv, hv(vel, 0.05), d * BEAT), hum(T(bar, b), 3), 1, 0, 0.03);
}
function guitarArp(chord, bar, idx, { vel = 0.35, step = 0.5, pan = 0.35, damp = 0.996, len = 0.9, accent = 1.15 } = {}) {
  const g = CH[chord].g;
  idx.forEach((ix, i) => {
    if (ix == null) return;
    const v = vel * (i % 2 === 0 ? accent : 1);
    put(pluck(g[ix], hv(v), len, 0.5, damp, 0.18), hum(T(bar) + i * step * BEAT, 3), 1, pan, 0.22);
  });
}
function shakerBar(bar, vel = 0.22, sixteenths = false, accentOff = true) {
  const steps = sixteenths ? 16 : 8, dt = sixteenths ? S16 : BEAT / 2;
  for (let i = 0; i < steps; i++) {
    const off = sixteenths ? (i % 4 === 2) : (i % 2 === 1);
    put(shaker(hv(vel * (accentOff && off ? 1.35 : 0.8))), hum(T(bar) + i * dt, 3), 1, 0.45, 0.08);
  }
}
const DJ_ADV = ['B', null, 'T', 'T', 'S', null, 'T', null, 'B', null, 'T', 'T', 'S', null, 'T', 'T'];
function djembeBar(bar, pat = DJ_ADV, vel = 0.5, pan = -0.3) {
  pat.forEach((k, i) => { if (k) put(djembe(k, hv(vel * (k === 'S' ? 1.1 : 1))), hum(T(bar) + i * S16, 3), 1, pan, 0.15); });
}
function kicks(bar, beats = [0, 2], vel = 0.7) { for (const b of beats) put(kick(hv(vel, 0.04)), T(bar, b), 1, 0, 0.02); }
function claps(bar, beats = [1, 3], vel = 0.4) { for (const b of beats) put(clap(hv(vel)), hum(T(bar, b), 4), 1, 0.1, 0.3); }
function tomFill(bar, fromBeat, toBeat, v0 = 0.3, v1 = 0.8, f0 = 140, f1 = 80) {
  const n = Math.round((toBeat - fromBeat) * 4);
  for (let i = 0; i < n; i++) {
    const u = i / Math.max(1, n - 1);
    put(tom(f0 + (f1 - f0) * u, v0 + (v1 - v0) * u, 0, 0.5), hum(T(bar, fromBeat) + i * S16, 3), 1, -0.5 + u, 0.2);
  }
}
function bellPattern(bar, vel = 0.3) { // double cloche : aigu / grave
  const pat = [['H', 0], ['H', 1], ['L', 1.5], ['H', 2.5], ['L', 3], ['H', 3.5]];
  for (const [k, b] of pat) put(bell(k === 'H' ? 81 : 76, hv(vel), 0.6), hum(T(bar, b), 3), 1, 0.55, 0.2);
}
function bassGroove(chord, bar, vel = 0.62) { // ligne de basse makossa, syncopée et mélodique
  const q = CH[chord].q, minor = q[1] === 3;
  const pat = [[0, 0, 2], [3, 0, 1], [4, 7, 2], [6, 12, 2], [8, 0, 2], [10, q[1], 1], [11, 7, 2], [14, minor ? 10 : 9, 2]];
  for (const [s, iv, d] of pat) put(bass(CH[chord].b + iv, hv(vel, 0.06), d * S16 * 0.9), hum(T(bar) + s * S16, 3), 1, 0, 0.03);
}
function guitarMakossa(chord, bar, vel = 0.3, pan = 0.4) {
  guitarArp(chord, bar, [0, 2, 1, 3, 2, 4, 3, 2, 0, 2, 1, 3, 2, 4, 3, 1], { vel, step: 0.25, pan, damp: 0.993, len: 0.45, accent: 1.3 });
}

// ================================================================ PARTITION
// S1 — 0–8 s (mesures 0–3) : balafon doux et mystérieux.
put2(drone([38, 45, 50], 9.2, 0.16), 0, 1, 0.4);
pad('D', 0, 2, 0.12, 700, 1100, 1.8);
put2(strings([47, 54, 62], 2 * BAR, 0.12, { att: 1.2, rel: 1.0, fc: 900, fc1: 1300 }), T(2), 1, 0.5);
put(chime(86, 0.22), 0.0, 1, 0.3, 0.7);
put(chime(81, 0.18), T(2), 1, -0.3, 0.7);
for (const [bar, beat, m, v] of [[0, 1, 69, 0.45], [0, 2.5, 66, 0.35], [0, 3, 69, 0.4], [1, 1, 71, 0.45], [1, 2, 69, 0.5],
  [2, 0.5, 66, 0.35], [2, 1.5, 64, 0.35], [2, 2, 62, 0.45], [3, 0, 57, 0.4], [3, 1, 62, 0.4], [3, 2, 64, 0.45], [3, 3, 66, 0.5], [3, 3.5, 69, 0.55]])
  put(balafon(m, v, 2.0), hum(T(bar, beat)), 1, -0.3, 0.5);
put(tom(70, 0.35), T(3, 0), 1, 0, 0.3);
put(tom(70, 0.45), T(3, 2), 1, 0, 0.3);
put(tom(75, 0.5), T(3, 3), 1, 0, 0.3);
put(tom(80, 0.6), T(3, 3.5), 1, 0, 0.3);
put(swell(1.6, 0.18, 300, 5000), T(3, 0.8), 1, 0, 0.3);

// S2 — 8–18 s (mesures 4–8) : mélodie chaleureuse, Rhumsiki.
put(crash(0.18), T(4), 1, 0.3, 0.4);
balafonMelody(THEME_A, T(4), { vel: 0.75 });
for (let i = 0; i < 4; i++) {
  const c = PROG[i], bar = 4 + i;
  pad(c, bar, 1, 0.2, 1500);
  bassRoots(c, bar, [[0, 0, 1.8], [2, 7, 1.8]], 0.5);
  guitarArp(c, bar, [0, 2, 1, 3, 2, 1, 3, 2], { vel: 0.26, pan: 0.4, len: 1.1 });
  if (i > 0) shakerBar(bar, 0.16);
}
// mesure 8 : vers Waza (carte animée 17–18 s)
pad('A', 8, 1, 0.24, 1500, 2600);
bassRoots('A', 8, [[0, 0, 1.8], [2, 0, 0.4], [2.5, 7, 0.4], [3, 12, 0.4], [3.5, 7, 0.4]], 0.55);
shakerBar(8, 0.18);
[57, 59, 62, 64, 66, 69, 71, 74].forEach((m, i) => put(balafon(m, 0.4 + i * 0.05, 1.0), hum(T(8, 2) + i * S16), 1, -0.6 + i * 0.15, 0.3));
tomFill(8, 3, 4, 0.3, 0.7, 120, 90);

// S3 — 18–28 s (mesures 9–13) : percussions d'aventure, Waza.
const ADV = ['Bm', 'G', 'D', 'A'];
put(crash(0.25), T(9), 1, -0.2, 0.4);
for (let i = 0; i < 4; i++) {
  const c = ADV[i], bar = 9 + i;
  djembeBar(bar, DJ_ADV, 0.42);
  kicks(bar, [0, 2], 0.62);
  put(tom(88, 0.5), hum(T(bar, 1.5)), 1, 0.5, 0.15);
  put(tom(110, 0.42), hum(T(bar, 2.5)), 1, 0.5, 0.15);
  shakerBar(bar, 0.17, true);
  bassRoots(c, bar, [[0, 0, 0.7], [0.75, 0, 0.5], [1.5, 7, 0.4], [2, 12, 0.7], [2.75, 7, 0.5], [3.5, 0, 0.4]], 0.55);
  const g = CH[c].g;
  [g[0] - 12, g[2] - 12, g[1], g[2] - 12, g[0], g[2] - 12, g[1], g[3] - 12].forEach((m, j) => put(balafon(m, hv(0.32), 0.8), hum(T(bar) + j * BEAT / 2), 1, -0.45, 0.2));
  pad(c, bar, 1, 0.15, 1200);
}
djembeBar(13, ['B', null, 'T', 'T', 'S', null, 'T', null, 'S', 'S', 'T', 'T', 'S', 'S', 'S', 'S'], 0.5);
kicks(13, [0, 2], 0.6);
bassRoots('A', 13, [[0, 0, 1.8], [2, 7, 0.4], [2.5, 12, 0.4], [3, 7, 0.4], [3.5, 0, 0.4]], 0.55);
pad('A', 13, 1, 0.2, 1200, 2400);
tomFill(13, 2, 4, 0.35, 0.85, 150, 80);

// S4 — 28–40 s (mesures 14–19) : richesse culturelle, Foumban.
put(crash(0.22), T(14), 1, 0.2, 0.4);
put(tom(72, 0.7), T(14), 1, 0, 0.3);
const CUL = ['D', 'Bm', 'G', 'A', 'D', 'A'];
for (let i = 0; i < 6; i++) {
  const c = CUL[i], bar = 14 + i;
  bellPattern(bar, i < 5 ? 0.24 : 0.28);
  djembeBar(bar, ['B', null, null, 'T', null, null, 'T', null, 'B', null, 'T', null, 'S', null, 'T', null], 0.34, -0.4);
  if (i % 2 === 1) put(tom(150, 0.42, 5, 0.6), hum(T(bar, 3)), 1, -0.6, 0.25); // tambour d'aisselle
  if (i % 2 === 1) put(tom(160, 0.36, -4, 0.5), hum(T(bar, 3.5)), 1, -0.6, 0.25);
  kicks(bar, [0], 0.5);
  bassRoots(c, bar, [[0, 0, 1.2], [2.5, 0, 0.4], [3, 7, 0.8]], 0.5);
  pad(c, bar, 1, 0.18, 1700);
  shakerBar(bar, 0.13);
}
// appel (octave haute) et réponse (octave grave) sur le thème
balafonMelody(THEME_A, T(14), { vel: 0.55, oct: 12, pan: 0.3, to: 8 });
balafonMelody(THEME_A.map(([b, m, d]) => [b, m, d]), T(16) - 8 * BEAT, { vel: 0.6, oct: 0, pan: -0.35, from: 8, to: 16 });
balafonMelody(THEME_B, T(18), { vel: 0.55, pan: -0.2, to: 8 });
[74, 71, 69, 66, 64, 62, 59, 57].forEach((m, i) => put(balafon(m, 0.42 + i * 0.03, 1.0), hum(T(19, 2) + i * S16), 1, 0.6 - i * 0.15, 0.3));
tomFill(19, 3, 4, 0.3, 0.6, 110, 85);

// S5 — 40–50 s (mesures 20–24) : montée rythmique, Ekom-Nkam.
const RISE = ['Bm', 'G', 'D', 'A', 'A'];
for (let i = 0; i < 5; i++) {
  const c = RISE[i], bar = 20 + i, u = i / 4;
  const g = CH[c].g;
  [g[0], g[2], g[1], g[3], g[0], g[2], g[1], g[4]].forEach((m, j) => put(balafon(m - 12, hv(0.3 + 0.12 * u), 0.8), hum(T(bar) + j * BEAT / 2), 1, -0.4, 0.22));
  shakerBar(bar, 0.14 + 0.08 * u, i >= 2);
  if (i >= 1) kicks(bar, i >= 2 ? [0, 1, 2, 3] : [0, 2], 0.5 + 0.12 * u);
  djembeBar(bar, i >= 3 ? DJ_ADV : ['B', null, null, 'T', null, null, 'T', null, 'B', null, null, 'T', null, null, 'T', null], 0.3 + 0.2 * u);
  bassRoots(c, bar, i < 3 ? [[0, 0, 1.8], [2, 7, 1.8]] : [[0, 0, 0.45], [0.5, 0, 0.45], [1, 7, 0.45], [1.5, 0, 0.45], [2, 12, 0.45], [2.5, 0, 0.45], [3, 7, 0.45], [3.5, 0, 0.45]], 0.5 + 0.1 * u);
  pad(c, bar, 1, 0.14 + 0.22 * u, 1000 + 2400 * u, 1400 + 2600 * u, 0.3);
}
put(chime(81, 0.25), T(21, 1), 1, 0.4, 0.7); // révélation des chutes (~42,5 s)
put(chime(86, 0.18), T(21, 1.02), 1, -0.4, 0.7);
djembeBar(24, ['S', 'T', 'T', 'S', 'S', 'T', 'T', 'S', 'S', 'S', 'T', 'T', 'S', 'S', 'S', 'S'], 0.45);
tomFill(24, 2, 4, 0.4, 0.95, 160, 75);
put(swell(2.0, 0.28, 300, 9000), T(24), 1, 0, 0.3);

// S6 — 50–60 s (mesures 25–29) : crescendo majestueux, mont Cameroun.
put(crash(0.42), T(25), 1, 0, 0.6);
put(kick(0.95), T(25), 1, 0, 0.1);
put(tom(65, 0.9, 0, 1.0), T(25), 1, 0, 0.4);
stringMelody(THEME_A, T(25), { vel: 0.3, fc: 3400 });
balafonMelody(THEME_A, T(25), { vel: 0.45, oct: 12, pan: 0.35, roll: false });
for (let i = 0; i < 4; i++) {
  const c = PROG[i], bar = 25 + i;
  pad(c, bar, 1, 0.34, 3000, 3600, 0.2);
  put2(strings([CH[c].b + 12, CH[c].b + 19], BAR * 0.98, 0.22, { att: 0.15, rel: 0.6, fc: 1400 }), T(bar), 1, 0.3);
  bassRoots(c, bar, [[0, 0, 1.4], [1.5, 0, 0.4], [2, 7, 1.8]], 0.62);
  kicks(bar, [0, 2.5], 0.78);
  put(tom(80, 0.7, 0, 0.8), hum(T(bar, 0)), 1, -0.2, 0.3);
  put(tom(80, 0.55, 0, 0.8), hum(T(bar, 2.5)), 1, -0.2, 0.3);
  for (const b of [1, 3]) put(djembe('S', hv(0.55)), hum(T(bar, b)), 1, 0.3, 0.3);
  shakerBar(bar, 0.18, true);
  if (i === 1 || i === 3) tomFill(bar, 3, 4, 0.35, 0.7, 140, 95);
  if (i === 2) put(crash(0.25), T(bar), 1, 0.3, 0.5);
}
// mesure 29 : suspension sur la dominante, vers Kribi (carte 59–60 s)
put2(strings([45, 57, 61, 64, 69, 73], BAR * 0.92, 0.3, { att: 0.05, rel: 0.4, fc: 3600, fc1: 1600 }), T(29), 1, 0.6);
put(kick(0.85), T(29), 1, 0, 0.2);
put(tom(70, 0.8, 0, 1.0), T(29), 1, 0, 0.4);
put(swell(1.5, 0.2, 400, 8000), T(29, 1), 1, 0, 0.3);
[69, 73, 76, 81].forEach((m, i) => put(pluck(m, 0.45, 0.6, 0.6, 0.995), T(29, 3) + i * S16, 1, 0.4, 0.3)); // reprise guitare

// S7 — 60–72 s (mesures 30–35) : guitare et influences makossa, Kribi.
const MAK = ['D', 'A', 'D', 'Bm', 'G', 'A'];
put(crash(0.2), T(30), 1, -0.3, 0.4);
for (let i = 0; i < 6; i++) {
  const c = MAK[i], bar = 30 + i;
  kicks(bar, [0, 1, 2, 3], 0.55);
  claps(bar, [1, 3], 0.28);
  shakerBar(bar, 0.2, true);
  bassGroove(c, bar, 0.6);
  guitarMakossa(c, bar, 0.22, 0.45);
  pad(c, bar, 1, 0.14, 1600);
  for (const b of [0.5, 1.5, 2.5, 3.5]) put(balafon(CH[c].g[1] - 12, hv(0.2), 0.5), hum(T(bar, b)), 1, -0.5, 0.15);
}
guitarMelody(THEME_A, T(32), { vel: 0.5, pan: -0.15 });
guitarMelody(THEME_A.map(([b, m, d]) => [b, m - 3 - (m % 12 === 9 || m % 12 === 2 ? 2 : 0), d]), T(32), { vel: 0.22, pan: -0.45 }); // tierce inférieure (approx. diatonique)

// S8 — 72–82 s (mesures 36–40) : ambiance festive, gastronomie.
const FES = ['D', 'Bm', 'G', 'A', 'A'];
put(crash(0.3), T(36), 1, 0.3, 0.5);
for (let i = 0; i < 5; i++) {
  const c = FES[i], bar = 36 + i;
  kicks(bar, [0, 1, 2, 3], 0.6);
  claps(bar, [1, 3], 0.42);
  shakerBar(bar, 0.22, true);
  bellPattern(bar, 0.22);
  bassGroove(c, bar, 0.62);
  guitarMakossa(c, bar, 0.22, 0.45);
  pad(c, bar, 1, 0.16, 2000);
  djembeBar(bar, ['B', null, 'T', null, 'S', null, 'T', 'T', 'B', null, 'T', null, 'S', null, 'T', null], 0.32, -0.45);
}
balafonMelody(THEME_B, T(36), { vel: 0.62, pan: -0.25, to: 16 });
guitarMelody(THEME_B, T(36), { vel: 0.3, oct: 12, pan: 0.2, to: 8 });
tomFill(40, 2, 4, 0.4, 0.95, 160, 80);
put(swell(1.0, 0.22, 500, 9000), T(40, 2), 1, 0, 0.3);

// S9 — 82–90 s (mesures 41–44) : reprise triomphale et résolution.
put(crash(0.45), T(41), 1, 0, 0.6);
for (let b = 0; b < 8; b++) { // un impact par image du montage (82,0 → 85,5 s)
  put(kick(0.85), T(41) + b * BEAT, 1, 0, 0.1);
  put(tom(b % 2 ? 95 : 75, 0.6), T(41) + b * BEAT, 1, b % 2 ? 0.4 : -0.4, 0.3);
}
for (let i = 0; i < 2; i++) {
  const c = ['D', 'Bm'][i], bar = 41 + i;
  claps(bar, [1, 3], 0.4);
  shakerBar(bar, 0.22, true);
  bellPattern(bar, 0.22);
  bassGroove(c, bar, 0.62);
  pad(c, bar, 1, 0.32, 3200);
}
balafonMelody(THEME_B, T(41), { vel: 0.75, pan: -0.25, to: 8 });
guitarMelody(THEME_B, T(41), { vel: 0.4, pan: 0.25, to: 8 });
stringMelody(THEME_B.filter(([b]) => b < 8), T(41), { vel: 0.26, fc: 3600 });
// mesure 43 : sol → la, crescendo
put2(strings(CH.G.p.concat([43, 74]), BAR / 2, 0.36, { att: 0.08, rel: 0.3, fc: 2800, fc1: 3600 }), T(43), 1, 0.5);
put2(strings(CH.A.p.concat([45, 76]), BAR / 2, 0.42, { att: 0.05, rel: 0.25, fc: 3200, fc1: 4800 }), T(43, 2), 1, 0.5);
bassRoots('G', 43, [[0, 0, 1.8]], 0.65);
bassRoots('A', 43, [[2, 0, 1.8]], 0.7);
[64, 66, 69, 71, 69, 71, 74, 76].forEach((m, i) => put(balafon(m, 0.5 + i * 0.04, 1.0), hum(T(43) + i * BEAT / 2), 1, -0.3, 0.3));
tomFill(43, 2, 4, 0.4, 1.0, 170, 75);
put(swell(2.0, 0.3, 300, 10000), T(43), 1, 0, 0.3);
// mesure 44 : accord final de ré majeur — résolution
put(kick(1.0), T(44), 1, 0, 0.2);
put(tom(62, 1.0, 0, 1.6), T(44), 1, 0, 0.6);
put(crash(0.5, 2.0), T(44), 1, 0, 0.8);
put2(strings([38, 50, 57, 62, 66, 69, 74], 1.2, 0.48, { att: 0.03, rel: 0.9, fc: 4200, fc1: 2200 }), T(44), 1, 0.8);
put(bass(38, 0.8, 1.4), T(44), 1, 0, 0.05);
for (const m of [62, 66, 69, 74]) put(balafon(m, 0.7, 2.0), T(44), 1, (m - 68) / 12, 0.6);
for (const [d, m] of [[0.5, 69], [0.75, 74], [1.0, 78]]) put(balafon(m, 0.45, 1.6), T(44) + d * BEAT, 1, 0.3, 0.6);
put(chime(86, 0.3), T(44, 0.5), 1, 0.2, 0.8);
put(bell(81, 0.32, 1.5), T(44), 1, 0.5, 0.6);

// ---------------------------------------------------------------- réverbération (Freeverb)
function freeverb(input, room = 0.84, damp = 0.28, predelay = 0.022) {
  const sc = SR / 44100, combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], aps = [556, 441, 341, 225], spread = 23;
  const pd = Math.round(predelay * SR), outs = [];
  for (const ch of [0, 1]) {
    const out = new Float32Array(N);
    const cs = combs.map((c) => ({ b: new Float32Array(Math.round((c + ch * spread) * sc)), i: 0, st: 0 }));
    const as = aps.map((a) => ({ b: new Float32Array(Math.round((a + ch * spread) * sc)), i: 0 }));
    for (let k = 0; k < N; k++) {
      const x = (k >= pd ? input[k - pd] : 0) * 0.015;
      let s = 0;
      for (const c of cs) {
        const y = c.b[c.i];
        c.st = y * (1 - damp) + c.st * damp;
        c.b[c.i] = x + c.st * room;
        if (++c.i >= c.b.length) c.i = 0;
        s += y;
      }
      for (const a of as) {
        const bo = a.b[a.i], y = -s + bo;
        a.b[a.i] = s + bo * 0.5;
        if (++a.i >= a.b.length) a.i = 0;
        s = y;
      }
      out[k] = s;
    }
    outs.push(out);
  }
  return outs;
}
const [wL, wR] = freeverb(SEND);
const WET = 3 * 0.42;
for (let k = 0; k < N; k++) { L[k] += wL[k] * WET; R[k] += wR[k] * WET; }

// ---------------------------------------------------------------- mastering
{ // passe-haut 28 Hz
  const hl = new SVF(28, 0.7), hr = new SVF(28, 0.7);
  for (let k = 0; k < N; k++) { hl.run(L[k]); hr.run(R[k]); L[k] = hl.hp; R[k] = hr.hp; }
}
{ // compression de bus douce
  const thr = 0.3, ratio = 2.2, att = Math.exp(-1 / (0.01 * SR)), rel = Math.exp(-1 / (0.2 * SR));
  let env = 0;
  for (let k = 0; k < N; k++) {
    const x = Math.max(Math.abs(L[k]), Math.abs(R[k]));
    env = x > env ? att * env + (1 - att) * x : rel * env + (1 - rel) * x;
    const g = env > thr ? (thr * (env / thr) ** (1 / ratio)) / env : 1;
    L[k] *= g; R[k] *= g;
  }
}
// normalisation, limiteur à anticipation (blocs de 1 ms), plafond −1,2 dBFS
let peak = 0;
for (let k = 0; k < N; k++) peak = Math.max(peak, Math.abs(L[k]), Math.abs(R[k]));
const pre = 0.95 / Math.max(peak * 0.62, 1e-6); // laisse le limiteur travailler légèrement sur les crêtes
const CEIL = 0.87, B = 48, NB = Math.ceil(N / B);
const req = new Float32Array(NB);
for (let b = 0; b < NB; b++) {
  let p = 0;
  for (let k = b * B; k < Math.min(N, (b + 1) * B); k++) p = Math.max(p, Math.abs(L[k] * pre), Math.abs(R[k] * pre));
  req[b] = p > CEIL ? CEIL / p : 1;
}
for (let b = NB - 2; b >= 0; b--) req[b] = Math.min(req[b], req[b + 1] + 1 / 6); // attaque anticipée (~6 ms)
for (let b = 1; b < NB; b++) req[b] = Math.min(req[b], req[b - 1] + 1 / 180); // relâchement (~180 ms)
for (let k = 0; k < N; k++) {
  const b = Math.floor(k / B), u = (k % B) / B;
  const g0 = Math.min(req[b], req[Math.max(0, b - 1)]), g1 = Math.min(req[b], req[Math.min(NB - 1, b + 1)]);
  const g = (g0 + (g1 - g0) * u) * pre;
  L[k] = Math.max(-CEIL, Math.min(CEIL, L[k] * g));
  R[k] = Math.max(-CEIL, Math.min(CEIL, R[k] * g));
}
// fondu de sortie : la résonance de l'accord final s'éteint exactement à 90 s
for (let k = 0; k < N; k++) {
  const t = k / SR;
  let g = t < 0.01 ? t / 0.01 : 1;
  if (t > 88.9) g *= 0.5 * (1 + Math.cos(Math.PI * Math.min(1, (t - 88.9) / 1.1)));
  L[k] *= g; R[k] *= g;
}

// ---------------------------------------------------------------- WAV 24 bits
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const bytes = 3, data = Buffer.alloc(N * 2 * bytes), hdr = Buffer.alloc(44);
for (let k = 0, o = 0; k < N; k++) for (const ch of [L, R]) {
  const v = Math.max(-8388608, Math.min(8388607, Math.round(ch[k] * 8388607)));
  data.writeIntLE(v, o, 3); o += 3;
}
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + data.length, 4); hdr.write('WAVE', 8);
hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22);
hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 2 * bytes, 28); hdr.writeUInt16LE(2 * bytes, 32); hdr.writeUInt16LE(24, 34);
hdr.write('data', 36); hdr.writeUInt32LE(data.length, 40);
fs.writeFileSync(OUT, Buffer.concat([hdr, data]));
console.log(`bande originale → ${path.relative(ROOT, OUT)} (${DUR} s, ${SR} Hz, stéréo 24 bits), crête avant limiteur ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
