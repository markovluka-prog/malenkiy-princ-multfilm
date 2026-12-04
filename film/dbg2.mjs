import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const srv = await serve(8769);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--no-sandbox'], defaultViewport:{width:960,height:540} });
const p = await b.newPage(); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto('http://localhost:8769/index.html?render=1&w=960&h=540',{waitUntil:'load'}); await p.waitForFunction('window.READY===true');
const d = await p.evaluate(`(()=>{ film.renderAt(31); let sc=null; film.scene.traverse(o=>{ if(o.isMesh && o.geometry.type==='BufferGeometry' && o.material.map && o.frustumCulled===false) sc=o; }); sc.visible=false; film.renderAt(31); const c=film.out; return c.toDataURL('image/jpeg',0.9).split(',')[1]; })()`);
fs.writeFileSync(process.argv[2], Buffer.from(d,'base64'));
await b.close(); srv.close();
