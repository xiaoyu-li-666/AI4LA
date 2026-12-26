export const seq=['#f2f2f2','#d1d1d1','#9d9d9d','#777777','#595959'];
export const svf=['#595959','#777777','#9d9d9d','#d1d1d1','#f2f2f2'];
export const shade={shade:'#888888',sun:'#f5f5f5',unknown:'#c1c1c1',night:'#888888',building:'#393939',missing:'#dedede'};
export const roadColors={major:'#232323',collector:'#646464',local:'#b0b0b0',foot:'#5b5b5b'};
export const roadWidth={major:3.3,collector:2.1,local:1.05,foot:1.5};
export const roadDash={major:'',collector:'',local:'',foot:'2.5 2.5'};
export const categoryPatterns={
 Green:'<rect width="6" height="6" fill="#f0f0f0"/><circle cx="1.5" cy="1.5" r=".9" fill="#777777"/><circle cx="4.5" cy="4.5" r=".9" fill="#777777"/>',
 Water:'<rect width="6" height="6" fill="#d3d3d3"/><path d="M0 2H6 M0 5H6" stroke="#949494" stroke-width=".6"/>',
 Residential:'<rect width="6" height="6" fill="#eeeeee"/><path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="#a6a6a6" stroke-width=".9"/>',
 Commercial:'<rect width="6" height="6" fill="#b4b4b4"/><path d="M0 0L6 6M6 0L0 6" stroke="#777777" stroke-width=".65"/>',
 Industrial:'<rect width="6" height="6" fill="#c4c4c4"/><path d="M-1 5L1 7M0 0L6 6M5 -1L7 1" stroke="#696969" stroke-width="1"/>',
 Institutional:'<rect width="6" height="6" fill="#e3e3e3"/><path d="M3 0V6M0 3H6" stroke="#777777" stroke-width=".7"/>',
 Other:'<rect width="6" height="6" fill="#f6f6f6"/><path d="M0 3H6" stroke="#cccccc" stroke-width=".65"/>',
 unknown:'<rect width="6" height="6" fill="#dddddd"/><path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="#8a8a8a" stroke-width=".75"/>',
 missing:'<rect width="6" height="6" fill="#f8f8f8"/><circle cx="1.5" cy="1.5" r=".9" fill="#8b8b8b"/><circle cx="4.5" cy="4.5" r=".9" fill="#8b8b8b"/>'
};
export function defs(prefix,keys){return '<defs>'+keys.map(k=>'<pattern id="'+prefix+'-'+k+'" patternUnits="userSpaceOnUse" width="6" height="6">'+categoryPatterns[k]+'</pattern>').join('')+'</defs>'}
export const pattern=(prefix,k)=>'url(#'+prefix+'-'+k+')';
export function mark(x,y,cat,s=3.9){x=+x;y=+y;const ink=cat==='Transit'?'#d88b30':'#484848',edge='#ffffff';if(cat==='Food')return '<circle cx="'+x+'" cy="'+y+'" r="'+s+'" fill="'+ink+'" stroke="'+edge+'" stroke-width=".75"/>';if(cat==='Retail')return '<rect x="'+(x-s)+'" y="'+(y-s)+'" width="'+(2*s)+'" height="'+(2*s)+'" fill="'+ink+'" stroke="'+edge+'" stroke-width=".75"/>';if(cat==='Health')return '<path d="M'+(x-s)+' '+y+'h'+(2*s)+'M'+x+' '+(y-s)+'v'+(2*s)+'" stroke="'+ink+'" stroke-width="1.8" stroke-linecap="square"/>';if(cat==='Education')return '<path d="M'+x+' '+(y-s-1)+'L'+(x+s+1)+' '+(y+s)+'H'+(x-s-1)+'Z" fill="'+ink+'" stroke="'+edge+'" stroke-width=".75"/>';if(cat==='Transit')return '<path d="M'+x+' '+(y-s-1)+'L'+(x+s+1)+' '+y+'L'+x+' '+(y+s+1)+'L'+(x-s-1)+' '+y+'Z" fill="'+ink+'" stroke="'+edge+'" stroke-width=".75"/>';return '<circle cx="'+x+'" cy="'+y+'" r="'+s+'" fill="#aaa" stroke="#fff" stroke-width="1.2"/>'}
export function origin(x,y){return '<circle cx="'+x+'" cy="'+y+'" r="5.8" fill="#eee" stroke="white" stroke-width="1"/><circle cx="'+x+'" cy="'+y+'" r="2.2" fill="#e59c49"/>'}
// Self-contained glass keys also travel with the editable SVG.
export function gridLegend(items,txt,prefix){
 const id=prefix+'-glaze'
 const glaze='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="white" stop-opacity=".82"/><stop offset=".34" stop-color="white" stop-opacity=".12"/><stop offset=".69" stop-color="white" stop-opacity=".01"/><stop offset="1" stop-color="white" stop-opacity=".38"/></linearGradient></defs>'
 return glaze+items.map(([c,l,draw],i)=>{
   const x=24+(i%4)*144,y=417+Math.floor(i/4)*15
   const tile=(dy,fill,edge='none')=>'<rect x="'+x+'" y="'+(y-10+dy)+'" width="12" height="12" rx="3.6" fill="'+fill+'" stroke="'+edge+'" stroke-width=".65"/>'
   const body=tile(1,'#e9e9e7')+tile(0,draw?'#f1f1ef':c)+ (draw?draw(x,y):'')+tile(0,'url(#'+id+')','white')
   return '<g class="key" transform="translate(0 0)">'+body+txt(x+17,y,l,10,'#737373')+'</g>'
 }).join('')
}
