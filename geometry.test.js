import assert from 'node:assert/strict'
import {area,divide,cut,valid,nearest,transform,dist} from './geo.js'
const square=[[0,0],[100,0],[100,100],[0,100]]
const start=nearest(square,[30,0])
for (let p of [square,square.slice().reverse(),[[0,0],[3,0],[5,4],[2,8],[-1,4]]]){
 for(let i=0;i<p.length;i++)for(let t of [0,.25,.75]){
 let a=p[i],b=p[(i+1)%p.length],q=a.map((x,j)=>x+(b[j]-x)*t)
 for(let weights of [[1,1],[1,1,1],[1,2,3],[7,3,1,4]]){
 let parts=divide(p,nearest(p,q),weights)
 assert.ok(parts)
 parts.forEach((part,j)=>{assert.ok(valid(part));assert.ok(Math.abs(area(part)-area(p)*weights[j]/weights.reduce((a,b)=>a+b))<1e-6)})
 }
 }
}
assert.deepEqual(cut(square,start,[30,100]).map(area),[7000,3000])
assert.deepEqual(cut(square,start,[30,100],[[50,50]]).map(area),[6000,4000])
assert.equal(cut(square,start,[70,0]),null)
assert.equal(valid([[0,0],[5,5],[0,5],[5,0]]),false)
const concave=[[0,0],[10,0],[10,10],[6,10],[6,3],[4,3],[4,10],[0,10]]
assert.equal(cut(concave,nearest(concave,[0,6]),[10,6]),null)
const tr=transform([[[0,0],[100,200]],[[1,0],[100,203]]])
assert.ok(dist(tr.to([3,2]),[94,209])<1e-8)
assert.ok(dist(tr.from([94,209]),[3,2])<1e-8)
console.log('Geometry tests passed')
