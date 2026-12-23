const fs=require('fs'),pb=require('protobufjs'),assert=require('node:assert/strict'),crypto=require('crypto')
const sha=x=>crypto.createHash('sha256').update(x).digest('hex')
const read=p=>fs.readFileSync(p,'utf8')
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x).replaceAll('<','\\u003c'))
async function download(url){let r=await fetch(url,{signal:AbortSignal.timeout(90000)});assert(r.ok,'Download '+url+' '+r.status);return Buffer.from(await r.arrayBuffer())}
async function main(){
 const local=process.argv[2]==='fixture',old=require('./upstream.json'),rev=process.env.REVISION||old.commit
 assert.match(rev,/^[a-f0-9]{40}$/)
 const src='https://www.wowsims.com/forever/',load=(name,path)=>local?fs.readFileSync('../'+path):download(src+name)
 let [dbBytes,gz,worker,page]=await Promise.all([load('assets/database/db.json','latest-check.json'),load('lib.wasm.gz','new.gz'),load('sim_worker.js','workernew'),load('hunter/dps/','newentry')])
 const snapshot={commit:rev,'current.gz':sha(gz),'current.json':sha(dbBytes),'worker.txt':sha(worker),entry:page.toString().match(/spec_entry-[\w-]+\.entry\.js/)?.[0]}
 assert(snapshot.entry)
 if(process.env.EXPECT)assert.equal(sha(JSON.stringify(snapshot)),process.env.EXPECT,'Changed during run')
 const root=new pb.Root
 for(let x of ['common','spell','db'])pb.parse(local?read('../'+x+'.proto'):(await download('https://raw.githubusercontent.com/wowsims/forever/'+rev+'/proto/'+x+'.proto')).toString(),root)
 const ammoSource=async path=>local?read('../'+path.split('/').pop()):(await download('https://raw.githubusercontent.com/wowsims/forever/'+rev+'/'+path)).toString()
 const supplies=require('./ammo.cjs')(await ammoSource('sim/hunter/ammo_auto_gen.go'),await ammoSource('proto/hunter.proto'))
 const T=root.lookupType('proto.SimDatabase')
 const enc=x=>T.encode(T.fromObject(x)).finish().toString('base64'),dec=x=>T.decode(Buffer.from(x,'base64'))
 let html=read('planner.html'),raw=html.split('const engine=')[1].split('\n')[0].trim(),e=JSON.parse(raw),db=JSON.parse(dbBytes)
 e.supplies=supplies
 let previous=require('./pool.json'),items={},vault=JSON.parse(html.split(',vault=')[1].split(',records=')[0]),weaponData={}
 let wanted=new Set(require('./guides.json').flatMap(x=>x.sets.flatMap(s=>s[1])))
 const knownRaid=new Set([278946,278941,278395,278913,275983,266153,278945,278971,275982,278507,275984,278974,279503,278448,278461,278940,278408,278452,278915])
 const raids=new Set([2159,16871,16597])
 e.it={};e.meta={};e.guideSuffix={}
 for(const g of require('./guides.json'))for(let [n,k] of Object.entries(g.suffix||{})){
 assert(!e.guideSuffix[n]||e.guideSuffix[n]===k,'Conflicting guide suffix')
 assert(db.items.find(x=>x.id===+n)?.randomSuffixOptions?.includes(k)&&db.randomSuffixes.some(x=>x.id===k),'Unknown suffix '+k)
 e.guideSuffix[n]=k
 }
 const affixes=db.randomSuffixes.filter(x=>Object.values(e.guideSuffix).includes(x.id))
 if(!html.includes('...numPB(2,engine.guideSuffix[id])')){
 const eq='...numPB(1,id),...(ench[i]?numPB(3,ench[i]):[])'
 assert(html.includes(eq))
 html=html.replace(eq,'...numPB(1,id),...(source!=="char"&&engine.guideSuffix?.[id]?[...numPB(2,engine.guideSuffix[id])]:[]),...(ench[i]?numPB(3,ench[i]):[])')
 }

 for(let x of db.items){
 const {id,name,icon,type,quality,classAllowlist,armorType,weaponType,handType,rangedWeaponType,unique,limitCategory}=x
 e.it[id]=enc({items:[x]});e.meta[id]=[weaponType||0,handType||0,type,classAllowlist||[],armorType||0,rangedWeaponType||0]
 const o=x.scalingOptions?.[0];if(!o)continue
 let wp=x.weaponSpeed&&o.weaponDamageMax?[x.weaponSpeed,o.weaponDamageMin,o.weaponDamageMax]:undefined
 if(wp)weaponData[id]=wp
 if(x.phase!==1||(x.reqLvl||0)>60||type<1||type>14)continue
 let category=previous[id]?.category||vault[id]?.category||'World'
 if(knownRaid.has(id)||x.sources?.some(s=>raids.has(s.drop?.zoneId)))category='Raid'
 if(id===272403&&x.sources?.some(s=>s.soldBy?.npcId===227853))category='World' // Valiant's Waistguard is also sold for Undermine Reals
 if(x.sources?.some(s=>s.pvp))category=quality===4?'Epic PvP':'PvP'
 if(/^Premier (Grand Marshal|High Warlord)/.test(name))category='R14'
 if(!previous[id]&&!wanted.has(id)&&x.sources?.some(s=>s.drop&&db.zones.some(z=>z.id===s.drop.zoneId&&z.instanceType===2&&!raids.has(z.id))))continue
 if(!previous[id]&&!wanted.has(id)&&!x.sources?.length&&!vault[id])continue
 if(!['World','Raid','PvP','Epic PvP','R14'].includes(category))continue
 let side=previous[id]?.side||vault[id]?.side||'Both'
 const item={name,icon,type,quality,classAllowlist,armorType,weaponType,handType,rangedWeaponType,unique,limitCategory,category,side,level:o.ilvl,s:o.stats||{},set:x.setName,wp,random:x.randomSuffixOptions?.length?true:undefined}
 if(e.guideSuffix[id])item.name+=' '+affixes.find(x=>x.id===e.guideSuffix[id]).name;items[id]=item;vault[id]=item
 }
 for(let n of wanted)if(n)assert(items[n]&&e.it[n],'Unresolved guide item '+n)
 for(let n of Object.keys(previous))assert(items[n],'Item removed '+n)
 const rules=require('./enchant-rules.cjs')
 e.enchantRules=rules.catalog(db.enchants);e.en={};e.labels={}
 for(let x of [...db.enchants].sort((a,b)=>a.phase-b.phase)){
 const id=x.effectId;if(e.en[id])continue
 e.en[id]=enc({enchants:[x]});e.labels[id]=x.name
 }
 rules.audit(db,e,dec)
 e.db=enc({randomSuffixes:affixes,itemEffectRandPropPoints:db.itemEffectRandPropPoints,spellEffects:db.spellEffects})
 for(let env of Object.values(e.env)){
 if(!env.db)continue
 let con=dec(env.db).consumables.map(c=>db.consumables.find(x=>x.id===c.id)||c)
 env.db=enc({consumables:con})
 }
 e.wasm=gz.toString('base64');e.sha=sha(require('zlib').gunzipSync(gz));e.cache={}
 function replace(start,end,value){let a=html.indexOf(start)+start.length,b=html.indexOf(end,a);assert(a>=start.length&&b>a);html=html.slice(0,a)+JSON.stringify(value).replaceAll('<','\\u003c')+html.slice(b)}
 replace('const engine=','\n',e);replace('const weaponData=',',vault=',weaponData);replace(',vault=',',records=',vault)
 fs.writeFileSync('planner.html',html)
 write('pool.json',items);write('phase.json',[...new Set(db.enchants.filter(x=>x.phase===1).map(x=>x.effectId))])
 fs.writeFileSync('upstream.json',JSON.stringify(snapshot,null,2)+'\n')
 console.log('Verified',Array.from(wanted).filter(Boolean).length,'guide IDs in',Object.keys(items).length,'candidates',e.sha)
}
main().catch(e=>{console.error(e);process.exitCode=1})
