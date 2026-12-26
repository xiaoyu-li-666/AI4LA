import {$,q,all,el,button,icon,key2} from './ui.mjs'
import {examples,categories,usesLidar} from './recipes.mjs'
import {catalog,defaults} from './catalog.mjs'
import {inUS,same} from './sources.mjs'
import {combineSheets,batchPlan} from './batch-plan.mjs'
export function setupBatch(getBase,getState,submit,isBusy,goMap){
 const chosen=new Set(),maps=new Set();let mode='separate',siteKey='',outputRefs=[]
 const root=$('batchPanel'),list=$('batchChoices'),status=$('batchStatus'),generate=$('batchGenerate'),overlay=$('overlayExisting'),existing=$('existingChoices'),count=$('batchCount'),galleryCount=$('gallerySelected'),galleryRun=$('galleryGenerate')
 let filter='';const buttons=new Map(),checkboxes=new Map()
 function announce(t,err=false){status.textContent=t;status.classList.toggle('batchError',err)}
 function uiStatus(t,err=false){announce(t,err);$('galleryBatchStatus').textContent=t;$('galleryBatchStatus').classList.toggle('batchError',err)}
 function options(){return [...chosen].map(id=>examples.find(item=>item.id===id)).filter(Boolean)}
 const sheetCount=()=>options().reduce((n,item)=>n+item.specs.length,0)
 function readAdvanced(){
  if(!$('customParams').checked)return {}
  const day=$('batchDate').value,time=$('batchTime').value,grid=+$('batchGrid').value,speed=+$('batchSpeed').value,minutes=$('batchMinutes').value.split(',').map(Number),p={day,times:[time],grid,speed,minutes,resolution:+$('batchResolution').value,eye:+$('batchEye').value,floor:+$('batchFloor').value,cap:+$('batchCap').value}
  if(!day||!time||!minutes.length||minutes.some(v=>!Number.isFinite(v)||v<=0||v>60)||!Number.isFinite(p.eye)||p.eye<0||p.eye>5||!Number.isFinite(p.floor)||p.floor<2||p.floor>6||!Number.isFinite(p.cap)||p.cap<100||p.cap>1000)throw Error('Check model parameters: walking times 1–60 minutes, eye height 0–5 m, floor height 2–6 m, QA cap 100–1000 m.')
  const tag=$('batchTag').value.trim();if(tag){const m=tag.match(/^([^=\s]+)=([^=]+)$/);if(!m)throw Error('OSM feature tag must be key=value, e.g. amenity=cafe.');p.tag=[m[1],m[2]]}
  const t2=$('batchTime2').value;if(t2&&t2!==time)p.times.push(t2)
  const offset=$('batchOffset').value.trim();if(offset!==''){p.offset=+offset;if(!Number.isFinite(p.offset)||p.offset< -12||p.offset>14)throw Error('UTC offset must be between −12 and +14.')}
  return p
 }
 function refresh(){
  const base=getBase(),state=getState(),site=base.site,local=inUS(site.bounds),now=JSON.stringify(site.bounds)+':'+site.radius
  if(siteKey!==now){siteKey=now;maps.clear()}
  for(const item of examples){const blocked=usesLidar(item)&&!local;if(blocked)chosen.delete(item.id);const input=checkboxes.get(item.id);if(input){input.disabled=blocked||isBusy();input.checked=chosen.has(item.id);input.parentElement.title=blocked?'No USGS 3DEP coverage outside the US':item.detail}}
  const n=sheetCount(),busy=isBusy(),label=chosen.size+' selected · '+(n===0?'0 maps':mode==='overlay'?'1 composite':mode==='both'?n+' + 1 composite':n+' map'+(n===1?'':'s'))
  count.textContent=label;galleryCount.textContent=label
  generate.disabled=galleryRun.disabled=busy||!n
  $('clearBatch').disabled=$('clearGalleryBatch').disabled=$('batchPopular').disabled=busy
  for(const [key,b] of buttons){b.setAttribute('aria-pressed',String(key===mode));b.disabled=busy}
  for(const b of all('#galleryModes button')){b.setAttribute('aria-pressed',String(b.dataset.mode===mode));b.disabled=busy}
  if(!eqRefs(state.outputs,outputRefs)){maps.clear();outputRefs=state.outputs.slice();existing.replaceChildren();for(const [i,p] of state.outputs.entries()){
   const label=el('label','batchExistingRow'),check=el('input');check.type='checkbox';check.setAttribute('aria-label','Select map '+(i+1)+' for overlay: '+p.title);check.onchange=()=>{check.checked?maps.add(i):maps.delete(i);refresh()};label.append(check,el('span','',key2(i)+' · '+p.title));existing.append(label)
  }}
  if(!same(state.site.bounds,site.bounds)){maps.clear();existing.replaceChildren();outputRefs=[]}
  $('existingSection').hidden=state.outputs.length<2||!same(state.site.bounds,site.bounds)
  overlay.disabled=busy||maps.size<2
  $('removeCurrent').disabled=busy||!state.outputs.length
  $('parametersToggle').hidden=false
  if(busy){status.setAttribute('aria-busy','true')}else status.removeAttribute('aria-busy')
  window.dispatchEvent(new CustomEvent('atlas:batch-selection',{detail:{chosen:[...chosen]}}))
 }
 function eqRefs(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i])}
 function setMode(v){mode=v;refresh()}
 function toggle(item){if(isBusy())return;chosen.has(item.id)?chosen.delete(item.id):chosen.add(item.id);refresh()}
 function clear(){chosen.clear();refresh()}
 function run(){
  try{const base=getBase(),plan=batchPlan(options(),base,mode,readAdvanced(),$('appendMaps').checked);uiStatus('Generating '+(plan.pair?'analysis sheets':'analysis')+'…');submit('Generate selected analyses',plan,base)}catch(e){uiStatus(e.message,true)}
 }
 function combine(){
  try{const state=getState(),selected=[...maps].sort((a,b)=>a-b).map(i=>state.list[i]),sheet=combineSheets(selected,state.site),list=[...state.list,sheet];if(list.length>24)throw Error('Canvas full. Remove a map first.');submit('Create composite map',{action:'run',site:state.site,list,current:list.length-1},state)}catch(e){uiStatus(e.message,true)}
 }
 for(const name of categories){const group=el('details','batchGroup');group.open=name===categories[0];group.append(el('summary','',name));const inner=el('div','batchRows');for(const item of examples.filter(x=>x.group===name)){
  const label=el('label','batchRow'),input=el('input');input.type='checkbox';input.value=item.id;input.setAttribute('aria-label',item.title);input.onchange=()=>toggle(item);const text=el('span');text.append(el('strong','',item.title),el('small','',item.detail));label.append(input,text);inner.append(label);checkboxes.set(item.id,input)
 }group.append(inner);list.append(group)}
 $('batchSearch').oninput=e=>{filter=e.target.value.toLowerCase().trim();for(const g of list.children){let visible=0;for(const row of g.querySelectorAll('.batchRow')){const item=examples.find(i=>i.id===q('input',row).value),words=[item.title,item.detail,item.group,...item.specs.flatMap(s=>s.kinds.map(k=>catalog[k].join(' ')))].join(' ').toLowerCase();row.hidden=!words.includes(filter);if(!row.hidden)visible++}g.hidden=!visible;if(filter&&visible)g.open=true}}
 for(const b of all('#batchModes button')){buttons.set(b.dataset.mode,b);b.onclick=()=>setMode(b.dataset.mode)}
 for(const b of all('#galleryModes button'))b.onclick=()=>setMode(b.dataset.mode)
 generate.onclick=galleryRun.onclick=run;$('clearBatch').onclick=$('clearGalleryBatch').onclick=clear;overlay.onclick=combine
 $('batchPopular').onclick=()=>{['buildings','density','roads','green','poi','walk'].forEach(id=>chosen.add(id));refresh()}
 $('customParams').onchange=()=>{$('parameterFields').hidden=!$('customParams').checked}
 $('batchChangeArea').onclick=goMap
 $('batchModes').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const keys=[...buttons.keys()],i=keys.indexOf(mode);setMode(keys[(i+(e.key==='ArrowLeft'?-1:1)+keys.length)%keys.length]);buttons.get(mode).focus()}})
 return {refresh,toggle,run,announce:uiStatus,clear,select:chosen,open:()=>{location.hash='canvas';root.scrollIntoView({block:'nearest'});$('batchSearch').focus()},toast:uiStatus}
}
