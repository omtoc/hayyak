#!/bin/zsh
# Renders the five hook videos in parallel, then adds their sound and levels it for social.
cd "$(dirname "$0")"; pids=(); jobs2=()
typeset -A TOT; TOT=(1 14.5 2 15.1 3 14.4 4 15.3 5 14.6)
for h in 1 2 3 4 5; do
 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=$((9360+h)) --user-data-dir=$PWD/profk$h --no-first-run --hide-scrollbars --use-angle=metal --enable-gpu --ignore-gpu-blocklist about:blank >/dev/null 2>&1 & pids+=$!
done
sleep 3
for h in 1 2 3 4 5; do FILM="hooks.html#$h" W=1080 H=1920 OUT="hook${h}_" CDP_PORT=$((9360+h)) node r.mjs seg 0 1 60 ${TOT[$h]} > hookr$h.log 2>&1 & jobs2+=$!; done
for j in $jobs2; do wait $j; done
for p in $pids; do kill $p; done; sleep 1; rm -rf profk*
for h in 1 2 3 4 5; do
 ffmpeg -nostdin -y -loglevel error -i hook${h}_0.mp4 -i hook$h.wav -af "loudnorm=I=-14:TP=-1.5:LRA=9" -ar 44100 -c:v libx264 -crf 18 -preset medium -profile:v high -pix_fmt yuv420p -r 60 -c:a aac -b:a 192k -shortest -movflags +faststart hayyak-hook$h.mp4
done
tail -qn1 hookr?.log; ls -la hayyak-hook*.mp4 | awk '{print $5, $9}'
