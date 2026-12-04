#!/bin/bash
# usage: render_all.sh W H outdir workers
cd /Users/free/pack/film
W=$1; H=$2; OUT=$3; NW=${4:-5}
TOTAL=$(node -e "import('./timeline.js').then(m=>console.log(Math.round(m.T_END*m.FPS)))")
CH=$(( (TOTAL + NW - 1) / NW ))
for ((k=0;k<NW;k++)); do
  S=$((k*CH)); E=$(((k+1)*CH)); [ $E -gt $TOTAL ] && E=$TOTAL
  node render.mjs $W $H $S $E $OUT $((8800+k)) > $OUT.w$k.log 2>&1 &
done
wait; echo ALLDONE $TOTAL
