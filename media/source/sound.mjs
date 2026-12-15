// Original sound bed, synthesised here: warm pads, a soft pulse, whooshes on the cuts and small ticks on the taps.
import { writeFileSync } from 'node:fs';
const SR = 44100, DUR = 84, N = SR * DUR, LEAD = .5, L = new Float32Array(N), R = new Float32Array(N);
const add = (i, l, r) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
const f = (m) => 440 * 2 ** ((m - 69) / 12);
const sect = (t) => t < 8 ? .55 : t < 11 ? .3 : t < 22 ? .5 : t < 25.6 ? .75 : t < 57.5 ? 1 : t < 74 ? .85 : .8;
const chords = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]]; // Am9 F C G
const bar = 2.4; // 100 bpm
for (let b = 0; b * bar < DUR; b++) { const s = b * bar, ch = chords[b % 4];
  ch.forEach((m, j) => { for (const det of [-.06, .06]) { const w = 2 * Math.PI * f(m + det), pan = .5 + det * 5 * (j % 2 ? 1 : -1); for (let i = 0; i < SR * (bar + .9); i++) { const t = i / SR, e = Math.min(1, t / .7) * Math.min(1, Math.max(0, (bar + .9 - t) / .9)), a = e * .016 * sect(s + t); const v = (Math.sin(w * t) + .28 * Math.sin(2 * w * t) + .1 * Math.sin(3 * w * t)) * a; add(Math.floor(s * SR) + i, v * (1 - pan) * 1.6, v * pan * 1.6); } } });
  if (s > 25 && s < 79) for (let k = 0; k < 8; k++) { const st = s + k * bar / 8, m = ch[1 + (k * 2) % 4] + 12, w = 2 * Math.PI * f(m); for (let i = 0; i < SR * .5; i++) { const t = i / SR, v = Math.sin(w * t) * Math.exp(-t * 9) * .035; add(Math.floor(st * SR) + i, v * (k % 2 ? .4 : 1), v * (k % 2 ? 1 : .4)); } }
  if (s > 25 && s < 73) for (let k = 0; k < 4; k++) for (let i = 0; i < SR * .3; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * (48 * t + 7 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 13) * .15; add(Math.floor((s + k * bar / 4) * SR) + i, v, v); } }
const whoosh = (at, d = .8, g = .11) => { let lp = 0, lp2 = 0; for (let i = 0; i < SR * d; i++) { const p = i / (SR * d), e = Math.sin(Math.PI * p) ** 2, c = .02 + .22 * e; lp += c * (Math.random() * 2 - 1 - lp); lp2 += c * (lp - lp2); add(Math.floor((at + LEAD - d / 2) * SR) + i, lp2 * e * g * 5 * (1 - p), lp2 * e * g * 5 * p); } };
[10.95, 15.6, 17.75, 19.7, 22.05, 25.3, 26.5, 28.75, 29.35, 31.5, 35.1, 41.5, 46.1, 49.9, 54.8, 57.3, 66.5, 74.0].forEach((t) => whoosh(t)); whoosh(79.75, 1.2, .13);
const tick = (at, fr = 1500, g = .09) => { for (let i = 0; i < SR * .09; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * fr * t * (1 - t * 2)) * Math.exp(-t * 60) * g; add(Math.floor((at + LEAD) * SR) + i, v, v); } };
[46.75, 47.25, 47.65, 48.15, 48.4, 48.65, 48.9].forEach((t, i) => tick(t, 1200 + i * 90)); [29.95, 31.25, 33.05, 61.9, 62.4, 63.3, 64, 64.6, 65.3].forEach((t) => tick(t, 900, .08));
for (let i = 0; i < 49; i++) tick(38.8 + i * 2.3 / 49, 2300 + (i * 37 % 5) * 120, .022); for (let i = 0; i < 38; i++) tick(58 + i * .078, 700 + i * 32, .022); tick(6.75, 3000, .12); tick(6.82, 2100, .1);
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const fd = Math.min(1, i / SR, (N - i) / (SR * 2.5)); buf.writeInt16LE(Math.round(Math.tanh(L[i] * fd * 1.2) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * fd * 1.2) * 32000), 46 + i * 4); }
writeFileSync(new URL('bed.wav', import.meta.url), buf);
