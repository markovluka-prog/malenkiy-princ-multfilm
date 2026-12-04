// node frame.mjs out.png t1 [t2 ...]   (кадры по времени в секундах)
import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const [,, outPrefix, ...ts] = process.argv;
const srv = await serve(8783);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-sandbox'], defaultViewport:{width:960,height:540} });
const p = await b.newPage();
p.on('console', m=>{const s=m.text(); if(!s.includes('404')) console.log('[page]', s)}); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto('http://localhost:8783/index.html?render=1&w=960&h=540', {waitUntil:'load'});
await p.waitForFunction('window.READY===true',{timeout:90000});
for (const t of ts) { const t0=Date.now(); const d = await p.evaluate(`(()=>{ film.renderAt(${t}); return getFrame(); })()`); fs.writeFileSync(`${outPrefix}_${t}.jpg`, Buffer.from(d,'base64')); console.log(t, Date.now()-t0,'ms'); }
await b.close(); srv.close();
