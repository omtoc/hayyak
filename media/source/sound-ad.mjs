// Original sound bed, synthesised here: warm pads, a soft pulse, whooshes on the cuts and small ticks on the taps.
import { writeFileSync } from 'node:fs';
const SR = 44100, DUR = 20, N = SR * DUR, LEAD = 0, L = new Float32Array(N), R = new Float32Array(N);
const add = (i, l, r) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };
const f = (m) => 440 * 2 ** ((m - 69) / 12);
const sect = (t) => t < 2.4 ? .6 : 1;
const chords = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]]; // Am9 F C G
const bar = 2.4; // 100 bpm
for (let b = 0; b * bar < DUR; b++) { const s = b * bar, ch = chords[b % 4];
  ch.forEach((m, j) => { for (const det of [-.06, .06]) { const w = 2 * Math.PI * f(m + det), pan = .5 + det * 5 * (j % 2 ? 1 : -1); for (let i = 0; i < SR * (bar + .9); i++) { const t = i / SR, e = Math.min(1, t / .7) * Math.min(1, Math.max(0, (bar + .9 - t) / .9)), a = e * .016 * sect(s + t); const v = (Math.sin(w * t) + .28 * Math.sin(2 * w * t) + .1 * Math.sin(3 * w * t)) * a; add(Math.floor(s * SR) + i, v * (1 - pan) * 1.6, v * pan * 1.6); } } });
  if (s > 2 && s < 17) for (let k = 0; k < 8; k++) { const st = s + k * bar / 8, m = ch[1 + (k * 2) % 4] + 12, w = 2 * Math.PI * f(m); for (let i = 0; i < SR * .5; i++) { const t = i / SR, v = Math.sin(w * t) * Math.exp(-t * 9) * .035; add(Math.floor(st * SR) + i, v * (k % 2 ? .4 : 1), v * (k % 2 ? 1 : .4)); } }
  if (s > 2 && s < 16) for (let k = 0; k < 4; k++) for (let i = 0; i < SR * .3; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * (48 * t + 7 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 13) * .15; add(Math.floor((s + k * bar / 4) * SR) + i, v, v); } }
const whoosh = (at, d = .8, g = .11) => { let lp = 0, lp2 = 0; for (let i = 0; i < SR * d; i++) { const p = i / (SR * d), e = Math.sin(Math.PI * p) ** 2, c = .02 + .22 * e; lp += c * (Math.random() * 2 - 1 - lp); lp2 += c * (lp - lp2); add(Math.floor((at + LEAD - d / 2) * SR) + i, lp2 * e * g * 5 * (1 - p), lp2 * e * g * 5 * p); } };
[2.3, 3.5, 5.6, 7.05, 8.5, 9.9, 13.5, 15.7].forEach((t) => whoosh(t));
const tick = (at, fr = 1500, g = .09) => { for (let i = 0; i < SR * .09; i++) { const t = i / SR, v = Math.sin(2 * Math.PI * fr * t * (1 - t * 2)) * Math.exp(-t * 60) * g; add(Math.floor((at + LEAD) * SR) + i, v, v); } };
[10.95, 11.5, 11.9, 12.3, 12.5, 12.7, 12.9].forEach((t, i) => tick(t, 1200 + i * 90));
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const fd = Math.min(1, i / SR, (N - i) / (SR * 2.5)); buf.writeInt16LE(Math.round(Math.tanh(L[i] * fd * 1.2) * 32000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * fd * 1.2) * 32000), 46 + i * 4); }
writeFileSync(new URL('ad.wav', import.meta.url), buf);
