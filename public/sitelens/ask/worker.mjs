import {job} from './calculate.mjs'
let compute
onmessage=async({data})=>{
 const {source,site,index,sheet,skipGeo}=data
 try{
  if(source)compute=job(source,site,message=>postMessage({message}))
  if(sheet)postMessage({index,product:await compute(sheet,skipGeo)})
  else postMessage({ok:true})
 }catch(error){
  postMessage({error:error.message,index})
 }
}
