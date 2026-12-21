const fs=require('fs'),z=require('zlib'),assert=require('assert/strict')
let checks={},all=[],sha,report={}
for(let j=0;j<9;j++){
 const str=process.env['PART'+j]||fs.readFileSync('group'+j+'.txt','utf8')
 const p=JSON.parse(z.gunzipSync(Buffer.from(str,'base64')))
 Object.assign(checks,p.checks);Object.assign(report,p.report);sha??=p.sha
 assert.equal(sha,p.sha)
 for(const x of p.rows){
 assert.equal(Math.floor(x.j/3),j)
 assert(x.g.length===17&&x.en.length===17&&x.res.length===4&&x.res.every(Number.isFinite)&&x.res[1]>0)
 assert(x.en.every(n=>!n||require('./phase.json').includes(n)))
 all.push(x)
 }
}
for(let j=0;j<27;j++)if(j!==2)assert(all.some(x=>x.j===j&&x.tag==='Pre'))
console.log(all.length,'finalist records',sha)
fs.writeFileSync('ranked.json',JSON.stringify({sha,rows:all}))
if(process.argv[2]==='guides'){
 assert.equal(Object.keys(report).length,26)
 fs.writeFileSync('winner-checks.json',JSON.stringify(checks))
 for(let a of Object.values(report))for(let tier of ['Pre','Raid'])assert(a.some(x=>x.label===tier&&x.matched>=5&&x.boss>0&&x.baseline>0))
 fs.writeFileSync('guide-report.json',JSON.stringify(report,null,1)+'\n')
}
