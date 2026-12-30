import pc from 'polygon-clipping'
export const sub=([x,y],[a,b])=>[x-a,y-b],add=([x,y],[a,b])=>[x+a,y+b],mul=([x,y],s)=>[x*s,y*s],dot=([x,y],[a,b])=>x*a+y*b,cross=([x,y],[a,b])=>x*b-y*a,len=p=>Math.hypot(...p),dist=(a,b)=>len(sub(a,b))
export const area=p=>Math.abs(p.reduce((s,a,i)=>s+cross(a,p[(i+1)%p.length]),0))/2
export const pathLength=(p,closed=true)=>p.reduce((s,a,i)=>s+(i?dist(a,p[i-1]):closed?dist(a,p.at(-1)):0),0)
export function nearest(p,q){
 let best={d:Infinity}
 p.forEach((a,i)=>{let v=sub(p[(i+1)%p.length],a),t=Math.min(1,Math.max(0,dot(sub(q,a),v)/dot(v,v))),point=add(a,mul(v,t)),d=dist(point,q)
 if(d<best.d)best={point,d,i,t}})
 return best
}
export function valid(p){
 if(p.length<3||area(p)<1e-7)return false
 try{let u=pc.union([p]);return u.length===1&&u[0].length===1&&Math.abs(area(u[0][0])-area(p))<1e-6&&p.every((a,i)=>dist(a,p[(i+1)%p.length])>1e-6)}catch{return false}
}
export function cut(p,s,end,inside=[]){
 let e=nearest(p,end),n=p.length,i=s.i,j=e.i
 if(i===j&&!inside.length)return null
 let k=(j-i+n)%n
 if(!k&&e.t<s.t)k=n
 let ring=p.slice(i+1).concat(p.slice(0,i+1))
 let a=[s.point,...ring.slice(0,k),e.point,...inside.slice().reverse()],b=[e.point,...ring.slice(k),s.point,...inside]
 let parts=[a,b].map(r=>r.filter((v,l)=>dist(v,r[(l+1)%r.length])>1e-7))
 if(!parts.every(valid)||Math.abs(area(a)+area(b)-area(p))>1e-5)return null
 try{if(pc.difference([a],[p]).some(r=>area(r[0])>1e-6))return null}catch{return null}
 return parts
}
// Find successive rays from the exact touched point by sweeping the boundary.
export function divide(p,s,weights){
 if(weights.length<2||weights.some(x=>!isFinite(x)||x<=0))return null
 let parts=[],rest=p,total=weights.reduce((a,b)=>a+b),start=s
 for(let w of weights.slice(0,-1)){
 let target=area(p)*w/total,ring=rest.slice(start.i+1).concat(rest.slice(0,start.i+1)),sum=0,result
 for(let i=1;i<ring.length;i++){
 let a=ring[i-1],b=ring[i],da=cross(sub(a,start.point),sub(b,start.point))/2
 if(Math.abs(da)>1e-10){
 for(let sign of [1,-1]){
 let t=(sign*target-sum)/da
 if(t>=-1e-9&&t<=1+1e-9){
 let trial=cut(rest,start,add(a,mul(sub(b,a),Math.min(1,Math.max(0,t)))))
 if(trial&&Math.abs(area(trial[0])-target)<1e-5){result=trial;break}
 }}
 }
 if(result)break
 sum+=da
 }
 if(!result)return null
 parts.push(result[0]);rest=result[1]
 start={point:s.point,i:rest.findIndex(x=>dist(x,s.point)<1e-6),t:0}
 }
 return [...parts,rest]
}
export function transform(pairs){
 let [a,b]=pairs,[u,v]=a,[x,y]=b,d=sub(x,u),e=sub(y,v),m=dot(d,d),c=dot(d,e)/m,s=cross(d,e)/m,k=c*c+s*s
 if(!isFinite(k)||k<1e-12)throw Error('Choose two distinct points')
 let rot=([x,y])=>[x*c-y*s,x*s+y*c]
 return {to:q=>add(v,rot(sub(q,u))),from:q=>{let [i,j]=sub(q,v);return add(u,[(i*c+j*s)/k,(j*c-i*s)/k])},scale:Math.sqrt(k),angle:Math.atan2(s,c)}
}
