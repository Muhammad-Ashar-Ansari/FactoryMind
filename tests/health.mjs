import assert from 'node:assert/strict'
import { sample, fresh, request, advance } from '../src/simulation.ts'
import model from '../src/health.json' with {type:'json'}

for (const station of [0,1,2]) {
 for (const kind of ['Heat','Vibration']) {
  const event={station,kind,start:2,end:24}
  const initial=request({...fresh(), events:[event]},fresh().active)
  assert.equal(advance(initial,25000).events.length,1)
  const key=kind==='Heat'?'temp':'vibration'
  const scale=kind==='Heat'?16:2.4
  const level=t=>(sample(t,station,[event])[key]-sample(t,station)[key])/scale
  const [b,w,d]=model.weights
  const warning=t=>b+w*level(t)+d*(level(t)-level(t-4))>=0
  assert.equal(level(2),0)
  assert.equal(warning(10),false)
  assert.equal(warning(19),true)
  assert.ok(Math.abs(level(22)-1)<1e-8)
  assert.equal(level(25),0)
  assert.equal(warning(25),false)
  const other=(station+1)%3
  assert.deepEqual(sample(22,other,[event]),sample(22,other))
 }
}
assert.deepEqual(fresh().events,[])
console.log('All six station and fault combinations passed')
