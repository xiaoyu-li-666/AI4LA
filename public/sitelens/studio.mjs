const $=id=>document.getElementById(id),q=s=>document.querySelector(s)
const nav=q('nav'),sun=q('.sun-scrubber'),solarBox=q('.solar-box')
const pages=['top','study','analysis','solarPanel','lidarPanel','comparePanel','canvas','gallery']
const $page=()=>pages.includes(location.hash.slice(1))?location.hash.slice(1):'top'
const links=[...nav.children]
const comp=$('comparePanel')
comp.insertAdjacentHTML('beforeend','<div class="timeSlot"></div>')
$('compareShade').click()
for(const box of document.querySelectorAll('.solar-box')){
 box.classList.add('glass')
 const hint=box.querySelector('.hint')
 box.parentElement.querySelector('.method').append(hint)
 box.before(box.parentElement.querySelector('.metrics'),box.parentElement.querySelector('.board'))
}
function route(){
 const page=$page()
 for(const dlg of document.querySelectorAll('dialog[open]'))dlg.close()
 document.body.dataset.page=page
 for(const id of pages)$(id).classList.toggle('active-page',id===page)
 links.forEach(a=>a.classList.toggle('active',a.dataset.section===page))
 if(pages.indexOf(page)>1&&page!=='canvas'&&page!=='gallery')$(page).prepend(nav)
 if(page==='comparePanel')q('.timeSlot').append(sun)
 else solarBox.prepend(sun)
 if(page==='study')requestAnimationFrame(()=>window.dispatchEvent(new Event('atlas:fit')))
 scrollTo(0,0)
}
$('bounds').open=false;window.addEventListener('hashchange',route)
route()
$('fold').onclick=()=>{
 const collapsed=q('.controls').classList.toggle('collapsed')
 $('fold').textContent=collapsed?'+':'−'
 $('fold').setAttribute('aria-expanded',!collapsed)
 $('fold').setAttribute('aria-label',collapsed?'Expand controls':'Collapse controls')
}
$('place').onfocus=e=>e.target.select()
$('place').oninput=()=>$('searchResults').replaceChildren()
document.addEventListener('click',e=>{if(!e.target.closest('.locator'))$('searchResults').replaceChildren()})
new MutationObserver(()=>$('place').placeholder=$('location').textContent).observe($('location'),{childList:true})
window.addEventListener('atlas:result',({detail})=>{
 $('projectTitle').textContent=detail.name
 if(detail.mode.includes('snapshot'))$('place').value=''
})
$('exportMenu').onclick=()=>$('exports').showModal()
q('[data-close]').onclick=()=>$('exports').close()
for(const [id,label] of [['solarExport','Building grid · GeoJSON'],['lidarExport','LiDAR grid · GeoJSON']]){
 const b=document.createElement('button');b.textContent=label
 b.onclick=()=>$(id).click()
 $('exports').append(b)
 function sync(){b.disabled=$(id).disabled}
 new MutationObserver(sync).observe($(id),{attributes:true,attributeFilter:['disabled']});sync()
}
$('exports').addEventListener('click',e=>{if(e.target.matches('button'))$('exports').close()})
const names={fabric:'Urban fabric',density:'Building density',roads:'Street hierarchy',land:'Land use',poi:'Points of interest',walk:'Walking reach',height:'Building heights · source',svf:'Sky view factor',shade:'Direct shade',dtm:'Bare earth · DTM',hag:'Surface height · nDSM',canopy:'Candidate vegetation'}
function previews(board){
 for(const card of board.querySelectorAll('.sheet')){
  const svg=card.querySelector('svg'),edge=svg.querySelector('rect[stroke-dasharray]')
  if(!edge)continue
  const dims=['x','y','width','height'].map(a=>Number(edge.getAttribute(a)))
  card.dataset.view=dims.join(' ')
  svg.setAttribute('viewBox',card.dataset.view)
  svg.setAttribute('preserveAspectRatio','xMidYMid slice')
  for(let n=edge;n;n=n.nextElementSibling)n.classList.add('print-only')
  const title=names[card.dataset.kind]
  card.querySelector('.sheet-foot span').textContent=title
  const dl=card.querySelector('button')
  dl.textContent='SVG';dl.setAttribute('aria-label','Download '+title+' SVG')
 }
}
for(const board of document.querySelectorAll('.board')){
 new MutationObserver(()=>previews(board)).observe(board,{childList:true});previews(board)
}
const dialog=$('figureDialog')
dialog.insertAdjacentHTML('beforeend','<div class="zoomBar glass"><button id="less" aria-label="Zoom out">−</button><button id="fitGraphic">Fit</button><button id="more" aria-label="Zoom in">+</button><button id="paper">Full sheet</button></div>')
const vx=$('dialogGraphic')
let factor=1
function zoom(f){factor=Math.max(1,Math.min(4,f));const dims=vx.firstElementChild.getAttribute('viewBox').split(' ').map(Number);vx.style.setProperty('--ratio',dims[2]/dims[3]);vx.style.setProperty('--zoom',factor);vx.scrollTo((vx.scrollWidth-vx.clientWidth)/2,(vx.scrollHeight-vx.clientHeight)/2)}
$('less').onclick=()=>zoom(factor/1.4);$('more').onclick=()=>zoom(factor*1.4);$('fitGraphic').onclick=()=>zoom(1)
$('paper').onclick=()=>{
 const full=dialog.classList.toggle('paper')
 vx.firstElementChild.setAttribute('viewBox',full?'0 0 620 475':vx.dataset.view)
 $('paper').textContent=full?'Map only':'Full sheet';zoom(1)
}
new MutationObserver(()=>{
 const svg=vx.firstElementChild;if(!svg)return
 vx.dataset.view=svg.getAttribute('viewBox')
 svg.setAttribute('preserveAspectRatio','xMidYMid meet')
 dialog.classList.remove('paper');$('paper').textContent='Full sheet';zoom(1)
}).observe(vx,{childList:true})
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='b'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!document.querySelector('dialog[open]')&&!e.target.matches('input,select,textarea'))location.hash='study'})



