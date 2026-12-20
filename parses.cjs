'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const normalize=x=>String(x||'').replace(/[^a-z0-9]/gi,'').toLowerCase()
const presets=JSON.parse('['+fs.readFileSync('planner.html','utf8').split(',presets=[').pop().split(',cn=')[0])
const specs=presets.map(({cls,spec,j})=>({cls,spec:spec.replace(/ /g,''),j,metric:[2,9,12,13,20].includes(j)?'hps':'dps'}))
assert.equal(specs.length,27)
const median=a=>{let b=a.slice().sort((x,y)=>x-y);return (b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2}
function summarize(payload,s){
 assert(Array.isArray(payload?.rankings),'Invalid rankings response')
 const amounts=[]
 for(const r of payload.rankings){
 const cl=normalize(r.class),sp=normalize(r.spec)
 if(cl!==normalize(s.cls)||!(sp===normalize(s.spec)||s.j===1&&['feralcat','feraldps','cat'].includes(sp)))continue
 if(typeof r.amount==='number'&&Number.isFinite(r.amount)&&r.amount>0)amounts.push(r.amount)
 }
 const top=amounts.sort((a,b)=>b-a).slice(0,50)
 return {n:top.length,value:top.length>=5?+median(top).toFixed(1):null}
}
function selectZones(zones){
 const valid=zones.filter(z=>z.id>=3000&&z.id<3100&&/^(hyjalsummit|barrowdeeps|onyxiaslair|thebarrowdeeps)$/.test(normalize(z.name)))
 assert(valid.length&&valid.some(z=>normalize(z.name)==='hyjalsummit'),'Forever raid metadata unavailable')
 return valid
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function main(){
 const {WCL_CLIENT_ID:id,WCL_CLIENT_SECRET:secret}=process.env
 if(!id||!secret){console.log('Warcraft Logs client not configured. No data published.');return}
 const options={method:'POST',redirect:'error'}
 const response=await fetch('https://www.warcraftlogs.com/oauth/token',{...options,signal:AbortSignal.timeout(20000),headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64')},body:new URLSearchParams({grant_type:'client_credentials'})})
 assert(response.ok,'OAuth failed. Verify the two repository secrets. HTTP '+response.status)
 const token=(await response.json()).access_token
 assert(token,'No access token')
 let reset=0
 async function query(inner){
 if(reset>Date.now())await wait(reset-Date.now())
 for(let i=0;i<4;i++){
 let res=await fetch('https://www.warcraftlogs.com/api/v2/client',{...options,signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query:'{rateLimitData{limitPerHour pointsSpentThisHour pointsResetIn} worldData{'+inner+'}}'})})
 if((res.status===429||res.status>=500)&&i<3){
 await wait(Math.min(3610,Math.max(3,Number(res.headers.get('retry-after'))|| (res.status===429?3605:10)))*1000);continue
 }
 assert(res.ok,'Warcraft Logs returned HTTP '+res.status)
 const result=await res.json()
 if(result.errors?.length)throw Error('Warcraft Logs query failed at '+JSON.stringify(result.errors[0].path||[])+'. Check current schema and limits.')
 const budget=result.data.rateLimitData
 if(budget&&budget.limitPerHour>0&&budget.pointsSpentThisHour/budget.limitPerHour>.85)reset=Date.now()+1000*(budget.pointsResetIn+5)
 return result.data.worldData
 }
 }
 const zones=selectZones((await query('zones{id name encounters{id name}}')).zones)
 const encounters=[]
 for(const z of zones)for(const fight of z.encounters){
 assert(Number.isSafeInteger(fight.id))
 const values=[]
 for(let i=0;i<specs.length;i+=3){
 const batch=specs.slice(i,i+3)
 const params=batch.map(s=>'s'+s.j+':characterRankings(page:1,metric:'+s.metric+',className:"'+s.cls+'",specName:"'+s.spec+'")').join(' ')
 let data=(await query('encounter(id:'+fight.id+'){'+params+'}')).encounter
 for(let s of batch)values[s.j]=summarize(data['s'+s.j],s)
 await wait(300)
 }
 encounters.push({zone:z.id,raid:z.name,id:fight.id,name:fight.name,values})
 console.log('Encounter',fight.id,'covered specs',values.filter(x=>x.value).length)
 }
 assert(encounters.length&&encounters.some(e=>e.values.filter(v=>v.value).length>=10),'Insufficient matching rankings. Previous data retained.')
 const doc={schema:1,date:new Date().toISOString(),encounters}
 if(fs.existsSync('parses.json')){
 const prev=JSON.parse(fs.readFileSync('parses.json'))
 if(prev.encounters?.length>encounters.length)throw Error('Incomplete raid coverage. Previous data retained.')
 }
 fs.writeFileSync('parses.json',JSON.stringify(doc)+'\n')
}
module.exports={summarize,selectZones,specs,main}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
