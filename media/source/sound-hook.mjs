// node sound-hook.mjs <hook> : original music and effects for one hook video, timed to its cuts.
import { writeFileSync } from 'node:fs';
const HK = +process.argv[2], H = { 1: 3.0, 2: 3.6, 3: 2.9, 4: 3.8, 5: 3.1 }[HK], DUR = H + 11.5, SR = 44100, N = Math.ceil(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N), add = (i, l, r) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
const f = (m) => 440 * 2 ** ((m - 69) / 12), bar = 2.4, chords = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]];
const lvl = (t) => (t < H ? .8 : t < H + 8.6 ? 1 : 1.1);
for (let b = 0; b * bar < DUR; b++) { const s = b * bar, ch = chords[b % 4];
  ch.forEach((m, j) => { for (const det of [-.06, .06]) { const w = 2 * Math.PI * f(m + det), pan = .5 + det * 5 * (j % 2 ? 1 : -1); for (let i = 0; i < SR * (bar + .9); i++) { const t = i / SR, e = Math.min(1, t / (b ? .4 : .02)) * Math.min(1, Math.max(0, (bar + .9 - t) / .9)), a = e * .015 * lvl(s + t); const v = (Math.sin(w * t) + .28 * Math.sin(2 * w * t) + .1 * Math.sin(3 * w * t)) * a; add(Math.floor(s * SR) + i, v * (1 - pan) * 1.6, v * pan * 1.6); } } });
  for (let k = 0; k < 8; k++) { const st = s + k * bar / 8, m = ch[1 + (k * 2) % 4] + 12, w = 2 * Math.PI * f(m); for (let i = 0; i < SR * .5; i++) { const t = i / SR, v = Math.sin(w * t) * Math.exp(-t * 9) * .034 * lvl(st); add(Math.floor(st * SR) + i, v * (k % 2 ? .4 : 1), v * (k % 2 ? 1 : .4)); } }
  for (let k = 0; k < 4; k++) for (let i = 0; i < SR * .3; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * (48 * t + 7 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 13) * .16; add(Math.floor((s + k * bar / 4) * SR) + i, v, v); } }
const whoosh = (at, d = .8, g = .11) => { let lp = 0, lp2 = 0; for (let i = 0; i < SR * d; i++) { const p = i / (SR * d), e = Math.sin(Math.PI * p) ** 2, c = .02 + .22 * e; lp += c * (Math.random() * 2 - 1 - lp); lp2 += c * (lp - lp2); add(Math.floor((at - d / 2) * SR) + i, lp2 * e * g * 5 * (1 - p), lp2 * e * g * 5 * p); } };
const tick = (at, fr = 1500, g = .09) => { for (let i = 0; i < SR * .09; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * fr * t * (1 - t * 2)) * Math.exp(-t * 60) * g; add(Math.floor(at * SR) + i, v, v); } };
const chime = (at, g = .07) => [76, 83, 88].forEach((m, k) => { const w = 2 * Math.PI * f(m); for (let i = 0; i < SR * 1.2; i++) { const t = i / SR, v = Math.sin(w * t) * Math.exp(-t * 4) * g; add(Math.floor((at + k * .06) * SR) + i, v, v); } });
whoosh(H - .2); whoosh(H + 8.35); whoosh(H + 4.05, .5, .08); whoosh(H + 4.45, .4, .06); whoosh(H + 6.55, .7, .1);
whoosh({ 1: 1.05, 2: 1.55, 3: 1.25, 4: 2.05, 5: 1.0 }[HK], .45, .07);
[4.35, 4.95, 5.35, 5.6, 5.85, 6.0, 6.15, 6.3].forEach((u, i) => tick(H + u, 1200 + i * 80));
[2.75, 3.35].forEach((u) => tick(H + u, 900, .08));
if (HK === 1) { tick(1.1, 900, .08); tick(1.68, 1700, .1); chime(1.7, .05); }
if (HK === 5) tick(1.9, 900, .09);
chime(H + 9.55, .08);
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const fd = Math.min(1, i / (SR * .01), (N - i) / (SR * .4)); buf.writeInt16LE(Math.round(Math.tanh(L[i] * fd * 1.2) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * fd * 1.2) * 32000), 46 + i * 4); }
writeFileSync(new URL(`hook${HK}.wav`, import.meta.url), buf); console.log('hook', HK, DUR.toFixed(1) + 's');
