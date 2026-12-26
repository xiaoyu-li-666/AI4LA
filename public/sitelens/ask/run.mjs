import {spatialSource,surface,getBuildings,same,center} from './sources.mjs'
import {modelOf} from './calculate.mjs'
import {titleFor} from './planner.mjs'

let worker,warm
const samePlan=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function geometryKey(s){
 const {title,base,scale,legend,labels,opacity,stroke,accent,appearance,explicitInk,...rest}=s
 return JSON.stringify(rest)
}
function stop(){worker?.terminate();worker=null;warm=null}
function send(data,note,signal){
 signal.throwIfAborted()
 if(!worker)worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
 return new Promise((resolve,reject)=>{
  function cancel(){stop();reject(signal.reason)}
  function done(f,v){signal.removeEventListener('abort',cancel);f(v)}
  signal.addEventListener('abort',cancel,{once:true})
  worker.onmessage=e=>{
    if(e.data.message){note(e.data.message);return}
    if(e.data.error)done(reject,Error(e.data.error))
    else done(resolve,e.data.product)
  }
  worker.onerror=()=>{stop();done(reject,Error('The calculation could not finish. Try a smaller extent or fewer maps.'))}
  worker.postMessage(data)
 })
}
export async function run(plan,old,signal,note,imported){
 const {site,list}=plan
 const resume=same(old.site?.bounds,site.bounds)&&old.site?.radius===site.radius&&old.site?.label===site.label&&old.site?.fresh===site.fresh&&old.source
 const input=resume?old.source:await spatialSource(site,imported,signal,note)
 signal.throwIfAborted()
 let source=input
 const providers=new Set(list.flatMap(s=>s.kinds.map(k=>modelOf(k,s,site))))
 if(providers.has('lidar')&&!source.surface){
  try{source={...source,surface:await surface(site,signal,note)}}
  catch(e){source={...source,surfaceIssue:e.message}}
 }
 if(providers.has('osm')&&!source.osm){
  try{source={...source,osm:await getBuildings(site,signal,note)}}
  catch(e){source={...source,buildingIssue:e.message}}
 }
 signal.throwIfAborted()
 const results=[],sheets=[],skipped=[]
 let active=0
 for(const [i,sheet] of list.entries()){
  const oi=resume?old.list.findIndex(r=>samePlan(r,sheet)):-1
  const prior=resume?old.list.findIndex(r=>geometryKey(r)===geometryKey(sheet)):-1
  try{
   let product=old.outputs?.[oi]
   if(!product){
    if(source!==warm){
     await send({source,site},note,signal)
     warm=source
    }
    product=await send({index:i,sheet,skipGeo:prior>=0},note,signal)
    if(prior>=0){
     const g=old.outputs[prior]
     product.geo=g.geo;product.compressed=g.compressed
    }
   }
   if(i===plan.current)active=sheets.length
   sheets.push(sheet);results.push(product)
  }catch(e){
   if(signal.aborted||!plan.suite)throw e
   skipped.push(titleFor(sheet)+' · '+e.message)
  }
 }
 if(!results.length)throw Error(skipped[0]||'No source features are available here.')
 return {site,list:sheets,current:active,source,outputs:results,skipped}
}
