import http from 'http'; import fs from 'fs'; import path from 'path';
const root = path.dirname(new URL(import.meta.url).pathname);
const types = {'.html':'text/html','.js':'text/javascript','.json':'application/json','.wav':'audio/wav','.mp4':'video/mp4','.png':'image/png'};
export function serve(port=8765){
  return new Promise(res=>{ const s=http.createServer((q,r)=>{ let p=decodeURIComponent(q.url.split('?')[0]); if(p==='/')p='/index.html'; const f=path.join(root,p); if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); }).listen(port,()=>res(s)); });
}
if (process.argv[1]===new URL(import.meta.url).pathname) { await serve(8765); console.log('serving'); }
