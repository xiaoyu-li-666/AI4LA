export const $=id=>document.getElementById(id)
export const q=(selector,node=document)=>node.querySelector(selector)
export const all=(selector,node=document)=>Array.from(node.querySelectorAll(selector))
export function el(tag,cls,text){
 const e=document.createElement(tag)
 if(cls)e.className=cls
 if(text!=null)e.textContent=text
 return e
}
export function button(title,action,cls='',ico){
 const b=el('button',cls,title)
 b.type='button'
 if(ico)b.prepend(icon(ico))
 b.onclick=action
 return b
}
const glyphs={
 spark:'M3 12q8 -1 9 -9q1 8 9 9q-8 1 -9 9q-1 -8 -9 -9Z M18 4h4m-2 -2v4',
 arrow:'M12 19V5m-6 6 6-6 6 6',
 go:'M5 18 18 5M6 5h12v12',
 plus:'M5 12H19 M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M6 18 18 6',
 down:'M6 9l6 6 6-6',
 stack:'M5 7V4Q5 3 6 3H18Q19 3 19 4V7 M3 10Q3 9 4 9H20Q21 9 21 10V20Q21 21 20 21H4Q3 21 3 20Z M9 13H15',
 gallery:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15m6-12v15',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 frame:'M8 4H4v4M16 4h4v4m0 8v4h-4m-8 0H4v-4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17h7M14 21h7',
 export:'M12 15V3M7 10l5 5 5-5M4 15v4q0 1 1 1h14q1 0 1-1v-4',
 sliders:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 undo:'M9 4 4 9l5 5M4 9h11a5 5 0 0 1 0 10H9',
 redo:'M15 4l5 5-5 5m5-5H9a5 5 0 0 0 0 10h6',
 panel:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M15 4v16M7 9l3 3-3 3',
 pin:'M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 new:'M11 4H6Q4 4 4 6V18Q4 20 6 20H18Q20 20 20 18V13M10 14l1-4 8-8 3 3-8 8z',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 16v-5m0-4v.3',
 ok:'M4 13l5 5L20 6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
 left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6'
}
export function icon(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'17',height:'17','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-linejoin':'round','stroke-width':1.55}))svg.setAttribute(k,v)
 const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',glyphs[key]||glyphs.layers);svg.append(p)
 return svg
}
export function hydrate(){
 for(const e of all('[data-icon]'))e.replaceChildren(icon(e.dataset.icon))
}
let noticeTimer
export function toast(text){
 const box=$('notice');box.textContent=text;box.hidden=false
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>box.hidden=true,3500)
}
export function key2(i){return String(i+1).padStart(2,'0')}
