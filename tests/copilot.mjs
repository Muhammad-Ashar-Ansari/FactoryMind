import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},appType:'custom'})
try {
 const {classify,analyze}=await vite.ssrLoadModule('/src/advisor.ts')
 const {fresh,advance}=await vite.ssrLoadModule('/src/simulation.ts')
 const {emptyLog,downtime}=await vite.ssrLoadModule('/src/effectiveness.ts')
 for (const [q,k] of Object.entries({
 "Why is OEE low?":"OEE losses","Which stops hurt availability?":"Downtime","Can I trust this quality sample?":"Quality","How much energy was used?":"Energy","What is the bottleneck?":"Bottleneck","Is the conveyor overheating?":"Machine health","Summarize my shift":"Shift summary","Reset production":null,"weather tomorrow":null
 }))assert.equal(classify(q),k,q)
 const log=emptyLog()
 assert.doesNotMatch(JSON.stringify(analyze(fresh(),log,'Ready')),/NaN|Infinity/)
 const s={...advance(fresh(),55900),rejected:2}
 const stopped=downtime(log,"Operator pause",24800,55900)
 const r=analyze(s,stopped,'Paused')
 assert.match(r.detail.Quality,/90.9%.*2 rejects in 22.*4.55/)
 assert.equal(r.losses[0][0],"Downtime")
 assert.match(r.detail.Downtime,/Operator pause 24.80/)
 assert.match(r.detail['OEE losses'],/41.7%/)
 const fault=advance({...fresh(),events:[{station:1,start:0,kind:"Heat"}]},16000)
 assert.match(analyze(fault,log,"Running").detail["Machine health"],/Filling station.*55.*cooling/)
 assert.match(analyze({...fault,events:[]},log,"Running").detail["Machine health"],/Filling station.*Baseline/)
 console.log('Copilot checks passed')
}finally{await vite.close()}
