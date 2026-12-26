import {$,el,button,icon} from './ui.mjs'
import {catalog} from './catalog.mjs'
import {examples,categories,usesLidar} from './recipes.mjs'
import {inUS} from './sources.mjs'
import {projector} from '../engine.mjs'

export function setupGallery(getBase,hasReport,apply){
 const grid=$('exampleGrid'),input=$('exampleQuery'),filters=$('exampleCategories')
 let chosen='All',initialized=false,prior,selection=new Set()
 function applySelection(){for(const {item,node} of cards){const on=selection.has(item.id);node.setAttribute('aria-pressed',String(on));node.querySelector('.exampleApply').textContent=on?'Selected':'Select'}}
 window.addEventListener('atlas:batch-selection',e=>{selection=new Set(e.detail.chosen);applySelection()})
 const chips=[],cards=[]
 const aliases={buildings:'图底 建筑轮廓 城市肌理',shade:'遮阴 遮荫 建筑阴影 日照',svf:'天空可视因子 天空可视率 SVF',walk:'步行可达性 步行等时圈',land:'土地利用 用地类型',green:'绿地分布',water:'水系分析',canopy:'树冠 树木 植被',dtm:'高程 地形 DEM',walkshade:'步行遮阴 路线遮阴',height:'建筑高度 建筑层数',tag:'餐厅 饭店 restaurant'}
 function filter(){
  const query=input.value.trim().toLowerCase().replace(/(分析图?|地图)$/,'').split(/\s+/)
  let count=0
  for(const [key,node] of chips)node.setAttribute('aria-pressed',String(chosen===key))
  for(const {item,node,keywords} of cards){
   const show=(chosen==='All'||item.group===chosen)&&query.every(s=>keywords.includes(s))
   node.hidden=!show
   if(show)count++
  }
  $('exampleCount').textContent=count
  $('exampleEmpty').hidden=count!==0
 }
 function init(){
  for(const name of ['All',...categories]){
   const b=button(name,()=>{chosen=name;filter()})
   filters.append(b);chips.push([name,b])
  }
  for(const [i,item] of examples.entries()){
   const node=button('',()=>{prior=node;apply(item)},'example')
   const face=el('span','exampleFace'),img=el('img'),tag=el('span','exampleApply glass','Apply')
   img.alt='';img.title=item.id==='water'?'Gongchen Bridge, Hangzhou':'Downtown Houston';img.width=708;img.height=513;img.loading=i<6?'eager':'lazy';img.decoding='async'
   img.src='examples/'+item.id+'.png'
   tag.textContent='Select';tag.prepend(icon('plus'));face.append(img,tag)
   const title=el('span','exampleTitle',item.title),detail=el('span','exampleDetail',item.detail)
   const meta=el('span','exampleMeta')
   meta.append(title,detail)
   node.append(face,meta)
   node.setAttribute('aria-label','Select '+item.title);node.setAttribute('aria-pressed','false')
   detail.id='example-'+item.id;node.setAttribute('aria-describedby',detail.id)
   const keywords=[item.group,item.title,item.detail,...item.specs.flatMap(s=>s.kinds.map(k=>catalog[k].join(' ')+' '+(aliases[k]||''))),item.specs.length>1?'对比 比较 对照 OSM':'',item.group==='Combined'?'组合 叠加':'',usesLidar(item)?'3DEP LiDAR 激光雷达':''].join(' ').toLowerCase()
   grid.append(node);cards.push({item,node,keywords,detail})
  }
  input.oninput=filter
  $('clearGallery').onclick=()=>{input.value='';chosen='All';filter();input.focus()}
  initialized=true;filter();applySelection()
 }
 function update(){
  if(location.hash!=='#gallery')return
  if(!initialized)init()
  const {site}=getBase(),{w,h}=projector(site.bounds),local=inUS(site.bounds)
  $('galleryResults').hidden=!hasReport(site)
  $('galleryName').textContent=site.label
  $('galleryDim').textContent=site.radius?'R '+site.radius+' m':(w*h/1e6).toFixed(2)+' km²'
  $('gallerySite').title='Change site · '+site.label
  for(const {node,item,detail} of cards){
   const blocked=usesLidar(item)&&!local
   node.disabled=blocked
   detail.textContent=blocked?'Outside USGS 3DEP coverage':item.detail
   node.title=blocked?'Choose a site within USGS 3DEP coverage':'Select '+item.title+' for '+site.label
  }
 }
 function enter(event){
  update()
  if(location.hash==='#gallery'&&prior&&event?.oldURL.endsWith('#canvas')){
   requestAnimationFrame(()=>{prior.scrollIntoView({block:'center'});prior.focus({preventScroll:true})})
  }
 }
 window.addEventListener('atlas:selection',update)
 window.addEventListener('atlas:result',update)
 window.addEventListener('hashchange',enter)
 enter()
}
