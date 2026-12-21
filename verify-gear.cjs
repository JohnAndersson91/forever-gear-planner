const fs=require('fs'),assert=require('node:assert/strict')
const guides=require('./guides.json'),pool=require('./pool.json'),rank=require('./ranked.json'),report=require('./guide-report.json')
const html=fs.readFileSync('planner.html','utf8'),engine=JSON.parse(html.split('const engine=')[1].split('\n')[0])
assert.equal(engine.sha,rank.sha)
assert.equal(guides.length,27)
let ids=new Set(),sets=0,exact=0,details=[]
for(const [j,g] of guides.entries()){
 const official=g.sets.filter(([n])=>n!=='Pre-raid slot alternatives')
 assert(official.length)
 for(const [id,k] of Object.entries(g.suffix||{}))assert(engine.guideSuffix[id]===k,'Suffix mismatch')
 const cases=report[j]||[]
 let matched=0
 for(const [name,gear] of official){
 assert(gear.length===17&&gear.slice(0,14).every(Boolean)&&gear[14],'Incomplete set '+j+' '+name)
 gear.forEach((n,i)=>{if(!n)return
 assert(engine.it[n]&&pool[n]&&pool[n].type===(i<10?i+1:i<12?11:i<14?12:i<16?13:14),'Unresolved item '+n+' spec '+j)
 ids.add(n)})
 if(j!==2){
 const tested=cases.filter(x=>x.name===name)
 assert(tested.length,'No eligible comparison '+j+' '+name)
 if(tested.some(x=>x.exact&&x.gear.join()===gear.join()))matched++
 }
 }
 sets+=official.length;exact+=matched
 details.push([matched,official.length])
 for(const row of rank.rows.filter(x=>x.j===j)){
 assert(row.g.every(n=>!n||pool[n]&&engine.it[n]))
 assert(row.g.every(n=>!n||!['Pre','Raid'].includes(row.tag)||!['Epic PvP','R14'].includes(pool[n].category)))
 assert(row.tag!=='Pre'||!row.g.some(n=>pool[n]?.category==='Raid'))
 assert(!(row.g[15]&&pool[row.g[14]].handType===4))
 }
}
console.log({sets,exact,items:ids.size,details})
let info={date:new Date().toISOString().slice(0,10),sets,exact,details,count:ids.size,pool:Object.keys(pool).length}
let result=html.replace(/const gearAuditInfo=.*?\n/,'').replace('function drawDesk(){','const gearAuditInfo='+JSON.stringify(info)+'\nfunction drawDesk(){')
fs.writeFileSync('planner.html',result)
