import {streetLayer} from '../streets.mjs'
import {$,q,el,icon} from './ui.mjs'
import {findPlace,knownSite,houston,same,center} from './sources.mjs'
import {validateBounds} from '../engine.mjs?v=81'

// Match the initial rectangular extent used by the map's address search.
export function addressSite(lat,lon,label){
 const dy=.004,dx=dy/Math.cos(lat*Math.PI/180)
 const bounds=[lat-dy,lon-dx,lat+dy,lon+dx]
 validateBounds(bounds)
 return {bounds,label}
}
export async function lookup(query,signal){
 const value=query.trim()
 const point=value.match(/^([+-]?\d{1,2}(?:\.\d+)?)\s*[,，]\s*([+-]?\d{1,3}(?:\.\d+)?)$/)
 if(point)return [addressSite(+point[1],+point[2],point[1]+', '+point[2])]
 const saved=knownSite(value)
 if(saved)return [saved]
 const places=await findPlace(value,signal)
 return places.flatMap(({lat,lon,label})=>{
  try{return [addressSite(lat,lon,label)]}catch{return []}
 })
}

// The vector plan is the Houston sample. A new site gets a preview at
// its own latitude, longitude and extent, sharing the study map's tiles.
function scene(selected){
 const frame=q('.crossbox'),caption=q('span',frame),backdrop=$('siteScene')
 let mini,scheduled
 function render(){
  if(!$('top').clientWidth)return
  const site=selected(),demo=same(site.bounds,houston.bounds)
  caption.textContent=demo?'Houston demo':site.label
  caption.title=site.label
  frame.setAttribute('aria-label','Open '+site.label+' on the map')
  frame.style.removeProperty('width');frame.style.removeProperty('height')
  $('plan').hidden=!demo;backdrop.hidden=demo
  frame.classList.toggle('placed',!demo)
  if(demo||!window.L)return
  if(!mini){
   mini=L.map('homePreview',{attributionControl:false,zoomControl:false,keyboard:false,
    dragging:false,touchZoom:false,boxZoom:false,doubleClickZoom:false,scrollWheelZoom:false,
    zoomAnimation:false,fadeAnimation:false,zoomSnap:0})
   streetLayer().addTo(mini)
  }
  const [s,w,n,e]=site.bounds
  const tl=mini.project([n,w],0),br=mini.project([s,e],0),dims=br.subtract(tl)
  const scale=Math.min(frame.offsetWidth/dims.x,frame.offsetHeight/dims.y,2**19)
  frame.style.width=(dims.x*scale)+'px';frame.style.height=(dims.y*scale)+'px'
  const container=$('homePreview')
  container.style.left=frame.offsetLeft+'px';container.style.top=frame.offsetTop+'px'
  mini.invalidateSize({pan:false})
  mini.setView(center(site.bounds),Math.log2(scale),{animate:false})
 }
 function redraw(){cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(render)}
 new ResizeObserver(redraw).observe($('top'))
 window.addEventListener('hashchange',redraw)
 return redraw
}

