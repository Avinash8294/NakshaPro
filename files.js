import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {Capacitor,registerPlugin} from '@capacitor/core'
import {get,set,keys,del} from 'idb-keyval'
import * as pdf from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
pdf.GlobalWorkerOptions.workerSrc=worker
export const samples=['Basantpur-1.pdf','Basantpur-2.pdf','Amour Block.KMZ']
export async function bytes(id){let file=await get('file'+id);return new Uint8Array(await (file||await fetch('/'+id)).arrayBuffer())}
export async function loadPage(id,n){
 const key='png144:'+id+':'+n
 const cached=await get(key)
 if(cached){
  try{
   let image=await createImageBitmap(cached.png)
   return {canvas:image,w:cached.w,h:cached.h,numPages:cached.numPages,dispose:()=>image.close()}
  }catch{await del(key)}
 }
 const doc=await pdf.getDocument({data:await bytes(id),isEvalSupported:false,useSystemFonts:true}).promise
 try{
  const page=await doc.getPage(n),{width:w,height:h}=page.getViewport({scale:1}),numPages=doc.numPages
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(2*w);canvas.height=Math.ceil(2*h)
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw Error('This page exceeds the available image memory')
  await page.render({canvasContext:ctx,viewport:page.getViewport({scale:2})}).promise
  // Encoding takes place once outside the gesture and repaint paths.
  canvas.toBlob(png=>{if(png)set(key,{png,w,h,numPages}).catch(()=>console.warn('PNG cache full'))},'image/png')
  return {canvas,w,h,numPages,dispose:()=>{canvas.width=canvas.height=0}}
 }finally{await doc.destroy()}
}
export async function readMap(id){
 let data=await bytes(id),archive=/kmz$/i.test(id)?unzipSync(data):{'doc.kml':data}
 let key=Object.keys(archive).find(n=>/\.kml$/i.test(n))
 if(!key)throw Error('Missing KML')
 let text=new TextDecoder('utf-8').decode(archive[key])
 if(/encoding="iso-8859-1"/i.test(text.slice(0,100)))text=new TextDecoder('iso-8859-1').decode(archive[key])
 let lines=[],images=[],box=[180,90,-180,-90]
 function coords(s){
 let pts=s.trim().split(/\s+/).map(t=>t.split(',').slice(0,2).map(Number)).filter(([x,y])=>Math.abs(x)<=180&&Math.abs(y)<85)
 for(let [x,y] of pts){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)}
 return pts
 }
 const tag=(s,t)=>s.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>','i'))?.[1]?.trim()||''
 for(let m of text.matchAll(/<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/gi)){
 for(let c of m[1].matchAll(/<coordinates\b[^>]*>([\s\S]*?)<\/coordinates>/gi)){
 let p=coords(c[1]);if(p.length)lines.push({p,name:tag(m[1],'name').replace(/<!\[CDATA\[|\]\]>/g,''),polygon:/<Polygon/i.test(m[1])})
 }}
 for(let m of text.matchAll(/<GroundOverlay\b[^>]*>([\s\S]*?)<\/GroundOverlay>/gi)){
 let s=m[1],path=tag(s,'href'),file=archive[path]||archive[Object.keys(archive).find(n=>n.endsWith('/'+path))]
 if(!file)continue
 let p=coords(tag(s,'coordinates'))
 if(p.length<4){
 let [w,e,n,b,r]=['west','east','north','south','rotation'].map(k=>Number(tag(s,k))),a=r*Math.PI/180,x=(w+e)/2,y=(n+b)/2
 p=coords([[w,b],[e,b],[e,n],[w,n]].map(([u,v])=>[x+(u-x)*Math.cos(a)-(v-y)*Math.sin(a),y+(v-y)*Math.cos(a)+(u-x)*Math.sin(a)].join(',')).join(' '))
 }
 if(p.length>=4)images.push({p,img:await createImageBitmap(new Blob([file]))})
 }
 if(!lines.length&&!images.length)throw Error('No supported map features')
 return {lines,images,box}
}
export async function save(name,data){
 if(Capacitor.isNativePlatform()){
 let url=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(new Blob([data]))})
 await registerPlugin('Export').save({name,data:url.split(',')[1]})
 }else{let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
}
export async function kmz(doc,plots,world,name){
 let {w,h}=doc,canvas=document.createElement('canvas')
 canvas.width=doc.canvas.width;canvas.height=doc.canvas.height
 canvas.getContext('2d').drawImage(doc.canvas,0,0)
 let img=new Uint8Array(await (await new Promise(r=>canvas.toBlob(r,'image/jpeg',.94))).arrayBuffer())
 let xy=p=>p.map(q=>world(q).join(',')).join(' ')
 let kml='<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><GroundOverlay><name>Sheet</name><color>abffffff</color><Icon><href>sheet.jpg</href></Icon><gx:LatLonQuad><coordinates>'+xy([[0,h],[w,h],[w,0],[0,0]])+'</coordinates></gx:LatLonQuad></GroundOverlay>'
 for(let l of plots){
  if(!l.p.length)continue
  const geom=l.p.length===1?'Point':'LineString'
  kml+='<Placemark><name>'+l.name.replace(/[<>&]/g,' ')+'</name>'+(l.open?'<'+geom+'><coordinates>'+xy(l.p)+'</coordinates></'+geom+'>':'<Polygon><outerBoundaryIs><LinearRing><coordinates>'+xy([...l.p,l.p[0]])+'</coordinates></LinearRing></outerBoundaryIs></Polygon>')+'</Placemark>'
 }
 await save(name+'.kmz',zipSync({'doc.kml':strToU8(kml+'</Document></kml>'),'sheet.jpg':img},{level:0}))
}
export async function backup(id,title){
 let files={'map':await bytes(id),'info.json':strToU8(JSON.stringify({title,items:[]}))}
 let items=[]
 for(let key of await keys())if(String(key).startsWith('page:'+id+':'))items.push([key.split(':').at(-1),await get(key)])
 files['info.json']=strToU8(JSON.stringify({title,items}))
 await save(title+'.naksha',zipSync(files,{level:1}))
}
export async function restore(file,id){
 let z=unzipSync(new Uint8Array(await file.arrayBuffer())),{items,title}=JSON.parse(strFromU8(z['info.json']))
 await set('file'+id,new Blob([z.map]))
 for(let [n,v] of items)await set('page:'+id+':'+n,v)
 return title
}
