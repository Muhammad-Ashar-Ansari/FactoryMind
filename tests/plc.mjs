import assert from "node:assert/strict"
import {fresh,period} from "../src/simulation.ts"
import {scan,tick,initialPLC,toggleInput,acknowledge} from "../src/plc.ts"
const p=initialPLC(), s=fresh()
for(let mask=0;mask<64;mask++){
 const controls={...p,inputs:[1,2,4].map(i=>!!(mask&i))}
 const stop=!(mask&8),ended=!(mask&32)
 const state=mask&16?s:{...s,failures:[{run:0,severity:100,ramp:false}]}
 const io=scan(state,controls,true,stop,ended)
 assert.equal(io.running,mask===63)
 if(!io.running){
  assert.ok(io.outputs.every(x=>!x))
  assert.equal(tick(state,controls,70,0,true,stop,ended),state)
 }
}
for(let i=0;i<3;i++){
 const lost=toggleInput(p,i)
 assert.equal(acknowledge(lost).latched,true)
 const restored=toggleInput(lost,i)
 assert.equal(scan(s,restored,true,false,false).permit,false)
 assert.equal(scan(s,acknowledge(restored),false,false,false).running,false)
}
for(const speed of [50,100,125,150])for(const fill of [400,800,2000])for(const cap of [500,1000,2500]){
 const start=fresh({speed,fill,cap})
 const single={...p,single:true,target:1}
 const duration=period(start.active)
 for(let ms=0;ms<duration;ms+=13){
 const [belt,valve,press]=scan({...start,ms},p,true,false,false).outputs
 assert.equal(belt,ms>=Math.max(450+fill,cap))
 assert.equal(valve,ms>=200&&ms<200+fill)
 assert.equal(press,ms<cap)
 assert.ok(!(belt&&(valve||press)))
 }
 const final=tick(start,single,duration+175,0,true,false,false)
 assert.equal(final.cycles,1)
 assert.equal(final.ms,0)
 assert.equal(tick(final,single,80,0,true,false,false),final)
 const auto=tick(start,p,duration+175,0,true,false,false)
 assert.ok(Math.abs(auto.ms-175)<1e-6)
 const resumed=tick(auto,{...single,target:2},duration,0,true,false,false)
 assert.equal(resumed.cycles,2)
 assert.equal(resumed.ms,0)
}
console.log('64 input states, 3 latched interlocks and 36 cycle configurations passed')
