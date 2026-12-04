import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const [,, out, t, px,py,pz, lx,ly,lz, fov='45'] = process.argv; const srv = await serve(8790);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--no-sandbox'], defaultViewport:{width:960,height:540} });
const p = await b.newPage(); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto('http://localhost:8790/index.html?render=1&w=960&h=540',{waitUntil:'load'}); await p.waitForFunction('window.READY===true');
const d = await p.evaluate(`(()=>{ film.renderAt(${t}); const c=film.cam; c.position.set(${px},${py},${pz}); c.lookAt(${lx},${ly},${lz}); c.fov=${fov}; c.updateProjectionMatrix(); renderer.render(film.scene,c); return renderer.domElement.toDataURL('image/jpeg',0.9).split(',')[1]; })()`);
fs.writeFileSync(out, Buffer.from(d,'base64')); await b.close(); srv.close();
