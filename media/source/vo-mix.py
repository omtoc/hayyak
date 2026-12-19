# Places each voiceover line on its scene and mixes it over the music, ducking the music under the voice.
import subprocess, sys, re
VO = '/Users/omar/Documents/hayyak/media/social/voiceover.mp3'
F = '/private/tmp/claude-501/s/413693964436/scratchpad/film'
OUT = '/Users/omar/Documents/hayyak/media/social'
H = {1: 3.0, 2: 3.6, 3: 2.9, 4: 3.8, 5: 3.1}
# Speech spans in the recording (seconds), found from the pauses between lines.
HOOK = {1: (0.00, 2.36), 2: (2.96, 6.24), 3: (6.90, 9.54), 4: (10.09, 14.07), 5: (14.67, 17.30)}
BODY = [(17.86, 19.50), (19.80, 21.07), (21.51, 23.16), (23.55, 25.63), (26.05, 26.81), (27.06, 27.87)]
# Where each shared line starts, relative to the end of the hook (matches its caption on screen).
AT = [0.45, 2.6, 4.4, 6.5, 9.5, None]  # the last one ("Link in bio.") follows "Join the waitlist." after a short beat
for h in range(1, 6):
    total = H[h] + 11.5
    segs = [(HOOK[h], 0.10)]
    for i, span in enumerate(BODY):
        if AT[i] is None:
            prev_span, prev_at = segs[-1]
            at = prev_at + (prev_span[1] - prev_span[0]) + 0.18
        else:
            at = H[h] + AT[i] + (0.25 if (h == 4 and i == 0) else 0)
        segs.append((span, at))
    parts, labels = [], []
    for k, ((s, e), at) in enumerate(segs):
        s0, e0 = max(0, s - 0.05), e + 0.12
        delay = int(round((at - 0.05) * 1000))
        parts.append(f"[0:a]atrim={s0:.3f}:{e0:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={e0 - s0 - 0.04:.3f}:d=0.04,adelay={delay}|{delay}[v{k}]")
        labels.append(f"[v{k}]")
    graph = ';'.join(parts)
    graph += f";{''.join(labels)}amix=inputs={len(labels)}:normalize=0,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,apad,atrim=0:{total:.3f},asplit[vo][key]"
    graph += f";[1:a]volume=0.85[bed];[bed][key]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[duck]"
    graph += f";[vo][duck]amix=inputs=2:normalize=0,aresample=44100[a]"
    src = f"{F}/hayyak-hook{h}.mp4"
    out = f"{OUT}/hayyak-hook{h}.mp4"
    raw = f"{F}/mix{h}.wav"
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', VO, '-i', f"{F}/hook{h}.wav",
                    '-filter_complex', graph, '-map', '[a]', '-t', f"{total:.3f}", raw], check=True)
    def lufs(path):
        e = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
        return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', e)[-1])
    gain = -14 - lufs(raw)
    fin = f"{F}/mixfinal{h}.wav"
    for _ in range(3):
        subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.75:attack=5:release=60:level=false', fin], check=True)
        got = lufs(fin)
        if abs(got + 14) < 0.3: break
        gain += -14 - got
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-loglevel', 'error', '-i', src, '-i', fin, '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f"{total:.3f}", '-movflags', '+faststart', out], check=True)
    print('hook', h, 'lines at', ' '.join(f"{at:.2f}" for _, at in segs), 'of', f"{total:.1f}s")
