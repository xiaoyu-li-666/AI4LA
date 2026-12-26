import {groups,density,len,dist,sum,mid,opportunity,mesh,distanceField,bandRoads,splitByGrid,relief,ring} from './spatial.mjs'
import {names,tintName} from './catalog.mjs'
import {buildingHeight,solarPosition} from '../solar-engine.mjs'
import {center,offsetAt} from './sources.mjs'
import {hhmm} from './parameters.mjs'

const num=(v,n=0)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}):'—'
const pct=(n,d)=>d?num(100*n/d,1)+'%':'—'
const km=m=>num(m/1000,2)+' km'
const ha=m=>num(m/1e4,2)+' ha'
const entry=(label,ink,details={})=>({label,ink,...details})
const grays=['#ececea','#d6d7d5','#afb1af','#777978','#464948']
const fill=['#eeeeec','#d0d2cf','#a7a9a7','#727574','accent']
const bins=(labels,colors=fill)=>labels.map((v,i)=>entry(v,colors[i]))
const family=(items,fn)=>items.map((f,i)=>({i,...fn(f,i)}))
const simple=f=>({...(f.poly?{poly:f.poly}:f.seg?{seg:f.seg}:{pt:f.pt}),props:{osm_id:f.id,category:f.cat,name:f.t?.name,...(f.walkSec!=null?{walk_seconds:f.walkSec}:{}),...(f.a?{area_m2:f.a}:{}),...(f.len?{metres:f.len}:{})}})
const median=a=>{if(!a.length)return null;a.sort((p,q)=>p-q);return (a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2}
function limits(min,max,u){
 return [min?'≥ '+min+u:'',max?'≤ '+max+u:''].filter(Boolean).join(' · ')
}
function cut(value,breaks){
 if(value==null||!Number.isFinite(value))return breaks.length+1
 const i=breaks.findIndex(b=>value<b)
 return i<0?breaks.length:i
}
function tagRows(ctx,[key,val]){
 const categories=key==='building'?[ctx.buildings]:key==='highway'?[ctx.roads,ctx.pois]:[ctx.pois,ctx.land,ctx.buildings,ctx.roads]
 const used=new Set(),rows=[]
 for(const a of categories)for(const f of a){
  if(f.t?.[key]!==val||(!f.seg&&used.has(f.id)))continue
  used.add(f.id);rows.push(f)
 }
 return rows
}
export function mapped(k,ctx,s){
 let rows=k==='tag'?tagRows(ctx,s.tag):groups(ctx,k,s),method=[],metrics=[],features=[],entries=[]
 const title=names[k]
 if(s.near){
  const {target,tag,d,away}=s.near
  let ref=groups(ctx,target,{...s,classes:target==='roads'?['major']:[],parks:!!s.near.park,tags:tag?[['amenity',tag]]:[],cats:[]})
  const measure=distanceField(ref,d)
  rows=rows.filter(f=>(measure(f.pt||(f.seg?mid(f.seg):mid([f.poly[0],f.poly[Math.floor(f.poly.length/2)]])))<=d)!==away)
  method.push((away?'Beyond ':'Within ')+d+' m of '+(s.near.park?'OSM parks':tag||names[target])+'. Straight-line distance at POIs, segment midpoints or a polygon chord midpoint. References clipped at site boundary.')
 }
 if(s.byFoot&&['poi','transit','green','tag','buildings'].includes(k)){
  const network=ctx.walk(s),budget=60*Math.max(...s.minutes)
  const total=rows.length
  rows=rows.flatMap(f=>{
   const pts=f.poly||f.seg||[f.pt]
   let best=Infinity
   for(const pt of pts)best=Math.min(best,network.seconds(pt))
   return best<=budget?[{...f,walkSec:best}]:[]
  })
  if(!rows.length&&total)throw Error('No matching destinations could be connected within '+budget/60+' min. Try a longer walk. Missing entrances or links can affect results.')
  method.push('Within '+budget/60+' min on the walk graph at '+s.speed+' m/s from the snapped center. Includes the last link to a node or closest mapped boundary vertex (≤ 80 m). Entrances and barriers unverified.')
 }
 if(!rows.length)throw Error('No matching '+(k==='tag'?s.tag.join('='):title.toLowerCase())+' in these mapped features. Missing records do not imply absence.')
 if(k==='buildings'||k==='height'){
  const known=rows.filter(f=>f.height!=null)
  const heights=rows.map(f=>f.height).filter(v=>v!=null)
  const hgroup=bins(['< 6 m','6–15 m','15–30 m','30–60 m','≥ 60 m'])
  hgroup.push(entry('Unreported','#ededeb',{pattern:'diagonal'}))
  entries=k==='buildings'?[entry('Footprints','#565957')]:hgroup
  features=rows.map(f=>({...simple(f),i:k==='height'?cut(f.height,[6,15,30,60]):0,props:{...simple(f).props,height_m:f.height,height_source:buildingHeight(f.t,s.floor).kind}}))
  metrics=k==='buildings'?[[num(rows.length),'Footprints'],[pct(sum(rows,f=>f.a),ctx.surface),'Site coverage'],[num(median(rows.filter(f=>f.whole).map(f=>f.a)))+' m²','Median whole area']]:
   [[num(known.length)+' / '+num(rows.length),'Known or inferred'],[num(median(heights),1)+(heights.length?' m':''),'Median height'],[num(rows.length-known.length),'Unreported']]
  const condition=[limits(s.minHeight,s.maxHeight,' m'),limits(s.minArea,s.maxArea,' m²')].filter(Boolean).join(' · ')
  if(condition)method.push(condition)
  method.push(k==='buildings'?'Clipped footprint areas summed. Overlaps can double count.':'OSM height or levels × '+s.floor+' m. Missing heights stay unknown.')
 }else if(k==='roads'||k==='paths'){
  const classes=['major','collector','local','foot'].filter(cat=>rows.some(f=>f.cat===cat))
  entries=classes.map(v=>entry(tintName[v],({major:'accent',collector:'#656766',local:'#999b99',foot:k==='paths'?'accent':'#989b99'})[v],{line:({major:3.4,collector:2.2,local:1.18,foot:k==='paths'?2.1:.92})[v],dash:v==='foot'&&k!=='paths'?'2 2':null}))
  features=rows.map(f=>({...simple(f),i:classes.indexOf(f.cat)}))
  metrics=[[km(len(rows)),'Centerline length'],[num(new Set(rows.map(r=>r.id)).size),'Mapped ways'],[num(len(rows)*1000/ctx.surface,1),'km / km²']]
  method.push(k==='roads'?'OSM highway tags grouped by class. No traffic volume inferred.':'Tagged footways, steps, paths and cycleways. Check local access and barriers.')
 }else if(['land','green','water'].includes(k)){
  const classes=['Green','Water','Residential','Commercial','Institutional','Industrial','Other','Stream'].filter(cat=>rows.some(f=>(f.cat||'Stream')===cat))
  entries=classes.map(v=>entry(tintName[v]||'Waterway',k==='land'?({Green:'#c2c5c0',Water:'#999d9b',Residential:'#dedfdd',Commercial:'accent',Industrial:'#b1b3b0',Institutional:'#cbccca',Other:'#eee',Stream:'#626765'})[v]:v==='Stream'?'#767976':k==='water'?'#a6acab':'accent',{pattern:({Green:'dots',Water:'waves',Residential:'diagonal',Institutional:'cross',Industrial:'diag2'})[v],line:v==='Stream'?2.2:null}))
  features=rows.map(f=>({...simple(f),i:classes.indexOf(f.cat||'Stream')}))
  const area=sum(rows,f=>f.a||0)
  metrics=[[ha(area),'Mapped area'],[pct(area,ctx.surface),'Share · summed'],k==='water'?[km(len(rows.filter(f=>f.seg))),'Waterways']:[num(rows.length),'Mapped polygons']]
  method.push('OSM closed ways, not legal zoning. Overlap possible. Complex multipolygons may be missing.'+(k==='water'?' Lines carry no area.':''))
 }else if(k==='poi'||k==='transit'||k==='tag'){
  const classes=k==='tag'?[s.tag.join('=')]:['Food','Retail','Health','Education','Transit','Other'].filter(v=>rows.some(f=>f.cat===v))
  entries=classes.map((v,i)=>entry((tintName[v]||v)+' · '+(k==='tag'?rows.length:rows.filter(r=>r.cat===v).length),!i?'accent':grays[[3,4,2,3,4,2][i]],{shape:['dot','square','cross','triangle','diamond','ring'][i]}))
  features=rows.map(f=>({...simple(f),i:k==='tag'?0:classes.indexOf(f.cat),props:{...simple(f).props,osm_value:k==='tag'?s.tag.join('='):f.t?.amenity||f.t?.shop||f.t?.public_transport||f.t?.highway||f.t?.tourism}}))
  metrics=[[num(k==='tag'?new Set(rows.map(f=>f.id)).size:rows.length),k==='tag'?'Unique features':'Mapped nodes'],[num(classes.length),'Categories'],[num(rows.filter(f=>f.t?.name).length),'With a name']]
  if(s.tags?.length)method.push(s.tags.map(t=>t.join('=')).join(' · '))
  method.push(k==='tag'?'Exact tag match within loaded OSM nodes and ways.':k==='transit'?'OSM stop and platform nodes. A station may have several, no timetable.':'Tagged point nodes. Area-only amenities excluded. This is not a business census.')
 }
 return {k,title,features,entries,method,metrics}
}
function gridded(k,ctx,s){
 let features=[],entries=[],metrics=[],method=[],cells
 if(k==='stopbuffer'){
  const stops=groups(ctx,'transit',s),d=s.buffer||300,step=Math.max(5,Math.ceil(Math.sqrt(ctx.p.w*ctx.p.h/14000)))
  const measure=distanceField(stops,d),grid=mesh(ctx,step)
  cells=grid.items.filter(c=>measure(c.pt)<=d)
  if(!cells.length)throw Error('No sampled cell is within range of a mapped stop.')
  entries=[entry('≤ '+d+' m','#c7cac6'),entry('Stop','accent',{shape:'diamond'})]
  features=cells.map(c=>({poly:c.poly,i:0,props:{within_m:d}})).concat(stops.map(f=>({...simple(f),i:1})))
  const a=sum(cells,c=>c.area)
  metrics=[[pct(a,sum(grid.items,g=>g.area)),'Sampled coverage'],[ha(a),'Area in range'],[num(stops.length),'Stop nodes']]
  method.push('Straight-line distance to OSM transit points inside this site. '+step+' m cells by center, overlaps counted once. Not network travel time.')
 }else if(['density','poigrid','streetgrid'].includes(k)){
  const pois=groups(ctx,'poigrid',s)
  if((k==='density'&&!ctx.buildings.length)||(k==='streetgrid'&&!ctx.roads.length)||(k==='poigrid'&&!pois.length))throw Error('No mapped inputs for this grid. A layer of zeros would be misleading.')
  const g=density(ctx,s.grid,k,pois)
  cells=g.items
  const coverage=k==='density',road=k==='streetgrid'
  const breaks=coverage?[.2,.4,.6,.8]:road?[10,25,50,75]:[1,2,4,8]
  entries=bins(coverage?['< 20%','20–40%','40–60%','60–80%','≥ 80%']:road?['< 10','10–25','25–50','50–75','≥ 75']:['0','1','2–3','4–7','≥ 8'])
  const format=x=>coverage?pct(x,1):num(x,road?1:0)
  if(coverage&&s.filterCover){
   cells=cells.filter(c=>s.filterCover==='lt'?c.v<s.cover:c.v>=s.cover)
   if(!cells.length)throw Error('No grid cells match the requested coverage.')
   method.push('Coverage '+(s.filterCover==='lt'?'< ':'≥ ')+pct(s.cover,1))
  }
  features=cells.map(c=>({poly:c.poly,i:cut(c.v,breaks),props:{[coverage?'building_coverage':road?'street_km_per_km2':'node_count']:c.v}}))
  metrics=[[s.grid+' m','Cell size'],[num(cells.length),'Cells'],[format(Math.max(...cells.map(c=>c.v))),coverage?'Peak coverage':road?'Peak km / km²':'Peak nodes / cell']]
  method.push(coverage?'Summed footprint area / grid cell area. Overlapping buildings count separately.':road?'Centerline km / km² in each cell. Small edge cells can magnify values.':'Count of tagged POI nodes per cell, not measured visitation.')
 }else if(k==='noise'){
  if(!ctx.roads.some(r=>r.cat!=='foot'))throw Error('No vehicle road classes available for proximity screening.')
  const g=bandRoads(ctx,s.widths)
  cells=g.items
  entries=bins(['Beyond','Arterial · '+s.widths[0]+' m','Collector · '+s.widths[1]+' m','Local · '+s.widths[2]+' m'],['#eeeeec','accent','#858786','#c1c4c0'])
  features=cells.map(c=>({poly:c.poly,i:c.v,props:{road_band:entries[c.v].label}}))
  metrics=[[pct(cells.filter(c=>c.v).length,cells.length),'Within a band'],[pct(cells.filter(c=>c.v===1).length,cells.length),'Arterial band'],[g.step+' m','Cell size']]
  method.push('Traffic noise screening by road distance. Highest road class wins. Scenario only, not measured dB.')
 }else if(k==='gap'){
  const targets=groups(ctx,'green',s),g=mesh(ctx,Math.max(10,Math.min(40,Math.round(s.grid/4)))),field=distanceField(targets,s.gap)
  cells=g.items
  entries=[entry('≤ '+s.gap+' m','#d1d3cf'),entry('Beyond '+s.gap+' m','accent'),entry('Green space','#686d68',{pattern:'dots'})]
  features=cells.map(c=>{const d=field(c.pt);return {poly:c.poly,i:d===0?2:d>s.gap?1:0,props:{in_gap:d>s.gap}}})
  metrics=[[pct(features.filter(f=>f.i===1).length,cells.length),'Beyond threshold'],[s.gap+' m','Straight-line limit'],[num(targets.length),'Green polygons']]
  method.push('Distance to mapped green polygons within site. No entrance or street routing. Edge gaps may be overstated.')
 }else{
  const g=opportunity(ctx,s)
  cells=g.items
  entries=bins(['0 / excluded','1 factor','2 factors','3 factors'],['#ecece9','#d3d5d2','#8f9291','accent'])
  features=cells.map(c=>({poly:c.poly,i:c.v,props:{screen_score:c.v,building_coverage:c.coverage}}))
  metrics=[[num(cells.filter(c=>c.v===3).length),'All 3 factors'],[num(cells.filter(c=>c.v>=2).length),'≥ 2 factors'],[s.grid+' m','Cell size']]
  method.push('One point each for > '+s.gap+' m to green, ≤ 100 m to a path, ≥ '+pct(s.cover,1)+' built coverage.','Excludes centers on mapped buildings, water or green. No ownership, feasibility or demand data.')
 }
 if(ctx.radius)method.push('Grid cells selected by center. Clipped to the study disk.')
 return {k,title:names[k],features,entries,method,metrics}
}
function network(k,ctx,s){
 const station=k==='access',net=ctx.walk(s,station),mins=[...s.minutes].sort((a,b)=>b-a),n=mins.length
 const entries=mins.map((m,i)=>entry('≤ '+m+' min',i===n-1?'accent':grays[Math.round(1+2.6*i/(n-1))],{line:1.8+1.4*(i+1)/n}))
 const features=[],lengths=[]
 for(const [i,m] of mins.entries()){
   const subset=net.reach.filter(e=>e.min===m)
   lengths.push(len(subset))
   for(const f of subset)features.push({i,seg:f.seg,props:{within_min:m,metres:f.len}})
 }
 entries.push(entry(station?'Stop':'Origin','#5a5e5d',{shape:station?'diamond':'ring'}))
 const pts=station?net.seeds:[{pt:net.start}]
 for(const pt of pts)features.push({pt:pt.pt,i:n,props:{osm_id:pt.id,snap_m:pt.snap??net.snap}})
 const metrics=[[km(lengths[0]),'Reachable links'],[mins[0]+' min','Time budget'],station?[num(net.seeds.length)+' / '+num(net.transit.length),'Stops snapped']:[num(net.snap)+' m','Origin snap']]
 const method=[s.speed+' m/s · '+(station?'Multi-source walk to stops. Vertex links ≤ 80 m included. No waiting or riding time.':'Nearest walkable vertex to the center. Length sums all reachable network links.'),
 'OSM connectivity, clipped at site boundary. No crossing delays. Intervals are cumulative.']
 return {k,title:names[k],features,entries,method,metrics}
}

function solarPath(ctx,s){
 const [lat,lon]=center(ctx.b),year=s.day.slice(0,4)
 const dates=uniq([s.day,year+'-06-21',year+'-12-21',year+'-03-20'])
 const arcs=dates.map(day=>{
  const {zone,offset}=offsetAt(ctx.site,day,'12:00',s.offset)
  const points=[]
  for(let m=0;m<1440;m+=5){
   const time=hhmm(m),sun=solarPosition(lat,lon,day+'T'+time,offset)
   if(sun.alt>0)points.push({time,alt:sun.alt,az:sun.az,utc:sun.utc})
  }
  return {day,points,zone,offset}
 })
 const arc=arcs[0],metrics=[[arc.points.length?num(Math.max(...arc.points.map(p=>p.alt)),1)+'°':'—','Peak altitude'],[(arc.points.length/12).toFixed(1)+' h','Sun above horizon'],[num(lat,3)+'°','Latitude']]
 const entries=arcs.map((a,i)=>entry(a.day,i?grays[5-i]:'accent',{dash:[null,'6 3','2 4','8 3 2 3'][i],line:i?1.6:3}))
 const method=['Polar sky diagram · true north up · zenith at center · 5 min samples. '+arc.zone+'.','Astronomical horizon at site center, without obstruction or weather. Not a ground trajectory.']
 return {k:'sunpath',title:names.sunpath,arcs,entries,metrics,features:[],method}
}
const uniq=a=>[...new Set(a)]
function environment(k,ctx,s,models){
 const model=models[0],lidar=!!model.project
 const entries=[],features=[],method=[],metrics=[]
 const cells=model.cells.map((c,i)=>({...c,i,pt:[(c.x0+c.x1)/2,(c.y0+c.y1)/2]})).filter(c=>ctx.inside(c.pt))
 if(!cells.length)throw Error('No output samples fall within the site. Reduce the model grid size.')
 const times=models.map(v=>v.opts.local.split('T')[1])
 const prefix=lidar?'3DEP '+model.year:'OSM buildings'
 const useShade=k==='shade'||k==='walkshade'
 if(useShade&&models.some(v=>v.sun.alt<=0))throw Error('The sun is below the horizon at '+times.filter((_,i)=>models[i].sun.alt<=0).join(', ')+'. Pick a daylight time.')
 if(useShade)method.push(s.day+' · '+times.join(' / ')+' · UTC'+(model.opts.offset>=0?'+':'')+model.opts.offset+' · '+prefix+' · '+model.opts.grid+' m grid · '+s.eye+' m eye')
 else method.push(prefix+' · '+model.opts.grid+' m output grid')
 if(k==='walkshade'){
  const net=ctx.walk(s),budget=Math.max(...s.minutes),routes=net.reach.filter(v=>v.min===budget)
  const {length,valid,output,atTime}=splitByGrid(routes,models,s.only)
  if(!valid)throw Error('No comparable outdoor street samples at these times. Check height coverage.')
  if(s.only==='change'&&times.length<2)throw Error('Choose two or more times to compare changes.')
  const keys=s.only?[s.only]:['sun','shade',...(times.length>1?['change']:[]),'unknown']
  const labels={sun:times.length>1?'Sun at all times':'Sunlit',shade:times.length>1?'Shade at all times':'Shade',change:'Varies',unknown:'No sample'}
  for(const status of keys)entries.push(entry(labels[status],s.only||status==='sun'?'accent':status==='shade'?'#646765':status==='change'?'#a6aaa6':'#d4d5d3',{line:status==='unknown'?1.3:2.7,dash:status==='unknown'?'2 3':null}))
  for(const f of output)features.push({...f,i:keys.indexOf(f.props.status)})
  features.push({i:entries.length,pt:net.start,props:{origin:true}})
  entries.push(entry('Origin','#5e6261',{shape:'ring'}))
  const focus=s.only||'sun'
  metrics.push([km(length[focus]),labels[focus]],[km(valid),'Comparable links'],[km(length.unknown),'Excluded'])
  method.push(budget+' min walk · '+s.speed+' m/s · Street lengths by cell. Shade share '+times.map((t,i)=>t+' '+pct(atTime[i],valid)).join(' / ')+'.')
  method.push('Street centerlines, not measured sidewalks. Excludes buildings and unknown cells across all times. Snap '+num(net.snap)+' m.')
 }else{
  const values=['slope','dtm','aspect','ndsm'].includes(k)?relief(model,k):null
  const valid=values?cells.map(c=>values[c.i]).filter(v=>v!=null).sort((a,b)=>a-b):[]
  const outside=cells.filter(c=>!c.building)
  let paint
  if(k==='shade'){
   if(s.only==='change'&&times.length<2)throw Error('Choose at least two daylight times to compare changes.')
   const keys=s.only?[s.only]:['sun','shade',...(times.length>1?['change']:[]),'unknown','building']
   const labels={sun:times.length>1?'All sun':'Sunlit',shade:times.length>1?'All shade':'Shade',change:'Varies',unknown:'Unknown',building:'Building'}
   for(const key of keys)entries.push(entry(labels[key],s.only?'accent':({sun:'#eeefed',shade:'#696d6c',change:'accent',unknown:'#e2e3e2',building:'#bdc0bd'})[key],key==='unknown'?{pattern:'diagonal'}:{}))
   let sun=0,shade=0,change=0
   paint=c=>{
    const track=models.map(m=>m.cells[c.i].shadow)
    const status=c.building?'building':track.some(v=>!['sun','shade'].includes(v))?'unknown':track.every(v=>v==='sun')?'sun':track.every(v=>v==='shade')?'shade':'change'
    if(status==='sun')sun++
    if(status==='shade')shade++
    if(status==='change')change++
    return [keys.indexOf(status),{status,states:track.join('/')}]
   }
   const painted=cells.map(paint),den=sun+shade+change
   if(!den)throw Error('No known outdoor shadow samples here.')
   const byIndex=new Map(cells.map((c,j)=>[c.i,painted[j]]));paint=c=>byIndex.get(c.i)
   metrics.push([pct(shade,den),labels.shade],[pct(sun,den),labels.sun],[num(outside.length-den),'Unknown outdoor'])
   method.push('Share of known outdoor samples. Varies means the sampled times disagree. No thermal estimates.')
  }else if(k==='svf'){
   entries.push(...bins(['0–.2','.2–.4','.4–.6','.6–.8','.8–1'],grays.slice().reverse()),entry('No data','#e0e0de',{pattern:'dots'}),entry('Buildings','#fff'))
   const vals=outside.filter(c=>c.svf!=null)
   if(!vals.length)throw Error('No valid outdoor sky-view samples.')
   metrics.push([num(sum(vals,c=>c.svf)/vals.length,3),'Mean sky factor'],[num(vals.length),'Outdoor points'],[num(vals.filter(c=>c.uncertain||c.unknownDirections).length),'Uncertain'])
   paint=c=>[c.building?6:cut(c.svf,[.2,.4,.6,.8]),{svf:c.svf,lower:c.svfLow,uncertain:!!(c.uncertain||c.unknownDirections),building:c.building}]
   method.push('72 directions · 500 m search · missing obstructions can bias visible sky high.')
  }else if(k==='canopy'){
   entries.push(...bins(['Below 2 m','Candidate ≥ 2 m','Building','Missing'],['#f0f0ee','accent','#aaadaa','#e1e2e1']))
   paint=c=>[c.building?2:c.hag==null?3:c.tallProxy?1:0,{candidate:c.tallProxy,above_ground_m:c.hag,building:c.building}]
   const v=outside.filter(c=>c.hag!=null)
   if(!v.length)throw Error('No valid non-building height samples here.')
   metrics.push([pct(v.filter(c=>c.tallProxy).length,v.length),'Tall object share'],[num(v.length),'Outdoor samples'],['2 m','Height threshold'])
   method.push('Tall surfaces outside OSM footprints may include vegetation or structures. Not classified canopy.')
  }else{
   if(!valid.length)throw Error('No valid terrain samples for '+names[k]+'.')
   const unit=k==='slope'||k==='aspect'?'°':' m'
   const quantiles=[.2,.4,.6,.8].map(q=>valid[Math.floor((valid.length-1)*q)])
   const breaks=k==='slope'?[2,5,10,20]:k==='aspect'?[45,135,225,315]:k==='ndsm'?[2,6,15,30]:uniq(quantiles)
   const labels=k==='aspect'?['N','E','S','W']:['< '+num(breaks[0],1)+unit,...breaks.slice(1).map((n,i)=>num(breaks[i],1)+'–'+num(n,1)), '≥ '+num(breaks.at(-1),1)+unit]
   entries.push(...bins(labels,k==='dtm'?grays:fill),entry('No data','#e8e8e6',{pattern:'dots'}))
   paint=c=>{
    const v=values[c.i],i=v==null?entries.length-1:k==='aspect'?cut(v,breaks)%4:cut(v,breaks)
    return [i,{[k]:v,units:unit.trim()}]
   }
   if(k==='aspect')metrics.push([num(valid.length),'Valid directions'],['0°','North'],['90°','East'])
   else metrics.push([num(valid[0],1)+unit,'Low'],[num(median(valid),1)+unit,'Median'],[num(valid.at(-1),1)+unit,'High'])
   method.push(k==='dtm'?'Bare earth. Local vertical datum, quintile breaks.':k==='ndsm'?'Surface minus terrain, independent of building tags.':'Centered terrain differences. Edge and missing cells excluded.'+(k==='aspect'?' Flats have no aspect.':''))
  }
  for(const c of cells){
   const [i,props]=paint(c);if(i<0)continue
   const poly=ctx.polyCut([[c.x0,c.y0],[c.x1,c.y0],[c.x1,c.y1],[c.x0,c.y1]])
   features.push({poly,i,props})
  }
 }
 method.push(lidar?model.project+' · DTM + DSM. OSM masks may differ in date.':'OSM heights or levels × '+s.floor+' m. Missing heights unresolved. Flat terrain, buildings only.')
 return {k,title:names[k],entries,metrics,method,features,modelSource:lidar?'USGS 3DEP '+model.year:'OSM height model',details:{grid:model.opts.grid,zone:model.opts.zone,offset:model.opts.offset,source:model.source||model.sourceDate,project:model.project,items:model.items,crs:model.crs,solar:models.map(m=>m.sun)}}
}
export function computeLayer(k,ctx,s,models){
 if(models)return environment(k,ctx,s,models)
 if(k==='sunpath')return solarPath(ctx,s)
 if(['walk','access'].includes(k))return network(k,ctx,s)
 if(['stopbuffer','density','poigrid','streetgrid','gap','noise','opportunity'].includes(k))return gridded(k,ctx,s)
 return mapped(k,ctx,s)
}