export function setupHome(selected,focusSite){
 const form=$('homeSearch'),field=$('homePlace'),matches=$('homeMatches'),panel=$('homeResults')
 const status=$('placeStatus'),clear=$('clearAddress'),refresh=scene(selected)
 let pending,results=[],highlight=-1,chosen='',last='',resume
 function stop(){
  pending?.abort();pending=null
  form.removeAttribute('aria-busy')
 }
 function close(){
  stop();panel.hidden=true;field.setAttribute('aria-expanded','false')
  field.removeAttribute('aria-activedescendant');highlight=-1
  for(const opt of matches.children)opt.setAttribute('aria-selected','false')
 }
 function reset(){
  close();matches.replaceChildren();status.textContent='';results=[];last='';resume=null
  clear.hidden=!field.value
 }
 function show(text){
  status.textContent=text;panel.hidden=false;field.setAttribute('aria-expanded','true')
 }
 function sync(site){
  chosen=same(site.bounds,houston.bounds)?'':site.label
  const changed=lastSite&&!same(lastSite,site.bounds)
  if(changed||!field.value||field.value===shown){
   field.value=chosen;reset()
  }
  shown=chosen;lastSite=site.bounds;refresh()
 }
 let shown='',lastSite
 function choose(i){
  const site=results[i]
  if(!site)return
  const fn=resume
  field.value=site.label;reset()
  focusSite(site)
  field.value=chosen;clear.hidden=!field.value
  if(fn)fn()
  else if(matchMedia('(pointer: fine)').matches)$('homeChoose').focus({preventScroll:true})
  else field.blur()
 }
 function mark(i){
  if(!results.length)return
  highlight=(i+results.length)%results.length
  Array.from(matches.children).forEach((o,j)=>o.setAttribute('aria-selected',String(j===highlight)))
  const item=matches.children[highlight]
  field.setAttribute('aria-activedescendant',item.id)
  item.scrollIntoView({block:'nearest'})
 }
 async function search(){
  const term=field.value.trim()
  field.focus({preventScroll:true})
  if(!term){show('Type a street address, a place or latitude, longitude.');return}
  if(last===term&&results.length){
   if(!panel.hidden&&highlight>=0)choose(highlight)
   else {show('Choose a place');mark(0)}
   return
  }
  if(pending)return
  matches.replaceChildren();results=[]
  const job=new AbortController();pending=job
  form.setAttribute('aria-busy','true');show('Finding places…')
  try{
   const found=await lookup(term,job.signal)
   if(job.signal.aborted)return
   if(!found.length){show('No match. Include the city or try coordinates.');return}
   last=term;results=found
   for(const [i,site] of found.entries()){
    const row=el('div','addressRow')
    row.id='locationOption'+i;row.setAttribute('role','option')
    const duplicate=found.some(other=>other!==site&&other.label===site.label)
    const detail=duplicate?' · '+center(site.bounds).map(n=>n.toFixed(4)).join(', '):''
    row.append(icon('pin'),el('span','',site.label+detail))
    row.onmousedown=e=>e.preventDefault()
    row.onclick=()=>choose(i)
    row.onpointermove=()=>{if(highlight!==i)mark(i)}
    matches.append(row)
   }
   show('Choose a place');mark(0)
  }catch(e){if(!job.signal.aborted)show(e.message)}
  finally{if(pending===job){pending=null;form.removeAttribute('aria-busy')}}
 }
 form.onsubmit=e=>{e.preventDefault();search()}
 field.oninput=reset
 field.onfocus=()=>{if(field.value===chosen)field.select()}
 field.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='Escape'){e.preventDefault();close();resume=null}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   if(panel.hidden||!results.length)search()
   else mark(highlight+(e.key==='ArrowDown'?1:-1))
  }
 }
 clear.onclick=()=>{field.value='';reset();field.focus()}
 // Never silently send a pending address request to the previous study area.
 function guard(e,action){
  const term=field.value.trim()
  if(!term||term===chosen)return
  e.preventDefault();e.stopImmediatePropagation()
  resume=action
  if(!panel.hidden&&results.length){field.focus();return}
  search()
 }
 $('homeBox').addEventListener('submit',e=>guard(e,()=>$('homeBox').requestSubmit()),true)
 for(const b of document.querySelectorAll('#homeChoose,#homeGallery,header .entry,header .gallery')){
  b.addEventListener('click',e=>{
   if(document.body.dataset.page==='top'&&!e.ctrlKey&&!e.metaKey)guard(e,()=>b.click())
  },true)
 }
 document.addEventListener('pointerdown',e=>{if(!form.contains(e.target)){close();resume=null}})
 document.addEventListener('focusin',e=>{if(!form.contains(e.target)){close();resume=null}})
 window.addEventListener('hashchange',()=>{close();resume=null})
 window.addEventListener('atlas:selection',e=>sync(e.detail))
 sync(selected())
}
