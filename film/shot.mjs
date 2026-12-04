// usage: node shot.mjs page.html out.png [w h] [js-expr]
import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const [,, page, out, w='1280', h='720', expr] = process.argv;
const srv = await serve(8766);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-sandbox'], defaultViewport:{width:+w,height:+h} });
const p = await b.newPage();
p.on('console', m=>console.log('[page]', m.text())); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto('http://localhost:8766/'+page, {waitUntil:'load'});
await p.waitForFunction('window.READY===true',{timeout:60000}).catch(e=>console.log('not ready'));
if(expr){ const r = await p.evaluate(expr); if(r) console.log(r); }
await p.screenshot({path:out});
await b.close(); srv.close();
