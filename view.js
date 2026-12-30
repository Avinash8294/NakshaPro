import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {transform,sub,add,mul,dist} from './geo'
export const colors=['#007663','#de531c','#753bda','#1160df','#bf2273','#935a00']
const proj=([x,y])=>{let p=L.CRS.EPSG3857.latLngToPoint(L.latLng(y,x),18);return [p.x,p.y]}
const ll=([x,y])=>L.CRS.EPSG3857.pointToLatLng(L.point(x,y),18)
const xy=({lat,lng})=>[lng,lat]
export function viewer(el,canvas,S,click,refresh){
 let m=L.map(el,{zoomControl:false,attributionControl:false,zoomAnimation:false,fadeAnimation:false,zoomSnap:.1,maxZoom:26,minZoom:3,doubleClickZoom:false,inertia:false}).setView([25.54,87.57],14)
 let tiles=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:26,keepBuffer:1})
 let labelsUsed=[]
 tiles.on('tileerror',()=>{let e=document.querySelector('.credit');if(e)e.textContent='Imagery unavailable • Check internet or zoom out'})
 tiles.on('tileload',()=>{let e=document.querySelector('.credit');if(e)e.textContent='Imagery © Esri, Maxar, Earthstar Geographics'})
 let frame,ref,scale,origin,geo,overlay,gps,lastAnchor
 let mapping,flat
 function display(q){return flat&&geo?xy(ll(mapping.to(ref.from(proj(q))))):q}
 function target(q){return flat&&geo?xy(ll(ref.to(mapping.from(proj(q))))):q}
 function center(){return display(xy(m.getCenter()))}
 function world(p){return xy(ll(mapping.to(p)))}
 function local(q){return (geo?mapping:ref).from(proj(q))}
 function screen(p){return add(mul(ref.to(p),scale),origin)}
 function geoScreen(q){return add(mul(proj(target(q)),scale),origin)}
 function frameData(){
 scale=2**(m.getZoom()-18)
 let a=m.containerPointToLatLng([0,0]);origin=mul(proj(xy(a)),-scale)
 }
 function fit(){
 if(flat){
  const {w,h}=S.doc,W=el.clientWidth,H=el.clientHeight
  if(!W||!H)return
  const z=Math.floor((18+Math.log2(Math.min((W-16)/w,(H-16)/h)))*10)/10
  const k=2**(z-18)
  m.setView(ll(ref.to([w-(W/2-8)/k,(H/2-8)/k])),z,{animate:false})
 }else if(S.mode==='sat'||!S.doc){
 if(overlay){let [x,y,X,Y]=overlay.box;m.fitBounds([[y,x],[Y,X]],{padding:[25,25],maxZoom:18})}
 else m.setView([25.54,87.57],13)
 }else{let {w,h}=S.doc;m.fitBounds([[0,0],[w,0],[0,h],[w,h]].map(p=>ll(ref.to(p))),{padding:[12,12]})}
 }
 function configure(reset=true){
 const pinned=S.data.pins.length===2
 geo=!S.doc||S.mode==='sat'||pinned
 flat=!!S.doc&&S.mode!=='sat'&&(!S.sat||!pinned||S.mode==='pin')
 const upright=transform([[[0,0],[33554432,33554432]],[[1,0],[33554433,33554432]]])
 mapping=pinned?transform(S.data.pins.map(([a,b])=>[a,proj(b)])):upright
 ref=flat?upright:mapping
 if(!flat&&S.sat)tiles.addTo(m);else tiles.remove()
 if(reset)fit()
 draw()
 }
 function raster(c,img,a,b,d){
 c.save();if(dist(a,b)<img.width*.5)c.imageSmoothingQuality='medium';c.transform((b[0]-a[0])/img.width,(b[1]-a[1])/img.width,(d[0]-a[0])/img.height,(d[1]-a[1])/img.height,...a);c.drawImage(img,0,0);c.restore()
 }
 function line(c,p,color,width,fill){
 if(!p.length)return
 c.beginPath();p.forEach(q=>c.lineTo(...q));if(fill){c.closePath();c.fillStyle=fill;c.fill()}c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function label(c,t,p,color='#123e35'){
 c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';let w=c.measureText(t).width+12;if(labelsUsed.some(([x,y,u])=>Math.abs(p[0]-x)<(w+u)/2+3&&Math.abs(p[1]-y)<22))return
 labelsUsed.push([...p,w]);c.fillStyle=color;c.fillRect(p[0]-w/2,p[1]-10,w,20);c.fillStyle='white';c.fillText(t,...p)
 }
 function dot(c,p,color){c.beginPath();c.arc(...p,5,0,7);c.fillStyle=color;c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}
 function paint(){
 frameData();labelsUsed=[]
 let W=el.clientWidth,H=el.clientHeight,r=Math.min(2,devicePixelRatio),c=canvas.getContext('2d')
 if(canvas.width!==Math.round(W*r)||canvas.height!==Math.round(H*r)){canvas.width=Math.round(W*r);canvas.height=Math.round(H*r)}
 c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,W,H)
 if(S.doc&&S.mode!=='sat'){
 let {w,h,canvas:img}=S.doc
 c.save();c.globalAlpha=S.mode==='pin'?1:S.data.opacity
 raster(c,img,screen([0,0]),screen([w,0]),screen([0,h]))
 c.restore()
 }
 if(overlay&&S.showKM&&geo){
 c.globalAlpha=.72
 for(let {img,p} of overlay.images)raster(c,img,geoScreen(p[3]),geoScreen(p[2]),geoScreen(p[0]))
 c.globalAlpha=1
 let bounds=flat?L.latLngBounds([[0,0],[W,0],[0,H],[W,H]].map(q=>display(xy(m.containerPointToLatLng(q))).reverse())):m.getBounds(),labels=[]
 for(let l of overlay.lines){
 if(l.x>bounds.getEast()||l.X<bounds.getWest()||l.y>bounds.getNorth()||l.Y<bounds.getSouth())continue
 if(l.p.length===1){labels.push(l);continue}
 line(c,l.p.map(geoScreen),l.polygon?'#ffbd43':'#69eee4',l.polygon?1.6:1)
 }
 for(let l of labels){let q=geoScreen(l.p[0]);dot(c,q,'#ffb600');if(m.getZoom()>11)label(c,l.name,add(q,[0,-17]))}
 }
 if(S.mode!=='sat'&&S.doc){
 function plot(p,color,name,focus,closed=true){
 let pts=p.map(screen)
 line(c,pts,color,focus?3:2,closed&&p.length>2?color+'35':null)
 if(focus)pts.forEach((q,i)=>{
 dot(c,q,color);let j=(i+1)%pts.length,b=pts[j]
 if(!S.parts&&dist(q,b)>96&&(j||closed&&pts.length>2))label(c,S.distance(dist(p[i],p[j])),mul(add(q,b),.5),color)
 })
 if(name&&!closed&&!focus)pts.forEach(q=>dot(c,q,color))
 if(name&&p.length>2)label(c,S.parts?name:name+' · '+(closed?S.area(p):'Open'),mul(pts.reduce(add),1/p.length),color)
 }
 S.data.plots.forEach((l,i)=>{if(!l.hide&&!(i===S.sel&&(S.mode==='draw'||S.parts)))plot(S.neighbors[i]||l.p,l.color,l.name,i===S.sel,!l.open)})
 S.parts?.forEach((p,i)=>plot(p,colors[i%6],String(i+1),true))
 plot(S.draft,'#ca4412','',true,S.mode==='draw'&&S.closed)
 if(S.start)plot([S.start.point,...S.bends],'#e34413','',true,false)
 ;(S.mode==='pin'?S.pairs:S.data.pins).forEach(([p],i)=>label(c,'P'+(i+1),screen(p),'#0059b6'))
 }else if(S.mode==='sat')S.pairs.forEach(([,q],i)=>label(c,'P'+(i+1),geoScreen(q)))
 if(gps&&geo)dot(c,geoScreen(gps),'#006bff')
 if(S.mark)dot(c,geoScreen(S.mark),'#ee4313')
  
 let corners=S.mode==='draw'||S.mode==='cal'?S.draft:S.data.plots[S.sel]?.p
 document.querySelectorAll('.grip').forEach((node,i)=>{
 if(!corners?.[i])return
 let [x,y]=screen(corners[i])
 node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
 })
 let lever=document.querySelector('.lever')
 if(!lever)lastAnchor=null
 if(lever&&corners?.[S.active]){
  const [x,y]=screen(corners[S.active])
  const end=[x,y+68]
  // Keep the grip below the corner. Make room once, after a move or a tap.
  if(!S.drag&&lastAnchor!==corners[S.active]&&x>=0&&x<W&&y>=0&&y<H){
   lastAnchor=corners[S.active]
   const dx=x<27?x-27:x>W-27?x-W+27:0,dy=Math.max(0,end[1]+29-H)
   if(dx||dy)m.panBy([Math.round(dx),Math.ceil(dy)],{animate:false})
  }
  lever.style.visibility=x<0||x>W||y<0||y>H?'hidden':'visible'
  lever.style.transform='translate3d('+end[0]+'px,'+end[1]+'px,0) translate(-50%,-50%)'
  line(c,[[x,y],end],'white',5);line(c,[[x,y],end],S.markerColor,2.5)
 }
 if(S.drag?.active&&corners){
 const [x,y]=screen(corners[S.drag.index]),X=Math.max(54,Math.min(W-54,x)),Y=y>135?y-82:Math.min(H-52,y+148)
 c.save();c.beginPath();c.arc(X,Y,47,0,Math.PI*2);c.clip()
 c.drawImage(canvas,(x-25)*r,(y-25)*r,50*r,50*r,X-48,Y-48,96,96)
 c.restore();c.beginPath();c.arc(X,Y,47,0,Math.PI*2);c.strokeStyle='#083f37';c.lineWidth=3;c.stroke()
 line(c,[[X-16,Y],[X+16,Y]],'white',2);line(c,[[X,Y-16],[X,Y+16]],'white',2)
 dot(c,[X,Y],S.markerColor)
 }
 let coord=document.getElementById('coord');if(coord)coord.textContent=geo?(S.mark||center()).slice().reverse().map(v=>v.toFixed(7)).join(', '):'PDF  ·  1 : '+Number(S.data.ratio.toFixed(2))
 }
 function draw(){
 if(frame)return
 frame=requestAnimationFrame(()=>{frame=null;paint()})
 }
 m.on('move',()=>{S.mark=null;draw()});m.on('click',e=>{if(S.menu){S.menu=false;refresh();return}click(display(xy(e.latlng)))})
 let obs=new ResizeObserver(()=>{m.invalidateSize();draw()});obs.observe(el)
 return {draw,configure,fit,world,local,center,screen,paper:q=>ref.from(mul(sub(q,origin),1/scale)),geo:()=>geo,zoom:n=>m.setZoom(m.getZoom()+n),go:(q,z=18)=>m.setView(target(q).slice().reverse(),z),gps:q=>{gps=q;m.setView(target(q).slice().reverse(),18)},overlay:o=>{
 overlay=o
 if(o)for(let l of o.lines){l.x=l.y=Infinity;l.X=l.Y=-Infinity;for(let [x,y] of l.p){l.x=Math.min(x,l.x);l.X=Math.max(x,l.X);l.y=Math.min(y,l.y);l.Y=Math.max(y,l.Y)}}
 draw()},destroy:()=>{obs.disconnect();cancelAnimationFrame(frame);m.remove()}}
}
