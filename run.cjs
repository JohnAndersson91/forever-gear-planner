const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const src='https://www.wowsims.com/forever/'
const read=p=>fs.readFileSync(p,'utf8')
const write=(p,x)=>fs.writeFileSync(p,x)
const old=require('./upstream.json')
const mode=process.argv[2]||'daily'
const base=read('planner.html')
const between=(a,b)=>{let i=base.indexOf(a),j=base.indexOf(b,i+a.length);assert(i>=0&&j>i);return base.slice(i+a.length,j).trim()}
const engineText=between('const engine=','\n'),engine=JSON.parse(engineText)
const listText=between(',records=',',presets='),rows=JSON.parse(listText)
const releaseText=between('const release=','\n'),version=JSON.parse(releaseText)
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(90000),headers:{'User-Agent':'ForeverGearPlanner'}})
 assert(r.ok,url+' '+r.status);return Buffer.from(await r.arrayBuffer())
}
async function inspect(){
 const [gz,db,worker,html]=await Promise.all(['lib.wasm.gz','assets/database/db.json','sim_worker.js','hunter/dps/'].map(x=>get(src+x)))
 const snapshot={commit:process.env.REVISION||old.commit,'current.gz':sha(gz),'current.json':sha(db),'worker.txt':sha(worker),entry:html.toString().match(/spec_entry-[\w-]+\.entry\.js/)?.[0]}
 assert.match(snapshot.commit,/^[a-f0-9]{40}$/);assert(snapshot.entry)
 return {snapshot,gz}
}
async function run(){
 const local=mode==='local'||mode==='guides'
 const {snapshot,gz}=local?{snapshot:old,gz:Buffer.from(engine.wasm,'base64')}:await inspect()
 const changed=Object.keys(old).filter(k=>old[k]!==snapshot[k])
 console.log('Upstream',snapshot,'Changed',changed)
 const full=mode==='full'||mode==='guides'||changed.length>0
 const sim=zlib.gunzipSync(gz,{maxOutputLength:64000000})
 assert(WebAssembly.validate(sim))
 const release={...snapshot,id:sha(JSON.stringify(snapshot)).slice(0,20),date:new Date().toISOString().slice(0,10),note:'Re-simulated presets, enchant alternatives and tier lists.'}
 if(full){
 const ranked=require('./ranked.json')
 assert.equal(ranked.sha,sha(sim),'Engine mismatch')
 rows.splice(0,rows.length,...ranked.rows)
 release.id=sha(JSON.stringify([snapshot,rows,engine.supplies,'v4'])).slice(0,20)
 release.note='Verified gear, enchants, talents and rotations. Ranked finalists tested 300 times per target.'
 }
 engine.wasm=gz.toString('base64');engine.sha=sha(sim);engine.releaseId=release.id;engine.cache={}
 const code=read('simulate.txt').replace('FULL_BATCH',String(full))
 const stage=base.replace(engineText,()=>JSON.stringify(engine)).replace(listText,()=>JSON.stringify(rows)).replace('Math.min(2,pending15.size)','Math.min(4,pending15.size)')
 const i=stage.lastIndexOf('render()');assert(i>0)
 write('test.html',stage.slice(0,i)+code+stage.slice(i+8))
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.context().setOffline(true)
 const open=async name=>p.goto(require('node:url').pathToFileURL(require('node:path').resolve(name)).href,{waitUntil:'domcontentloaded',timeout:90000})
 await open('test.html')
 for(let n=0;;n++){
 assert(!errors.length&&n<1800,'Incomplete simulation')
 const [done,total,failed]=await p.evaluate(()=>window.progress())
 if(n%10===0||done===total)console.log('Completed',done,'/',total)
 assert(!failed,'Simulation failed');if(done===total)break
 await p.waitForTimeout(3000)
 }
 let results=await p.evaluate(()=>window.scores())
 const ammoChecks=new Map()
 for(const [name,key,r] of results){
 const [,m,k,id]=name.match(/^(.+) (ammo|quiver) (\d+)$/)||[]
 if(!k)continue
 const j=key.split('|')[4],label=j+'/'+m
 if(!ammoChecks.has(label))ammoChecks.set(label,new Map())
 ammoChecks.get(label).set(+id||k,r.slice(0,2))
 }
 for(const [label,map] of ammoChecks){
 assert.equal(map.size,engine.supplies.ammo.length+engine.supplies.quiver.length+2,label)
 for(const x of engine.supplies.ammo)for(const y of engine.supplies.ammo)if(x.value===y.value)assert.deepEqual(map.get(x.id),map.get(y.id),label+' '+x.name)
 for(const k of ['ammo','quiver'])assert.notDeepEqual(map.get(k),map.get(engine.supplies[k][0].id),label+' '+k)
 }
 if(full)for(let j of [3,4,5])for(let m of ['Pre-raid','Dungeon','Solo','Top','PvP'])assert(ammoChecks.has(j+'/'+m),'Missing ammo test '+j+m)
 console.log('Verified Hunter loadouts',ammoChecks.size)
 const specs=new Set(),modes=new Set()
 for(let [name,key,r] of results){
 assert(r.length===4&&r.every(Number.isFinite)&&r[0]>0&&r[1]>0,'Bad result '+key)
 let [type,context,con,race,j,t,rot,g,en]=key.split('|')
 modes.add(j+'/'+name)
 if(type==='v13')engine.cache[key]=[r[0],r[1],100,Math.round(r[2]),Math.round(r[3])]
 }
 if(full){
 assert.equal(new Set(rows.map(r=>r.j)).size,26)
 for(let j=0;j<27;j++)for(let m of ['Solo','Dungeon','Pre-raid','PvP','Starter','Sustain','ench'])assert(modes.has(j+'/'+m),'Missing '+j+m)
 console.log('Verified',rows.length,'ranked finalists')
 }
 const html=full?base.replace(engineText,()=>JSON.stringify(engine)).replace(listText,()=>JSON.stringify(rows)).replace(releaseText,()=>JSON.stringify(release)):base
 write('test.html',html)
 await open('test.html')
 assert.equal(await p.locator('[data-pref=gear]').inputValue(),'Pre-raid')
 assert.equal(await p.locator('[data-pref=baseline]').inputValue(),'Dungeon')
 assert.equal(await p.locator('[data-pref=tal]').inputValue(),'dungeon')
 await p.locator('#hunterSupplies summary').click()
 const ammo=p.locator('[data-supply=ammo]'),quiver=p.locator('[data-supply=quiver]')
 assert.equal(await ammo.locator('option').count(),engine.supplies.ammo.length+2)
 await ammo.selectOption('15997')
 await quiver.selectOption('8217')
 await p.locator('[data-pref=gear]').selectOption('Dungeon')
 assert.equal(await ammo.inputValue(),'auto')
 await p.locator('[data-pref=gear]').selectOption('Pre-raid')
 assert.equal(await ammo.inputValue(),'15997')
 assert.equal(await quiver.inputValue(),'8217')
 await ammo.selectOption('auto')
 await quiver.selectOption('auto')
 await p.locator('[data-pref=gear]').selectOption('PvP')
 assert.equal(await p.locator('[data-pref=context]').inputValue(),'WoWSims')
 await p.locator('[data-activity-test]').click()
 assert.equal(await p.locator('[data-pref=length]').inputValue(),'15')
 await p.locator('#signal [data-hud="DPS rankings"]').click()
 for(let pool of [0,1]){
 await p.locator('[data-hud="pool'+pool+'"]').click()
 assert.equal(await p.locator('.standing').count(),20)
 await p.locator('.standing').first().click()
 assert(await p.locator('.inside .cell').count()>=14)
 await p.locator('.standing').first().click()
 }
 assert.equal(errors.length,0)
 if(!full){console.log('Smoke test passed. No update needed.');return}
 if(changed.includes('current.json')||changed.includes('worker.txt'))throw Error('Database or worker changed. Review embedded item, enchant and protocol mappings before publication.')
 const check=local?{snapshot:old}:await inspect();assert.deepEqual(check.snapshot,snapshot,'Upstream changed during run')
 if(full){
 write('planner.html',html);write('upstream.json',JSON.stringify(snapshot,null,2)+'\n')
 write('version.json',JSON.stringify({version:sha(html),simRelease:release.id})+'\n')
 }
 console.log('All tests passed',results.length)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

