import assert from 'node:assert/strict'
import {area,cut,nearest,divide} from './geo.js'
import {copies,linkedVertices,slider,constrain,insertShared,acceptable,partition,recover} from './linked.js'
const p=[[0,0],[100,0],[100,100],[0,100]]
let plots=[{p,name:'Field'}],s=nearest(p,[40,0])
partition(plots,0,cut(p,s,[40,100],[[35,50]]),['red','blue'],'one')
let old=JSON.parse(JSON.stringify(plots))
old.forEach(l=>{delete l.group;delete l.archive})
recover(old)
assert.ok(old[1].group&&old[1].group===old[2].group)
let main=plots[1].p,others=copies(plots,1)
let refs=linkedVertices(main,0,others)
assert.equal(refs.length,1)
assert.deepEqual(constrain(slider(main,0,refs),[60,7]),[60,0])
assert.ok(acceptable(main,others))
assert.equal(acceptable(p,others),false)
let q=[37.5,25]
insertShared(others,[40,0],[35,50],q)
assert.ok(others[2].includes(q))
let second=nearest(main,[37.5,25])
partition(plots,1,cut(main,second,[100,25]),['red','blue'],'other')
assert.ok(plots[2].p.some(v=>v[0]===37.5&&v[1]===25))
assert.ok(plots[3].group===plots[2].group&&plots[4].group===plots[3].group)
assert.ok(plots[1].archive&&!plots[1].group)
assert.equal(plots.filter(l=>!l.hide).reduce((a,l)=>a+area(l.p),0),10000)
let many=[{p,name:'Test'}]
partition(many,0,divide(p,s,[1,2,3]),['red','blue'],'three')
assert.equal(linkedVertices(many[1].p,0,copies(many,1)).length,2)
console.log('Linked geometry PASS')
