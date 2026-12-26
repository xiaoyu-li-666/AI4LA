import {makeContext} from './spatial.mjs'
import {computeLayer} from './layers.mjs'
import {draw,geo} from './art.mjs'
import {needsModel,types3d,names} from './catalog.mjs'
import {offsetAt,houston,same} from './sources.mjs'
import {computeSolar,buildingHeight} from '../solar-engine.mjs'
import {terrainModel} from '../lidar-engine.mjs'
export function modelOf(k,s,site){
 if(!needsModel(k))return null
 if(types3d.has(k))return 'lidar'
 return s.model==='auto'?(same(site.bounds,houston.bounds)?'lidar':'osm'):s.model
}
function memo(pool,key,limit,fn){
 if(pool.has(key))return pool.get(key)
 const v=fn()
 if(pool.size>=limit)pool.delete(pool.keys().next().value)
 pool.set(key,v);return v
}
export function job(source,site,notify=()=>{}){
 const ctx=makeContext(source.raw,site),models=new Map(),computed=new Map()
 const model=(k,s)=>{
  const provider=modelOf(k,s,site)
  if(!provider)return
  const lidar=provider==='lidar'
  if(lidar&&!source.surface)throw Error(source.surfaceIssue||'No verified 3DEP coverage for this location.')
  if(!lidar&&!source.osm)throw Error(source.buildingIssue||'No building context available for the solar model.')
  if(!lidar&&!ctx.buildings.some(f=>buildingHeight(f.t,s.floor).h!=null))throw Error('No usable building heights inside the study area. Building footprints alone cannot give a shade or sky-view estimate.')
  const grid=Math.max(s.resolution,Math.ceil(Math.sqrt(ctx.p.w*ctx.p.h/17000)))
  let times=['shade','walkshade'].includes(k)?s.times:[s.times[0]]
  return times.map(time=>{
    const opts={grid,eye:s.eye,floor:s.floor,assume:0,cap:s.cap,local:s.day+'T'+time,...offsetAt(site,s.day,time,s.offset)}
    const key=JSON.stringify([provider,opts])
    return memo(models,key,9,()=>{
      notify('Tracing '+(lidar?'LiDAR':'building')+' geometry · '+time)
      const m=lidar?terrainModel(source.surface,ctx.base.features.buildings.map(f=>f.poly),opts):computeSolar(source.osm,ctx.b,opts)
      if(!lidar&&!m.quality.height&&!m.quality.levels)throw Error('No usable building heights in this area. Building footprints alone cannot give a shade or sky-view estimate.')
      return m
    })
  })
 }
 return async(s,skipGeo=false)=>{
  if(s.near&&s.kinds.some(k=>!['tag','buildings','height','green','water','poi','transit','land','roads','paths'].includes(k)))throw Error('Distance filters currently support point, street and footprint layers. Try “buildings within 200 m of parks”.')
  const {accent,opacity,base,stroke,legend,scale,labels,title,kinds,appearance,explicitInk,...calc}=s
  const layers=kinds.map(k=>{
    notify('Mapping '+names[k].toLowerCase()+'…')
    return memo(computed,JSON.stringify([k,calc]),12,()=>computeLayer(k,ctx,s,model(k,s)))
  })
  const product=draw(ctx,s,layers,source.mode)
  if(!skipGeo){
    const json=new Blob([JSON.stringify(geo(ctx,layers,product.meta))],{type:'application/geo+json'})
    if(typeof CompressionStream==='function')product.compressed=await new Response(json.stream().pipeThrough(new CompressionStream('gzip'))).blob()
    else product.geo=json
  }
  return product
 }
}
