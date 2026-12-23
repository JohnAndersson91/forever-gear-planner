const assert=require('node:assert/strict')
module.exports=function ammoCatalog(go,proto){
 const list={ammo:[],quiver:[]}
 const ids=new Set()
 for(const [,key,block] of go.matchAll(/var (arrows|bullets|quivers) = map[^{]+\{([\s\S]*?)\n\}/g)){
 const type=key==='quivers'?'quiver':'ammo'
 for(const [,symbol,name,n,value] of block.matchAll(/"(\w+)":\s*\{Name: "([^"]+)", ItemID: (\d+), (?:DPS|Haste): ([\d.]+)\}/g)){
 const id=+n,native=new RegExp('\\b'+symbol+'\\s*=\\s*'+id+';').test(proto)
 assert(!ids.has(id)&&+value>0&&!/[<>]/.test(name))
 assert(native||key==='bullets','Unknown option '+name)
 ids.add(id)
 list[type].push({id,name,value:+value,native,group:key})
 }
 assert.equal((block.match(/ItemID:/g)||[]).length,list[type].filter(x=>x.group===key).length)
 }
 assert(list.ammo.length>=24&&list.quiver.length>=6&&ids.has(18042)&&ids.has(18714))
 for(const a of Object.values(list))a.sort((x,y)=>y.value-x.value||Number(y.native)-Number(x.native))
 return list
}
