import {readdirSync,writeFileSync,statSync} from 'node:fs'
const files=['./',...readdirSync('dist',{recursive:true}).filter(f=>statSync('dist/'+f).isFile()&&f!='sw.js')]
writeFileSync('dist/sw.js',`
const name='dune-convoy-${Date.now()}'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dune-convoy-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 e.respondWith(caches.open(name).then(async c=>(await c.match(r,{ignoreSearch:true,ignoreVary:true}))||fetch(r)))
})
`)
