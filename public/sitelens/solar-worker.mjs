import{computeSolar}from './solar-engine.mjs';
self.onmessage=({data})=>{try{self.postMessage({ok:true,result:computeSolar(data.data,data.bounds,data.options)})}catch(e){self.postMessage({ok:false,error:e.message})}};
