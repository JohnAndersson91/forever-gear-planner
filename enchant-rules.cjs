const assert=require('node:assert/strict')
function catalog(rows){
 const groups={}
 for(const x of rows){
 assert(Number.isInteger(x.effectId)&&x.effectId>0&&x.type&&x.phase,'Incomplete enchant')
 const rules=groups[x.effectId]??=[]
 rules.push({name:x.name,types:[x.type,...x.extraTypes||[]],sub:x.enchantType||0,phase:x.phase,classes:x.classAllowlist||[]})
 }
 return groups
}
function matchEnchantRule(rows,slot,meta,cls,phase=1){
 if(!meta||slot>=10&&slot<14)return
 const [w,h,type,,,ranged]=meta
 if(type!==(slot===16?14:slot>=14?13:slot+1))return
 return rows.find(x=>{
 if(x.phase>phase||!x.types.includes(type)||x.classes.length&&!x.classes.includes(cls))return false
 if(slot===16)return [1,3,4].includes(cls)&&[1,2,3].includes(ranged)&&/scope/i.test(x.name)
 if(type!==13)return true
 if(w===7)return slot===15&&x.sub===2
 if(w===5)return slot===15&&x.sub===5
 return !x.sub||x.sub===1&&h===4
 })
}
function audit(db,engine,decode){
 const expected=catalog(db.enchants)
 assert.deepEqual(engine.enchantRules,expected)
 for(const [id,rules] of Object.entries(expected)){
 const x=decode(engine.en[id]).enchants[0]
 assert.equal(x.effectId,Number(id))
 const same=db.enchants.filter(y=>y.effectId===+id)
 const payload=y=>JSON.stringify([y.unitStats,y.weaponDamage,y.enchantEffects,y.procKind,y.procRate])
 assert.equal(new Set(same.map(payload)).size,1,'Conflicting stats for '+id)
 for(let r of rules)for(let type of r.types){
 let slot=type===13?[2,5].includes(r.sub)?15:14:type===14?16:type-1
 const meta=[r.sub===2?7:r.sub===5?5:1,r.sub===1?4:2,type,[],0,1]
 assert(matchEnchantRule(rules,slot,meta,r.classes[0]||3,r.phase),'Lost slot '+id+' '+type)
 }
 }
 console.log('Verified',db.enchants.length,'enchant definitions and',Object.keys(expected).length,'effects')
}
module.exports={catalog,matchEnchantRule,audit}
