const test=require('node:test'),assert=require('node:assert/strict')
const {matchEnchantRule:match}=require('./enchant-rules.cjs'),guard=require('./winner-guard.cjs')
const h=require('fs').readFileSync('planner.html','utf8')
const e=JSON.parse(h.split('const engine=')[1].split('\n')[0])
test('shared slots, weapon restrictions and phase boundaries',()=>{
 assert(h.includes(String(match)))
 const yes=(id,i,w=0,hand=0)=>match(e.enchantRules[id],i,[w,hand,i>=14?13:i+1],3)
 for(let i of [5,6,9])assert(yes(1887,i))
 assert(!yes(1887,4));assert(!yes(2564,6));assert(yes(2564,14,1,2))
 assert(!yes(2646,14,1,2));assert(yes(2646,14,1,4))
 assert(yes(851,15,7));assert(!yes(851,14,1,2));assert(yes(851,14,1,4))
})
test('guard rejects dropped enchants and lower winners',()=>{
 const x={j:3,g:[123],en:[1887],tag:'Pre',t:'abc',rot:'',res:[5,6]}
 const checks={3:[['123|1887|abc|','Pre',5,6]]}
 guard([x],checks,[x])
 assert.throws(()=>guard([x],{3:[['123|0|abc|','Pre',5,6]]},[x]))
 assert.throws(()=>guard([x],checks,[{...x,res:[5,4]}]))
})
