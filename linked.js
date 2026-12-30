import pc from 'polygon-clipping'
import {valid,dist,nearest,area} from './geo.js'

const same=(a,b)=>dist(a,b)<1e-6
export function siblings(plots,index){
 const group=plots[index]?.group
 return group?plots.flatMap((l,i)=>i!==index&&l.group===group?[i]:[]):[]
}
// Work on an isolated copy during Edit. No sibling changes are persisted until Save.
export function copies(plots,index){
 return Object.fromEntries(siblings(plots,index).map(i=>[i,plots[i].p.slice()]))
}
export function linkedVertices(p,i,neighbors){
 const refs=[]
 for(const ring of Object.values(neighbors)){
  let k=ring.findIndex(q=>same(q,p[i]))
  if(k>=0)refs.push([ring,k])
 }
 return refs
}
export function slider(p,i,refs){
 if(!refs.length)return null
 const edges=[]
 for(const [ring,k] of [[p,i],...refs]){
  for(let j of [(k+1)%ring.length,(k+ring.length-1)%ring.length]){
   const found=edges.find(e=>same(e.point,ring[j]))
   if(found)found.count++
   else edges.push({point:ring[j],count:1})
  }
 }
 const outer=edges.filter(e=>e.count===1).map(e=>e.point)
 return outer.length===2&&nearest(outer,p[i]).d<1e-6?outer:null
}
export function constrain(track,q){return track?nearest(track,q).point:q}
export function insertShared(neighbors,a,b,q){
 for(let ring of Object.values(neighbors)){
  let j=ring.findIndex((v,k)=>{
   let w=ring[(k+1)%ring.length]
   return same(v,a)&&same(w,b)||same(v,b)&&same(w,a)
  })
  if(j>=0)ring.splice(j+1,0,q)
 }
}
export function acceptable(p,neighbors){
 if(!valid(p))return false
 try{
 const rings=[p,...Object.values(neighbors)]
 for(let i=1;i<rings.length;i++){
  if(!valid(rings[i]))return false
  for(let j=0;j<i;j++){
   const common=pc.intersection([rings[i]],[rings[j]])
   if(common.some(poly=>area(poly[0])>1e-6))return false
  }
 }
 return true
 }catch{return false}
}
export function partition(plots,index,parts,colors,id){
 const source=plots[index],group=source.group||id
 // Splitting an existing part may add new junctions to a neighbour's boundary.
 for(const i of siblings(plots,index)){
  const ring=plots[i].p
  for(const q of parts.flat()){
   let hit=nearest(ring,q)
   if(hit.d<1e-6&&!ring.some(v=>same(v,q)))ring.splice(hit.i+1,0,q)
  }
 }
 source.hide=true;source.archive=true;delete source.group
 plots.push(...parts.map((p,i)=>({p,group,color:colors[i%colors.length],name:source.name+' • '+(i+1)})))
}
// Recover older unmodified splits only when the rings reproduce their hidden parent.
export function recover(plots){
 for(const original of plots){
  if(!original.hide||original.archive||original.group)continue
  const kids=plots.filter(l=>!l.group&&l.name.startsWith(original.name+' • ')&&/^\d+$/.test(l.name.slice(original.name.length+3)))
  if(kids.length<2||Math.abs(kids.reduce((s,l)=>s+area(l.p),0)-area(original.p))>1e-5)continue
  try{
   const union=pc.union(...kids.map(l=>[l.p]))
   if(union.length!==1||pc.xor(union,[original.p]).some(poly=>area(poly[0])>1e-5))continue
   const group=crypto.randomUUID()
   original.archive=true;kids.forEach(l=>l.group=group)
  }catch{}
 }
}
