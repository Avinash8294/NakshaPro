import React from 'react'
import {S,update,save,record,note,current,remember,closeOutline,syncOpen} from './state'
import {dist} from './geo'
import {siblings,linkedVertices,slider,constrain,acceptable} from './linked'

function points(){
 return S.mode==='draw'||S.mode==='cal'?S.draft:S.mode==='view'?current()?.p:null
}
function down(e,index){
 if(!e.isPrimary||e.button!==0||S.drag)return
 let p=points()
 if(!p)return
 let node=e.currentTarget
 node.setPointerCapture(e.pointerId)
 let neighbors=S.mode==='view'?Object.fromEntries(siblings(S.data.plots,S.sel).map(i=>[i,S.data.plots[i].p])):S.neighbors
 let refs=linkedVertices(p,index,neighbors)
 S.menu=false;S.active=index
 S.drag={node,neighbors,refs,track:slider(p,index,refs),id:e.pointerId,index,before:p.slice(),x:e.clientX,y:e.clientY,origin:S.v.screen(p[index]),active:false}
 update()
}
function move(e){
 let d=S.drag
 if(!d||e.pointerId!==d.id)return
 let dx=e.clientX-d.x,dy=e.clientY-d.y
 if(!d.active&&Math.hypot(dx,dy)<4)return
 d.active=true
 let [x,y]=S.v.paper([d.origin[0]+dx,d.origin[1]+dy])
 const q=constrain(d.track,[Math.max(0,Math.min(S.doc.w,x)),Math.max(0,Math.min(S.doc.h,y))])
 points()[d.index]=q
 for(const [ring,j] of d.refs)ring[j]=q
 S.mark=null;update()
}
export function finish(e,cancel=false){
 let d=S.drag
 if(!d||e&&d.id!==e.pointerId)return
 S.drag=null
 if(d.node.hasPointerCapture(d.id))d.node.releasePointerCapture(d.id)
 let p=points()
 const after=p[d.index]
 function apply(q){p[d.index]=q;for(const [ring,j] of d.refs)ring[j]=q}
 if(cancel){apply(d.before[d.index]);update();return}
 if(!d.active){
 if(d.node.classList.contains('lever')){update();return}
 if(S.mode==='draw'){
 if(d.index===0&&!S.closed&&p.length>=3){closeOutline();return}
 if(S.moving===d.index){S.moving=null;update()}
 else{S.moving=d.index;update()}
 }
 return
 }
 const ok=S.mode!=='view'||current()?.open||acceptable(p,d.neighbors)
 apply(d.before[d.index])
 if(S.mode==='view'){
 if(!ok)return note('Invalid outline • Corner restored')
 record();apply(after);save()
 }else{remember();apply(after);S.moving=null;syncOpen()}
}
export function Handles(){
 let p=points()||[],d=S.drag
 let lengths=[]
 if(d?.active&&p.length>1){
 let i=d.index
 let wrap=S.mode==='view'?!current()?.open:S.closed
 for(let j of new Set([i-1,i+1].filter(j=>wrap||j>=0&&j<p.length).map(j=>(j+p.length)%p.length)))lengths.push(S.distance(dist(p[i],p[j])))
 }
 return <div className="grips" style={{'--size':S.markerSize+'px','--ink':S.markerColor}}>
 {p.map((_,i)=><div key={i} aria-label={'Corner '+(i+1)} className={'grip '+(i===0&&S.mode==='draw'&&!S.closed?'first ':'')+(S.moving===i||d?.active&&d.index===i?'chosen':'')} onPointerDown={e=>down(e,i)} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)} onContextMenu={e=>e.preventDefault()}/>)}
 {p[S.active]&&<div className="lever" aria-label="Move active point" onPointerDown={e=>down(e,S.active)} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)} onContextMenu={e=>e.preventDefault()}>
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16"/></svg></div>}
 {d?.active&&<div className="readout">{d.refs.length?'Linked · ':''}Point {d.index+1} · {lengths.join(' / ')}{d.refs.length===1&&<div className="shares">{S.area(p)}  +  {S.area(d.refs[0][0])}</div>}</div>}
 </div>
}
