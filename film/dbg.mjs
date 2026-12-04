import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs';
const t=+process.argv[2]; const srv = await serve(8768);
const b = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:['--use-angle=metal','--no-sandbox'], defaultViewport:{width:960,height:540} });
const p = await b.newPage(); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto('http://localhost:8768/index.html?render=1&w=960&h=540',{waitUntil:'load'}); await p.waitForFunction('window.READY===true');
console.log(await p.evaluate(`(()=>{ film.renderAt(${t}); const cam=film.cam; const out=[]; film.scene.traverse(o=>{ if(o.isGroup && o.parent===film.scene && o.visible){ const d=o.position.distanceTo(cam.position); out.push(o.children.length+' '+o.position.toArray().map(v=>v.toFixed(1))+' d='+d.toFixed(1)); } }); return 'cam '+cam.position.toArray().map(v=>v.toFixed(2))+'\\n'+out.join('\\n'); })()`));
await b.close(); srv.close();
