const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright-core')
async function run(){
 const data=require('./ranked.json'),html=fs.readFileSync('planner.html','utf8')
 const index=html.lastIndexOf('render()')
 const code=fs.readFileSync('optimize.txt','utf8').split('async function solve')[0]
 .replace('SEED_ROWS','[]').replace('ITEM_ROWS','{}').replace('PHASE_IDS','[]').replace('QUICK','false')
 .replace('r.rot},role)','r.rot},role,{quiver:r.quiver,ammo:r.ammo})')
 .replace('r.t,r.rot','r.t,r.rot,r.ammo,r.quiver')
 assert(code.includes('ammo:r.ammo'))
 const test=html.slice(0,index)+code+`
 window.quiverTrials=async (j,rows)=>{
 const previous=records.filter(x=>x.j===j)
 const all=unique([...rows,...previous].flatMap(x=>engine.supplies.quiver.map(q=>({...x,quiver:q.id,ammo:engine.supplies.ammo[0].id}))))
 const samples=await measure(j,all,300)
 const winners=pools(samples,2)
 for(const x of winners)delete x.runs
 return [samples.length,winners]
 }
 }`+html.slice(index+8)
 const stage=test.replace('[8,100,16,...byteVar(747)]','[8,...byteVar(window.trials),16,...byteVar(747)]').replace('const {code,apl}=cfg','if(override?.aplr)cfg.apl=engine.rot[override.aplr]||engine.pr[+override.aplr][3]; const {code,apl}=cfg').replace('Math.min(2,pending15.size)','Math.min(4,pending15.size)')
 assert(stage.includes('byteVar(window.trials)'))
 fs.writeFileSync('quiver-test.html',stage)
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 try{
 let p=await b.newPage();await p.context().setOffline(true);p.on('pageerror',e=>console.error(e.message))
 await p.goto(require('url').pathToFileURL(require('path').resolve('quiver-test.html')).href)
 for(const j of [3,4,5]){
 const rows=data.rows.filter(x=>x.j===j)
 const [count,winners]=await p.evaluate(([j,r])=>window.quiverTrials(j,r),[j,rows])
 assert(count>=6&&winners.length)
 for(const x of rows)for(const k of [0,1]){
 const tiers=['Pre','Raid','Epic PvP','R14'],limit=x.tag==='Pre'?0:x.tag==='Raid'?1:3
 assert(winners.some(y=>tiers.indexOf(y.tag)<=limit&&y.res[k]>=x.res[k]),'Lost previous score '+[j,x.tag,k,x.res[k]])
 }
 data.rows=data.rows.filter(x=>x.j!==j).concat(winners)
 console.log('Hunter',j,count,'quiver trials',winners.length,'finalists')
 }
 fs.writeFileSync(process.argv[2]||'ranked.json',JSON.stringify(data))
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
