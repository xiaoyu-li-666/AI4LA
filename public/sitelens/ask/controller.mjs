import {latestSource,selectedSite,focusSite} from '../app.mjs?v=82'
import {$,q,all,el,button,hydrate,toast,icon,key2} from './ui.mjs'
import {setupHome} from './home.mjs?v=11'
import {setupGallery} from './gallery.mjs?v=11'
import {planFor} from './recipes.mjs'
import {setupBatch} from './batch.mjs'
import {Workspace} from './board.mjs'
import {library,setupMenus,dismiss} from './menus.mjs'
import {prepareLanguage} from './language.mjs'
import {parse,titleFor} from './planner.mjs'
import {catalog,defaults,publicExamples} from './catalog.mjs'
import {findPlace,around,same,houston} from './sources.mjs'
import {run} from './run.mjs'
import {saveMaps} from './downloads.mjs'
import {projector} from '../engine.mjs'

hydrate()
const seed=['/site',publicExamples[1],publicExamples[2]]
const log=$('messages'),reply=q('#replyBox textarea'),shell=$('canvas')
const settings=()=>({speed:+$('speed').value,grid:+$('cell').value})
const blank=site=>({site,list:[],outputs:[],current:0,settings:settings()})
const selected=()=>selectedSite()||houston
let state=blank(selected()),task,semantic,batch
const past=[],future=[]
const board=new Workspace(i=>{if(i<0||i>=state.outputs.length)return;state={...state,current:i};ideas();inspectMap();batch?.refresh()})
const sameArea=(a,b)=>same(a.bounds,b.bounds)&&a.radius===b.radius
const inputs=all('form.prompt textarea')
const scroll=()=>{log.scrollTop=log.scrollHeight}
const note=text=>{$('workLabel').textContent=text;batch?.announce(text)}
const active=()=>state.list[state.current]
function ready(){
 $('undo').disabled=!!task||!past.length
 $('redo').disabled=!!task||!future.length
 $('working').hidden=!task
  for(const e of all('#resetAsk,#editLook,#getFiles,#scope,.prompt .send,#idleOptions button,.starters button'))e.disabled=!!task
 batch?.refresh()
}
function open(){
 shell.classList.remove('closed');location.hash='canvas'
}
function expandConversation(v){
 shell.classList.toggle('expanded',v)
 const label=v?'Reduce conversation':'Expand conversation'
 $('growChat').setAttribute('aria-label',label)
 $('growChat').title=label
 $('growChat').setAttribute('aria-expanded',String(v))
 requestAnimationFrame(scroll)
}
$('growChat').onclick=()=>expandConversation(!shell.classList.contains('expanded'))
$('stage').addEventListener('pointerdown',()=>{if(shell.classList.contains('expanded'))expandConversation(false)})
function toggle(){expandConversation(false);shell.classList.toggle('closed')}
$('collapseChat').onclick=$('showChat').onclick=toggle
$('stopAsk').onclick=()=>task?.abort()
function setSite(site){
 const {w,h}=projector(site.bounds)
 $('siteName').textContent=site.label
 $('siteDim').textContent=site.radius?'R '+site.radius+' m':(w*h/1e6).toFixed(2)+' km²'
 $('scope').title=site.label+' · Edit bounds on map'
}
function promptLabel(site){
 for(const e of all('.promptSite'))e.textContent=site.label
}
function refresh(reset){
 setSite(state.site)
 board.update(state.outputs,state.current,reset)
 ideas();inspectMap();ready()
}
function store(next){
 if(state.outputs.length||past.length)past.push(state)
 if(past.length>10)past.shift()
 future.length=0
 const reset=!sameArea(state.site,next.site)
 state=next;refresh(reset)
}
function message(text,mine=false){
 const node=el('div',mine?'message mine':'message')
 if(!mine){
  const mark=el('div','speaker','SiteLens')
  mark.prepend(icon('spark'));node.append(mark)
 }
 if(text)node.append(el('p','',text))
 log.append(node);scroll()
 return node
}
function suggestions(node,items,handle=submit){
 if(!items?.length)return
 const opts=el('div','answerOptions')
 for(const label of items)opts.append(button(label,()=>handle(label)))
 node.append(opts);scroll()
}
function inspectMap(){
 const panel=$('inspector'),target=$('batchMetrics');if(!target)return;target.replaceChildren();panel.hidden=!state.outputs.length;if(state.outputs.length)result(target,state.current,true)
}
function focus(i){
 if(!state.outputs[i])return
 board.pick(i);board.fit(true)
}
function result(node,i,expanded=false){
 const prod=state.outputs[i]
 if(!prod)return
 const content=el('div','messageResult')
 const pointer=new WeakRef(prod)
 const link=button(key2(i)+'   '+prod.title,()=>{
  const now=state.outputs.indexOf(pointer.deref())
  if(now>=0)focus(now)
  else toast('This version is in your history. Use Undo to revisit it.')
 },'resultTitle')
 link.append(icon('go'));content.append(link)
 const stats=el('div','resultStats')
 for(const [value,label] of prod.metrics.slice(0,expanded?12:3)){
  const row=el('div')
  row.append(el('span','',label),el('strong','',value))
  stats.append(row)
 }
 content.append(stats)
 const details=el('details','provenance'),meta=prod.meta
 const sources=[meta.source,meta.osm_date?.slice(0,10)].filter(Boolean).join(' · ')
 details.append(el('summary','','Method & sources'),el('p','',meta.site.label+' · '+sources))
 for(const line of prod.method)details.append(el('p','',line))
 const att=el('a','','© OpenStreetMap contributors ↗')
 att.href='https://www.openstreetmap.org/copyright';att.target='_blank';att.rel='noopener'
 details.append(att);details.open=expanded;content.append(details)
 node.append(content);scroll()
}
function ideas(){
 const s=active(),tray=$('nextIdeas')
 tray.replaceChildren()
 if(!s)return
 const kinds=s.kinds,has=k=>kinds.includes(k)
 const options=[]
 if(has('walkshade')||has('walk')||has('access'))options.push(s.minutes.at(-1)===10?'Change to 5 min':'Change to 10 min')
 if(has('density')||has('poigrid')||has('streetgrid'))options.push(s.grid===50?'Use a 100 m grid':'Use a 50 m grid')
 if(has('shade')||has('walkshade'))options.push(s.times.length===1?'Compare 3 pm and 5 pm':'Change to 4 pm')
 if(has('green')||has('roads')||has('buildings'))options.push(has('transit')?'Remove transit stops':'Add transit stops')
 options.push(s.accent==='mono'?'Use amber':'Use monochrome','Explain this map')
 for(const text of options.slice(0,2))tray.append(button(text,()=>submit(text)))
}
function historyStep(redo){
 if(task)return
 const from=redo?future:past,to=redo?past:future
 if(!from.length)return toast(redo?'Nothing to redo':'Nothing to undo')
 to.push(state);state=from.pop()
 refresh(true)
 const node=message(redo?'Restored the change.':'Reverted the last change.')
 if(active())result(node,state.current)
}
$('undo').onclick=()=>historyStep(false)
$('redo').onclick=()=>historyStep(true)
function reset(site=state.site){
 if(task)return
 store(blank(site));log.replaceChildren()
 welcome();reply.value='';batch?.announce('Canvas cleared. You can undo this.')
}
$('resetAsk').onclick=()=>reset()
function welcome(){
 message('Describe a map in English or Chinese. I’ll use the selected site and show how each result was calculated.')
}
function busy(text){
 if(task){toast('Stop the current request before starting another.');return}
 dismiss();note(text);task=new AbortController();ready();scroll();return task
}
async function receive(request,base,abort,choice,forced){
 const {signal}=abort
 let plan=forced||parse(request,base,semantic,choice)
 if(plan.action==='clarify'&&!semantic){
  semantic=await prepareLanguage()
  signal.throwIfAborted()
  if(semantic)plan=parse(request,base,semantic,choice)
 }
 switch(plan.action){
  case 'help':library($('replyBox'),true);return
  case 'clear':store(blank(base.site));message('Canvas cleared. You can undo this.');return
  case 'layout':board.layout();message('Arranged the maps. Double-click a sheet to focus.');return
  case 'select':focus(plan.index);message('Selected '+titleFor(active())+'.');return
  case 'summary':case 'explain':result(message(),plan.index,true);return
  case 'clarify':{
   const node=message(plan.message)
   suggestions(node,plan.suggest)
   node.append(button('Browse analyses',()=>library($('replyBox')),'smallLink','stack'))
   return
  }
  case 'locate':{
   note('Looking up '+plan.query+'…')
   const places=await findPlace(plan.query,signal)
   signal.throwIfAborted()
   const node=message(places.length?'Select the intended place for a '+plan.radius+' m study radius.':'No match for “'+plan.query+'”. Try coordinates or select a site on the map.')
   for(const place of places)node.append(button(place.label,()=>{
    try{submit(request,null,around(place.lat,place.lon,plan.radius,place.label),base)}
    catch(e){message(e.message)}
   },'placeOption','pin'))
   return
  }
  case 'download':return exportFiles(plan.format,plan.index,plan.all,signal)
  case 'run':break
  default:throw Error('Try a mapped feature or select an analysis.')
 }
 const input=latestSource()
 const changed=input?.mode.startsWith('Imported')&&same(input.bounds,plan.site.bounds)&&input.raw!==base.source?.raw
 const before=changed?blank(plan.site):base
 const next=await run(plan,before,signal,note,input)
 signal.throwIfAborted()
 // Keep building and surface models identifiable in the canvas, even at the same time.
 next.outputs=next.outputs.map((p,i)=>{
  const sheet=next.list[i]
  if(before.outputs.includes(p)||sheet.title||!['osm','lidar'].includes(sheet.model)||
     !sheet.kinds.some(k=>['shade','walkshade','svf'].includes(k)))return p
  return {...p,title:p.title+' · '+(sheet.model==='osm'?'OSM':'LiDAR')}
 })
 store({...next,settings:settings()})
 if(plan.fromGallery)board.fit(!plan.pair)
 const count=next.outputs.length,prior=before.outputs.length
 const diff=next.outputs.filter(p=>!before.outputs.includes(p)).length
 const summary=plan.semantic?'Interpreted as '+titleFor(active())+'.':!prior||plan.suite||count>1&&diff===count?'Mapped '+count+(count===1?' sheet.':' sheets. Select one to refine it.'):prior>count?'Removed '+(prior-count)+' sheet(s).':diff===0?'The map already matches these settings.':count>prior?'Added '+(count-prior)+(count-prior===1?' map.':' maps.'):'Updated '+(diff===1?'the selected map.':diff+' maps.')
 const node=message(summary)
 batch?.announce(next.skipped.length?`Generated ${count} maps. Unavailable: ${next.skipped.join(' · ')}`:`${count} map${count===1?'':'s'} on canvas.`)
 if(next.outputs.length>1&&diff>1){
  const cards=el('div','jumplist')
  next.outputs.forEach((item,i)=>{
   const id=new WeakRef(item)
   cards.append(button(key2(i)+'  '+item.title,()=>{
    const slot=state.outputs.indexOf(id.deref())
    if(slot>=0)focus(slot)
    else toast('This sheet has changed. Select its current version on the canvas.')
   }))
  })
  node.append(cards)
 }
 result(node,next.current)
 if(next.skipped.length){
  const unavailable=el('details','provenance')
  unavailable.append(el('summary','',next.skipped.length+' unavailable · see why'))
  for(const info of next.skipped)unavailable.append(el('p','',info))
  node.append(unavailable)
 }
 if(!same(next.site.bounds,selected().bounds)&&document.body.dataset.page!=='study')focusSite(next.site)
 if(plan.download)await exportFiles(plan.download,state.current,plan.all,signal)
}
async function submit(text,forced=null,choice=null,override=null){
 const request=text.trim()
 if(!request||task)return
 const base=override||state
 const action=request.match(/^(undo|撤销|撤回|redo|重做)$/i)
 open()
 message(request,true)
 if(action)return historyStep(/redo|重做/i.test(request))
 const abort=busy('Preparing selected analyses…')
 let step
 try{
  if(!forced){
   const command=parse(request,base,semantic,choice)
   if(command.action==='undo'||command.action==='redo'){step=command.action;return}
   if(command.action!=='clarify')forced=command
  }
  await receive(request,base,abort,choice,forced)
 }catch(err){
  const node=message(abort.signal.aborted?'Request stopped.':err.message||'No result. Check the study area and try again.')
  batch?.announce(abort.signal.aborted?'Calculation stopped.':err.message||'No result. Check the study area and try again.',!abort.signal.aborted)
 }finally{
  task=null;ready()
  if(step)historyStep(step==='redo')

  requestAnimationFrame(scroll)
 }
}
async function exportFiles(format,index,all,signal){
 const name=await saveMaps(state.outputs,index,format,all,note,signal)
 message('Prepared '+name+'.');batch?.announce('Prepared '+name+'.')
}
setupMenus(()=>state,sheet=>{
 const list=state.list.slice();list[state.current]=sheet
 submit('Restyle map '+key2(state.current),{action:'run',site:state.site,list,current:state.current})
},focus,async(format,index,all)=>{
 const abort=busy('Preparing files…');if(!abort)return
 try{await exportFiles(format,index,all,abort.signal)}
 catch(e){toast(e.message)}
 finally{task=null;ready();scroll()}
})
const onMap=()=>document.body.dataset.page==='study'
function mapBase(){
 const site=selected()
 if(sameArea(state.site,site))return {...state,settings:settings()}
 return blank(site)
}
function boxBase(box){
 if(box.id==='replyBox')return state
 if(box.id==='mapBox')return mapBase()
 return blank(mapBase().site)
}
function size(e){e.style.height='auto';e.style.height=Math.min(136,e.scrollHeight)+'px'}
for(const t of inputs){
 const box=t.form
 t.oninput=()=>size(t)
 t.addEventListener('focus',()=>{prepareLanguage().then(fn=>semantic=fn);size(t)})
 box.onsubmit=e=>{
  e.preventDefault()
  if(task||!t.value.trim())return
  const value=t.value;t.value='';t.style.height=''
  submit(value,null,null,boxBase(box))
 }
 t.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();box.requestSubmit()}
  if(e.key==='/'&&e.ctrlKey){e.preventDefault();library(box)}
 }
 q('.libraryLink',box).onclick=()=>library(box)
 q('.sampleLink',box).onclick=()=>library(box,true)
}
setupHome(selected,focusSite)
function enterBatch(){
 if(task)return
 const base=mapBase();if(!sameArea(state.site,base.site))store(base)
 open();batch?.refresh()
}
$('homeChoose').onclick=$('mapChoose').onclick=enterBatch
batch=setupBatch(mapBase,()=>state,(request,plan,base)=>submit(request,plan,null,base),()=>!!task,()=>{location.hash='study'})
$('idleOptions').append(button('Choose essentials',()=>{$('batchPopular').click();shell.classList.remove('closed')},'idleAction','layers'),button('Browse gallery',()=>{location.hash='gallery'},'idleAction','gallery'))
$('removeCurrent').onclick=()=>{
 if(task||!state.outputs.length)return
 const i=state.current,list=state.list.filter((_,j)=>i!==j),outputs=state.outputs.filter((_,j)=>i!==j);store({...state,list,outputs,current:Math.max(0,Math.min(i,list.length-1))});batch.announce('Removed selected map. You can undo this.')
}
setupGallery(mapBase,site=>same(latestSource()?.bounds,site.bounds)&&!site.radius,item=>batch.toggle(item))
function mapView(){
 if(!same(state.site.bounds,selected().bounds))focusSite(state.site)
 location.hash='study'
}
$('scope').onclick=mapView
$('toMap').onclick=e=>{e.preventDefault();mapView()}
q('.atlasBtn').onclick=e=>{
 if((onMap()||location.hash==='#gallery')&&!task){
  const base=mapBase()
  if(base.site!==state.site){
   store(base);message('Study area changed. The next map will use '+state.site.label+'.')
  }
 }
 shell.classList.remove('closed');batch?.refresh()
}
window.addEventListener('atlas:selection',e=>{
 promptLabel(e.detail)
 if(!task&&!state.list.length&&onMap()){state=blank(e.detail);setSite(e.detail)}
 batch?.refresh()
})
$('askFig').onclick=()=>{
 const i=parseInt($('dialogTitle').textContent,10)-1
 const card=all('article.sheet').filter(c=>q('svg',c))[i],raw=latestSource()
 if(!card||!raw)return
 const code=card.dataset.kind,k=({fabric:'buildings',hag:'ndsm'})[code]||code
 if(!catalog[k])return
 const site={bounds:raw.bounds,label:raw.label},t=$('solarTime').value.split('T')
 const sheet={...defaults,...settings(),kinds:[k],day:t[0]||defaults.day,times:t[1]?[t[1].slice(0,5)]:defaults.times,model:card.closest('#lidarPanel')?'lidar':card.closest('#solarPanel')?'osm':'auto',eye:+$('solarEye').value,floor:+$('solarFloor').value,resolution:+$('solarGrid').value||10}
 if($('solarOffset').value.trim()!==''&&Number.isFinite(+$('solarOffset').value))sheet.offset=+$('solarOffset').value
 const list=sameArea(site,state.site)&&state.list.length<24?state.list.slice():[]
 list.push(sheet)
 $('figureDialog').close()
 submit('Recalculate '+titleFor(sheet)+' on the canvas',{action:'run',site,list,current:list.length-1})
}
document.addEventListener('keydown',e=>{
 if(location.hash!=='#canvas'||e.isComposing||e.target.matches('input,textarea,select')||q('dialog[open]'))return
 const key=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
  if(key==='z'){e.preventDefault();historyStep(e.shiftKey)}
  return
 }
 if(key==='/'){e.preventDefault();batch.open()}
 if(key==='0')board.fit()
 if(key==='f')board.fit(true)
 if(key==='+'||key==='=')board.zoom(1.2)
 if(key==='-')board.zoom(1/1.2)
 if(key==='arrowright'||key==='arrowleft'){e.preventDefault();focus(state.current+(key==='arrowleft'?-1:1))}
})
window.addEventListener('hashchange',()=>{dismiss();if(location.hash==='#canvas')requestAnimationFrame(()=>{if(board.auto)board.fit(board.single);scroll()})})
welcome();refresh(true);promptLabel(selected());batch.refresh()
