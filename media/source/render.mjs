import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const [,, mode, ...a] = process.argv, D = new URL('.', import.meta.url).pathname, port = process.env.CDP_PORT || 9333;
const tg = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); const ws = new WebSocket(tg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') console.log('EXC', m.params.exceptionDetails.exception?.description?.slice(0, 300)); pend.get(m.id)?.(m); pend.delete(m.id); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.log('ERR', r.result.exceptionDetails.exception?.description?.slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: +(process.env.W||1920), height: +(process.env.H||1080), deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'file://' + D + (process.env.FILM||'film.html') }); await new Promise(r => setTimeout(r, 1500));
await ev(`setup(${readFileSync(D + 'a/pts.json', 'utf8')},[1700,2400]).then(()=>1)`);
for (const t of (process.env.W?[4,6,9,12.6,14.5]:[30,36,47,50])) { await ev(`frame(${t})`); await send('Page.captureScreenshot', { format: 'jpeg' }); } // decode images once
const cap = async (t, f, q) => { await ev(`frame(${t});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`); const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: q }); writeFileSync(f, Buffer.from(s.result.data, 'base64')); };
const t0 = Date.now();
if (mode === 'still') { mkdirSync(D + 'st', { recursive: true }); for (const t of a) await cap(+t + .5, `${D}st/${t}.jpg`, 80); console.log(((Date.now() - t0) / a.length).toFixed(0), 'ms/frame'); }
else { // seg <index> <count> <fps> <duration>: one contiguous part, piped straight into ffmpeg
  const [k, n, fps, dur] = a.map(Number), N = Math.round(fps * dur), A = Math.round(N * k / n), B = Math.round(N * (k + 1) / n);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '15', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=full:out_range=tv', `${D}${process.env.OUT||(process.env.W?'ad':'seg')}${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = A; i < B; i++) { await ev(`frame(${i / fps});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`); const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 }); if (!ff.stdin.write(Buffer.from(s.result.data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if ((i - A) % 200 === 0) console.log(k, i - A, '/', B - A); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('seg', k, 'done', ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
await fetch(`http://127.0.0.1:${port}/json/close/${tg.id}`); ws.close();
