const fs=require('fs'),paths=["druid/balance","druid/feral","druid/restoration","hunter/beast-mastery","hunter/marksmanship","hunter/survival","mage/arcane","mage/fire","mage/frost","paladin/holy","paladin/protection","paladin/retribution","priest/discipline","priest/holy","priest/shadow","rogue/assassination","rogue/combat","rogue/subtlety","shaman/elemental","shaman/enhancement","shaman/restoration","warlock/affliction","warlock/demonology","warlock/destruction","warrior/arms","warrior/fury","warrior/protection"]
const file='guides.json'
async function main(){
 let missed=0,old=fs.existsSync(file)?require('./guides.json'):[],data=[]
 for(const [j,path] of paths.entries()){
 let url='https://www.wowhead.com/forever/guide/classes/'+path+'/bis-gear'+(j===1?'-dps':'')
 try{
 let r=await fetch(url,{signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 let raw=(await r.text()).replaceAll('\\/','/').replace(/\\[rn]/g,' ').replaceAll('\\"','"')
 let sets=[]
 for(let m of raw.matchAll(/\[gear-planner=[^/\]]+\/[^/\]]+\/([A-Za-z0-9_-]+)/gi)){
 let label=Array.from(raw.slice(Math.max(0,m.index-500),m.index).matchAll(/\[tab name="?([^"\]]+)/gi)).pop()?.[1]||''
 sets.push([label.slice(0,55),m[1]])
 }
 let rows=[]
 for(let m of raw.matchAll(/\[tr[^\]]*\]([\s\S]*?)\[\/tr\]/gi)){
 let cells=Array.from(m[1].matchAll(/\[td[^\]]*\]([\s\S]*?)\[\/td\]/gi),x=>x[1])
 let rank=(cells[0]||'').replace(/\[[^\]]+\]/g,'').trim()
 let id=+(cells[1]||'').match(/\[item=(\d+)/i)?.[1]
 if(id&&/^(pre[- ]?(raid)?[- ]?)?(bis|best|great|good)|^(head|neck|shoulder|back|chest|wrist|hands|waist|legs|feet|finger|ring|trinket|main|off|weapon|ranged|relic)/i.test(rank))rows.push([rank.slice(0,35),id])
 }
 if(!sets.length&&!rows.length)throw Error('No matching gear')
 let suffix={};data[j]={url,sets:require('./decode.cjs').extract(j,sets,rows,suffix),suffix}
 if(old[j]&&data[j].sets.length<old[j].sets.length)throw Error('Missing guide variant')
 console.log(j,sets.length,rows.length)
 }catch(e){missed++;console.log('::warning::'+j+' '+e.message);data[j]=old[j]||null}
 await new Promise(r=>setTimeout(r,1500))
 }
 if(missed||data.filter(Boolean).length!==27)throw Error('Insufficient guides')
 fs.writeFileSync(file,JSON.stringify(data,null,1)+'\n')
}
main()
