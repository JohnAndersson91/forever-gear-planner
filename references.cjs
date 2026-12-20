const fs=require('fs'),pool=require('./pool.json')
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const rows=Object.entries(pool),slots='head neck shoulder back chest wrist hands waist legs feet finger1 finger2 trinket1 trinket2 main_hand off_hand ranged'.split(' ')
const list=require('./references.json')
async function load(group,commit){
 let out=[]
 for(const [path,specs] of Object.entries(list)){
 let js=specs.filter(j=>Math.floor(j/3)===group)
 if(!js.length)continue
 let r=await fetch('https://raw.githubusercontent.com/wowsims/forever/'+commit+'/ui/specs/'+path)
 if(!r.ok){console.log('Reference unavailable',path);continue}
 let raw=await r.text(),g=Array(17).fill(0),en=g.slice()
 if(path.endsWith('.json')){
 const data=JSON.parse(raw).items||[]
 if(data.some(x=>x.randomSuffix))continue
 data.slice(0,17).forEach((x,i)=>{g[i]=+x.id||0;en[i]=+x.enchant||0})
 }else{
 for(const line of raw.split('\n')){
 const [slot,name]=line.trim().split(/\s+/),i=slots.indexOf(slot)
 if(i<0||!name)continue
 const level=name.match(/_ilvl(\d+)/)?.[1],key=clean(name.replace(/_(ilvl)?\d+$/,''))
 const hits=rows.filter(([id,x])=>clean(x.name)===key&&(!level||+level===x.level))
 if(hits.length===1)g[i]=+hits[0][0]
 }
 }
 if(!g[14]||g.filter(n=>pool[n]).length<14)continue
 for(const j of js)out.push({j,g,en,ref:path})
 }
 console.log('Reference sets loaded',out.length)
 return out
}
module.exports=load
