import * as T from './timeline.js'; import fs from 'fs';
fs.writeFileSync('timeline.json', JSON.stringify({SC:T.SC,T_END:T.T_END,SUBS:T.SUBS,WALKS:T.WALKS,RUNS:T.RUNS,SFX:T.SFX,TICKS:T.TICKS,CITY:T.CITY,MUSIC_SILENCE:T.MUSIC_SILENCE,CITY_S7:T.CITY_S7,SONG:T.SONG,SONG_T0:T.SONG_T0,BEAT:T.BEAT,LINE_LEN:T.LINE_LEN},null,1));
