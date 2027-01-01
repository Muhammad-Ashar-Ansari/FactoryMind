import assert from 'node:assert/strict'
import {fresh,advance} from '../src/simulation.ts'
import {catalog,add,reading,trip,reliability,strength} from '../src/reliability.ts'
for(const [code] of catalog.entries()){
 for(const severity of [25,50,75,100])for(const ramp of [false,true]){
  const f={start:1000,run:1000,severity,code,ramp,random:false}
  const s=advance(fresh(),1000)
  s.failures=add([],f)
  assert.equal(add(s.failures,f).length,1)
  assert.ok(!reading(f,4000).includes('NaN'))
  assert.equal(strength(f,5000),severity/(ramp?200:100))
  const next=advance(s,12000,ramp?2000:0)
  const run=next.t*1000+next.partial
  assert.equal(run,severity===100?(ramp?9000:1000):13000)
  assert.equal(!!trip(next.failures,run),severity===100)
  const closed=next.failures.map(x=>({...x,closed:run+(ramp?2000:0)+3000,closedRun:run}))
  const r=reliability(closed,run,run+5000)
  assert.equal(r.mttr,severity===100?3000:null)
  assert.equal(r.mtbf,severity===100?run:null)
  assert.equal(trip(closed,run),undefined)
 }
}
const f={start:0,run:0,severity:100,code:0,ramp:true,random:false}
assert.equal(reliability([{...f,closed:12000,closedRun:1000}],15000,26000).outages.length,0)
assert.equal(add([f],{...f,code:1}).length,2)
console.log("64 combinations and repair timing passed")
