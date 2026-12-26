import {$,q,el,button,key2,icon} from './ui.mjs'
import {catalog,publicExamples,palette} from './catalog.mjs'
import {prepareLanguage} from './language.mjs'
const examples=[
 ['Complete site study','/site'],
 ['Walk & shade',publicExamples[1]],
 ['Green space + transit',publicExamples[2]],
 ['Start in Hangzhou',publicExamples[6]],
 ['Filter by distance','Map buildings within 200 m of parks'],
 ['Compare shade','Compare shade at 3 pm and 5 pm'],
 ['Map a custom feature','Map amenity=drinking_water'],
 ['Overlay a layer','Add transit stops'],
 ['Edit a sheet','Make the first map monochrome'],
 ['Export all maps','Export all maps as SVG']
]
let currentInput,semantic
export function library(box,requests=false){
 currentInput=q('textarea',box)
 const input=$('librarySearch'),items=$('libraryItems')
 function render(){
  const term=input.value.toLowerCase().trim()
  const found=Object.keys(catalog).filter(k=>catalog[k].join(' ').toLowerCase().includes(term))
  const similar=term&&semantic?semantic(term).filter(r=>!found.includes(r.key)&&r.score>.27).slice(0,3).map(r=>r.key):[]
  items.replaceChildren()
  const row=([name,prompt])=>{
   const b=button('',()=>{
    $('library').close();currentInput.value=prompt;currentInput.focus()
    currentInput.dispatchEvent(new Event('input'))
   },'libRow')
   const copy=el('span')
   copy.append(el('strong','',name),el('small','',prompt))
   b.append(copy,icon('go'));items.append(b)
  }
  if(!term){
   items.append(el('h3','','Examples'))
   examples.slice(0,requests?examples.length:3).forEach(row)
  }
  if(found.length)items.append(el('h3','','Analyses'))
  found.forEach(k=>row(catalog[k]))
  if(similar.length)items.append(el('h3','','Related analyses'))
  similar.forEach(k=>row(catalog[k]))
  if(!items.childNodes.length)items.append(el('p','','No match. Try a mapped feature or an OSM tag.'))
  items.scrollTop=0
 }
 input.value='';input.oninput=render;render()
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();q('button',items)?.click()}}
 $('closeLib').onclick=()=>$('library').close()
 $('library').showModal();input.focus()
 if(!semantic)prepareLanguage().then(fn=>{semantic=fn;if($('library').open)render()})
}
export function dismiss(){const pop=$('canvasPopup');pop.hidden=true;pop.replaceChildren()}
export function setupMenus(getState,apply,focus,download){
 const pop=$('canvasPopup')
 const show=(mode,title)=>{
  if(!pop.hidden&&pop.dataset.mode===mode){dismiss();return false}
  dismiss();pop.hidden=false;pop.dataset.mode=mode
  const head=el('div','popupHead'),close=button('',dismiss,'tool','x')
  close.setAttribute('aria-label','Close menu')
  head.append(el('strong','',title),el('span','flex'),close);pop.append(head)
  return true
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#canvasPopup,#editLook,#getFiles,#sheetList'))dismiss()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
 $('sheetList').onclick=()=>{
  const {outputs,current}=getState()
  if(!show('list',outputs.length+' '+(outputs.length===1?'map':'maps')))return
  outputs.forEach((p,i)=>{
   const b=button(key2(i)+'    '+p.title,()=>{dismiss();focus(i)},'popRow')
   if(i===current)b.append(icon('ok'))
   pop.append(b)
  })
 }
 $('getFiles').onclick=()=>{
  const {outputs,current}=getState()
  if(!show('save','Export maps'))return
  const formats=(title,all)=>{
   pop.append(el('small','popTag',title))
   for(const [f,label] of [['svg','Editable SVG'],['png','PNG · 2100 px'],['geojson','GeoJSON · WGS84']]){
    const b=button(label,()=>{dismiss();download(f,current,all)},'popRow')
    b.append(icon('export'));pop.append(b)
   }
  }
  formats('Selected sheet',false)
  if(outputs.length>1)formats('All '+outputs.length+' sheets · ZIP',true)
 }
 $('editLook').onclick=()=>{
  const {list,current}=getState()
  if(!show('look','Map style'))return
  const old=list[current],sheet={...old,appearance:structuredClone(old.appearance||{})}
  const title=el('input','nameField')
  title.value=sheet.title||'';title.placeholder=getState().outputs[current].title;title.maxLength=60
  title.setAttribute('aria-label','Map title');pop.append(title)
  const target=el('select','styleTarget')
  target.setAttribute('aria-label','Style layer')
  target.append(new Option('All layers',''))
  if(sheet.kinds.length>1){
   for(const k of sheet.kinds)target.append(new Option(catalog[k][0],k))
   pop.append(target)
  }
  const read=k=>target.value?(sheet.appearance[target.value]?.[k]??sheet[k]):sheet[k]
  const write=(k,v)=>{
   if(target.value)(sheet.appearance[target.value]??={})[k]=v
   else{
    if(k==='accent')sheet.explicitInk=true
    sheet[k]=v
    for(const layer of Object.values(sheet.appearance))delete layer[k]
   }
  }
  const update=[]
  target.onchange=()=>update.forEach(fn=>fn())
  const inks=el('div','inks')
  for(const [k,c] of Object.entries({mono:palette.mono,'#858783':'#858783','#b4b6b3':'#b4b6b3','#d8dad7':'#d8dad7',sand:palette.sand,amber:palette.amber})){
   const b=button('',()=>{write('accent',k);target.onchange()})
   const show=()=>b.setAttribute('aria-pressed',String(k===read('accent')));update.push(show);show()
   b.style.setProperty('--ink',c);b.setAttribute('aria-label',k);b.title=k;inks.append(b)
  }
  const picker=el('input','customInk')
  picker.type='color';picker.title='Custom ink';picker.setAttribute('aria-label','Custom ink')
  const showInk=()=>{picker.value=palette[read('accent')]||read('accent')}
  update.push(showInk);showInk();picker.onchange=()=>{write('accent',picker.value);target.onchange()}
  inks.append(picker);pop.append(inks)
  for(const [k,label,min,max,step] of [['opacity','Opacity',.1,1,.05],['stroke','Line weight',.2,4,.1]]){
   const t=el('label','styleRow',label),input=el('input'),v=el('output')
   Object.assign(input,{type:'range',min,max,step,value:sheet[k]})
   const show=()=>{input.value=read(k);v.value=k==='opacity'?Math.round(read(k)*100)+'%':input.value+'×'}
   input.oninput=()=>{write(k,+input.value);show()}
   update.push(show);show();t.append(input,v);pop.append(t)
  }
  for(const [k,label] of [['base','Base map'],['legend','Legend'],['scale','Scale & north'],['labels','Place labels']]){
   const t=el('label','styleRow',label),input=el('input')
   input.type='checkbox';input.checked=sheet[k];input.onchange=()=>sheet[k]=input.checked
   t.append(input);pop.append(t)
  }
  pop.append(button('Apply to selected map',()=>{
   if(title.value.trim())sheet.title=title.value.trim();else delete sheet.title
   dismiss();apply(sheet)
  },'applyLook'))
 }
}
