import {copies,linkedVertices,slider,constrain,insertShared,acceptable,partition,recover} from './linked'
import {get,set,del,keys} from 'idb-keyval'
import {Geolocation} from '@capacitor/geolocation'
import {samples,loadPage,readMap,bytes,kmz,backup,restore} from './files'
import {dist,area,pathLength,valid,nearest,cut,divide,transform} from './geo'
import {colors} from './view'
export const S={menuPos:[.97,.96],panelPos:null,quick:['Layers','Units','Fit'],markerColor:'#007663',markerSize:16,stack:[],list:samples.map(id=>({id,title:id})),data:{plots:[],pins:[],ratio:3960,opacity:1},sat:true,showKM:true,mode:'view',draft:[],sel:-1,query:'',pairs:[],bends:[],history:[],future:[],unit:'Decimal',length:'ft',units:{'Decimal':40.468564224,'m²':1,'ft²':.09290304,'Acre':4046.8564224,'ha':10000,'yd²':.83612736},lengths:{ft:.3048,m:1,yd:.9144,link:.201168,chain:20.1168}}
export const pdfId=id=>/\.pdf$/i.test(id)
export const factor=()=>S.data.ratio*.0254/72
export const value=p=>area(p)*factor()**2/S.units[S.unit]
export const pretty=n=>Number(n.toFixed(n<.1?6:3)).toString()
S.area=p=>pretty(value(p))+' '+S.unit
S.distance=d=>pretty(d*factor()/S.lengths[S.length])+' '+S.length
export const perimeter=(p,closed=p.length>2)=>S.distance(pathLength(p,closed))
let timeout
export function update(){S.render();S.v?.draw()}
export function note(msg){S.msg=msg;clearTimeout(timeout);timeout=setTimeout(()=>{S.msg='';update()},4000);update()}
export async function run(fn){if(S.busy)return;S.busy=true;update();try{await fn()}catch(e){console.error(e);note(e.message||String(e))}finally{S.busy=false;update()}}
export async function init(){S.list=await get('library')||S.list;Object.assign(S,await get('prefs')||{});update()}
export function prefs(){let {units,unit,length,lengths,markerColor,markerSize,menuPos,panelPos,quick}=S;set('prefs',{units,unit,length,lengths,markerColor,markerSize,menuPos,panelPos,quick}).catch(e=>note(e.message));update()}
export async function upload(files){
 for(let file of files){
 let ext=file.name.split('.').pop().toLowerCase()
 if(!['pdf','kmz','kml','naksha'].includes(ext))continue
 let id=crypto.randomUUID()+'.'+(ext==='naksha'?'pdf':ext),title=file.name
 if(ext==='naksha')title=await restore(file,id)
 else await set('file'+id,file)
 S.list.unshift({id,title});await set('library',S.list)
 }
 S.query='';note('Saved on this device')
}
export async function remove(item){
 if(!confirm('Delete '+item.title+' and its saved work?'))return
 S.list=S.list.filter(i=>i!==item);await set('library',S.list)
 for(let key of await keys())if(key==='file'+item.id||String(key).startsWith('page:'+item.id+':')||String(key).startsWith('png144:'+item.id+':'))await del(key)
 update()
}
export async function rename(item){
 let n=prompt('Village / district / sheet',item.title);if(n?.trim()){item.title=n.trim();await set('library',S.list);update()}
}
export function save(){if(S.doc)set(S.key,S.data).catch(e=>note('Save failed • '+e.message));update()}
export function reset(mode='view'){
 Object.assign(S,{mode,menu:false,layerChange:false,active:null,neighbors:{},stack:[],past:[],next:[],closed:false,draft:[],edit:false,parts:null,start:null,bends:[],panel:'',moving:null,mark:null,method:'Manual',amount:'',pairs:[]})
 update()
}
export function close(){
 S.v?.destroy();S.v=null;S.doc?.dispose();S.doc=null;S.item=null;S.mapData=null;S.sel=-1;reset()
}
export async function attach(id){
 let o=await readMap(id);S.mapData=o;S.v.overlay(o);S.showKM=true
 if(S.doc){S.data.overlay=id;save()}
 update()
}
export async function open(item,num=1){
 let doc=null,key='page:'+item.id+':'+num,data=await get(key)||{plots:[],pins:[],opacity:1,ratio:3960,checked:false}
 if(pdfId(item.id))doc=await loadPage(item.id,num)
 recover(data.plots);if(S.item)close()
 Object.assign(S,{item,doc,data,key,num,history:[],future:[],sel:-1,sat:!doc,showKM:true,search:''})
 reset(doc?'draw':'view');await new Promise(r=>setTimeout(r,100))
 if(!S.v)return
 if(!doc||data.overlay)await attach(doc?data.overlay:item.id)
 S.v.configure()

}
export function panel(name){
 S.menu=false
 if(name&&S.panel&&name!==S.panel)S.stack.push(S.panel)
 if(!name)S.stack=[]
 S.panel=name;update()
}
function snapshot(){
 return {draft:S.draft.slice(),closed:S.closed,active:S.active,neighbors:Object.fromEntries(Object.entries(S.neighbors).map(([i,p])=>[i,p.slice()]))}
}
export function deleteCorner(){
 if(linkedVertices(S.draft,S.moving,S.neighbors).length)return note('Shared point • Move it with the handle instead')
 remember();S.draft.splice(S.moving,1)
 if(S.draft.length<3)S.closed=false
 S.active=null;S.moving=null;syncOpen()
}
export function remember(){
 S.past.push(snapshot())
 if(S.past.length>100)S.past.shift()
 S.next=[]
}
export function cancelTool(){
 const align=['pin','sat'].includes(S.mode)
 const changed=S.edit&&JSON.stringify(S.draft)!==JSON.stringify(current().p)
 if((changed||S.mode==='split'&&S.start||align&&(S.pairs.length||S.mode==='sat'))&&!confirm('Discard unsaved changes?'))return
 reset();if(align)S.v.configure()
}
export function back(){
 if(S.busy)return true
 if(S.drag){S.cancelDrag();return true}
 if(S.menu){S.menu=false;update();return true}
 if(S.panel){S.panel=S.stack.pop()||'';update();return true}
 if(!S.item){
 if(S.query){S.query='';update();return true}
 return false
 }
 if(S.mode==='draw'&&!S.edit&&!S.draft.length&&!S.next.length){close();return true}
 if(S.mode==='sat'){S.mode='pin';S.v.configure();update()}
 else if(S.mode==='pin'&&S.pairs.length){S.pending=S.pairs.pop()[0];S.mode='sat';S.v.configure();update()}
 else if(S.mode==='split'&&S.parts){S.parts=null;update()}
 else if(S.moving!==null){S.moving=null;update()}
 else if(S.mode!=='view')cancelTool()
 else close()
 return true
}
export function record(){S.history.push(JSON.stringify(S.data.plots));if(S.history.length>50)S.history.shift();S.future=[]}
export function undo(redo=false){
 if(S.mode==='split'){if(S.parts)S.parts=null;else if(S.bends.length)S.bends.pop();else S.start=null}
 else if(S.mode!=='view'){
 let [a,b]=redo?[S.next,S.past]:[S.past,S.next]
 if(!a.length)return
 b.push(snapshot());Object.assign(S,a.pop());S.moving=null;syncOpen()
 }
 else{let [a,b]=redo?[S.future,S.history]:[S.history,S.future];if(!a.length)return;b.push(JSON.stringify(S.data.plots));S.data.plots=JSON.parse(a.pop());S.active=null;S.sel=-1;save()}
 update()
}
export function select(i){
 S.active=null;S.sel=i;panel('')
 if(current()?.open)resume()
 update()
}
export function resume(){
 const l=current()
 reset('draw');S.draft=l.p.slice();S.active=l.p.length-1;update()
}
export function syncOpen(){
 if(S.mode!=='draw'||S.edit){update();return}
 if(!S.layerChange){record();S.layerChange=true}
 if(!S.draft.length){
  if(current()?.open){S.data.plots.splice(S.sel,1);S.sel=-1}
 }else{
  if(!current()?.open){
   let n=S.data.nextPlot||1
   while(S.data.plots.some(l=>l.name==='Plot '+n))n++
   S.data.nextPlot=n+1
   S.sel=S.data.plots.length
   S.data.plots.push({name:'Plot '+n,color:colors[S.sel%colors.length],open:true,p:[]})
  }
  current().p=S.draft.slice()
 }
 S.future=[];save()
}
export function renamePlot(){
 const l=current()
 if(!l)return
 const name=prompt('Layer name',l.name)?.trim()
 if(name&&name!==l.name){record();l.name=name;save()}
}
export const current=()=>S.data.plots[S.sel]
export function edit(){
 let p=current().p;reset('draw');S.edit=true;S.neighbors=copies(S.data.plots,S.sel);S.closed=true;S.draft=p.slice();update()
}
export function closeOutline(){
 if(S.mode!=='draw'||S.closed)return
 if(S.draft.length<3)return note('Add at least three points first')
 if(!valid(S.draft))return note('Check for crossing sides or overlapping corners')
 if(!S.edit){
  record();current().p=S.draft.slice();current().open=false
  reset();save();return
 }
 remember();S.closed=true;S.moving=null;update()
}
export function commit(){
 if(!S.closed||S.drag)return
 if(!acceptable(S.draft,S.neighbors))return note('Check crossing sides or overlapping parts')
 let name=current()?.name
 if(!name?.trim())return
 record();let i=S.edit?S.sel:S.data.plots.length
 for(let [j,ring] of Object.entries(S.neighbors))S.data.plots[j].p=ring
 S.data.plots[i]={...(S.edit?current():{}),name:name.trim(),p:S.draft,color:S.edit?current().color:colors[i%6]};S.sel=i;reset();save()
}
export function splitSave(){
 if(!S.parts||current()?.open)return
 record();partition(S.data.plots,S.sel,S.parts,colors,crypto.randomUUID());S.sel=S.data.plots.length-S.parts.length;reset();S.active=0;save();note('Parts linked • Drag a shared corner to adjust both')
}
export function auto(){
 let w=S.amount.split(/[, :]+/).filter(Boolean).map(Number),total=value(current().p)
 if(S.method==='Equal'){let n=Number(S.amount||2);if(!Number.isInteger(n)||n<2||n>30)return note('Choose 2–30 shares');w=Array(n).fill(1)}
 if(S.method==='Area'){
 let rem=total-w.reduce((x,y)=>x+y,0)
 if(rem<-.00051)return note('Requested area exceeds plot')
 if(rem>.00051)w.push(rem)
 }
 if(w.length<2||w.length>30||w.some(x=>!(x>0)))return note('Enter positive shares')
 S.parts=divide(current().p,S.start,w)
 if(!S.parts||current()?.open)return note('Cannot cut from here. Try another edge or Manual.')
 update()
}
export function pin(){
 if(!S.doc)return
 S.sat=true;reset('pin');S.v.configure();note('Choose a distinct corner on the PDF')
}
export function tap(q){
 let v=S.v,d=S.data,p=v.local(q),inside=S.doc&&p[0]>=0&&p[1]>=0&&p[0]<=S.doc.w&&p[1]<=S.doc.h
 let px=(a,b)=>dist(v.screen(a),v.screen(b))
 if(S.mode==='sat'){
 if(S.pairs.length&&dist(q,S.pairs[0][1])<.000001)return note('Choose a different location')
 S.pairs.push([S.pending,q])
 if(S.pairs.length===2){
 d.pins=S.pairs.slice();d.opacity=.62;reset();save();v.configure();note('Reference saved • Verify a third point')
 }else{S.mode='pin';v.configure();update()}
 return
 }
 if(S.mode==='view'){
 S.active=null;if(v.geo())S.mark=q
 if(S.doc){
 let i=d.plots.findLastIndex(l=>!l.hide&&l.open&&l.p.some((a,k)=>px(a,p)<15||k>0&&px(nearest([l.p[k-1],a],p).point,p)<10))
 if(i<0)i=d.plots.findLastIndex(l=>!l.hide&&!l.open&&inPlot(p,l.p))
 S.sel=i
 }
 update();return
 }
 if(!inside)return note('Choose a point inside the sheet')
 if(S.mode==='pin'){
 if(S.pairs.length&&dist(S.pairs[0][0],p)<1)return note('Choose a distant second point')
 S.pending=p;S.mode='sat';v.configure()
 if(S.pairs.length)v.go(S.pairs[0][1],16)
 else if(S.lastGPS)v.go(S.lastGPS)
 update();return
 }
 if(S.mode==='split'){
 let l=current(),a=nearest(l.p,p)
 if(!S.start){if(px(a.point,p)>28)return note('Tap on the plot outline');S.start=a}
 else if(S.method==='Manual'){
 if(px(a.point,p)<22){
 S.parts=cut(l.p,S.start,a.point,S.bends)
 if(!S.parts||current()?.open)return note('Invalid cut • Try another edge or add an inside point')
 }else if(inPlot(p,l.p)){S.bends.push(p);S.parts=null}
 else return note('Stay inside the plot')
 }else{if(px(a.point,p)>28)return note('Tap on the plot outline');S.start=a;S.parts=null}
 update();return
 }
 if(S.mode==='draw'){
 if(S.moving!==null){
 let i=S.moving,refs=linkedVertices(S.draft,i,S.neighbors)
 remember();p=constrain(slider(S.draft,i,refs),p)
 for(let [ring,j] of refs)ring[j]=p
 S.draft[i]=p;S.active=i;S.moving=null;syncOpen();return
 }
 let i=S.draft.findIndex(a=>px(a,p)<12)
 if(i>=0){S.active=i;S.moving=i;update();return}
 if(S.closed&&S.draft.length>=3){let a=nearest(S.draft,p);if(px(p,a.point)<14){remember();insertShared(S.neighbors,S.draft[a.i],S.draft[(a.i+1)%S.draft.length],a.point);S.active=a.i+1;S.draft.splice(a.i+1,0,a.point);update();return}
 return note('Tap a side to insert a corner or drag an existing point')}
 for(let l of d.plots)if(!l.hide&&!l.open&&l!==current()){let a=nearest(l.p,p);if(px(p,a.point)<7){p=a.point;break}}
 }
 remember();S.draft.push(p);S.active=S.draft.length-1;if(S.mode==='draw')syncOpen()
 if(S.mode==='cal'&&S.draft.length===2){
 let length=Number(prompt('Known distance in '+S.length)),ratio=length*S.lengths[S.length]*72/.0254/dist(...S.draft)
 if(ratio>0&&isFinite(ratio)){d.ratio=ratio;d.checked=true;save()}reset()
 }
 update()
}
function inPlot([x,y],p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[c,d]=p[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside}return inside}
export async function locate(){
 let {coords:c}=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:15000})
 S.lastGPS=[c.longitude,c.latitude]
 if(S.v?.geo())S.v.gps(S.lastGPS)
 note(c.latitude.toFixed(7)+', '+c.longitude.toFixed(7)+' ±'+Math.round(c.accuracy)+' m')
}
export function coordinates(){
 let raw=prompt('Latitude, longitude',S.v.center().slice().reverse().join(', '));if(!raw)return
 let [y,x]=raw.trim().split(/[,\s]+/).map(Number)
 if(!(Math.abs(x)<=180&&Math.abs(y)<85))return note('Invalid coordinates')
 if(S.mode==='sat'&&confirm('Use these exact coordinates for this pin?'))return tap([x,y]);S.v.go([x,y]);S.mark=[x,y];update()
}
export function exportMap(){return kmz(S.doc,S.data.plots.filter(l=>!l.hide),S.v.world,S.item.title)}
export function archive(){return backup(S.item.id,S.item.title)}
