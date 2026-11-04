import { readdir, stat, readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import path from 'node:path'
async function files(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await files(p));else out.push(p)}return out}
const all=await files('dist');const scripts=await Promise.all(all.filter(p=>p.endsWith('.js')).map(async p=>{const b=await readFile(p);return{file:p,bytes:b.length,gzipBytes:gzipSync(b).length}}));const imageFiles=all.filter(p=>/\.(webp|jpg|png|svg)$/.test(p));const images=await Promise.all(imageFiles.map(async p=>({file:p,bytes:(await stat(p)).size})))
const heroes=JSON.parse(await readFile('src/data/products.json','utf8'))
const critical=await Promise.all(['dist'+heroes[0].image,'dist/brand/logo.webp','dist/brand/geist.woff2'].map(async p=>({file:p,bytes:(await stat(p)).size})))
const report={scripts,images:{count:images.length,totalBytes:images.reduce((s,x)=>s+x.bytes,0),largest:[...images].sort((a,b)=>b.bytes-a.bytes).slice(0,5)},heroCriticalAssets:{files:critical,totalBytes:critical.reduce((s,x)=>s+x.bytes,0)},assetsOver1MB:await Promise.all(all.map(async p=>({file:p,bytes:(await stat(p)).size}))).then(xs=>xs.filter(x=>x.bytes>1_000_000)),limits:['Sizes are file bytes / calculated gzip, not a claim about Hostinger compression.','The 3D chunk is lazy-loaded and remains the largest dependency.','60 FPS is a target, not certified by software-rendered local Chrome.','The 21 product derivatives include alternate sizes; browsers do not request all variants.']}
report.limits[3]='All responsive exports and older first-milestone derivatives contribute to static build size; browsers do not request them all. Actual route requests are measured by catalogue-qa.mjs.'
await writeFile('docs/performance-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))
