import {demoBounds,projector} from './engine.mjs'
const $=s=>document.getElementById(s)
const p=projector(demoBounds)
const fetchJSON=url=>fetch(url).then(r=>r.json())
export function setupPlan(map,tiles){
 const vectors=L.layerGroup(), renderer=L.canvas({padding:.5,pane:'tilePane'})
 const button=$('base')
 let local=true,loaded=false
 function mode(on){
   local=on
   if(on){tiles.remove();vectors.addTo(map)}else{vectors.remove();tiles.addTo(map)}
   button.textContent=on?'Street map':'Houston plan'
   if(on&&!loaded)button.disabled=true
 }
 button.onclick=()=>{if(local)mode(false);else $('demo').click()}
 window.addEventListener('atlas:local',()=>mode(true))
 window.addEventListener('atlas:streets',()=>mode(false))
 map.on('moveend',()=>{if(local&&map.getCenter().distanceTo([29.7605,-95.3645])>650)mode(false)})
 map.attributionControl.setPrefix(false)
 map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>')
 mode(true)
 Promise.all([fetchJSON('demo-buildings-buffer.json'),fetchJSON('demo.json')]).then(([buf,snapshot])=>{
  const buildings=[],roads=[]
  for(const f of [...buf.elements,...snapshot.elements.filter(o=>o.tags?.highway&&o.geometry)]){
    const ll=f.geometry?.filter(Boolean).map(o=>[o.lat,o.lon]);if(!ll?.length)continue
    const building=!!f.tags?.building
    const layer=building?L.polygon(ll,{renderer,weight:.85,color:'#b0b0ae',fillColor:'#f3f3f1',fillOpacity:.9,interactive:false}):L.polyline(ll,{renderer,color:'#d5d5d2',weight:.7,interactive:false})
    vectors.addLayer(layer)
    ;(building?buildings:roads).push(ll.map(pt=>p.xy(...pt)))
  }
  loaded=true;button.disabled=false
  const canvas=$('plan'),ctx=canvas.getContext('2d'),box=document.querySelector('.crossbox')
  function paint(){
   const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return
   const dpr=Math.min(2,devicePixelRatio)
   canvas.width=W*dpr;canvas.height=H*dpr
   const left=box.getBoundingClientRect().left,top=box.getBoundingClientRect().top,scale=box.offsetWidth/p.w
   ctx.scale(dpr,dpr)
   function paths(list,fill,stroke,width,offset=0){
    ctx.beginPath()
    for(const pts of list)pts.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](left+x*scale+offset,top+y*scale+offset*.55))
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()
   }
   paths(roads,null,'#d0d0ce',.8)
   paths(buildings,'#f8f8f7','#c0c0bd',.85)
   ctx.beginPath();ctx.rect(left,top,box.offsetWidth,box.offsetHeight);ctx.clip()
   ctx.fillStyle='#57575018';ctx.fillRect(0,0,W,H)
   paths(buildings,'#dededb','#a2a29e',.8)
   const model=window.atlasModels?.osm
   if(model&&model.b.every((v,i)=>Math.abs(v-demoBounds[i])<1e-6)){
    ctx.fillStyle='#767674'
    for(const c of model.cells)if(!c.building&&c.shadow==='shade')ctx.fillRect(left+c.x0*scale,top+c.y0*scale,(c.x1-c.x0)*scale+.3,(c.y1-c.y0)*scale+.3)
   }
  }
  new ResizeObserver(paint).observe(canvas)
  window.addEventListener('atlas:models',paint);paint()
 }).catch(()=>{mode(false);button.hidden=true})
}
