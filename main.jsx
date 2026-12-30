import React,{useLayoutEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {viewer,colors} from './view'
import {S,open,close,rename,remove,run,upload,update,note,panel,save,init,pdfId,tap,reset,select,current,edit,commit,splitSave,auto,pin,undo,prefs,perimeter,pretty,value,record,locate,coordinates,attach,exportMap,archive} from './state'
import './style.css'
import {back,cancelTool,deleteCorner,resume,renamePlot} from './state'
import {BottomBar,Floating,QuickSettings} from './controls'
import {Handles,finish} from './drag'
S.cancelDrag=()=>finish(null,true)
const btn=(name,fn,c='',disabled=false)=><button key={name} className={c} disabled={disabled} onClick={fn}>{name}</button>
function Library(){
 let list=S.list.filter(i=>i.title.toLowerCase().includes(S.query.toLowerCase()))
 return <main><header><div className="logo">◩</div><strong>Naksha Pro</strong><span className="grow"/><small>ON DEVICE</small></header>
 <section><small>FIELD LIBRARY</small><h1>Village maps</h1>
 <input placeholder="Search village, sheet or block" value={S.query} onChange={e=>{S.query=e.target.value;update()}}/>
 <label className="import">＋  Import maps<input hidden type="file" multiple onChange={e=>{let files=Array.from(e.target.files);e.target.value='';run(()=>upload(files))}}/></label>
 <p>PDF · KMZ · KML · Naksha backup</p>
 <div className="row"><b>All maps</b><span className="grow"/>{list.length} files</div>
 {list.map(i=><article key={i.id}><button className="file" onClick={()=>run(()=>open(i))}><i className={pdfId(i.id)?'':'km'}>{i.id.split('.').pop().toUpperCase()}</i><div>{i.title}<small>{pdfId(i.id)?'Survey sheet':'Geographic layer'}</small></div></button>
 {btn('•••',()=>{S.manage=i;panel('Map options')})}</article>)}
 {!list.length&&<p>No matches. Import a map or change your search.</p>}
 <aside>Maps stay on this device. Save a backup before clearing data or uninstalling.</aside>
 </section></main>
}
function MapView(){
 useLayoutEffect(()=>{S.v=viewer(document.getElementById('map'),document.querySelector('canvas.sheet'),S,tap,update);S.v.configure();update()},[])
 const v=S.v,l=current(),d=S.data,mode=S.mode,view=mode==='view',geo=v?.geo(),pdf=!!S.doc
 const draw=mode==='draw',split=mode==='split',creating=draw&&!S.edit
 const title={draw:S.moving!==null?'Drag the handle or tap a new position':S.closed?'Drag corners or tap a side':S.draft.length>=3?'Tap point 1 to close':'Tap the map to add points',cal:'Tap two points with a known distance',pin:'PDF • Tap landmark '+(S.pairs.length+1),sat:'Satellite • Match landmark '+(S.pairs.length+1),split:!S.start?'Tap the plot boundary to start':S.parts?'Preview • Save parts from Menu':S.method==='Manual'?'Tap inside to bend or another edge to finish':'Set shares from Menu'}[mode]
 function action(label,fn,style='',disabled=false,keep=false){
  return btn(label,()=>{if(!keep)S.menu=false;fn();update()},style,disabled)
 }
 const add=()=>{S.sel=-1;reset('draw')}
 const layers=()=>panel('Layers')
 const browse=view||creating
 const satellite=()=>{S.sat=!S.sat;S.mark=null;v.configure(!!pdf)}
 return <div className="workspace">
 <header><strong className="grow">{S.item.title}</strong><span id="coord"/></header>
 <div className="stage"><div id="map"/><canvas className="sheet"/><div className="aim"/><Handles/>
 {geo&&S.sat&&mode!=='pin'&&<small className="credit">Imagery © Esri, Maxar, Earthstar Geographics</small>}
 <Floating title={view?'Map controls':split?'Split plot':draw?'Measure':'Reference'}>
 {pdf&&mode!=='sat'&&mode!=='pin'&&<label className="row opacity">Transparency<input aria-label="Transparency" type="range" min="0" max="100" value={Math.round((1-d.opacity)*100)} onChange={e=>{d.opacity=1-e.target.value/100;save()}}/>{Math.round((1-d.opacity)*100)}%</label>}
 <div className="commands">
 {pdf&&(view||creating)&&<>{action('＋ Plot',add,'primary')}{action('Layers',layers)}</>}
 {view&&pdf&&l&&<>{l.open?action('Continue',resume,'accent'):action('Edit',edit)}{!l.open&&action('Split',()=>reset('split'),'accent')}{action('Rename',renamePlot)}</>}
 {browse&&pdf&&<>{action('Align',pin)}{action('Units',()=>panel('Units'))}{action('Scale',()=>panel('Scale'))}</>}
 {browse&&geo&&action(pdf?(S.sat?'PDF view':'Satellite'):(S.sat?'Hide imagery':'Satellite'),satellite)}
 {browse&&S.mapData&&action('Find village',()=>panel('Find village'))}
 {browse&&action('Tools',()=>panel('Tools'))}
 {!view&&<>{action(creating?'Finish later':'Cancel',cancelTool)}
 {!draw&&mode!=='split'&&!S.closed&&action('Use center',()=>tap(v.center()),'primary')}
 {draw&&S.moving!==null&&action('Delete point',deleteCorner,'danger')}
 {S.edit&&action('Save edits',commit,'accent',!S.closed||!!S.drag||S.draft.length<3)}</>}
 {split&&['Manual','Equal','Area','Ratio'].map(t=>action(t,()=>{S.method=t;S.parts=null;S.bends=[];S.amount=''},t===S.method?'active':'',false,true))}
 {split&&S.method!=='Manual'&&S.start&&<div className="row shareinput"><input value={S.amount} onChange={e=>{S.amount=e.target.value;S.parts=null;update()}} placeholder={{Equal:'2',Area:'Areas e.g. 5, 10',Ratio:'1:2:3'}[S.method]}/>{action('Preview',auto,'accent')}</div>}
 {split&&action('Save parts',splitSave,'primary',!S.parts)}
 {split&&action('Undo cut',()=>undo())}
 {geo&&<>{action('GPS',()=>run(locate))}{action('Lat/Lon',coordinates)}{action('Copy coords',()=>run(async()=>{await navigator.clipboard.writeText(document.querySelector('#coord').textContent);note('Coordinates copied')}))}</>}
 </div>
 <div className="row mapzoom">{action('−',()=>v.zoom(-1),'',false,true)}{action('Fit',()=>v.fit())}{action('＋',()=>v.zoom(1),'',false,true)}</div>
 </Floating>
 </div>
 <footer className="metrics">
 <div className="row stats">{view?<>{l?<><b className="grow">{l.group?'Linked · ':''}{l.name}</b><b>{l.open?'Open':S.area(l.p)}</b>{perimeter(l.p,!l.open)}</>:<><b>{pdf?(S.sat?'Satellite':'PDF · 144 DPI'):(S.mapData?.lines.length||0).toLocaleString()+' features'}</b><span>{pdf?'1 : '+pretty(d.ratio):'Geographic layer'}</span></>}</>:draw?<><b className="grow">{l?.name||'New plot'} · {S.draft.length} pts</b><b>{S.closed?S.area(S.draft):'Open'}</b>{perimeter(S.draft,S.closed)}</>:split?<b>{S.parts?S.parts.map((p,i)=>(i+1)+'. '+S.area(p)).join('  /  '):S.area(l.p)+' · '+S.method}</b>:<b>Set reference</b>}</div>
 <div className="hint">{view?(l?.open?'Open layer · Menu → Continue':'Pinch to zoom · Open Menu for controls'):(creating&&l?'Auto-save · ':'')+title}</div>
 {pdf&&<BottomBar layers={layers} satellite={satellite} add={add}/>}
 </footer></div>
}

function choices(obj,key){return <select value={S[key]} onChange={e=>{S[key]=e.target.value;prefs()}}>{Object.keys(obj).map(t=><option key={t}>{t}</option>)}</select>}
function custom(length=false){
 let n=prompt('Unit name')?.trim();if(!n)return
 let k=length?'lengths':'units';if(n in S[k])return note('Name already used')
 let a=Number(prompt('How many '+(length?'meters':'square meters')+' in 1 '+n+'?'))
 if(a>0&&isFinite(a)){S[k][n]=a;S[length?'length':'unit']=n;prefs()}
}
function Panel(){
 let name=S.panel,d=S.data,v=S.v,done=()=>panel(''),pdf=S.doc,geo=v?.geo()
 let totals=d.plots.filter(l=>!l.hide&&!l.open).reduce((a,l)=>a+value(l.p),0)
 function scale(r){if(r>0&&isFinite(r)){d.ratio=r;d.checked=true;save();done()}}
 function toggle(){S.sat=!S.sat;v.configure();update()}
 return <div className="shade" onClick={done}><section onClick={e=>e.stopPropagation()}><div className="row"><h2 className="grow">{name}</h2>{btn('×',done)}</div>
 {name==='Quick settings'&&<QuickSettings/>}
 {name==='Map options'&&<>{btn('Rename',()=>{rename(S.manage);done()})}{btn('Delete from library',()=>{run(()=>remove(S.manage));done()},'danger')}</>}
 {name==='Scale'&&<><p>Confirm the printed PDF scale. All plots on this page use this scale, independent of satellite alignment.</p>
 {[3960,1980,990].map(r=>btn((63360/r)+' inches = 1 mile  ·  1 : '+r,()=>scale(r),d.ratio===r?'active':''))}
 {btn('Custom 1 : N',()=>scale(Number(prompt('Enter N',d.ratio))))}{btn('Calibrate by known distance',()=>reset('cal'),'primary')}</>}
 {name==='Drag markers'&&<><div className="row">Size<input aria-label="Marker size" type="range" min="10" max="28" step="2" value={S.markerSize} onChange={e=>{S.markerSize=Number(e.target.value);prefs()}}/>{S.markerSize} px</div>
 <div className="row">Colour {colors.map(c=><button key={c} aria-label={c} onClick={()=>{S.markerColor=c;prefs()}} style={{background:c,color:'white',width:38}}>{S.markerColor===c?'✓':''}</button>)}</div>
 <p>Tap a corner and drag the round handle. A shared corner moves both parts. Changes to saved plots are saved on release. Undo restores the previous shape.</p></>}
 {name==='Units'&&<><div className="row">Area {choices(S.units,'unit')}{btn('＋ Custom',()=>custom())}</div><div className="row">Length {choices(S.lengths,'length')}{btn('＋ Custom',()=>custom(true))}</div><p>1 {S.unit} = {S.units[S.unit]} m² · 1 {S.length} = {S.lengths[S.length]} m</p></>}
 {name==='Tools'&&<>
 {pdf&&<>{btn('PDF scale',()=>panel('Scale'))}{btn('Measurement units',()=>panel('Units'))}{btn('Drag markers',()=>panel('Drag markers'))}{btn(d.pins.length?'Replace reference pins':'Align to satellite',pin)}
 {pdf.numPages>1&&btn('Page '+S.num+' of '+pdf.numPages,()=>{let n=+prompt('Page number',S.num);if(n>=1&&n<=pdf.numPages)run(()=>open(S.item,n))})}
 {btn('Export visible plots + PDF as KMZ',()=>run(exportMap),'',!geo)}
 {btn('Back up PDF and all pages',()=>run(archive),'primary')}</>}
 {geo&&btn(S.sat?'Hide satellite':'Show satellite',toggle)}
 {S.mapData&&btn('Find village',()=>panel('Find village'))}
 <aside>Tap a location, then use Copy coords in Menu. While drawing, tap a corner to reposition it. Check the printed scale and independent landmarks before field use.</aside></>}
 {name==='Layers'&&<>
 <div className="row"><b>Visible plot sum</b><span className="grow"/>{pretty(totals)} {S.unit}</div>
 <p>Open paths are excluded. Tap an open layer to continue drawing.</p>
 {d.plots.map((l,i)=><div key={i} className="row"><input type="checkbox" checked={!l.hide} onChange={()=>{l.hide=!l.hide;if(l.hide&&i===S.sel)S.sel=-1;save()}}/><button className="grow" style={{color:l.color}} onClick={()=>{if(l.hide)l.hide=false;reset();select(i);save()}}>{l.group?'Linked · ':''}{l.name} · {l.open?'Open · '+perimeter(l.p,false):S.area(l.p)}</button>{btn('×',()=>{if(confirm('Remove '+l.name+'?')){record();d.plots.splice(i,1);S.sel=-1;reset();save()}})}</div>)}
 {btn('＋ New plot',()=>{S.sel=-1;reset('draw')},'primary')}
 {geo?<>{btn(S.sat?'Hide satellite':'Show satellite',toggle)}
 {S.mapData&&btn(S.showKM?'Hide geographic layer':'Show geographic layer',()=>{S.showKM=!S.showKM;update()})}
 <small>CHOOSE KMZ / KML</small>{S.list.filter(i=>!pdfId(i.id)).map(i=>btn(i.title,()=>run(async()=>{await attach(i.id);done()}),i.id===d.overlay?'active':''))}</>:btn('Align PDF to enable KMZ overlays',pin)}</>}
 {name==='Find village'&&<><input placeholder="Village name" value={S.search||''} onChange={e=>{S.search=e.target.value;update()}}/>{S.mapData.lines.filter(l=>l.p.length===1&&l.name.toLowerCase().includes((S.search||'').toLowerCase())).slice(0,300).map((l,i)=><button key={i} onClick={()=>{v.go(l.p[0],15);done()}}>{l.name}</button>)}</>}
 </section></div>
}
function App(){
 let [,setTick]=useState(0);S.render=()=>setTick(n=>n+1)
 useLayoutEffect(()=>{
 init()
 window.nakshaBack=back
 const escape=e=>{if(e.key==='Escape')back()}
 const interrupt=()=>finish(null,true)
 window.addEventListener('keydown',escape)
 window.addEventListener('blur',interrupt)
 return ()=>{delete window.nakshaBack;window.removeEventListener('keydown',escape);window.removeEventListener('blur',interrupt)}
 },[])
 return <>{S.item?<MapView/>:<Library/>}{S.panel&&<Panel/>}{S.msg&&<div className="toast">{S.msg}</div>}{S.busy&&<div className="busy">Working…</div>}</>
}
createRoot(document.getElementById('root')).render(<App/>)
