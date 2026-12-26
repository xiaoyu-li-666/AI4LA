import {demoBounds,validateBounds,projector,query} from '../engine.mjs'
import {bufferedBounds} from '../solar-engine.mjs'
import {readCachedDemo,liveLidar} from '../lidar-source.mjs'
import tzlookup from '../vendor/tz.mjs'

export const covers=(b,a)=>a[0]>=b[0]-1e-8&&a[1]>=b[1]-1e-8&&a[2]<=b[2]+1e-8&&a[3]<=b[3]+1e-8
export const same=(b,a)=>b&&a&&b.every((v,i)=>Math.abs(v-a[i])<5.1e-7)
export const center=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2]
export function around(lat,lon,radius,label){
 const d=radius/111195,dx=d/Math.cos(lat*Math.PI/180)
 const bounds=[lat-d,lon-dx,lat+d,lon+dx]
 validateBounds(bounds)
 return {bounds,label,radius}
}
export const houston={bounds:demoBounds,label:'Downtown Houston'}
export const bridge=around(30.3204368,120.1352309,800,'Gongchen Bridge · Hangzhou')
export function knownSite(text){
 if(/拱宸桥|gong\s*chen[g]?\s*(?:bridge|qiao)/i.test(text))return {...bridge}
 if(/^(?:(?:downtown|central)\s+)?houston(?:,?\s+(?:tx|texas|usa|downtown))?$|^(?:美国)?(?:德州)?休斯顿(?:市中心|市区|示例|中心)?$/i.test(text.trim()))return {...houston}
}
export const extracts=[
 {bounds:[29.7467,-95.38025,29.7743,-95.34875],filename:'houston.bin'},
 {bounds:[30.3019,120.1139,30.339,120.1566],filename:'gongchen.bin'}
]
export function offsetAt(site,day,time,manual){
 if(manual!=null)return {zone:'Explicit UTC offset',offset:manual}
 const zone=tzlookup(...center(site.bounds))
 const dtf=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const wall=Date.parse(day+'T'+time+'Z')
 let at=wall
 for(let i=0;i<3;i++){
  const p=Object.fromEntries(dtf.formatToParts(new Date(at)).map(o=>[o.type,o.value]))
  const delta=wall-Date.UTC(+p.year,p.month-1,p.day,+p.hour,+p.minute)
  if(!delta)return {zone,offset:(wall-at)/3600000}
  at+=delta
 }
 throw Error('This local time is skipped by a clock change. Choose another hour or specify UTC offset.')
}
const cached=new Map()
function remember(k,p,max=9){
 if(cached.has(k))return cached.get(k)
 if(cached.size>=max)cached.delete(cached.keys().next().value)
 const value=p().catch(err=>{cached.delete(k);throw err})
 cached.set(k,value)
 return value
}
async function snapshot(f){
 return remember(f,async()=>{
  const r=await fetch(new URL(f,import.meta.url))
  if(!r.ok)throw Error('Cannot read the saved OpenStreetMap extract.')
  const data=f.endsWith('.bin')?await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json():await r.json()
  return validateOSM(data)
 })
}
export function validateOSM(data){
 if(data?.remark)throw Error('The source returned incomplete data. Reduce your area and try again.')
 if(!Array.isArray(data?.elements)||!data.elements.length)throw Error('No mapped features returned. Check the site or load an Overpass JSON extract.')
 return data
}
const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']
export async function osmFetch(q,signal){
 for(const endpoint of endpoints){
  try{
   const timeout=AbortSignal.timeout(48000)
   const r=await fetch(endpoint+'?'+new URLSearchParams({data:q}),{signal:signal?AbortSignal.any([timeout,signal]):timeout})
   if(r.ok)return validateOSM(await r.json())
   if(r.status===429)throw Error('OpenStreetMap is busy. Wait before retrying or load your own extract.')
   if(r.status<500)break
  }catch(err){
   if(signal?.aborted)throw signal.reason
   if(/source returned|No mapped|is busy/.test(err.message))throw err
  }
 }
 throw Error('OpenStreetMap could not be reached. Retry, select a smaller area or import an Overpass JSON file. No substitute site was used.')
}
const lookupCache=new Map()
let last=0
export async function findPlace(place,signal){
 const q=place.trim()
 if(!q||q.length>155)throw Error('Enter a shorter place name, or choose a site on the map.')
 if(lookupCache.has(q))return lookupCache.get(q)
 if(Date.now()-last<1100)await new Promise(ok=>setTimeout(ok,1100-(Date.now()-last)))
 last=Date.now()
 // Only the submitted place string, never the conversation, is sent for geocoding.
 const timeout=AbortSignal.timeout(17500)
 let res
 try{
  res=await fetch('https://photon.komoot.io/api/?'+new URLSearchParams({q,lang:'en',limit:'6'}),{signal:signal?AbortSignal.any([timeout,signal]):timeout})
  if(!res.ok)throw Error()
 }catch{throw Error('Place search is unavailable. Paste latitude, longitude or choose a site on the map.')}
 const data=await res.json(),rows=[]
 for(const {geometry,properties:p} of data.features||[]){
   if(geometry?.type!=='Point')continue
   const [lon,lat]=geometry.coordinates
   const label=[...new Set([p.name,[p.housenumber,p.street].filter(Boolean).join(' '),p.city,p.state,p.country].filter(Boolean))].join(', ')
   if(Number.isFinite(lat)&&Number.isFinite(lon)&&label&&!rows.some(o=>o.label===label&&Math.abs(o.lat-lat)<.002&&Math.abs(o.lon-lon)<.002))rows.push({label,lat,lon})
 }
 if(rows.length)lookupCache.set(q,rows)
 return rows
}
export async function spatialSource(site,imported,signal,note){
 const b=site.bounds;validateBounds(b)
 if(imported&&covers(imported.bounds,b)&&!site.fresh){
  if(/^Imported/.test(imported.mode)||same(b,imported.bounds))return {raw:validateOSM(imported.raw),mode:imported.mode}
 }
 if(!site.fresh&&covers(demoBounds,b))return {raw:await snapshot('../demo.json'),mode:'Houston · OSM snapshot'}
 const local=extracts.find(e=>covers(e.bounds,b))
 if(!site.fresh&&local)return {raw:await snapshot(local.filename),mode:'OSM area extract'}
 note('Reading OpenStreetMap features…')
 const raw=site.fresh?await osmFetch(query(b),signal):await remember('osm:'+b.join(','),()=>osmFetch(query(b),signal))
 return {raw,mode:'Live Overpass query'}
}
export async function getBuildings(site,signal,note){
 const b=site.bounds,buf=bufferedBounds(b)
 if(!site.fresh&&covers(demoBounds,b))return snapshot('../demo-buildings-buffer.json')
 const x=extracts.find(e=>covers(e.bounds,buf))
 if(!site.fresh&&x)return snapshot(x.filename)
 note('Reading the 500 m building context…')
 return remember('build:'+b.join(','),()=>osmFetch('[out:json][timeout:35];way[building]('+buf.join(',')+');out geom;',signal))
}
export const inUS=b=>[[24,-125,50,-66],[17,-68,19,-64],[18,-161,23,-154],[51,-180,72,-129]].some(box=>covers(box,b))
export async function surface(site,signal,note){
 const b=site.bounds
 if(!site.fresh&&same(demoBounds,b))return remember('demo-lidar',()=>readCachedDemo())
 if(!inUS(b))throw Error('USGS 3DEP does not cover this location. For shade or sky view, choose the OSM building model instead.')
 const p=projector(b)
 if((p.w+1000)*(p.h+1000)>15e6)throw Error('3DEP needs a smaller study area with room for a 500 m buffer.')
 return remember('lidar:'+b.join(','),()=>liveLidar(b,msg=>{signal.throwIfAborted();note(msg)}))
}
