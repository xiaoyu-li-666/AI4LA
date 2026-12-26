import {defaults,needsModel,catalog} from './catalog.mjs'
import {sheetsFor} from './recipes.mjs'
import {modelOf} from './calculate.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const modelParams=['day','times','eye','model','resolution','offset','floor','cap']
const walkParams=['speed','minutes']
const gridParams=['grid','gap','cover']
const filterParams=['near','buffer','minHeight','maxHeight','minArea','maxArea','parks','classes','uses','cats','tags','tag','filterCover','only','bike','byFoot','widths']
export function combineSheets(rows,site){
 if(rows.length<2)throw Error('Select at least two maps to overlay.')
 const kinds=rows.flatMap(r=>r.kinds)
 if(kinds.length>6)throw Error('An overlay supports up to six layers. Choose fewer maps or separate outputs.')
 if(new Set(kinds).size!==kinds.length)throw Error('Selected maps repeat a layer. Keep these versions separate.')
 const joined={...rows[0],kinds};delete joined.title
 const modeled=rows.filter(s=>s.kinds.some(needsModel))
 const providers=new Set(modeled.flatMap(s=>s.kinds.filter(needsModel).map(k=>modelOf(k,s,site))))
 if(providers.size>1)throw Error('OSM and LiDAR model maps require separate sheets. Choose compatible model layers for an overlay.')
 const transfer=(rows,keys)=>{for(const key of keys){const values=rows.map(r=>r[key]).filter(v=>v!=null);if(values.length>1&&!values.every(v=>eq(v,values[0])))throw Error('Selected maps use different '+key+' settings. Keep separate or match their settings.');if(values.length)joined[key]=values[0]}}
 transfer(modeled,modelParams.filter(k=>k!=='model'));if(providers.size)joined.model=[...providers][0]
 transfer(rows.filter(s=>s.kinds.some(k=>['walk','access','walkshade'].includes(k))),walkParams)
 transfer(rows.filter(s=>s.kinds.some(k=>['density','poigrid','streetgrid','gap','opportunity'].includes(k))),gridParams)
 for(const k of filterParams){const values=rows.map(r=>r[k]).filter(v=>v!=null&&(!Array.isArray(v)||v.length));if(values.length>1&&!values.every(v=>eq(v,values[0])))throw Error('Selected maps use different '+k+' settings. Keep them separate.');if(values.length)joined[k]=values[0]}
 // Proximity/tag filters apply to the entire composite, not per layer.
 if(rows.some(s=>s.near)&&rows.some(s=>!s.near))throw Error('Distance-filtered maps must remain separate from unfiltered maps.')
 if(joined.near&&kinds.some(k=>!['tag','buildings','height','green','water','poi','transit','land','roads','paths'].includes(k)))throw Error('This distance filter is not supported by every selected layer.')
 joined.appearance=Object.fromEntries(rows.flatMap(r=>r.kinds.map(k=>[k,{accent:r.appearance?.[k]?.accent??r.accent,opacity:r.appearance?.[k]?.opacity??r.opacity,stroke:r.appearance?.[k]?.stroke??r.stroke}])))
 return joined
}
export function selectedSheets(items,settings={},advanced={}){return items.flatMap(item=>sheetsFor(item,settings).map(s=>{const {tag,...params}=advanced;return {...s,...params,...(tag&&s.kinds.includes('tag')?{tag}:{}),...(item.id==='time-shade'||item.id==='lidar-walkshade'?{times:s.times}:{}),...(item.specs.length>1?{model:s.model}:{}),...(item.id.startsWith('lidar-')?{model:'lidar'}:{})}}))}
export function batchPlan(items,base,mode='separate',advanced={},append=true){
 const rows=selectedSheets(items,base.settings,advanced)
 if(!rows.length)throw Error('Choose at least one analysis.')
 let additions=rows
 if(mode!=='separate'){const composite=combineSheets(rows,base.site);additions=mode==='both'?[...rows,composite]:[composite]}
 const list=append?base.list.slice():[];let current
 for(const r of additions){let i=list.findIndex(s=>eq(s,r));if(i<0){i=list.length;list.push(r)}current??=i}
 if(list.length>24)throw Error('Canvas holds up to 24 maps. Remove maps or start a new canvas.')
 return {action:'run',site:base.site,list,current,suite:mode==='separate'||mode==='both',fromGallery:true,pair:additions.length>1}
}
