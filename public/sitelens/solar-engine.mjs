import{projector,clipPoly,area}from './engine.mjs';
const rad=Math.PI/180;
export function solarPosition(lat,lon,local,offset){
 const [date,time]=local.split('T'),[Y,M,D]=date.split('-').map(Number),[h,m]=time.split(':').map(Number);
 const utc=Date.UTC(Y,M-1,D,h,m)-offset*3600000, d=new Date(utc),jd=utc/86400000+2440587.5,T=(jd-2451545)/36525;
 const L=(280.46646+T*(36000.76983+T*.0003032))%360,M0=(357.52911+T*(35999.05029-.0001537*T))*rad,e=.016708634-T*(.000042037+.0000001267*T);
 const c=(1.914602-T*(.004817+.000014*T))*Math.sin(M0)+(.019993-.000101*T)*Math.sin(2*M0)+.000289*Math.sin(3*M0);
 const omega=(125.04-1934.136*T)*rad,lambda=(L+c-.00569-.00478*Math.sin(omega))*rad;
 const eps0=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60,eps=(eps0+.00256*Math.cos(omega))*rad;
 const dec=Math.asin(Math.sin(eps)*Math.sin(lambda)),y=Math.tan(eps/2)**2,Lr=L*rad;
 const eq=4/rad*(y*Math.sin(2*Lr)-2*e*Math.sin(M0)+4*e*y*Math.sin(M0)*Math.cos(2*Lr)-.5*y*y*Math.sin(4*Lr)-1.25*e*e*Math.sin(2*M0));
 let mins=d.getUTCHours()*60+d.getUTCMinutes()+eq+4*lon, H=((mins%1440+1440)%1440/4-180)*rad,phi=lat*rad;
 let altitude=Math.asin(Math.max(-1,Math.min(1,Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H))));
 let az=(Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/rad+180+360)%360;
 return {alt:altitude/rad,az,utc:d.toISOString()};
}
export function bufferedBounds(b,pad=500){const lat=(b[0]+b[2])/2,k=111195;return [b[0]-pad/k,b[1]-pad/(k*Math.cos(lat*rad)),b[2]+pad/k,b[3]+pad/(k*Math.cos(lat*rad))]}
export function buildingHeight(t,floor=3.3){let s=String(t.height??'').trim(),h=null;if(/^\d+(\.\d+)?\s*(m|meters?|metres?)?$/i.test(s))h=parseFloat(s);else if(/^\d+(\.\d+)?\s*(ft|feet|')$/i.test(s))h=parseFloat(s)*.3048;if(h>0&&h<=1000)return{h,kind:'height'};let n=Number(t['building:levels']);if(n>0&&n<=200)return{h:n*floor,kind:'levels'};return{h:null,kind:'unknown'}}
function inside(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
export function computeSolar(data,b,opts){
 const p=projector(b),step=opts.grid,pad=500,eye=opts.eye,floor=opts.floor,assume=opts.assume,range=500,azN=72;
 const nx=Math.ceil(p.w/step),ny=Math.ceil(p.h/step);if(nx*ny>18000)throw Error('Grid too fine. Use 10/20/30 m or a smaller area (18,000 point maximum).');
 // Use a 5 m raster where feasible. Sample points and obstruction rays use the same raster.
 const rs=5,margin=Math.ceil(pad/rs)*rs,cols=Math.ceil((p.w+2*margin)/rs),rows=Math.ceil((p.h+2*margin)/rs);
 if(cols*rows>2400000)throw Error('Area too large. Reduce to neighborhood scale.');
 const hgrid=new Float32Array(cols*rows),unknown=new Uint8Array(cols*rows),foot=new Uint8Array(cols*rows),quality={height:0,levels:0,unknown:0,total:0,area:{height:0,levels:0,unknown:0}};
 const idSet=new Set(),outlines=[];
 for(const e of data.elements??[]){if(e.type!=='way'||!e.tags?.building||e.tags.building==='no'||!Array.isArray(e.geometry)||e.geometry.length<4||idSet.has(e.id))continue;idSet.add(e.id);const xy=e.geometry.map(g=>p.xy(g.lat,g.lon));if(xy.some(v=>v.some(z=>!Number.isFinite(z))))continue;const first=xy[0],last=xy.at(-1);if(Math.hypot(first[0]-last[0],first[1]-last[1])>.1)continue;
 const f=buildingHeight(e.tags,floor),poly=xy.slice(0,-1),clip=clipPoly(poly,[0,0,p.w,p.h]),a=area(clip);
 if(a>0){quality[f.kind]++;quality.total++;quality.area[f.kind]+=a;outlines.push({poly:clip,kind:f.kind})}
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(const q of poly){xmin=Math.min(xmin,q[0]);xmax=Math.max(xmax,q[0]);ymin=Math.min(ymin,q[1]);ymax=Math.max(ymax,q[1])}
 const x0=Math.max(0,Math.floor((xmin+margin)/rs)),x1=Math.min(cols-1,Math.floor((xmax+margin)/rs)),y0=Math.max(0,Math.floor((ymin+margin)/rs)),y1=Math.min(rows-1,Math.floor((ymax+margin)/rs));
 const height=f.h??(assume>0?assume:0);
 for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){const X=(ix+.5)*rs-margin,Y=(iy+.5)*rs-margin;if(!inside(X,Y,poly))continue;const k=iy*cols+ix;foot[k]=1;hgrid[k]=Math.max(hgrid[k],height);if(f.kind==='unknown')unknown[k]=1}
 }
 if(!quality.total)throw Error('No usable closed building footprints in the extent. Cannot compute a reliable model.');
 const sun=solarPosition((b[0]+b[2])/2,(b[1]+b[3])/2,opts.local,opts.offset);const T=Math.tan(sun.alt*rad);
 // Ray offsets sampled at 2.5 m and deduplicated to approximate grid traversal.
 function offsets(az){let x=Math.sin(az*rad),y=-Math.cos(az*rad),list=[],last=-1;for(let d=rs/2;d<=range;d+=rs/2){let ix=Math.round(x*d/rs),iy=Math.round(y*d/rs);let key=iy*100000+ix;if((!ix&&!iy)||key===last)continue;last=key;list.push([ix,iy,Math.max(rs/2,Math.hypot(ix,iy)*rs)])}return list}
 const dirs=Array.from({length:azN},(_,i)=>offsets(i*360/azN)),solarRay=offsets(sun.az),cells=[];let sum=0,valid=0,uncertain=0,shade=0,lit=0,shadowUnknown=0;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x0=i*step,y0=j*step,x1=Math.min(x0+step,p.w),y1=Math.min(y0+step,p.h),x=(x0+x1)/2,y=(y0+y1)/2,ix=Math.floor((x+margin)/rs),iy=Math.floor((y+margin)/rs),k=iy*cols+ix;if(foot[k]){cells.push({x0,y0,x1,y1,building:true});continue}
 let sv=0,hasUnknown=false;for(const ray of dirs){let max=0;for(const [dx,dy,d]of ray){const X=ix+dx,Y=iy+dy;if(X<0||X>=cols||Y<0||Y>=rows)break;const k2=Y*cols+X;if(unknown[k2])hasUnknown=true;let slope=(hgrid[k2]-eye)/d;if(slope>max)max=slope}sv+=1/(1+max*max)}sv/=azN;sum+=sv;valid++;if(hasUnknown)uncertain++;
 let sh='night';if(sun.alt>0){let isShadow=false,miss=false;for(const [dx,dy,d]of solarRay){const X=ix+dx,Y=iy+dy;if(X<0||X>=cols||Y<0||Y>=rows)break;const k2=Y*cols+X;if(unknown[k2])miss=true;if((hgrid[k2]-eye)/d>T){isShadow=true;break}}sh=isShadow?'shade':miss&&assume<=0?'unknown':'sun';if(sh==='shade')shade++;else if(sh==='sun')lit++;else shadowUnknown++}
 cells.push({x0,y0,x1,y1,svf:sv,uncertain:hasUnknown,shadow:sh})
 }
 return {b,w:p.w,h:p.h,opts,sun,quality,outlines,cells,valid,mean:valid?sum/valid:null,uncertain,shade,lit,shadowUnknown,sourceDate:data.osm3s?.timestamp_osm_base??null,range,rs,azN};
}
