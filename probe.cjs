(async()=>{for(const path of ['hunter/beast-mastery','mage/fire','warlock/affliction','rogue/combat','paladin/retribution']){
let s=await (await fetch('https://www.wowhead.com/forever/guide/classes/'+path+'/bis-gear')).text()
console.log('::notice::'+path+' '+JSON.stringify([s.match(/.{0,48}\[item[= ]\d+.{0,72}/)?.[0],s.match(/.{0,50}\[tr.{0,95}/i)?.[0],s.match(/.{0,35}\[(?:gear-set|gearset|gears|gear-planner|equipment|itemset|compare|outfit|gear=).{0,55}/i)?.[0],s.match(/.{0,50}13023.{0,55}/)?.[0]]))
}})()
