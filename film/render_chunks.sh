#!/bin/bash
# рендер порциями, чтобы не переполнить диск; итог: multfilm.mp4 (без звука)
set -e
cd /Users/free/pack/film
FF=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
TOTAL=$(node -e "import('./timeline.js').then(m=>console.log(Math.round(m.T_END*m.FPS)))")
STEP=300; rm -rf chunks; mkdir chunks
for ((S=0; S<TOTAL; S+=STEP)); do
  E=$((S+STEP)); [ $E -gt $TOTAL ] && E=$TOTAL
  rm -rf fr; mkdir fr; pids=(); N=$((E-S)); C=$(((N+1)/2))
  for k in 0 1; do a=$((S+k*C)); b=$((a+C)); [ $b -gt $E ] && b=$E; node render.mjs 1920 1080 $a $b fr $((8800+k)) > chunks/w$k.log 2>&1 & pids+=($!); done
  for p in "${pids[@]}"; do wait $p; done
  [ $(ls fr | wc -l) -eq $N ] || { echo "MISSING FRAMES $S"; exit 1; }
  $FF -y -loglevel error -framerate 30 -start_number $S -i fr/%05d.jpg -vf "scale=in_range=full:out_range=limited,format=yuv420p" -c:v libx264 -preset veryfast -crf 23 -an chunks/c$(printf %05d $S).mp4
  rm -rf fr; echo "chunk $S ok"
done
for f in chunks/c*.mp4; do echo "file '$PWD/$f'"; done > chunks/list.txt
$FF -y -loglevel error -f concat -safe 0 -i chunks/list.txt -c copy -movflags +faststart multfilm.mp4
rm -rf chunks; echo FINISHED
