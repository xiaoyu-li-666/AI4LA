// All distances in local projected metres. Study disks clip lines exactly,
// polygons against a 128-sided inscribed approximation, grids by cell centre.
import {analyze,area,clipPoly,clipLine,projector} from '../engine.mjs?v=81'
import {buildingHeight} from '../solar-engine.mjs'
export const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const interpolate=(s,t)=>[s[0][0]+t*(s[1][0]-s[0][0]),s[0][1]+t*(s[1][1]-s[0][1])]
export const mid=s=>interpolate(s,.5)
const centerOf=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2]
export const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0)
export const len=a=>sum(a,e=>dist(...e.seg))
export const boxPoly=([l,t,r,b])=>[[l,t],[r,t],[r,b],[l,b]]
export function ring([x,y],d,n=128){
 return Array.from({length:n},(_,i)=>[x+d*Math.cos(i*2*Math.PI/n),y+d*Math.sin(i*2*Math.PI/n)])
}
function clipDisk(seg,o,r){
 const a=seg[0],b=seg[1],dx=b[0]-a[0],dy=b[1]-a[1],x=a[0]-o[0],y=a[1]-o[1]
 const A=dx*dx+dy*dy,B=x*dx+y*dy,C=x*x+y*y-r*r
 const q=B*B-A*C
 if(q<0||!A)return null
 const t1=Math.max(0,(-B-Math.sqrt(q))/A),t2=Math.min(1,(-B+Math.sqrt(q))/A)
 return t1>=t2?null:[interpolate(seg,t1),interpolate(seg,t2)]
}
function clipConvex(poly,mask){
 let result=poly
 for(let i=0;i<mask.length&&result.length;i++){
  const a=mask[i],b=mask[(i+1)%mask.length],cross=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  const prev=result;result=[]
  let x=prev.at(-1),d=cross(x)
  for(const y of prev){
   const e=cross(y)
   if((e>=0)!==(d>=0))result.push(interpolate([x,y],d/(d-e)))
   if(e>=0)result.push(y)
   d=e;x=y
  }
 }
 return result
}
export function makeContext(data,site){
 const b=site.bounds,base=analyze(data,b,1.2,100,{skipGrid:true}),p=base.p,rect=[0,0,p.w,p.h],
 origin=centerOf(rect),radius=site.radius,mask=radius?ring(origin,radius):boxPoly(rect)
 const inside=pt=>pt[0]>=0&&pt[0]<=p.w&&pt[1]>=0&&pt[1]<=p.h&&(!radius||dist(origin,pt)<=radius+1e-5)
 const polyCut=poly=>radius&&!poly.every(inside)?clipConvex(poly,mask):poly
 const clipSeg=seg=>radius?clipDisk(seg,origin,radius):seg
 const lines=fs=>fs.flatMap(f=>{
  const seg=clipSeg(f.seg)
  return seg&&dist(...seg)>1e-6?[{...f,seg,len:dist(...seg)}]:[]
 })
 const polygons=fs=>fs.flatMap(f=>{
   const poly=polyCut(f.poly),a=area(poly)
   return a>.01?[{...f,poly,a,whole:f.whole&&poly===f.poly}]:[]
 })
 const {features:f}=base,buildings=polygons(f.buildings),land=polygons(f.land),roads=lines(f.roads),waterlines=lines(f.waterlines),pois=f.pois.filter(v=>inside(v.pt))
 if(!(buildings.length+land.length+roads.length+waterlines.length+pois.length))throw Error('No mapped features intersect this site. Check the selected extent and data source.')
 const surface=area(mask)
 const networks=new Map()
 const ctx={site,b,p,rect,origin,radius,mask,inside,clipSeg,lines,polyCut,buildings,land,roads,waterlines,pois,surface,base,data}
 ctx.walk=(sheet,station=false)=>{
  const minutes=sheet.minutes,transit=pois.filter(a=>a.cat==='Transit')
  const key=JSON.stringify([sheet.speed,minutes,station,sheet.origin])
  if(networks.has(key))return networks.get(key)
  const center=sheet.origin?p.xy(...sheet.origin):origin
  if(!inside(center))throw Error('The walking origin is outside this study area.')
  const row=analyze(data,b,sheet.speed,100,{minutes,travelTimes:true,skipGrid:true,center,stations:station?transit:undefined})
  if(station&&!row.seeds.length)throw Error('No mapped transit nodes connect to this walking network within 80 m.')
  if(!station&&(!row.start||!inside(row.start)||row.snap>200))throw Error('No walkable network vertex within 200 m of the origin. Select an area closer to a street.')
  const reach=lines(row.reach)
  if(!reach.length)throw Error('No connected pedestrian links in the selected network.')
  // A destination must link to a real OSM vertex. Include walking time on
  // that connector, and never skip an unreachable vertex for a closer time.
  const buckets=new Map()
  for(const [id,q] of row.vertices){
   const k=Math.floor(q[0]/80)+':'+Math.floor(q[1]/80)
   if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push([id,q])
  }
  const seconds=pt=>{
   const x=Math.floor(pt[0]/80),y=Math.floor(pt[1]/80)
   let best=80,time=Infinity
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    for(const [id,q] of buckets.get(i+':'+j)||[]){
     const d=dist(pt,q)
     if(d<=best){best=d;time=(row.times.get(id)??Infinity)+d/sheet.speed}
    }
   }
   return time
  }
  const res={reach,seeds:row.seeds,snap:row.snap,start:row.start,transit,seconds}
  if(networks.size>=5)networks.delete(networks.keys().next().value)
  networks.set(key,res)
  return res
 }
 return ctx
}
function bbox(pts){
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 return [l,t,r,b]
}
export function mesh(ctx,step){
 const {p,inside}=ctx,cols=Math.ceil(p.w/step),rows=Math.ceil(p.h/step)
 if(cols*rows>24000)throw Error('Too many cells. Increase the grid size or reduce the area.')
 const items=[],lookup=new Map()
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const r=[i*step,j*step,Math.min(p.w,(i+1)*step),Math.min(p.h,(j+1)*step)]
   const pt=centerOf(r)
   if(!inside(pt))continue
   const cell={r,pt,poly:ctx.polyCut(boxPoly(r)),v:0,area:(r[2]-r[0])*(r[3]-r[1])}
   items.push(cell);lookup.set(j*cols+i,cell)
 }
 if(!items.length)throw Error('Choose a finer grid for this extent.')
 const at=(i,j)=>i<0||i>=cols||j<0||j>=rows?null:lookup.get(j*cols+i)
 const each=(bounds,fn)=>{
  const [l,t,r,b]=bounds.map(v=>Math.floor(v/step))
  for(let j=Math.max(0,t);j<=Math.min(rows-1,b);j++)for(let i=Math.max(0,l);i<=Math.min(cols-1,r);i++){
   const cell=at(i,j);if(cell)fn(cell)
  }
 }
 return {items,at,each,step,cols,rows,find:([x,y])=>at(Math.floor(x/step),Math.floor(y/step))}
}
export function density(ctx,step,kind,pois){
 const g=mesh(ctx,step)
 if(kind==='density'){
  for(const f of ctx.base.features.buildings)g.each(bbox(f.poly),c=>{c.v+=area(clipPoly(f.poly,c.r))/c.area})
 }else if(kind==='streetgrid'){
  for(const f of ctx.base.features.roads)g.each(bbox(f.seg),c=>{const sub=clipLine(...f.seg,c.r);if(sub)c.v+=dist(...sub)*1000/c.area})
 }else{
  for(const f of pois){const cell=g.find(f.pt);if(cell)cell.v++}
 }
 return g
}
export function pointLine(q,[a,b]){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.min(1,Math.max(0,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/(dx*dx+dy*dy||1)))
 return Math.hypot(a[0]+t*dx-q[0],a[1]+t*dy-q[1])
}
function contains(q,p){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i],b=p[j]
  if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
