import {palette,names} from './catalog.mjs'
import {titleFor} from './planner.mjs'
import {mid} from './spatial.mjs'
export const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[x])
export const short=(str,n)=>str&&str.length>n?str.slice(0,n-1).trim()+'…':str
const f=v=>Number(v.toFixed(2))
const text=(x,y,value,size=11,color='#6a6c6a',extra='')=>'<text x="'+f(x)+'" y="'+f(y)+'" font-size="'+size+'" fill="'+color+'" '+extra+'>'+esc(value)+'</text>'
const end='text-anchor="end"',center='text-anchor="middle"'
const path=(d,attr)=>'<path d="'+d+'" '+attr+'/>'
const dot=(x,y,r,c,extra='')=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+r+'" fill="'+c+'" '+extra+'/>'
const rect=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const group=(name,content,options='')=>'<g data-layer="'+esc(name)+'" '+options+'>'+content+'</g>'
const slate='#555855',soft='#777976'
const patterns={dots:'<circle cx="2" cy="2" r="1" fill="#60635f" fill-opacity=".65"/>',diagonal:'<path d="M-2 2L2 -2M0 6L6 0M4 8L8 4" stroke="#777a78" stroke-width=".7"/>',waves:'<path d="M0 3H6" stroke="#fff" stroke-opacity=".73" stroke-width="1"/>',cross:'<path d="M0 3H6M3 0V6" stroke="#fff" stroke-width=".85"/>',diag2:'<path d="M-2 4L2 8M0 0L6 6M4 -2L8 2" stroke="#777a77" stroke-width=".8"/>'}
const glare='<linearGradient id="frost" x2=".27" y2="1"><stop stop-color="white" stop-opacity=".65"/><stop offset=".34" stop-color="white" stop-opacity=".04"/><stop offset=".8" stop-color="white" stop-opacity=".06"/><stop offset="1" stop-color="white" stop-opacity=".5"/></linearGradient>'
const pressed=(x,y,w,h,r,c)=>rect(x,y+1,w,h,r,'#e0e1df')+rect(x,y,w,h,r,c)+rect(x,y,w,h,r,'url(#frost)')
function marker(x,y,ink,shape,sz=4){
 const a='fill="'+ink+'" stroke="white" stroke-width=".85" stroke-linejoin="round"'
 let d=''
 if(shape==='square')d='M-1 -1H1V1H-1Z'
 if(shape==='diamond')d='M0 -1.45L1.35 0 0 1.45 -1.35 0Z'
 if(shape==='triangle')d='M0 -1.45L1.4 1H-1.4Z'
 if(shape==='cross')d='M-.4 -1.3H.4V-.4H1.3V.4H.4V1.3H-.4V.4H-1.3V-.4H-.4Z'
 if(d)return '<g transform="translate('+x+' '+y+') scale('+f(sz)+')">'+path(d,'vector-effect="non-scaling-stroke" '+a)+'</g>'
 if(shape==='ring')return dot(x,y,f(sz*1.4),ink,'stroke="white" stroke-width="1.3"')+dot(x,y,f(sz*.64),'white')
 return dot(x,y,sz,ink,'stroke="white" stroke-width="1"')
}
function labelRows(entries){
 const labels=[],used=new Set()
 let x=28,y=0
 for(const e of entries){
  if(used.has(e.label+e.ink+e.shape))continue
  used.add(e.label+e.ink+e.shape)
  const h=short(e.label,28),w=36+h.length*6.6
  if(w+x>680){x=28;y+=22}
  labels.push({x,y,h,e});x+=w
 }
 return {labels,h:labels.length?y+24:0}
}
function legend(rows,top){
 return rows.labels.map(({x,y,h,e})=>{
   y+=top
   let key=pressed(x,y,15,15,4.5,e.line||e.shape?'#f4f4f2':e.color)
   if(e.line)key+=path('M'+(x+1.5)+' '+(y+7.5)+'h12','stroke="'+e.color+'" stroke-linecap="round" stroke-width="'+Math.min(e.line,3.1)+'" stroke-dasharray="'+(e.dash||'none')+'"')
   else if(e.shape)key+=marker(x+7.5,y+7.5,e.color,e.shape,3.6)
   return key+text(x+20,y+11.5,h,11.3)
 }).join('')
}
function sunDiagram(arcs,entries,origin,r){
 const [x,y]=origin
 let d=dot(x,y,r+4,'white','opacity=".58"')
 for(const h of [0,30,60]){
  const radius=r*(90-h)/90
  d+=dot(x,y,f(radius),'none','stroke="#9d9f9a" stroke-width=".85" stroke-dasharray="'+(h?'2 3':'none')+'"')
  if(h)d+=text(x+7,y-radius+12,h+'°',10)
 }
 for(let i=0;i<8;i++){
  const a=Math.PI*i/4,X=Math.sin(a),Y=-Math.cos(a)
  d+=path('M'+x+' '+y+'l'+f(r*X)+' '+f(r*Y),'stroke="#c4c6c4" stroke-width=".7" stroke-dasharray="1 4"')
  if(!(i%2))d+=text(x+(r+14)*X,y+4+(r+14)*Y,'NESW'[i/2],11,slate,center)
 }
 const project=p=>[f(x+r*(1-p.alt/90)*Math.sin(p.az*Math.PI/180)),f(y-r*(1-p.alt/90)*Math.cos(p.az*Math.PI/180))]
 for(const [i,arc] of [...arcs.entries()].reverse()){
  if(!arc.points.length)continue
  const e=entries[i]
  d+=path('M'+arc.points.map(p=>project(p).join(' ')).join('L'),'stroke="'+e.color+'" stroke-width="'+e.line+'" stroke-dasharray="'+(e.dash||'none')+'" fill="none" stroke-linecap="round"')
  if(!i){
   for(const pt of arc.points.filter(p=>p.time.endsWith(':00'))){
    const [u,v]=project(pt)
    d+=dot(u,v,3.2,'white','stroke="'+e.color+'" stroke-width="1.7"')
    if((+pt.time.slice(0,2))%2===0)d+=text(u,v+16,pt.time,10,slate,center+' stroke="white" stroke-width="3" paint-order="stroke"')
   }
  }
 }
 return d
}
export function draw(ctx,s,layers,source){
 const W=700,p=ctx.p,headers=62,mapH=438,mapW=648
 const scale=Math.min((mapW-12)/p.w,(mapH-10)/p.h)
 const ox=f((W-scale*p.w)/2),oy=f(headers+(mapH-scale*p.h)/2)
 const xy=([x,y])=>[f(ox+x*scale),f(oy+y*scale)]
 const shape=(pts,close=false)=>'M'+pts.map(pt=>xy(pt).join(' ')).join('L')+(close?'Z':'')
 const clip=shape(ctx.mask,true),active=palette[s.accent]||(/^#[\da-f]{6}$/i.test(s.accent)?s.accent:palette.amber)
 let defs=glare+'<clipPath id="extent">'+path(clip,'')+'</clipPath>'
 let entries=[],fig='',context='',subtitle='',numbers=[],links=[]
 const main=layers[0]

 for(let j=0;j<layers.length;j++){
   const layer=layers[j]
   const style=s.appearance?.[layer.k]||{}
   const swatch=palette[style.accent]||(/^#[\da-f]{6}$/i.test(style.accent)?style.accent:active)
   const tint=!!style.accent||s.accent!=='amber'||s.explicitInk
   const weight=style.stroke??s.stroke
   const alpha=style.opacity??s.opacity
   const fallback=layer.k==='shade'?layer.entries.findIndex(e=>/shade/i.test(e.label)):layer.k==='svf'?0:layer.k==='water'||layer.k==='buildings'?0:-1
   const ink=(c,i)=>c==='accent'||tint&&i===fallback?swatch:c
   const keys=layer.entries.map((e,i)=>{
    const id='p'+j+'_'+i,color=ink(e.ink,i)
    if(e.pattern)defs+='<pattern id="'+id+'" width="6" height="6" patternUnits="userSpaceOnUse">'+rect(0,0,6,6,0,color)+patterns[e.pattern]+'</pattern>'
    return {...e,color:e.pattern?'url(#'+id+')':color}
   })
   entries.push(...keys)
   if(layers.length===1)numbers=layer.metrics
   else numbers.push([layer.metrics[0][0],layer.k==='walkshade'?layer.metrics[0][1]:layer.k==='density'?'Building density · cell':layer.k==='walk'?'Walkable links':short(layer.title,27)])
   const chunks=keys.map(()=>({polys:[],lines:[],points:[]}))
   for(const g of layer.features){
    const chunk=chunks[g.i]
    if(g.poly)chunk.polys.push(shape(g.poly,true))
    if(g.seg)chunk.lines.push(shape(g.seg))
    if(g.pt)chunk.points.push(g.pt)
   }
   let a='',b='',c=''
   for(const [i,chunk] of chunks.entries()){
    const e=keys[i],color=e.color
    const grid=['stopbuffer','density','poigrid','streetgrid','gap','noise','opportunity','shade','svf','slope','aspect','ndsm','dtm','canopy'].includes(layer.k)
    if(chunk.polys.length)a+=path(chunk.polys.join(''),'fill="'+color+'" stroke="'+(grid&&['density','poigrid','streetgrid','opportunity'].includes(layer.k)?'#fff':color)+'" stroke-width="'+(grid?.35:.27)+'" stroke-linejoin="round"')
    if(chunk.lines.length)b+=path(chunk.lines.join(''),'stroke="'+color+'" stroke-width="'+f((e.line||1.7)*weight)+'" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="'+(e.dash||'none')+'"')
    for(const p of chunk.points)c+=marker(...xy(p),color,e.shape,layer.k==='access'?3.3:4.3)
   }
   links.push({name:layer.title,poly:a,line:b,pt:c,alpha})
   if(layer.arcs)fig+=group('Solar geometry',sunDiagram(layer.arcs,keys,[350,headers+mapH/2],(mapH-48)/2),'opacity="'+alpha+'"')
 }
 const kinds=layers.map(l=>l.k),edges=kinds.includes('roads')||kinds.includes('walk')||kinds.includes('walkshade')||kinds.includes('access')
 if(s.base){
  if(!kinds.includes('buildings')&&!kinds.includes('height')&&ctx.buildings.length)context+=group('Building context',path(ctx.buildings.map(b=>shape(b.poly,true)).join(''),'fill="#ebebe9" stroke="#dfe0dc" stroke-width=".38"'))
  if(!kinds.includes('water')&&!kinds.includes('land')&&ctx.waterlines.length)context+=group('Water context',path(ctx.waterlines.map(w=>shape(w.seg)).join(''),'fill="none" stroke="#dfe1df" stroke-width="1.2"'))
  if(ctx.roads.length&&!kinds.includes('roads'))context+=group('Street context',path(ctx.roads.map(r=>shape(r.seg)).join(''),'fill="none" stroke="'+(edges?'#dededc':'#dadbd8')+'" stroke-width=".72" stroke-linecap="round"'))
 }
 const frame=rect(26,headers,mapW,mapH,14,'#f9f9f8')
 let field=path(clip,'fill="#fff"')+context
 const areal=links.filter(o=>o.poly)
 for(const layer of links)if(layer.poly)field+=group(layer.name,layer.poly,'opacity="'+f(layer.alpha*(areal.length>1?.7:.96))+'"')
 if(s.base&&areal.length&&!edges&&!kinds.includes('buildings')&&ctx.roads.length)field+=group('Reference streets',path(ctx.roads.filter(r=>r.cat!=='foot').map(f=>shape(f.seg)).join(''),'fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width=".72"'))
 for(const layer of links)if(layer.line)field+=group(layer.name+' · lines',layer.line,'opacity="'+layer.alpha+'"')
 for(const layer of links)if(layer.pt)field+=group(layer.name+' · points',layer.pt,'opacity="'+layer.alpha+'"')
 if(s.labels){
   const used=[],seen=new Set()
   const candidates=[...layers.flatMap(l=>l.features.filter(g=>g.pt&&g.props?.name).map(g=>[g.pt,g.props.name])),...ctx.roads.filter(f=>f.cat!=='foot'&&f.t?.name).sort((a,b)=>b.len-a.len).map(f=>[mid(f.seg),f.t.name])]
   let str=''
   for(const [pt,name] of candidates){
    if(seen.has(name)||used.length>=17)continue
    const [x,y]=xy(pt)
    if(used.some(([a,b])=>Math.abs(x-a)<106&&Math.abs(y-b)<24)||x<ox+55||x>W-ox-55||y<oy+20||y>headers+mapH-23)continue
    seen.add(name);used.push([x,y])
    str+=text(x,y-6,short(name,19),9.4,'#505450',center+' stroke="white" stroke-width="2.8" paint-order="stroke"')
   }
   field+=group('Labels',str)
 }
 let guides=''
 if(s.scale){
   let v=Math.min(p.w/3,110/scale),unit=10**Math.floor(Math.log10(v)),mark=([5,2,1].find(n=>unit*n<=v)||1)*unit
   guides+=rect(35,headers+mapH-42,f(mark*scale+22),33,9,'#ffffff')+text(46,headers+mapH-27,mark+' m',9.8)
   guides+=path('M46 '+(headers+mapH-17)+'v-4h'+f(mark*scale)+'v4','fill="none" stroke="#686b68" stroke-width="1.3"')
   if(!kinds.includes('sunpath'))guides+=rect(634,headers+10,29,43,10,'#fff')+text(648.5,headers+24,'N',10,slate,center)+path('M648.5 92l-5 16 5-4 5 4Z','fill="#656964"')
 }
 const row=labelRows(s.legend?entries:[]),legendY=515
 let y=legendY+row.h+9
 const title=titleFor(s)+(s.title?'':kinds.length===1&&kinds[0]==='shade'?' · '+s.times.join(' / '):'')
 const site=short(ctx.site.label,32)
 const un=ctx.radius?'R '+num1(ctx.radius)+' m':(ctx.surface/1e6).toFixed(3)+' km²'
 const cap=layers.length>1?layers.map(l=>l.title).join(' / '):main.modelSource||'Site study'
 const hdr=text(28,30,short(title,42),18.6,slate,'letter-spacing="-.5"')+text(28,48,short(site+'  ·  '+un,61),11.4)+text(672,29,'SiteLens',10,soft,end+' letter-spacing="1.4"')+text(672,47,short(cap,34),10.4,soft,end)
 let stats=''
 for(let i=0;i<numbers.length;i++){
  const [value,label]=numbers[i],X=29+(i%3)*219,Y=y+Math.floor(i/3)*47
  stats+=text(X,Y+16,value,16,slate,'letter-spacing="-.4"')+text(X,Y+32,short(label,29),10.7)
 }
 y+=Math.ceil(numbers.length/3)*47
 const credits='© OpenStreetMap contributors · ODbL  /  '+(ctx.base.sourceDate?.slice(0,10)||'source date unknown')
 const caption=uniq(layers.flatMap(l=>l.method)),note=[]
 for(const msg of caption){
  let s=''
  for(const w of msg.split(' ')){if(s.length+w.length>102){note.push(s);s=''}s+=(s?' ':'')+w}
  if(s)note.push(s)
 }
 const foot=note.map(t=>text(28,(y+=14),t,10.5,'#717470')).join('')+text(28,(y+=24),credits,9.8,'#797c78')+text(672,y,short(layers.find(l=>l.modelSource)?.modelSource||source,35),9.8,'#797c78',end)
 const H=y+21
 const meta={title,site:ctx.site,osm_date:ctx.base.sourceDate,source,parameters:s,layers:layers.map(l=>({name:l.title,method:l.method,metrics:l.metrics,source:l.details}))}
 const svg='<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(title)+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" font-family="Inter, Arial, Microsoft YaHei, sans-serif"><title>'+esc(title)+'</title><metadata>'+esc(JSON.stringify(meta))+'</metadata><defs>'+defs+'</defs>'+rect(0,0,W,H,0,'white')+group('Heading',hdr)+frame+group('Map',field,'clip-path="url(#extent)"')+fig+group('Map guides',guides)+group('Legend',legend(row,legendY))+group('Measures',stats)+group('Method and credits',foot)+'</svg>'
 return {svg,w:W,h:H,meta,metrics:numbers,method:caption,title}
}
const num1=n=>Number(n.toFixed(1)).toLocaleString('en-US')
const uniq=a=>[...new Set(a)]
export function geo(ctx,layers,meta){
 const ll=([x,y])=>ctx.p.ll(x,y).map(v=>Number(v.toFixed(8)))
 const features=[]
 for(const layer of layers){
  const keys=layer.entries
  for(const g of layer.features){
   let geometry
   if(g.poly?.length>2){
    const ring=g.poly.map(ll)
    const dir=ring.reduce((v,p,i)=>{let q=ring[(i+1)%ring.length];return v+p[0]*q[1]-p[1]*q[0]},0)
    if(dir<0)ring.reverse()
    geometry={type:'Polygon',coordinates:[[...ring,ring[0]]]}
   }else if(g.seg)geometry={type:'LineString',coordinates:g.seg.map(ll)}
   else if(g.pt)geometry={type:'Point',coordinates:ll(g.pt)}
   if(geometry)features.push({type:'Feature',properties:{layer:layer.k,band:keys[g.i].label,...g.props},geometry})
  }
  if(layer.arcs)features.push({type:'Feature',properties:{layer:layer.k,solar_observations:layer.arcs},geometry:{type:'Point',coordinates:ll(ctx.origin)}})
 }
 return {type:'FeatureCollection',attribution:'© OpenStreetMap contributors · ODbL',...meta,features}
}
