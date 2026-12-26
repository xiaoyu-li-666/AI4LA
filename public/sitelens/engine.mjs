export const demoBounds=[29.757,-95.369,29.764,-95.36];
export const roadColors={major:'#727272',collector:'#a0a0a0',local:'#989898',foot:'#929292'};
export const poiColors={Food:'#8d8d8d',Retail:'#8b8b8b',Health:'#7c7c7c',Education:'#747474',Transit:'#787878',Other:'#a3a3a3'};
export const landColors={Green:'#a5a5a5',Water:'#bbbbbb',Residential:'#cdcdcd',Commercial:'#a4a4a4',Industrial:'#b5b5b5',Institutional:'#bebebe',Other:'#d8d8d8'};
export function query(b){const s=b.join(',');return '[out:json][timeout:35];('+['building','highway','landuse','leisure','natural=water','waterway','amenity','shop','tourism','public_transport'].map(t=>'way['+t+']('+s+');').join('')+['amenity','shop','tourism','public_transport','highway=bus_stop','railway=station'].map(t=>'node['+t+']('+s+');').join('')+');out geom;'}
export function validateBounds(b) {if(b.length!==4||b.some(x=>!Number.isFinite(x))||b[0]>=b[2]||b[1]>=b[3]||b[0]<-85||b[2]>85||b[1]<-180||b[3]>180)throw Error('Invalid bounds. Enter south, west, north and east.');const p=projector(b);if(p.w*p.h>16e6||p.w>6000||p.h>6000)throw Error('Maximum area: 16 km²; maximum side: 6 km. Reduce the bounds.');if(p.w<30||p.h<30)throw Error('Each side must be at least 30 m.');return p}
export function projector(b){const lat=(b[0]+b[2])/2, k=111195, kx=k*Math.cos(lat*Math.PI/180); return {w:(b[3]-b[1])*kx,h:(b[2]-b[0])*k,xy:(lat,lon)=>[(lon-b[1])*kx,(b[2]-lat)*k],ll:(x,y)=>[b[1]+x/kx,b[2]-y/k]}}
export function clipPoly(poly,r){let out=poly.slice();for(const [a,v,side] of [[0,r[0],1],[0,r[2],-1],[1,r[1],1],[1,r[3],-1]]){const pts=out;out=[];if(!pts.length)break;let prev=pts[pts.length-1],in0=side*(prev[a]-v)>=-1e-9;for(const cur of pts){const in1=side*(cur[a]-v)>=-1e-9;if(in0!==in1){const t=(v-prev[a])/(cur[a]-prev[a]),pt=[prev[0]+t*(cur[0]-prev[0]),prev[1]+t*(cur[1]-prev[1])];pt[a]=v;out.push(pt)}if(in1)out.push(cur);prev=cur;in0=in1}}return out}
export function area(poly){let sum=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];sum+=a[0]*b[1]-a[1]*b[0]}return Math.abs(sum)/2}
export function clipLine(a,b,r){let lo=0,hi=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-r[0]],[dx,r[2]-a[0]],[-dy,a[1]-r[1]],[dy,r[3]-a[1]]]){if(Math.abs(p)<1e-12){if(q<0)return null;continue}let t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return null}return [[a[0]+lo*dx,a[1]+lo*dy],[a[0]+hi*dx,a[1]+hi*dy]]}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inside=(p,r)=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3];
function roadClass(t){if(/^(motorway|trunk|primary)/.test(t))return 'major';if(/^(secondary|tertiary)/.test(t))return 'collector';if(['footway','path','pedestrian','cycleway','steps','bridleway'].includes(t))return 'foot';return 'local'}
export function walkable(t){return t.foot!=='no'&&t.foot!=='private'&&!(t.access==='private'&&t.foot!=='yes')&&!['motorway','motorway_link','trunk','trunk_link','raceway','construction','proposed','bus_guideway'].includes(t.highway)}
function landClass(t){if(t.natural==='water'||t.waterway==='riverbank'||t.landuse==='reservoir')return 'Water';if(['park','garden','nature_reserve','recreation_ground','pitch','golf_course'].includes(t.leisure)||['grass','forest','meadow','recreation_ground','village_green','orchard'].includes(t.landuse)||['wood','grassland','scrub'].includes(t.natural))return 'Green';if(t.landuse==='residential')return 'Residential';if(['retail','commercial'].includes(t.landuse))return 'Commercial';if(['industrial','railway','construction'].includes(t.landuse))return 'Industrial';if(['school','college','university','hospital'].includes(t.amenity)||['education','institutional'].includes(t.landuse))return 'Institutional';if(t.landuse)return 'Other';return null}
function poiClass(t){if(t.public_transport||t.highway==='bus_stop'||['station','halt'].includes(t.railway))return 'Transit';if(['restaurant','cafe','bar','pub','fast_food','food_court','ice_cream'].includes(t.amenity))return 'Food';if(t.shop)return 'Retail';if(['hospital','clinic','doctors','dentist','pharmacy'].includes(t.amenity)||t.healthcare)return 'Health';if(['school','university','college','library','kindergarten'].includes(t.amenity))return 'Education';if(t.amenity||t.tourism)return 'Other';return null}
function median(xs){if(!xs.length)return null;const x=xs.slice().sort((a,b)=>a-b),i=Math.floor(x.length/2);return x.length%2?x[i]:(x[i-1]+x[i])/2}
class MinHeap{constructor(){this.a=[]}push(x){const a=this.a;a.push(x);let i=a.length-1;while(i){let p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[i],a[p]]=[a[p],a[i]];i=p}}pop(){const a=this.a,top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;while(1){let l=2*i+1,r=l+1,k=i;if(l<a.length&&a[l][0]<a[k][0])k=l;if(r<a.length&&a[r][0]<a[k][0])k=r;if(k===i)break;[a[i],a[k]]=[a[k],a[i]];i=k}}return top}get length(){return this.a.length}}
export function analyze(data,b,speed=1.2,cell=100,options={}){const p=validateBounds(b),r=[0,0,p.w,p.h],features={buildings:[],roads:[],land:[],pois:[],waterlines:[]},nodes=new Map(),adj=new Map(),edges=[],seen=new Set();let footprints=0,roadLen=0,walk=0;
for(const e of data.elements||[]){const id=e.type+'/'+e.id;if(seen.has(id))continue;seen.add(id);const t=e.tags||{};if(e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)){const pt=p.xy(e.lat,e.lon),cat=poiClass(t);if(cat&&inside(pt,r))features.pois.push({id,cat,pt,t});continue}
if(e.type!=='way'||!Array.isArray(e.geometry))continue;let xy=e.geometry.map(v=>p.xy(v.lat,v.lon));if(xy.some(v=>v.some(x=>!Number.isFinite(x))))continue;const closed=xy.length>3&&dist(xy[0],xy.at(-1))<0.01;
if(closed){let poly=clipPoly(xy.slice(0,-1),r),a=area(poly);if(a>0){if(t.building&&t.building!=='no'){features.buildings.push({id,poly,a,t,whole:xy.every(q=>inside(q,r))});footprints+=a}let cat=landClass(t);if(cat)features.land.push({id,poly,a,cat,t})}}
if(t.highway&&!['construction','proposed'].includes(t.highway)){let cat=roadClass(t.highway),ok=walkable(t);for(let i=1;i<xy.length;i++){let seg=clipLine(xy[i-1],xy[i],r);if(seg){let len=dist(...seg);if(len>0){features.roads.push({id,cat,seg,len,t});roadLen+=len;if(ok)walk+=len}}if(ok&&e.nodes?.length===xy.length){const a=String(e.nodes[i-1]),b=String(e.nodes[i]),u=xy[i-1],v=xy[i],length=dist(u,v);if(length>0){nodes.set(a,u);nodes.set(b,v);const w=length/speed;if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push([b,w]);adj.get(b).push([a,w]);edges.push({a,b,u,v,w})}}}}
if(t.waterway&&!closed){for(let i=1;i<xy.length;i++){const seg=clipLine(xy[i-1],xy[i],r);if(seg)features.waterlines.push({seg,id})}}
}
const density=[];if(!options.skipGrid)for(let x=0;x<p.w;x+=cell)for(let y=0;y<p.h;y+=cell){let rect=[x,y,Math.min(x+cell,p.w),Math.min(y+cell,p.h)],a=(rect[2]-x)*(rect[3]-y);let cover=0;for(const f of features.buildings)cover+=area(clipPoly(f.poly,rect));density.push({r:rect,ratio:cover/a})}
let center=options.center||[p.w/2,p.h/2],start=null,nearest=Infinity;for(const [id,q]of nodes){if(!inside(q,r))continue;const d=dist(q,center);if(d<nearest){nearest=d;start=id}}
const minutes=options.minutes||[5,10,15],maxSeconds=60*Math.max(...minutes);
let reach=[],reachable=Object.fromEntries(minutes.map(m=>[m,0])),dists=new Map(),heap=new MinHeap(),seeds=[];
if(options.stations){
  start=null;
  // Multi-source shortest paths. Connect each transit point to its nearest
  // walkable OSM vertex within the stated limit, charging the access link.
  const size=options.maxSnap||80, buckets=new Map();
  for(const [id,q] of nodes){const key=Math.floor(q[0]/size)+':'+Math.floor(q[1]/size);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push([id,q])}
  const unique=new Set();
  for(const station of options.stations){
   let best=null, delta=size;
   const x=Math.floor(station.pt[0]/size),y=Math.floor(station.pt[1]/size);
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const [id,q] of buckets.get(i+':'+j)||[]){const d=dist(q,station.pt);if(d<=delta){delta=d;best=id}}
   if(best!==null){
    const t=delta/speed; if(t<(dists.get(best)??Infinity)){dists.set(best,t);heap.push([t,best])}
    unique.add(best);seeds.push({id:station.id,pt:station.pt,snap:delta,node:best});
   }
  }
}
if(start!==null){dists.set(start,0);heap.push([0,start])}
if(heap.length){while(heap.length){let [d,u]=heap.pop();if(d!==dists.get(u)||d>maxSeconds)continue;for(const [v,w] of adj.get(u)||[]){let z=d+w;if(z<=maxSeconds&&z<(dists.get(v)??Infinity)){dists.set(v,z);heap.push([z,v])}}}
for(const e of edges){let da=dists.get(e.a)??Infinity,db=dists.get(e.b)??Infinity;if(Math.min(da,db)>maxSeconds)continue;for(const min of minutes){const T=min*60;let f=Math.max(0,Math.min(1,(T-da)/e.w)),g=Math.max(0,Math.min(1,(T-db)/e.w));let lerp=t=>[e.u[0]+t*(e.v[0]-e.u[0]),e.u[1]+t*(e.v[1]-e.u[1])];let ranges=f+g>=1?[[0,1]]:[[0,f],[1-g,1]];for(const [s,t]of ranges){if(t<=s)continue;const seg=clipLine(lerp(s),lerp(t),r);if(seg){reach.push({seg,min});reachable[min]+=dist(...seg)}}}}
}
const counts={};for(const f of features.pois)counts[f.cat]=(counts[f.cat]||0)+1;
const landAreas={};for(const f of features.land)landAreas[f.cat]=(landAreas[f.cat]||0)+f.a;
return {b,p,features,density,reach,reachable,...(options.travelTimes?{times:dists,vertices:nodes}:{}),seeds,start:start===null?null:nodes.get(start),snap:nearest,stats:{area:p.w*p.h,footprints,buildings:features.buildings.length,median:median(features.buildings.filter(f=>f.whole).map(f=>f.a)),roadLen,walk,poi:features.pois.length,counts,landAreas},sourceDate:data.osm3s?.timestamp_osm_base||null,elementCount:seen.size,cell,speed}
}
