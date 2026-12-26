import {projector} from './engine.mjs';
import {bufferedBounds} from './solar-engine.mjs';
const API='https://planetarycomputer.microsoft.com/api/stac/v1';
export function gridSpec(b){const p=projector(b),rs=5,margin=500,cols=Math.ceil((p.w+2*margin)/rs),rows=Math.ceil((p.h+2*margin)/rs);if(cols*rows>600000)throw Error('Reduce the area (600,000 maximum cells at 5 m).');return {bounds:b,width:p.w,height:p.h,rs,margin,cols,rows}}
async function json(url){const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Data API HTTP '+r.status);return r.json()}
const project=f=>f.properties?.['3dep:usgs_id'];
function projection(f){const p=f.properties,cs=p['proj:projjson'];let horizontal=cs?.components?.find(c=>c.type==='ProjectedCRS')??cs;let eps=Number(horizontal?.id?.code??p['proj:epsg']);let code='EPSG:'+eps;if(eps>=26901&&eps<=26960)return '+proj=utm +zone='+(eps-26900)+' +ellps=GRS80 +units=m +no_defs';if(eps>=32601&&eps<=32660)return '+proj=utm +zone='+(eps-32600)+' +datum=WGS84 +units=m +no_defs';if(eps>=32701&&eps<=32760)return '+proj=utm +zone='+(eps-32700)+' +south +datum=WGS84 +units=m +no_defs';if(eps===3857||eps===4326)return code;throw Error('Unsupported horizontal LiDAR CRS: '+(Number.isFinite(eps)?code:'Unknown'))}
const codeOf=f=>f.properties?.['proj:projjson']?.components?.find(c=>c.type==='ProjectedCRS')?.id?.code??f.properties?.['proj:epsg']??f.properties?.['proj:projjson']?.id?.code;
function verticalOf(f){const cs=f.properties?.['proj:projjson'];return cs?.components?.find(c=>c.type==='VerticalCRS')?.name??null}
function unit(f){const b=f.properties?.['raster:bands'];return (Array.isArray(b)?b[0]:b)?.unit}
function candidates(items,base){return items.filter(f=>f.assets?.data?.href&&project(f)&&(unit(f)==='metre'||unit(f)==='meter')&&f.properties?.['proj:transform']?.length>=6)}
async function search(coll,bb){let list=[],url=API+'/search?'+new URLSearchParams({collections:coll,bbox:bb,limit:50});for(let i=0;i<2&&url;i++){const x=await json(url);list.push(...(x.features||[]));url=x.links?.find(l=>l.rel==='next'&&(!l.method||l.method==='GET'))?.href||null}return candidates(list)}
export async function readCachedDemo(){const [m,r]=await Promise.all([json('demo-lidar-meta.json'),fetch('demo-lidar-5m.bin')]);if(!r.ok)throw Error('Could not read cached LiDAR demo');const ab=await r.arrayBuffer(),n=m.cols*m.rows;if(ab.byteLength!==n*8)throw Error('Invalid cache length');return {...m,dsm:new Float32Array(ab,0,n),dtm:new Float32Array(ab,n*4,n)}}
async function rasterWindow(f,b,notes){const t=f.properties['proj:transform'],shape=f.properties['proj:shape'];if(t[0]<=0||t[4]>=0||Math.abs(t[1])>1e-8||Math.abs(t[3])>1e-8||!shape)throw Error('Rotated or invalid raster unsupported');
 const proj=window.proj4('EPSG:4326',projection(f)),corners=[[b[1],b[0]],[b[1],b[2]],[b[3],b[0]],[b[3],b[2]]].map(v=>proj.forward(v)),minx=Math.min(...corners.map(q=>q[0])),maxx=Math.max(...corners.map(q=>q[0])),miny=Math.min(...corners.map(q=>q[1])),maxy=Math.max(...corners.map(q=>q[1]));
 const w=[Math.max(0,Math.floor((minx-t[2])/t[0])-3),Math.max(0,Math.floor((maxy-t[5])/t[4])-3),Math.min(shape[1],Math.ceil((maxx-t[2])/t[0])+3),Math.min(shape[0],Math.ceil((miny-t[5])/t[4])+3)];if(w[2]<=w[0]||w[3]<=w[1])return null;
 if((w[2]-w[0])*(w[3]-w[1])>6000000)throw Error('Raster window too large. Reduce the bounds.');
 const signed=await json('https://planetarycomputer.microsoft.com/api/sas/v1/sign?'+new URLSearchParams({href:f.assets.data.href}));
 const tif=await window.GeoTIFF.fromUrl(signed.href,{allowFullFile:false,blockSize:65536,cacheSize:128}),im=await tif.getImage();if(im.getWidth()!==shape[1]||im.getHeight()!==shape[0])throw Error('Raster size does not match STAC metadata');
 const values=await im.readRasters({window:w,samples:[0],interleave:true});if(values.length!==(w[2]-w[0])*(w[3]-w[1]))throw Error('Raster pixel count mismatch');
 const nd=im.getGDALNoData(),ww=w[2]-w[0];
 return {f,proj,t,w,values,sample(lon,lat){const p=proj.forward([lon,lat]);return this.at(p[0],p[1])},at(x,y){const i=Math.floor((x-t[2])/t[0]),j=Math.floor((y-t[5])/t[4]);if(i<w[0]||i>=w[2]||j<w[1]||j>=w[3])return NaN;const v=values[(j-w[1])*ww+i-w[0]];return Number.isFinite(v)&&v!==nd&&v>-10000&&v<15000?v:NaN}}
}
export async function liveLidar(b,onStatus=()=>{}){if(!window.GeoTIFF||!window.proj4)throw Error('GeoTIFF or projection library unavailable');const spec=gridSpec(b),bb=bufferedBounds(b,515),box=[bb[1],bb[0],bb[3],bb[2]].join(',');
 onStatus('Looking for USGS 3DEP DSM and native bare-earth DTM from the same project…');const [ds,dt]=await Promise.all([search('3dep-lidar-dsm',box),search('3dep-lidar-dtm-native',box)]);
 const common=[...new Set(ds.map(project))].filter(p=>dt.some(f=>project(f)===p));if(!common.length)throw Error('No same-project DSM and DTM found in STAC.');
 // Select the newest common project with matching vertical metadata and usable tile windows.
 common.sort((a,b)=>String(ds.find(f=>project(f)===b)?.properties?.end_datetime||'').localeCompare(String(ds.find(f=>project(f)===a)?.properties?.end_datetime||'')));
 let selected=common[0],a=ds.filter(f=>project(f)===selected),d=dt.filter(f=>project(f)===selected);
 const datum=verticalOf(a[0]);if(!datum||[...a,...d].some(f=>verticalOf(f)!==datum))throw Error('Unknown or mismatched vertical datums; DSM/DTM not combined.');
 if(a.length+d.length>16)throw Error('Too many LiDAR tiles. Reduce the bounds.');onStatus('Found '+selected+' · Reading '+(a.length+d.length)+' COG windows via HTTP Range…');
 const [aa,dd]=await Promise.all([Promise.all(a.map(f=>rasterWindow(f,bb))),Promise.all(d.map(f=>rasterWindow(f,bb)))]),A=aa.filter(Boolean),D=dd.filter(Boolean);
 if(!A.length||!D.length)throw Error('No usable pixels in the tiles');
 let N=spec.rows*spec.cols,dsm=new Float32Array(N).fill(NaN),dtm=new Float32Array(N).fill(NaN),p=projector(b);
 // Reproject each output point and use nine fully projected subcell samples for DSM maximum.
 let valid=0,total=0;for(let j=0;j<spec.rows;j++){for(let i=0;i<spec.cols;i++){let x=(i+.5)*spec.rs-spec.margin,y=(j+.5)*spec.rs-spec.margin,k=j*spec.cols+i,point=p.ll(x,y);
 for(const tile of D){let v=tile.sample(...point);if(Number.isFinite(v)){dtm[k]=v;break}}
 let high=-Infinity;for(let dy of [-1.6,0,1.6])for(let dx of [-1.6,0,1.6]){const ll=p.ll(x+dx,y+dy);for(const tile of A){const v=tile.sample(...ll);if(Number.isFinite(v))high=Math.max(high,v)}}if(Number.isFinite(high))dsm[k]=high;
 if(x>=0&&x<spec.width&&y>=0&&y<spec.height){total++;if(Number.isFinite(dtm[k])&&Number.isFinite(dsm[k]))valid++}}
 if(j%60===0)await new Promise(r=>setTimeout(r,0))}
 if(!total||valid/total<.25)throw Error('Valid paired DSM/DTM coverage below 25%; cannot generate a reliable map.');
 return {...spec,dsm,dtm,project:selected,year:(a[0].properties?.start_datetime||a[0].properties?.end_datetime||'Unknown').slice(0,4),sourcePixelM:a[0].properties['proj:transform'][0],items:[...a,...d].map(f=>f.id),source:'USGS 3DEP / Microsoft Planetary Computer',mode:'Live COG window',crs:[...new Set([...a,...d].map(codeOf))].join('/')+' / '+datum};
}