export function distanceField(targets,limit){
 if(!targets.length)throw Error('The reference layer has no mapped features here. A distance analysis would be misleading.')
 const size=Math.max(80,Math.min(500,limit)),buckets=new Map()
 for(const f of targets){
  const bb=bbox(f.poly||f.seg||[f.pt]),v=bb.map((a,i)=>Math.floor((a+(i<2?-limit:limit))/size))
  for(let i=v[0];i<=v[2];i++)for(let j=v[1];j<=v[3];j++){
   const k=i+':'+j;if(!buckets.has(k))buckets.set(k,[])
   buckets.get(k).push({f,bb})
  }
 }
 return q=>{
  let best=limit+.0001
  for(const {f,bb} of buckets.get(Math.floor(q[0]/size)+':'+Math.floor(q[1]/size))||[]){
   if(q[0]<bb[0]-best||q[1]<bb[1]-best||q[0]>bb[2]+best||q[1]>bb[3]+best)continue
   if(f.pt)best=Math.min(best,dist(q,f.pt))
   else if(f.seg)best=Math.min(best,pointLine(q,f.seg))
   else{
    if(contains(q,f.poly))return 0
    for(let i=0;i<f.poly.length;i++)best=Math.min(best,pointLine(q,[f.poly[i],f.poly[(i+1)%f.poly.length]]))
   }
  }
  return best
 }
}
export function bandRoads(ctx,widths){
 const size=Math.max(5,Math.ceil(Math.sqrt(ctx.surface/13500))),grid=mesh(ctx,size)
 for(const [index,cat] of ['major','collector','local'].entries()){
  const ways=ctx.roads.filter(r=>r.cat===cat),d=widths[index]
  if(!ways.length)continue
  const field=distanceField(ways,d)
  for(const c of grid.items)if(!c.v&&field(c.pt)<=d)c.v=index+1
 }
 return grid
}
// Screen outdoor cells using only mapped features, never impute population or ownership.
export function opportunity(ctx,sheet){
 const land=ctx.land.filter(f=>f.cat==='Green'),roads=ctx.roads.filter(f=>f.cat==='foot')
 const candidates=ctx.land.filter(f=>['Water','Green'].includes(f.cat))
 if(!land.length||!roads.length||!ctx.buildings.length)throw Error('Site screening needs mapped green areas, footprints and pedestrian paths here.')
 const g=density(ctx,sheet.grid,'density'),distance=distanceField(land,sheet.gap),path=distanceField(roads,100)
 const blocked=distanceField([...candidates,...ctx.buildings],1)
 for(const c of g.items){
  c.coverage=c.v
  c.v=blocked(c.pt)<=1?0:(distance(c.pt)>sheet.gap?1:0)+(path(c.pt)<=100?1:0)+(c.coverage>=sheet.cover?1:0)
 }
 return g
}
export function splitByGrid(reach,models,only){
 const m=models[0],step=m.opts.grid,nx=Math.ceil(m.w/step),ny=Math.ceil(m.h/step)
 const output=[],length={sun:0,shade:0,change:0,unknown:0},atTime=models.map(()=>0)
 for(const {seg:s} of reach){
  const [a,b]=s,ts=[0,1]
  for(let k=0;k<2;k++)for(let v=Math.floor(Math.min(a[k],b[k])/step)+1;v*step<Math.max(a[k],b[k]);v++)ts.push((v*step-a[k])/(b[k]-a[k]))
  ts.sort((x,y)=>x-y)
  for(let i=1;i<ts.length;i++){
   if(ts[i]-ts[i-1]<1e-10)continue
   const [x,y]=interpolate(s,(ts[i]+ts[i-1])/2)
   const index=Math.max(0,Math.min(ny-1,Math.floor(y/step)))*nx+Math.max(0,Math.min(nx-1,Math.floor(x/step)))
   const shadows=models.map(v=>v.cells[index]?.shadow)
   const status=shadows.some(v=>v!=='sun'&&v!=='shade')?'unknown':shadows.every(v=>v==='shade')?'shade':shadows.every(v=>v==='sun')?'sun':'change'
   const seg=[interpolate(s,ts[i-1]),interpolate(s,ts[i])],n=dist(...seg)
   if(status!=='unknown')shadows.forEach((sh,j)=>{if(sh==='shade')atTime[j]+=n})
   length[status]+=n
   if(!only||only===status)output.push({seg,props:{status,metres:n,states:shadows.map(v=>v||'no sample').join('/')}})
  }
 }
 return {output,length,valid:length.sun+length.shade+length.change,atTime}
}
export function relief(model,kind){
 const nx=Math.ceil(model.w/model.opts.grid),ny=Math.ceil(model.h/model.opts.grid)
 return model.cells.map((c,i)=>{
  if(kind==='dtm')return c.dtm
  if(kind==='ndsm')return c.hag
  if(c.dtm==null||!i||i%nx===0||i%nx===nx-1||i<nx||i>=nx*(ny-1))return null
  const [w,e,n,s]=[i-1,i+1,i-nx,i+nx].map(k=>model.cells[k])
  if([w,e,n,s].some(x=>x.dtm==null))return null
  const dx=(e.dtm-w.dtm)/((e.x0+e.x1-w.x0-w.x1)/2),dy=(s.dtm-n.dtm)/((s.y0+s.y1-n.y0-n.y1)/2)
  if(kind==='slope')return 180/Math.PI*Math.atan(Math.hypot(dx,dy))
  return Math.hypot(dx,dy)<.001?null:(Math.atan2(-dx,dy)*180/Math.PI+360)%360
 })
}
export function groups(ctx,k,sheet){
 const {land,buildings,roads,waterlines,pois}=ctx
 if(k==='buildings'||k==='height')return buildings.map(f=>({...f,height:buildingHeight(f.t,sheet.floor).h})).filter(f=> (!sheet.minHeight||f.height>=sheet.minHeight)&&(!sheet.maxHeight||(f.height!=null&&f.height<=sheet.maxHeight))&&(!sheet.minArea||f.a>=sheet.minArea)&&(!sheet.maxArea||f.a<=sheet.maxArea))
 if(k==='land')return land.filter(f=>!sheet.uses?.length||sheet.uses.includes(f.cat))
 if(k==='green')return land.filter(x=>x.cat==='Green'&&(!sheet.parks||x.t.leisure==='park'))
 if(k==='water')return land.filter(x=>x.cat==='Water').concat(waterlines)
 if(k==='roads')return roads.filter(x=>!sheet.classes?.length||sheet.classes.includes(x.cat))
 if(k==='paths')return roads.filter(x=>x.cat==='foot'&&(!sheet.bike||x.t.highway==='cycleway'))
 if(k==='transit')return pois.filter(x=>x.cat==='Transit')
 if(k==='poi'||k==='poigrid')return pois.filter(f=>(!sheet.cats?.length||sheet.cats.includes(f.cat))&&(!sheet.tags?.length||sheet.tags.some(([k,v])=>f.t[k]===v)))
 return []
}
