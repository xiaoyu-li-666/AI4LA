import{terrainModel}from './lidar-engine.mjs';
self.onmessage=({data})=>{try{self.postMessage({ok:true,result:terrainModel(data.rasters,data.polygons,data.opts)})}catch(e){self.postMessage({ok:false,error:e.message})}};
