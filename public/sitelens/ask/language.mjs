// Local bilingual semantic retrieval. Never sends prompts to third parties.
// Viterbi tokenization + pooled, L2-normalized Model2Vec vectors (see NOTICE).
import {catalog} from './catalog.mjs'
const stop=/\b(?:a|an|the|to|of|from|is|are|can|could|show|where|what|please|do|here|make|draw|this|there|in|our|site|map|maps|display|would|like|generate|give|you|want|need|how|me|nearby|which|more|it|on|and|around|i|my|with|for|at|area|neighborhood)\b|帮我|周边|请问|这个|附近|可以|在哪[里儿]|哪些|如何|想要|看一下|来一张|什么|分析图|展示|生成|一份|有多少|能否|这块地|的|我|请|图|做|吗/g
function unit(v){
 let n=0;for(let x of v)n+=x*x
 if(n)for(let i=0;i<v.length;i++)v[i]/=Math.sqrt(n)
 return v
}
function dot(a,b){let n=0;for(let k=0;k<256;k++)n+=a[k]*b[k];return n}
export function createIndex(tokens,buf){
 if(buf.byteLength!==tokens.length*160)throw Error('Invalid local language index.')
 const vocab=new Map(tokens.map(([w,p],i)=>[w,[i,p]])),scale=new Float32Array(buf,0,tokens.length*8),q=new Uint8Array(buf,tokens.length*32)
 const max=Math.max(...tokens.map(([word])=>word.length))
 function split(word){
  const s='▁'+word,score=new Float32Array(s.length+1).fill(-Infinity),parent=[],ids=[]
  score[0]=0
  for(let i=0;i<s.length;i++){
   for(let j=i+1;j<=Math.min(s.length,i+max);j++){
    const part=vocab.get(s.slice(i,j))
    if(!part&&j>i+1)continue
    const z=score[i]+(part?part[1]:-25)
    if(z>score[j]){score[j]=z;parent[j]=i;ids[j]=part?.[0]}
   }
  }
  const out=[]
  for(let j=s.length;j>0;j=parent[j])if(ids[j]!=null&&tokens[ids[j]][0]!=='▁')out.push(ids[j])
  return out
 }
 function embed(s){
  const words=s.toLowerCase().normalize('NFKC').replace(stop,' ').match(/[a-z]+|[\u4e00-\u9fff]+/g)||[],a=new Float32Array(256)
  for(const w of words)for(const id of split(w))for(let k=0;k<128;k++){
    const u=q[id*128+k],factor=scale[id*8+(k>>4)]
    a[2*k]+=((u&15)-8)*factor;a[2*k+1]+=((u>>4)-8)*factor
  }
  return unit(a)
 }
 const prototypes=Object.entries(catalog).map(([key,[title,sample,words]])=>[key,[title,sample,...words.split('|'),...words.split('|').at(-1).split(' ').filter(s=>s.length>1)].map(embed)])
 return text=>{
  const v=embed(text)
  return prototypes.map(([key,a])=>({key,score:Math.max(...a.map(b=>dot(v,b)))})).sort((a,b)=>b.score-a.score)
 }
}
let loading
export function prepareLanguage(){
 return loading??=Promise.all(['tokens.json','language.bin'].map(async f=>{
  const res=await fetch(new URL(f,import.meta.url))
  if(!res.ok)throw Error('Language pack could not load')
  return f.endsWith('.bin')?res.arrayBuffer():res.json()
 })).then(([t,b])=>createIndex(t,b)).catch(()=>null)
}
