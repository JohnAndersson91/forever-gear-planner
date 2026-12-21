const pool=require('./pool.json'),aliases={22011:226885,22013:226887,22060:226886,22061:226881,22077:226911}
const slots=[1,2,3,15,5,9,10,6,7,8,11,12,13,14,16,17,18]
function decode(c,suffix={}){
let b=[...c].map(x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(x))
for(let i=10;i<b.length;i++){
 if(![14,15,16,17,18,19].includes(b[i]))continue
 let pending={},extra=0,t=i+1,a=Array(17).fill(0),last=-1
 function read(){let v=b[t++],n=0,z=0;while(v&(32>>n)&&n<5){z+=32**(n+1);n++}v&=31>>n;while(n--)v=v*64+b[t++];return v+z}
 for(let k=0;k<b[i];k++){
 if(b[t]===33)t++; let f=b[t++],s=b[t++];if((f&31)>1||s<=last||(!slots.includes(s)&&![0,4,19,24].includes(s)))break
 if(!slots.includes(s))extra++;last=s;let id=read();if(slots.includes(s))a[slots.indexOf(s)]=id;if(f&32){let k=read()>>1;if(suffix[id]&&suffix[id]!==k)throw Error('Different suffixes on same item');pending[id]=k}if(f&1)read()
 }
 if(t>=b.length-1&&t<=b.length&&a.filter(Boolean).length===b[i]-extra){Object.assign(suffix,pending);return a.map(n=>aliases[n]||n)}
}
}
module.exports=decode
module.exports.extract=function(j,sets,rows,suffix={}){
 let out=sets.map(([name,code],i)=>[name||'Set '+(i+1),decode(code,suffix)])
 if(j===9&&!out.some(([l,g])=>!g.some(n=>pool[n]?.category==='Raid'))){
  let g=Array(17).fill(0)
  for(let [rank,id] of rows){let x=pool[id];if(!x||x.category!=='World'||! /^(BiS|Great|Good)/i.test(rank))continue
   let i=x.type<=10?x.type-1:x.type===11?(g[10]?11:10):x.type===12?(g[12]?13:12):x.type===14?16:[5,7].includes(x.weaponType)?15:14
   if(i===15&&pool[g[14]]?.handType===4)continue
   if(!g[i]&&!g.includes(id))g[i]=id
  }
  out.push(['Pre-raid slot alternatives',g])
 }
 if(!out.length||out.some(([name,g])=>g.filter(Boolean).length<9))throw Error('Insufficient decoded items for '+j)
 return out
}
