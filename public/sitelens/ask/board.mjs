import {$,el,button,key2} from './ui.mjs'

export class Workspace{
 constructor(onPick){
  this.page=$('stage');this.onPick=onPick
  this.rows=[];this.active=0;this.z=1;this.x=this.y=0;this.auto=true
  this.pointers=new Map()
  this.page.onpointerdown=e=>this.start(e)
  this.page.onpointermove=e=>this.drag(e)
  this.page.onpointerup=this.page.onpointercancel=e=>this.stop(e)
  this.page.ondblclick=e=>{
   const card=e.target.closest('[data-row]')
   if(card){this.pick(+card.dataset.row);this.fit(true)}else this.fit()
  }
  this.page.addEventListener('wheel',e=>{
   e.preventDefault()
   const rect=this.page.getBoundingClientRect()
   this.zoom(Math.exp(-Math.sign(e.deltaY)*Math.min(.3,Math.abs(e.deltaY)*(e.ctrlKey?.012:.002))),e.clientX-rect.left,e.clientY-rect.top)
  },{passive:false})
  $('fitTab').onclick=$('fitAll').onclick=()=>this.fit()
  $('zoomPct').onclick=()=>this.fit(true)
  $('larger').onclick=()=>this.zoom(1.2)
  $('smaller').onclick=()=>this.zoom(1/1.2)
  $('arrange').onclick=()=>this.layout()
  new ResizeObserver(()=>{if(this.page.clientWidth&&this.auto)this.fit(this.single);else this.paint()}).observe(this.page)
 }
 get width(){return this.page.clientWidth}
 get height(){return this.page.clientHeight}
 pick(i,notify=true){
  this.active=i
  this.rows.forEach((r,j)=>{r.node.classList.toggle('chosen',i===j);r.node.setAttribute('aria-pressed',String(i===j))})
  $('sheetLabel').textContent=this.rows.length?key2(i)+'  /  '+this.rows[i].product.title:'Sheets'
  if(notify)this.onPick(i)
  this.minimap()
 }
 start(e){
  if(e.button!==0&&e.button!==1)return
  const node=e.target.closest('[data-row]')||this.page
  node.setPointerCapture(e.pointerId)
  const p={x:e.clientX,y:e.clientY}
  this.pointers.set(e.pointerId,p)
  this.moving=null
  if(this.pointers.size===1&&node!==this.page&&e.button===0){
    this.pick(+node.dataset.row)
    this.moving=this.rows[this.active]
  }
  this.page.classList.add('grabbing')
 }
 drag(e){
  const p=this.pointers.get(e.pointerId);if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!dx&&!dy)return
  this.auto=false
  if(this.pointers.size===2){
    const b=Array.from(this.pointers.values()).find(r=>r!==p),rect=this.page.getBoundingClientRect()
    const factor=Math.hypot(e.clientX-b.x,e.clientY-b.y)/Math.max(1,Math.hypot(p.x-b.x,p.y-b.y))
    this.zoom(factor,b.x-rect.left,b.y-rect.top)
  }else if(this.moving){
   this.moving.x+=dx/this.z;this.moving.y+=dy/this.z
   this.place(this.moving)
  }else{this.x+=dx;this.y+=dy}
  p.x=e.clientX;p.y=e.clientY;this.paint()
 }
 stop(e){
  this.pointers.delete(e.pointerId)
  if(!this.pointers.size){this.moving=null;this.page.classList.remove('grabbing')}
 }
 update(outputs,active,reset=false){
  const old=this.rows
  for(const r of old)if(!outputs.includes(r.product))URL.revokeObjectURL(r.url)
  this.rows=outputs.map((product,i)=>{
   const r=old.find(v=>v.product===product)
   if(r){r.node.dataset.row=i;return r}
   const node=el('button','artboard'),img=el('img')
   const url=URL.createObjectURL(new Blob([product.svg],{type:'image/svg+xml'}))
   img.src=url;img.draggable=false;img.alt=product.title
   node.style.width=product.w+'px';node.style.height=product.h+'px'
   node.append(img);node.dataset.row=i;node.title='Drag to move · Double-click to focus'
   node.onclick=e=>{if(e.detail===0){this.pick(+node.dataset.row);this.fit(true)}}
   return {node,product,url,x:old[i]?.x||0,y:old[i]?.y||0}
  })
  $('world').replaceChildren(...this.rows.map(r=>r.node))
  $('canvas').classList.toggle('hasMaps',!!outputs.length)
  $('mini').hidden=outputs.length<2
  this.pick(active,false)
  this.rows.forEach(r=>this.place(r))
  if(reset||outputs.length!==old.length)this.layout()
  else if(this.auto)this.fit(this.single)
  else this.paint()
 }
 layout(){
  if(!this.rows.length)return
  const N=this.rows.length,w=this.width||900,h=this.height||670
  const maxH=Math.max(...this.rows.map(r=>r.product.h))+36
  let columns=1,best=0
  for(let c=1;c<=N;c++){
   const s=Math.min(w/(736*c-36),h/(maxH*Math.ceil(N/c)-36))
   if(s>best){best=s;columns=c}
  }
  this.rows.forEach((r,i)=>{
   const row=Math.floor(i/columns),count=Math.min(columns,N-row*columns)
   r.x=(i%columns+(columns-count)/2)*736
   r.y=row*maxH;this.place(r)
  })
  this.fit()
 }
 place(r){r.node.style.transform='translate('+r.x+'px,'+r.y+'px)'}
 box(single=false){
  const rows=single?[this.rows[this.active]]:this.rows
  const left=Math.min(...rows.map(r=>r.x)),top=Math.min(...rows.map(r=>r.y))
  return {left,top,w:Math.max(...rows.map(r=>r.x+r.product.w))-left,h:Math.max(...rows.map(r=>r.y+r.product.h))-top}
 }
 fit(single=false){
  this.auto=true;this.single=single
  if(!this.width||!this.rows.length)return
  const {left,top,w,h}=this.box(single),pad=this.width>650?22:14
  this.z=Math.max(.03,Math.min(1.85,(this.width-2*pad)/w,(this.height-2*pad)/h))
  this.x=(this.width-w*this.z)/2-left*this.z;this.y=(this.height-h*this.z)/2-top*this.z
  this.paint()
 }
 zoom(by,x=this.width/2,y=this.height/2){
  this.auto=false
  const z=Math.min(6,Math.max(.03,this.z*by))
  this.x=x-(x-this.x)*z/this.z;this.y=y-(y-this.y)*z/this.z;this.z=z
  this.paint()
 }
 paint(){
  $('world').style.transform='translate3d('+this.x+'px,'+this.y+'px,0) scale('+this.z+')'
  $('zoomPct').textContent=Math.round(this.z*100)+'%'
  this.page.style.backgroundPosition=this.x+'px '+this.y+'px'
  this.minimap()
 }
 minimap(){
  const field=$('miniField')
  if(!field.offsetWidth||!this.rows.length)return
  const {left,top,w,h}=this.box(),f=Math.min(field.clientWidth/w,field.clientHeight/h)
  const x=(field.clientWidth-w*f)/2-left*f,y=(field.clientHeight-h*f)/2-top*f
  const draw=(e,a,b,c,d)=>{
   Object.assign(e.style,{left:x+a*f+'px',top:y+b*f+'px',width:c*f+'px',height:d*f+'px'})
   return e
  }
  field.replaceChildren(...this.rows.map((r,i)=>{
   const b=button('',()=>{this.pick(i);this.fit(true)},i===this.active?'picked':'')
   b.setAttribute('aria-label','Focus '+r.product.title)
   return draw(b,r.x,r.y,r.product.w,r.product.h)
  }),draw(el('span'),-this.x/this.z,-this.y/this.z,this.width/this.z,this.height/this.z))
 }
}
