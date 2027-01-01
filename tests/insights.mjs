import assert from 'node:assert/strict'
import {analyze,report} from '../src/insights.ts'
const sample={planned:20000,runtime:14000,partialCycle:1000,idealCycle:2000,accepted:4,rejected:1,productive:8000,energy:0.1}
const a=analyze([sample],0,50)
assert.deepEqual(a.losses,[6000,3000,2000])
assert.equal(a.points,15)
assert.equal(a.projected,11000)
assert.equal(a.priority,0)
assert.equal(analyze([],0,100).priority,-1)
for(let cycles=0;cycles<=100;cycles++){
 for(let j=0;j<3;j++){
 const r={...sample,accepted:cycles,rejected:0,runtime:cycles*2500+500,planned:cycles*2500+500+cycles*100,partialCycle:500,productive:2000*cycles}
 const m=analyze([r,sample],j,100)
 assert.equal(m.good+m.partial+m.losses.reduce((x,y)=>x+y),m.planned)
 assert.ok(m.projected<=m.planned)
 assert.equal(m.projected,m.good+m.losses[j])
 }}
const csv=report([sample,sample,sample],"2027-01-01",0,50).split("\r\n")
assert.equal(csv.length,5)
assert.ok(csv.every(s=>s.split(",").length===15))
assert.equal(csv[4].split(",").at(-1),"55.000")
console.log("Loss balance, recovery bounds and report checks passed")
