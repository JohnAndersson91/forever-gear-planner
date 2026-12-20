const pool=require('./pool.json')
const slots=[1,2,3,15,5,9,10,6,7,8,11,12,13,14,16,17,18]
function decode(code){
 const bits=Array.from(Buffer.from(code,'base64url'),b=>b.toString(2).padStart(8,'0')).join('')
 let g=Array(17).fill(0)
 for(let i=54;i<bits.length-11;i+=6){
 let k=slots.indexOf(parseInt(bits.slice(i,i+6),2))
 if(k<0)continue
 let t=i+6,len=1,base=0
 while(bits[t++]==='1'&&len<5)base+=32**len++
 if(t+len*5>bits.length)continue
 let id=base+parseInt(bits.slice(t,t+len*5),2)
 let type=k<10?k+1:k<12?11:k<14?12:k===16?14:13
 if(pool[id]?.type===type)g[k]=id
 }
 return g
}
module.exports=decode
module.exports.extract=function(j,sets,rows){
 let out=sets.map(([name,code],i)=>[name||'Set '+(i+1),decode(code)])
 if(j===9&&!out.some(([l,g])=>!g.some(n=>pool[n]?.category==='Raid'))){
  let g=Array(17).fill(0)
  for(let [rank,id] of rows){let x=pool[id];if(!x||x.category!=='World'||! /^(BiS|Great|Good)/i.test(rank))continue
   let i=x.type<=10?x.type-1:x.type===11?(g[10]?11:10):x.type===12?(g[12]?13:12):x.type===14?16:[5,7].includes(x.weaponType)?15:14
   if(!g[i]&&!g.includes(id))g[i]=id
  }
  out.push(['Pre-raid slot alternatives',g])
 }
 if(!out.length||out.some(([name,g])=>g.filter(Boolean).length<9))throw Error('Insufficient decoded items for '+j)
 return out
}
