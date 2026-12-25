import assert from 'node:assert/strict'
import {initial, move, reserve, station, homeStep} from './lab-world.mjs'

const s=initial()
move(s,'rest')
assert.equal(s.energy,100)
for(let i=1;i<=1000;i++){
  move(s,i%2?'lookLeft':'center')
  assert.equal(s.energy,(1000-i)/10)
  assert.equal(reserve(s),i>=991)
}
assert.equal(s.steps,1000)
const r=initial()
for(let i=0;i<40;i++)move(r,'forward')
assert.equal(r.energy,96)
assert.ok(r.trail.length<44)
for(const key of ['back','left','forward','right','lookRight'])move(r,key)
const length=r.trail.length
for(let i=0;i<length;i++)move(r,homeStep(r))
assert.equal(r.trail.length,0)
for(const key of Object.keys(station))assert.equal(r[key],station[key])
