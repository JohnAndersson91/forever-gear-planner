const assert=require('node:assert/strict')
const signature=r=>[r.g.join(),r.en.join(),r.t,r.rot].join('|')
function verify(previous,checks,rows){
 const tiers=['Pre','Raid','Epic PvP','R14']
 for(const x of previous){
 const test=checks[x.j]?.find(a=>a[0]===signature(x)&&a[1]===x.tag)
 assert(test&&tiers.includes(x.tag),'Missing unchanged build '+x.j)
 for(let k=0;k<2;k++){
 const score=test[2+k]
 const top=Math.max(...rows.filter(y=>y.j===x.j&&tiers.includes(y.tag)&&tiers.indexOf(y.tag)<=Math.max(tiers.indexOf(x.tag),x.tag==='Epic PvP'?3:0)).map(y=>y.res[k]))
 assert(Number.isFinite(score)&&score>0&&top>=score,'Regression for '+[x.j,x.tag,k,score,top])
 }
 }
}
module.exports=verify
if(require.main===module){
 const h=require('fs').readFileSync('planner.html','utf8')
 const old=JSON.parse(h.split(',records=')[1].split(',presets=')[0])
 verify(old.concat(require('./prior-builds.json')),require('./winner-checks.json'),require('./ranked.json').rows)
 console.log('Verified prior winners on both targets')
}
