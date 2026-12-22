// node render.mjs W H start end outdir
import puppeteer from 'puppeteer-core'; import { serve } from './server.mjs'; import fs from 'fs';
const [,, W, H, s, e, dir, port] = process.argv;
fs.mkdirSync(dir, { recursive: true });
const srv = await serve(+port);
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless:'new', args:[process.env.CHROME ? '--enable-unsafe-swiftshader' : '--use-angle=metal','--ignore-gpu-blocklist','--no-sandbox'], defaultViewport:{width:+W,height:+H}, protocolTimeout: 600000 });
const p = await b.newPage(); p.on('pageerror', e=>console.log('[err]', e.message));
await p.goto(`http://localhost:${port}/index.html?render=1&w=${W}&h=${H}`, {waitUntil:'load'}); await p.waitForFunction('window.READY===true',{timeout:120000});
const t0 = Date.now();
for (let i = +s; i < +e; i++) {
  const f = `${dir}/${String(i).padStart(5,'0')}.png`; if (fs.existsSync(f)) continue;
  const d = await p.evaluate(`(()=>{ renderFrame(${i}); return getFrame(); })()`); fs.writeFileSync(f, Buffer.from(d,'base64'));
  if ((i - s) % 25 === 0) console.log(`worker ${s}: ${i-s}/${e-s} ${((Date.now()-t0)/1000).toFixed(0)}s`);
}
await b.close(); srv.close(); console.log('done', s, e);
