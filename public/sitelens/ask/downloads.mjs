import {key2} from './ui.mjs'

export async function fileBlob(product,format){
 if(format==='geojson'){
  const b=product.geo||await new Response(product.compressed.stream().pipeThrough(new DecompressionStream('gzip'))).blob()
  const data=Object.assign(JSON.parse(await b.text()),product.meta)
  return new Blob([JSON.stringify(data)],{type:'application/geo+json'})
 }
 const svg=new Blob([product.svg],{type:'image/svg+xml;charset=utf-8'})
 if(format==='svg')return svg
 const image=new Image(),url=URL.createObjectURL(svg)
 try{
  image.src=url
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=product.w*3;canvas.height=product.h*3
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  canvas.width=canvas.height=1
  if(!file)throw Error('This image is too large to rasterize. Try SVG.')
  return file
 }finally{URL.revokeObjectURL(url)}
}
// ZIP files use store mode. CRC is calculated over the actual downloaded bytes.
const table=Array.from({length:256},(_,v)=>{
 for(let i=0;i<8;i++)v=v&1?0xedb88320^(v>>>1):v>>>1
 return v>>>0
})
const word=v=>[v&255,(v>>>8)&255],dword=v=>[...word(v),...word(v>>>16)]
export async function zip(files){
 const data=[],directory=[]
 let offset=0,size=0
 for(const [name,blob] of files){
  const str=new TextEncoder().encode(name)
  let crc=-1
  for(const byte of new Uint8Array(await blob.arrayBuffer()))crc=(crc>>>8)^table[(crc^byte)&255]
  const mid=[...word(20),...word(2048),0,0,0,0,33,0,...dword(~crc),...dword(blob.size),...dword(blob.size),...word(str.length),0,0]
  const local=new Uint8Array([80,75,3,4,...mid,...str])
  const entry=new Uint8Array([80,75,1,2,20,0,...mid,0,0,0,0,0,0,0,0,0,0,...dword(offset),...str])
  data.push(local,blob);directory.push(entry)
  offset+=local.length+blob.size;size+=entry.length
  if(offset+size>0xffffff00)throw Error('These files are too large to bundle. Export one map at a time.')
 }
 const end=new Uint8Array([80,75,5,6,0,0,0,0,...word(files.length),...word(files.length),...dword(size),...dword(offset),0,0])
 return new Blob([...data,...directory,end],{type:'application/zip'})
}
export async function saveMaps(outputs,index,format,all,note=()=>{},signal){
 const files=[]
 for(const [i,p] of outputs.entries())if(all||i===index){
  signal?.throwIfAborted()
  note('Preparing '+format.toUpperCase()+' · '+(files.length+1)+' of '+(all?outputs.length:1))
  const name=p.title.replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,60)
  files.push(['SiteLens-'+key2(i)+'-'+name+'.'+format,await fileBlob(p,format)])
 }
 if(!files.length)throw Error('Choose a map to export first.')
 const [name,blob]=files.length>1?['SiteLens-'+format+'.zip',await zip(files)]:files[0]
 signal?.throwIfAborted()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 return name
}
