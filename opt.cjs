const fs=require('fs'),{chromium}=require('playwright-core'),z=require('zlib'),crypto=require('crypto')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const compare=true,report={}
const quick=process.argv[2]==='quick',group=+process.argv[3]
async function main(){
 let h=fs.readFileSync('planner.html','utf8'),s=h.split('const engine=')[1].split('\n')[0],e=JSON.parse(s)
 const old=require('./upstream.json')
 if(!quick&&!compare){
 let response=await fetch('https://www.wowsims.com/forever/lib.wasm.gz')
 if(!response.ok)throw Error('Missing engine')
 const gzip=Buffer.from(await response.arrayBuffer())
 e.wasm=gzip.toString('base64');e.sha=sha(z.gunzipSync(gzip))
 }
 e.cache={}
 h=h.replace(s,()=>JSON.stringify(e))
 const refs=quick?[]:await require('./references.cjs')(group,process.env.REVISION||old.commit);let code=fs.readFileSync('optimize.txt','utf8').replace('SEED_ROWS',()=>JSON.stringify(require('./seeds.json').concat(refs))).replace('ITEM_ROWS',()=>JSON.stringify(require('./pool.json'))).replace('PHASE_IDS',JSON.stringify(require('./phase.json'))).replace('QUICK',String(quick))
 if(compare){
 const data=require('./guides.json').map(x=>x.sets)
 code=code.replace('const seeds=',()=> 'const historic='+JSON.stringify(require('./prior-builds.json'))+';const guideSets='+JSON.stringify(data)+';const seeds=').replace(' let start=',()=>fs.readFileSync('guide-test.txt','utf8')+'\n let start=')
 }
 h=h.slice(0,h.lastIndexOf('render()'))+code+h.slice(h.lastIndexOf('render()')+8)
 h=h.replace('[8,100,16,...byteVar(747)]','[8,...byteVar(window.trials),16,...byteVar(747)]').replace('if(!role)rotationFor(cfg,ids);else cfg.apl=engine.pr[idx][3]',"if(!role)rotationFor(cfg,ids);else cfg.apl=engine.pr[idx][3];if(override?.aplr)cfg.apl=engine.rot[override.aplr]||engine.pr[+override.aplr][3]").replace('Math.min(2,pending15.size)','Math.min(4,pending15.size)')
  if(!h.includes('if(override?.aplr)'))h=h.replace('const {code,apl}=cfg','if(override?.aplr)cfg.apl=engine.rot[override.aplr]||engine.pr[+override.aplr][3]; const {code,apl}=cfg')
 if(!h.includes('if(override?.aplr)')||!h.includes('byteVar(window.trials)'))throw Error('Simulation inputs changed')
 fs.writeFileSync('test.html',h)
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 try{
 let p=await b.newPage();await p.context().setOffline(true);p.on('pageerror',e=>console.error(e.message))
 await p.goto(require('url').pathToFileURL(require('path').resolve('test.html')).href)
 let rows=[],checks={}
 for(let j=0;j<27;j++)if(j!==2&&(!Number.isInteger(group)||Math.floor(j/3)===group)){
 const timer=setInterval(async()=>console.log(await p.evaluate(()=>statusOpt()).catch(()=>'-')),30000)
 try{
 let r=await p.evaluate(j=>solve(j),j);if(compare){checks[j]=r.checks;report[j]=r.report;r=r.rows;fs.writeFileSync("guide-report.json",JSON.stringify(report,null,1))}
 console.log(j,r.length,r[0].tests,Math.max(...r.map(x=>x.res[1])))
 rows.push(...r)
 }finally{clearInterval(timer)}
 }
 if(compare&&!Number.isInteger(group)){if(Object.keys(report).length!==26||Object.values(report).some(a=>!['Pre','Raid'].every(t=>a.some(x=>x.label===t))))throw Error('Missing tier comparison');fs.writeFileSync('ranked.json',JSON.stringify({sha:e.sha,rows}));return}
 const output=z.gzipSync(JSON.stringify({sha:e.sha,rows,report,checks})).toString('base64')
 if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'class'+group+'='+output+'\n')
 else fs.writeFileSync('group'+group+'.txt',output)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})