// Show the same symbols and units as the printable map, including its patterns.
dialog.insertAdjacentHTML('beforeend','<details class="glass layerPanel" open><summary>Map layers</summary><div id="keys"></div><label>Opacity <input type="range" min="10" max="100" value="100" id="ink"></label><div id="switches"></div></details>')
const controls=q('.layerPanel')
new MutationObserver(()=>{
 const svg=vx.firstElementChild;if(!svg)return
 $('ink').value=100
 $('ink').oninput=()=>svg.style.opacity=$('ink').value/100
 $('keys').replaceChildren();$('switches').replaceChildren()
 const uid='detail-'+Date.now()+'-'
 for(const def of svg.querySelectorAll('defs [id]')){
  const old=def.id;def.id=uid+old
  for(const el of svg.querySelectorAll('[fill="url(#'+old+')"]'))el.setAttribute('fill','url(#'+def.id+')')
 }
 for(const key of svg.querySelectorAll('.key')){
  const row=document.createElement('span'),icon=document.createElementNS(svg.namespaceURI,'svg')
  const tx=key.querySelector('text')
  icon.setAttribute('viewBox',(+tx.getAttribute('x')-19)+' '+ (+tx.getAttribute('y')-12)+' 16 16')
  icon.setAttribute('aria-hidden','true')
  for(const el of key.children)if(el!==tx)icon.append(el.cloneNode(true))
  row.append(icon,tx.textContent);$('keys').append(row)
 }
 for(const layer of svg.querySelectorAll('[data-layer]')){
  const label=document.createElement('label'),check=document.createElement('input')
  check.type='checkbox';check.checked=true
  check.onchange=()=>layer.style.display=check.checked?'':'none'
  label.append(layer.dataset.layer,check);$('switches').append(label)
 }
 controls.open=innerWidth>1050
}).observe(vx,{childList:true})
$('paper').addEventListener('click',()=>{
 const full=dialog.classList.contains('paper')
 controls.hidden=full
 if(full){
   $('ink').value=100;$('ink').oninput()
   for(const b of $('switches').querySelectorAll('input')){b.checked=true;b.onchange()}
 }
})
new MutationObserver(()=>controls.hidden=false).observe(vx,{childList:true})
for(const event of ['beforeprint','afterprint'])window.addEventListener(event,()=>{
 for(const card of document.querySelectorAll('.sheet')){
  const svg=card.querySelector('svg')
  svg.setAttribute('viewBox',event==='beforeprint'?'0 0 620 475':card.dataset.view)
  svg.setAttribute('preserveAspectRatio',event==='beforeprint'?'xMidYMid meet':'xMidYMid slice')
 }
})
window.addEventListener('resize',()=>{if($page()==='study')window.dispatchEvent(new Event('atlas:fit'))})
