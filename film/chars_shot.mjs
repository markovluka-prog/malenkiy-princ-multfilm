// node chars_shot.mjs outprefix "c=0&v=face" ...
import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const [,, pre, ...qs] = process.argv; const srv = await serve(8782);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-sandbox'], defaultViewport:{width:960,height:540} });
const p = await b.newPage(); p.on('console', m=>{const s=m.text(); if(!s.includes('404')) console.log('[page]', s)}); p.on('pageerror', e=>console.log('[err]', e.message));
let i=0; for (const q of qs) { await p.goto('http://localhost:8782/test_chars.html?'+q); await p.waitForFunction('window.READY===true',{timeout:60000}).catch(e=>console.log('timeout',q)); const ms=await p.evaluate('window.MS'); await p.screenshot({path:`${pre}_${i++}.png`}); console.log(q, Math.round(ms),'ms'); }
await b.close(); srv.close();
