import {spatialSource,extracts,covers,around} from './ask/sources.mjs'

// A file URL cannot identify a website to the public tile server.
let useVectors=!/^https?:$/.test(location.protocol)
export function streetLayer(){
 const group=L.layerGroup()
 let activeMap,timer,revision=0,previous,renderer
 const lines=L.layerGroup()
 const label=L.DomUtil.create('div','leaflet-bar')
 label.style.cssText='position:absolute;bottom:32px;left:12px;background:white;padding:5px 9px;z-index:500;font:12px sans-serif;pointer-events:none'
 function message(text){label.textContent=text;label.hidden=!text}
 async function draw(){
  const map=group._map
  if(!map||!map.getCenter())return
  const id=++revision,{lat,lng}=map.getCenter()
  const saved=extracts.find(x=>covers(x.bounds,[lat,lng,lat,lng]))
  if(previous&&covers(previous,[lat,lng,lat,lng]))return
  previous=null
  lines.clearLayers()
  if(!saved&&map.getZoom()<15)return message('Zoom in to view streets')
  const bounds=saved?.bounds||around(lat,lng,1100).bounds
  try{
   message('Loading streets…')
   const queryBounds=saved?around((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2,1200).bounds:bounds
   const {raw}=await spatialSource({bounds:queryBounds},null,null,()=>{})
   if(id!==revision||!group._map)return
   renderer??=L.canvas({pane:'tilePane',padding:.3})
   for(const {tags:t,geometry:g} of raw.elements){
    if(!g||!t)continue
    const road=t.highway,water=t.natural==='water'||t.waterway,park=t.leisure==='park'
    if(!(road||water||park||t.building))continue
    const pts=g.filter(Boolean).map(o=>[o.lat,o.lon])
    if(pts.length<2)continue
    const linear=road||t.waterway
    const color=water?'#a9c9da':park?'#c5d7ba':road?'#adaba6':'#c2c0ba'
    const shape=linear?L.polyline:L.polygon
    shape(pts,{renderer,interactive:false,color,weight:linear?1.5:.65,fillColor:t.building?'#deddd9':color,fillOpacity:.85}).addTo(lines)
   }
   previous=bounds
   message(lines.getLayers().length?'':'No streets mapped here')
  }catch(err){console.warn(err.message);if(id===revision)message('Street data unavailable · Check connection or try Houston demo')}
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(draw,450)}
 function fallback(){
  const map=group._map
  if(!map||group.hasLayer(lines))return
  useVectors=true
  group.clearLayers()
  group.addLayer(lines)
  map.getContainer().append(label)
  activeMap=map;map.on('moveend',schedule)
  map.whenReady(schedule)
 }
 group.on('add',()=>{
  if(useVectors)return fallback()
  const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,keepBuffer:0,updateWhenIdle:true,referrerPolicy:'strict-origin-when-cross-origin'
  })
  layer.once('tileerror',()=>setTimeout(fallback,0))
  group.addLayer(layer)
 })
 group.on('remove',e=>{
  activeMap?.off('moveend',schedule)
  clearTimeout(timer);revision++;previous=null
  label.remove();lines.clearLayers();group.clearLayers()
 })
 return group
}

