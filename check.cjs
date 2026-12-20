const fs=require('fs'),old=require('./upstream.json')
;(async()=>{
let same=true
async function fetchFile(url){let r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return Buffer.from(await r.arrayBuffer())}
const rev=JSON.parse(await fetchFile('https://api.github.com/repos/wowsims/forever/commits/master')).sha
if(!/^[a-f0-9]{40}$/.test(rev))throw Error('Revision')
for(let [f,k] of [['lib.wasm.gz','current.gz'],['assets/database/db.json','current.json'],['sim_worker.js','worker.txt'],['hunter/dps/','entry']]){
 let data=await fetchFile('https://www.wowsims.com/forever/'+f)
 if(k==='entry'?!data.toString().includes(old.entry):require('crypto').createHash('sha256').update(data).digest('hex')!==old[k])same=false
}
const needed=!same||rev!==old.commit||process.env.GITHUB_EVENT_NAME!=='schedule'
console.log('Rebuild',needed,rev)
fs.appendFileSync(process.env.GITHUB_OUTPUT,'refresh='+(needed?'yes':'no')+'\nrev='+rev+'\n')
})()
