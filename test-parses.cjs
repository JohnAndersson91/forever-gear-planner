const test=require('node:test'),assert=require('node:assert/strict')
const {summarize,selectZones,specs}=require('./parses.cjs')
test('all specs use matched rankings and discard identifiers',()=>{
 assert.equal(specs.length,27)
 for(const s of specs){
 const rankings=Array.from({length:60},(_,i)=>({name:'private',class:s.cls,spec:s.spec,amount:i+1}))
 rankings.push({class:s.cls,spec:'unknown',amount:9999},{class:'unknown',spec:s.spec,amount:9999})
 assert.deepEqual(summarize({rankings},s),{n:50,value:35.5})
 assert.deepEqual(summarize({rankings:rankings.slice(0,4)},s),{n:4,value:null})
 }
 assert.equal(specs.filter(s=>s.metric==='hps').length,5)
})
test('reject invalid results and other game versions',()=>{
 assert.throws(()=>summarize({},specs[0]))
 const raid={id:3002,name:'Hyjal Summit'}
 assert.deepEqual(selectZones([raid,{...raid,id:10}]),[raid])
 assert.throws(()=>selectZones([]))
})
