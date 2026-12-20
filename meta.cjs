const fs=require('node:fs'),assert=require('node:assert/strict')
const {specs}=require('./parses.cjs')
const norm=s=>s.replace(/[^a-z0-9]/gi,'').toLowerCase()
const decode=s=>s.replaceAll('&#39;',"'").replaceAll('&amp;','&')
function parse(html){
 const date=html.match(/Logs read[\s\S]{0,100}?data-ago="([^"]+)"/)?.[1]
 assert(Number.isFinite(Date.parse(date)),'Missing log timestamp')
 let byId=new Map(),seen=new Set()
 for(const m of html.matchAll(/<h2>([^<]+): (?:Damage|Healing) \((DPS|HPS)\)<\/h2>\s*<p>([^<]+?)\. Median [^<]+?<a href="https:\/\/forever\.warcraftlogs\.com\/zone\/rankings\/(\d+)#boss=(\d+)"([\s\S]*?)<\/table>/g)){
 const [,boss,metric,raid,z,id,table]=m
 let e=byId.get(id)||{zone:+z,raid:decode(raid),id:+id,name:decode(boss),values:specs.map(()=>({n:0,value:null}))}
 byId.set(id,e)
 for(let row of table.split('<tr data-cls=').slice(1)){
 let slug=row.match(/href="\/spec\/([^/]+)\//)?.[1]
 let s=specs.find(x=>norm(slug||'')===norm((x.j===1?'feralcat':x.spec)+x.cls))
 assert(s&&s.metric===metric.toLowerCase(),'Unknown spec '+slug)
 let value=Number(row.match(/class="num raw">([\d,]+)</)?.[1].replaceAll(',',''))
 let count=Number(row.match(/class="num">(\d+)\+?</)?.[1])
 if(count<20)continue
 assert(value>0&&count>=20&&!e.values[s.j].n,'Unexpected ranking '+slug)
 e.values[s.j]={value,n:Math.min(count,50)}
 seen.add(s.j)
 }
 }
 let encounters=[...byId.values()]
 assert(seen.size===25&&encounters.length>=23&&encounters.every(e=>e.values.filter(v=>v.n).length>=10&&e.values.some((v,i)=>v.n&&specs[i].metric==='hps')),'Incomplete coverage '+seen.size+' specs '+encounters.length+' bosses')
 return {schema:1,source:'Forever Meta',date,encounters}
}
async function run(){
 const res=await fetch('https://forevermeta.gg/performance/',{redirect:'error',headers:{'User-Agent':'ForeverGearPlanner/1.0 (+https://github.com/JohnAndersson91/forever-gear-planner)'},signal:AbortSignal.timeout(45000)})
 assert(res.ok,'HTTP '+res.status)
 const data=parse(await res.text())
 if(fs.existsSync('parses.json')){
 let old=JSON.parse(fs.readFileSync('parses.json'))
 assert(Date.parse(data.date)>=Date.parse(old.date)&&old.encounters.every(e=>data.encounters.some(t=>t.id===e.id)),'Older or incomplete report')
 }
 console.log(data.date,data.encounters.length,'bosses, 25 specs')
 fs.writeFileSync('parses.json',JSON.stringify(data)+'\n')
}
module.exports=parse
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1})

