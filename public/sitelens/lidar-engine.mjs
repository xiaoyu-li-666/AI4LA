import{solarPosition}from './solar-engine.mjs';
const rad=Math.PI/180;
function pointIn(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function quantile(a,q){if(!a.length)return null;a.sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(q*(a.length-1)))]}
export function terrainModel(r,polys,opts){const {bounds:b,cols,rows,width:w,height:h,margin,rs}=r,step=opts.grid,nx=Math.ceil(w/step),ny=Math.ceil(h/step);if(nx*ny>18000)throw Error('Maximum 18,000 output cells. Use a coarser grid or smaller area.');const N=cols*rows;if(r.dsm.length!==N||r.dtm.length!==N)throw Error('Inconsistent raster lengths');const dsm=new Float32Array(r.dsm),dtm=r.dtm,mask=new Uint8Array(N),buildings=new Uint8Array(N);
 let ground=[];for(let i=0;i<N;i+=29)if(Number.isFinite(dtm[i]))ground.push(dtm[i]);const med=quantile(ground,.5);if(med===null)throw Error('No valid ground pixels');
 let qa=0;
 for(let k=0;k<N;k++){const base=Number.isFinite(dtm[k])?dtm[k]:med;if(Number.isFinite(dsm[k])&&dsm[k]-base>opts.cap){dsm[k]=NaN;mask[k]=1;qa++}else if(Number.isFinite(dsm[k])&&Number.isFinite(dtm[k]))dsm[k]=Math.max(dsm[k],dtm[k])}
 for(const poly of polys){let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(const v of poly){xmin=Math.min(xmin,v[0]);xmax=Math.max(xmax,v[0]);ymin=Math.min(ymin,v[1]);ymax=Math.max(ymax,v[1])}const x0=Math.max(0,Math.floor((xmin+margin)/rs)),x1=Math.min(cols-1,Math.floor((xmax+margin)/rs)),y0=Math.max(0,Math.floor((ymin+margin)/rs)),y1=Math.min(rows-1,Math.floor((ymax+margin)/rs));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(pointIn((i+.5)*rs-margin,(j+.5)*rs-margin,poly))buildings[j*cols+i]=1}
 let alldata=0,pairs=0,groundCells=0,surfCells=0;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i+.5)*rs-margin,y=(j+.5)*rs-margin,k=j*cols+i;if(x<0||x>=w||y<0||y>=h)continue;alldata++;if(Number.isFinite(dtm[k]))groundCells++;if(Number.isFinite(dsm[k]))surfCells++;if(Number.isFinite(dtm[k])&&Number.isFinite(dsm[k]))pairs++}
 if(pairs/Math.max(1,alldata)<.25)throw Error('Valid paired LiDAR coverage below 25%.');
 const azN=72,range=500,sun=solarPosition((b[0]+b[2])/2,(b[1]+b[3])/2,opts.local,opts.offset),T=Math.tan(sun.alt*rad);
 function offsets(az){let x=Math.sin(az*rad),y=-Math.cos(az*rad),list=[],last=NaN;for(let d=rs/2;d<=range;d+=rs/2){let i=Math.round(x*d/rs),j=Math.round(y*d/rs),key=j*100000+i;if((!i&&!j)||key===last)continue;last=key;list.push([i,j,Math.hypot(i,j)*rs])}return list}
 const dirs=Array.from({length:azN},(_,i)=>offsets(i*360/azN)),solarRay=offsets(sun.az),cells=[];let lowSum=0,highSum=0,valid=0,uncert=0,shade=0,lit=0,shUnknown=0,receiverMissing=0,buildingCount=0,canopy=0,canopyDen=0;let groundValues=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
 const x0=i*step,y0=j*step,x1=Math.min(x0+step,w),y1=Math.min(y0+step,h),x=(x0+x1)/2,y=(y0+y1)/2,ix=Math.floor((x+margin)/rs),iy=Math.floor((y+margin)/rs),k=iy*cols+ix,base=dtm[k],top=dsm[k],isbuilding=!!buildings[k],hag=Number.isFinite(base)&&Number.isFinite(top)?Math.max(0,top-base):null,cell={x0,y0,x1,y1,dtm:Number.isFinite(base)?base:null,dsm:Number.isFinite(top)?top:null,hag,building:isbuilding,qaMasked:!!mask[k]};
 if(Number.isFinite(base))groundValues.push(base);
 // Candidate aboveground surfaces outside current OSM building mask, not classified trees.
 if(!isbuilding&&hag!==null){canopyDen++;if(hag>=2)canopy++}cell.tallProxy=hag===null?null:!isbuilding&&hag>=2;
 if(isbuilding){buildingCount++;cells.push(cell);continue}
 if(!Number.isFinite(base)){receiverMissing++;cell.noGround=true;cells.push(cell);continue}
 const z=base+opts.eye,own=Number.isFinite(top)?Math.max(0,(top-z)/(rs/2)):0,ownUnknown=!Number.isFinite(top);let hi=0,lo=0,missN=0;
 for(const ray of dirs){let max=own,missing=ownUnknown;for(const [dx,dy,d]of ray){const X=ix+dx,Y=iy+dy;if(X<0||X>=cols||Y<0||Y>=rows){missing=true;break}const v=dsm[Y*cols+X];if(!Number.isFinite(v)){missing=true;continue}max=Math.max(max,(v-z)/d)}const sv=1/(1+max*max);hi+=sv;if(!missing)lo+=sv;else missN++}
 cell.svf=hi/azN;cell.svfLow=lo/azN;cell.unknownDirections=missN;valid++;highSum+=cell.svf;lowSum+=cell.svfLow;if(missN)uncert++;
 let sh='night';if(sun.alt>0){let knownShadow=own>T,missing=ownUnknown;for(const [dx,dy,d]of solarRay){const X=ix+dx,Y=iy+dy;if(X<0||X>=cols||Y<0||Y>=rows){missing=true;break}const v=dsm[Y*cols+X];if(!Number.isFinite(v)){missing=true;continue}if((v-z)/d>T){knownShadow=true;break}}
 // Low sun can be obstructed beyond the 500 m halo. Treat unresolved no-obstruction samples as unknown.
 sh=knownShadow?'shade':missing||sun.alt<15?'unknown':'sun';if(sh==='shade')shade++;else if(sh==='sun')lit++;else shUnknown++}
 cell.shadow=sh;cells.push(cell)
 }
 const lo=quantile(groundValues,.02),hi=quantile(groundValues,.98);
 return {bounds:b,w,h,opts,source:r.source,mode:r.mode,project:r.project,year:r.year,items:r.items,sourcePixelM:r.sourcePixelM,crs:r.crs,sun,cells,valid,mean:valid?highSum/valid:null,meanLow:valid?lowSum/valid:null,uncert,shade,lit,shUnknown,receiverMissing,buildingCount,qa,groundCoverage:groundCells/alldata,surfaceCoverage:surfCells/alldata,pairCoverage:pairs/alldata,canopy,canopyDen,groundMin:lo,groundMax:hi,range,rs,azN};
}
