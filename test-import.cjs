const test=require('node:test'),assert=require('node:assert/strict'),decode=require('./decode.cjs')
const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function number(n){
 let a=0
 while(n>=32**(a+1)){n-=32**(++a)}
 let b=[(64-(64>>a))+Math.floor(n/64**a)]
 while(a)b.push(Math.floor(n/64**--a)%64)
 return b
}
function sample(extra=false){
 let ids=[22013,15411,271956,0,22060,22011,22077,22232,15062,22061,272408,19325,13965,22321,250619,0,13023]
 let slots=[1,2,3,15,5,9,10,6,7,8,11,12,13,14,16,17,18]
 ids[3]=13340
 let values=Array(10).fill(0).concat(extra?17:16)
 for(let s=1;s<=18;s++){
 let n=ids[slots.indexOf(s)]
 if(n)values.push(0,s,...number(n))
 }
 if(extra)values.push(0,24,...number(278610))
 return values.map(n=>chars[n]).join('')
}
test('legacy IDs and final equipment slot with and without ammo',()=>{
 for(let x of [false,true])assert.deepEqual(decode(sample(x)),[226887,15411,271956,13340,226886,226885,226911,22232,15062,226881,272408,19325,13965,22321,250619,0,13023])
})
test('truncated equipment link cannot silently lose the last slot',()=>{
 assert(!decode(sample().slice(0,-2)))
})
test('tracked item IDs and suffixes are recognized',()=>{
 const pool=require('./pool.json'),guides=require('./guides.json')
 assert.equal(guides.length,27)
 for(const x of guides){
 for(const [name,ids] of x.sets){
 assert.equal(ids.length,17)
 for(let id of ids)if(id)assert(pool[id],name+' '+id)
 }
 for(let id in x.suffix)assert(pool[id].random)
 }
})
