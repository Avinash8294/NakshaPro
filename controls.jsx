import React,{useLayoutEffect,useRef} from 'react'
import {S,update,prefs,panel,back,reset,run,locate,coordinates,tap,resume,current,undo,note,pretty,commit} from './state'

const clamp=x=>Math.min(1,Math.max(0,x))
function position(node,key){
 const stage=node.parentElement
 let [x,y]=S[key]||S.menuPos
 const w=Math.max(0,stage.clientWidth-node.offsetWidth-16)
 const h=Math.max(0,stage.clientHeight-node.offsetHeight-16)
 node.style.left=8+w*clamp(x)+'px'
 node.style.top=8+h*clamp(y)+'px'
 return [w,h]
}
export function Floating({title,children}){
 const ref=useRef(null),drag=useRef(null),skip=useRef(false)
 const key=S.menu?'panelPos':'menuPos'
 useLayoutEffect(()=>{
  const el=ref.current
  const place=()=>position(el,key)
  const ro=new ResizeObserver(place)
  ro.observe(el);ro.observe(el.parentElement);place()
  return ()=>ro.disconnect()
 },[key])
 function down(e){
  if(!e.isPrimary||e.button!==0)return
  skip.current=false
  e.currentTarget.setPointerCapture(e.pointerId)
  const [w,h]=position(ref.current,key)
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,w,h,start:S[key]||S.menuPos,original:S[key]}
 }
 function move(e){
  let d=drag.current
  if(!d||d.id!==e.pointerId)return
  const dx=e.clientX-d.x,dy=e.clientY-d.y
  if(!skip.current&&Math.hypot(dx,dy)<5)return
  skip.current=true
  S[key]=[clamp(d.start[0]+dx/(d.w||1)),clamp(d.start[1]+dy/(d.h||1))]
  position(ref.current,key)
 }
 function end(e,cancel=false){
  const d=drag.current
  if(!d||d.id!==e.pointerId)return
  drag.current=null
  if(cancel){S[key]=d.original;position(ref.current,key);return}
  if(skip.current){if(!S.menu)S.panelPos=null;prefs()}
 }
 const events={onPointerDown:down,onPointerMove:move,onPointerUp:end,onPointerCancel:e=>end(e,true),onLostPointerCapture:e=>end(e,true),onContextMenu:e=>e.preventDefault()}
 if(!S.menu)return <button className="fab" ref={ref} aria-label="Menu" {...events} onClick={e=>{
  if(skip.current&&e.detail){skip.current=false;return}
  S.menu=true;update()
 }}>☰</button>
 return <div className="fly" ref={ref} role="region" aria-label="Map controls">
 <div className="row flyhead"><b {...events} className="moveTitle" title="Drag menu"><span>⠿</span>{title}</b>
 <button onClick={()=>{S.menu=false;back()}}>Back</button><button aria-label="Close menu" onClick={()=>{S.menu=false;update()}}>×</button></div>
 {children}</div>
}
const shortcuts=['Layers','Units','Fit','Scale','New plot','Markers','Zoom in','Zoom out','GPS','Lat/Lon','Satellite']
export function QuickSettings(){
 return <><p>Choose shortcuts for the bottom bar. Tap again to remove. Swipe the bar to see more.</p>
 <div className="quickOptions">{shortcuts.map(name=>{
 const checked=S.quick.includes(name)
 return <button key={name} aria-pressed={checked} className={checked?'active':''} onClick={()=>{
 S.quick=checked?S.quick.filter(n=>n!==name):[...S.quick,name];prefs()
 }}>{checked?'✓ ':''}{name}</button>
 })}</div>
 <div className="row"><button onClick={()=>{S.menuPos=[.97,.96];S.panelPos=null;S.quick=['Layers','Units','Fit'];prefs()}}>Reset shortcuts & menu</button>
 <button className="primary" onClick={()=>panel('')}>Done</button></div></>
}
export function BottomBar({layers,satellite,add}){
 const v=S.v,view=S.mode==='view',draw=S.mode==='draw',available=view||draw&&!S.edit
 function doNow(fn){S.menu=false;fn();update()}
 const geo=v?.geo()
 function geoAction(fn){return ()=>geo?fn():note('Align the PDF to satellite first')}
 const actions={
  Layers:layers,Units:()=>panel('Units'),Fit:()=>v.fit(),Scale:()=>panel('Scale'),
  'New plot':add,Markers:()=>panel('Drag markers'),'Zoom in':()=>v.zoom(1),'Zoom out':()=>v.zoom(-1),
  GPS:geoAction(()=>run(locate)),'Lat/Lon':geoAction(coordinates),Satellite:geoAction(satellite)
 }
 function addPoint(){
  if(view){if(current()?.open)resume();else add()}
  tap(v.center())
 }
 const canUndo=view?S.history.length:S.past.length,canRedo=view?S.future.length:S.next.length
 return <>
 {(draw||view)&&<div className="basic">
 <button aria-label="Undo" disabled={!canUndo} onClick={()=>doNow(()=>undo())}>↶ Undo</button>
 {S.edit&&S.closed?<button className="primary" onClick={()=>doNow(commit)}>Save edits</button>:<button className="primary" aria-label="Add Point" onClick={()=>doNow(addPoint)}>＋ Add Point</button>}
 <button aria-label="Redo" disabled={!canRedo} onClick={()=>doNow(()=>undo(true))}>Redo ↷</button></div>}
 <div className="shortcuts">
 <div className="strip">
 {!S.data.checked&&available&&<button className="checkScale" onClick={()=>panel('Scale')}>Check 1 : {pretty(S.data.ratio)}</button>}
 {S.quick.map(n=>
 <button key={n} disabled={!available&&['Layers','Scale','New plot','Satellite'].includes(n)} onClick={()=>doNow(actions[n])}>{n==='Satellite'&&S.sat?'PDF view':n}</button>)}
 {!S.quick.length&&<span>Choose your shortcuts</span>}
 </div>
 <button aria-label="Quick settings" title="Quick settings" onClick={()=>panel('Quick settings')}><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M2 7H6M10 7H22M2 17H14M18 17H22"/><circle cx="8" cy="7" r="2.5"/><circle cx="16" cy="17" r="2.5"/></svg></button>
 </div></>
}
