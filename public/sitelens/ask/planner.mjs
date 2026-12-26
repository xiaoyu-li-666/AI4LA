import {catalog,classic,defaults,names,needsModel} from './catalog.mjs'
import {spoken,extractTopics,styles,has,uniq} from './intent.mjs'
import {parameters,locate} from './parameters.mjs'
import {center,knownSite,around,same} from './sources.mjs'
export const titleFor=r=>r.title||r.kinds.map(k=>k==='tag'?r.tag.join('='):names[k]).join(' + ')
const unsupported=[
 [/好热|凉快|炎凉|有多热|热不热|热舒适|气候|受热|辐射量|coolest|hottest|how hot|real[- ]time weather|microclimate/,'No site weather or thermal measurements are available. Sun and shade can be mapped separately.',['Walking shade','Solar path']],
 [/日照时长|日照时间总|全天日照|sun(?:light|shine) duration|sun hours|hours of sun/,'A full-day insolation model is not available. Compare direct sun at up to eight daylight times instead.',['Show shade from 9 am to 4 pm','Solar path']],
 [/鸟类|动物|生物多样|种群|昆虫|bird counts?|biodiversity|species abundance|动物栖息地/,'The available land cover is not a field survey of local species.',['Green space','Water network']],
 [/停车费|通行费|犯罪|行人流量|人群|客群|实时人数|拥挤程度|消费水平|公交线路|公交路线|公交线网|地铁线路|线路走向|transit routes?|bus lines?|bike time|骑行时间|骑行等时/,'No counts, route schedules or travel model for that request are available.',['Transit stops','Walking reach']],
 [/wind (?:rose|speed|direction|field|analysis|corridor|map)|windy|prevailing wind|\bwind\b|风速|风向|风环境|风场|风玫瑰|通风|有风(?!景)|风廊/,'A local wind time series or flow model is required. I have no verified wind field here.',['Street hierarchy','Sky view factor']],
 [/temperature|thermal|urban heat|heat island|humidity|舒适|气温|体感|热环境|地表温|热岛|温度|湿度|炎热|热辐射|pm2\.?5|air quality|空气质量|日射量|radiation/,'No weather or thermal measurements are available. Geometric shade and visible sky do not measure temperature or comfort.',['Direct shade','Walking shade','Sky view factor']],
 [/人口|就业人数|人流|客流|车流量|车速|实时交通|犯罪|房价|收入|地价|拥堵|traffic (?:counts?|volume|speed|flow|congestion)|pedestrian flow|footfall|population|demograph|wealth|income|house price|crime|accident|live traffic/,'There is no verified demographic, property or traffic-count layer. Mapped buildings and POIs cannot establish those values.',['Building density','POI density','Street hierarchy']],
 [/分贝|实测噪|声压|decibel|\bdb(?:a)?\b|measured noise/,'No calibrated sound levels are loaded. A road-distance screen can show proximity only.',['Road proximity']],
 [/班次|发车|等待时间|时刻表|乘坐|乘车|乘公交|开车|驾车|车程|行车时间|travel by (?:bus|car)|driv(?:e|ing) (?:time|distance)|by car|bus frequency|transit time|public transit travel/,'No timetable or vehicle travel-time source is connected. Transit access here measures walking to mapped stops.',['Transit access','Walking reach']],
 [/洪涝|内涝|淹没|积水|洪水|排水|水深|降雨|径流|洪泛|flood|rainfall|runoff|drainage|soil|土壤|地质/,'This needs additional hydrological or soil data. Mapped water and topography are available separately.',['Water network','Ground elevation','Slope']],
 [/卫星|航拍|遥感|ndvi|卫片|树种|植物种类|树龄|satellite|species|aerial|地籍|产权|地界|法定|parcel ownership|legal zoning|容积率|floor area ratio|\bfar map\b|3d model|三维模型/,'The loaded datasets do not establish that attribute. I will not fill it in from unrelated features.',['Land use','Building heights','Green space']],
 [/伪造|编造|模拟数据|捏造|随机生成|假数据|make up|fabricate|dummy data|fake data|invent data/,'Maps require actual source features. Select a site, or import a georeferenced OSM extract.',[]]
]
function selectors(s,list,current){
 const all=/all (?:the |these |my )?(?:maps|sheets|figures|of them|layers)|every (?:map|sheet)|entire (?:set|atlas)|both maps|全部|整套|所有图|每张|统一|这几张|这[两三四234]张|都改|都用/.test(s)
 const ix=s.match(/第\s*(\d+)\s*(?:张|幅|个|页)|(?:sheet|map|figure|#)\s*#?\s*(\d+)(?!\d|:|\s?(?:pm|am|min|m\b|km))/)
 const order=s.match(/\b(first|second|third|fourth|fifth|last|previous|next)\s+(?:map|sheet|figure)|上[一1]张|下[一1]张|最后[一1]张/)
 let index=current
 if(ix)index=+(ix[1]||ix[2])-1
 if(order)index=({first:0,second:1,third:2,fourth:3,fifth:4,last:list.length-1,previous:Math.max(0,current-1),next:Math.min(list.length-1,current+1)})[order[1]]??(order[0].startsWith('上')?Math.max(0,current-1):order[0].startsWith('下')?Math.min(list.length-1,current+1):list.length-1)
 if((order||ix)&&(index<0||index>=list.length))throw Error('Choose an existing sheet number.')
 return {all,index,explicit:!!(ix||order)}
}
function applies(p,r){
 const a=r.kinds,any=(...k)=>k.some(x=>a.includes(x))
 return !!((p.minutes||p.speed)&&any('walk','walkshade','access')||(p.times||p.day||p.offset!=null)&&any('sunpath','shade','walkshade','svf')||p.grid&&any('density','streetgrid','poigrid','opportunity','gap')||(p.model||p.resolution||p.eye)&&a.some(needsModel)||p.widths&&any('noise')||p.gap&&any('gap','opportunity')||p.only!==undefined&&any('walkshade','shade'))
}
const pick=(o,ks)=>Object.fromEntries(ks.filter(k=>o[k]!=null).map(k=>[k,o[k]]))
export function parse(text,state={},semantic=null,choice){
 const {list=[],current=0,settings={}}=state
 text=text.replace(/(?:第[一二三四五六七八九十\d]+[张幅]|其[他余它]|其他的|剩下的|别的)(?:图纸?|的)?(?:都)?(?:不要动|保持不变|别动|不变|不要改|不用改|不改|不用动)|(?:leave|keep)\s+(?:the )?(?:(?:first|second|third|other|remaining|rest of the) (?:maps?|sheets?)|rest|others?) (?:as (?:it is|they are)|alone|unchanged)/gi,'')
 let site=state.site,s=spoken(text)
 if(!s||s.length>640)throw Error('Enter a request of up to 640 characters.')
 const op=(action,extra={})=>({action,...extra})
 if(/^(?:undo|back|revert|撤销|撤回|回退|退回|返回上一步|上一步)(?:\s*(?:last|change|上一步|刚才的修改))*[.!。！]?$/.test(s))return op('undo')
 if(/^(redo|恢复|重做|前进)[.!。！]?$/.test(s))return op('redo')
 if(/^(?:help|what can you do.*|instructions|examples|\/|\/help|命令|帮助|能做什么.*|你能做什么.*|有哪些分析.*|能做哪些.*|示例|功能)$/.test(s))return op('help')
 if(/^(?:fit|tidy|arrange|reset layout|排列|整理|居中|全部居中|适应画布|重新排列)(?: all|图纸| maps)?$/.test(s))return op('layout')
 if(/^(?:clear|start over|new chat|clear canvas|清空画布|清空|重新开始)$/.test(s))return op('clear')
 const {index,explicit,all}=selectors(s,list,current),exists=list.length>0,prev=list[index]||{...defaults,...settings,kinds:[]}
 for(const [re,message,suggest] of unsupported)if(re.test(s))return op('clarify',{message,suggest})
 const download=/geojson|svg|png|export|download|导出|下载|矢量文件/.test(s)?/geojson/.test(s)?'geojson':/png/.test(s)?'png':'svg':null
 if(/(?:autocad|dwg|\.?dxf|shapefile|\bshp\b|pptx|tiff|ppt\b)/.test(s))return op('clarify',{message:'Canvas export supports layered SVG, PNG and GeoJSON. Choose a supported format.',suggest:['Export SVG','Export GeoJSON']})
 if(exists&&/how (?:was|did|is|are)|where (?:is|did).{0,22}data|provenance|source[s]?\b|method|explain|what does|数据源|来源|原理|怎么[计得]|怎么算|解释|依据|数据日期|可信/.test(s)&&!download)return op('explain',{index})
 if(exists&&!extractTopics(s).topics.length&&/^(?:多少|有多少|占比|统计|结论|对比结果|how many|how much|summari[sz]e|results|what percentage)|(?:有多少|是多少|统计一下|占比多少|多长|几公里|多少米)[呢吗?？。]*$/.test(s)&&!/\d/.test(s))return op('summary',{index})
 const located=locate(text),quotedTitle=text.match(/(?:title|rename|标题|命名|改名)[^“"']{0,18}["“']([^”"']{1,60})["”']/i)?.[1]
 s=spoken(located.rest)
 const style=styles(s,prev)
 if(quotedTitle)style.title=quotedTitle
 if(style.title)s=s.replace(/(?:title|rename|标题|命名|改名).*/,'')
 let {topics,option}=extractTopics(s)
 const mentions=topics.length
 if((/^(?:只看|只保留|只显示|仅显示|show only|only show|keep only)/.test(s))&&topics.length===1&&prev.kinds.includes('walkshade')&&['roads','paths'].includes(topics[0])&&/阴|荫|晒|sun|shade/.test(s))topics=['walkshade']
 const {p,radius}=parameters(s,prev,topics)
 if(p.near&&topics.length>1){
  topics=topics.filter(t=>t!==p.near.target)
  if(p.near.target==='poi'){delete option.cats;delete option.tags}
 }
 const add=/^(?:\+|add\b|also |plus |overlay\b|include |再加|叠加|增加|添加|加上|补充|同时|再叠)|叠加|加上|再加|加一个|覆盖上|overlay|on top|放到.+上/.test(s)
 const rm=/remove|delete|hide|exclude|without|删|去掉|移除|拿掉|不[要用]|隐藏|别显示/.test(s.replace(/(?:没有|不要|不用|without|no)\s*(?:遮阴|阴影|遮荫|shade|shadows?)/gi,''))
 const split=/separate|separately|split|each on|individual|分别|分开|各出|单独|独立|(?<!第)[2-9]张|多张|拆开/.test(s)
 let merge=/together|overlay|combined?|on (?:a |the )?(?:single|one|same) (?:map|sheet)|on top|叠加|放在一起|合在一起|合[并成]|(?<!第)1张|一张|同[一1]张|同图|同时显示|\bwith\b(?!\s+(?:a )?\d)/.test(s)&&!split
 const walkTargets=['poi','transit','green','tag','buildings']
 const wantsReach=topics.some(t=>walkTargets.includes(t))&&(topics.includes('walk')||p.minutes||prev.kinds.includes('walk')&&!/另外|另[一1]张|再做|new map/.test(s))
 if(!split&&wantsReach&&(/(?:步行|走路|分钟|可达).{0,16}(?:范围|内|能到|可达|能去|有哪些)|within|accessible|reach(?:able)?|in (?:a )?\d+ min/.test(s))){
   p.byFoot=true;merge=true
   if(!topics.includes('walk')&&!add)topics.unshift('walk')
 }
 const extra=/another (?:map|sheet)|new (?:map|sheet)|add (?:a )?new|再来[一1]张|新增[一1]张|再[做画]|另[一1]张|新建|另外[一1]张|单独加/.test(s)
 const isSuite=/\/(?:site|atlas|场地分析)|场地分析|全套|整套|一套|site analysis|full site|full atlas|site atlas|site study|all analyses|all maps|整组|所有分析/.test(s)
 if(exists&&merge&&!topics.length&&!has(style)&&!has(p)&&list.length>1){
   const indices=uniq([...s.matchAll(/第\s*(\d+)\s*(?:张|幅|个|页)|(?:sheet|map|#)\s*#?(\d+)/g)].map(m=>+(m[1]||m[2])-1))
   const chosen=indices.length>=2?indices:list.map((r,i)=>i)
   if(chosen.some(i=>!list[i]))throw Error('Choose valid sheet numbers.')
   const rows=chosen.map(i=>list[i]),kinds=uniq(rows.flatMap(r=>r.kinds))
   if(kinds.length>6)throw Error('Choose up to six map layers to overlay.')
   if(kinds.length!==rows.flatMap(r=>r.kinds).length)throw Error('These maps repeat a layer. Use separate sheets to preserve each version.')
   const joined={...rows[0],kinds}
   delete joined.title
   for(const row of rows)for(const k of ['near','buffer','minHeight','maxHeight','minArea','maxArea','parks','classes','uses','cats','tags','tag','filterCover','only','bike','byFoot']){
    if(row[k]!=null&&(!Array.isArray(row[k])||row[k].length))joined[k]=row[k]
   }
   for(const row of rows){
    if(row.kinds.some(k=>['walk','access','walkshade'].includes(k)))Object.assign(joined,pick(row,['speed','minutes']))
    if(row.kinds.some(needsModel))Object.assign(joined,pick(row,['day','times','eye','model','resolution','offset','floor','cap']))
    if(row.kinds.some(k=>['density','poigrid','streetgrid','gap','opportunity'].includes(k)))Object.assign(joined,pick(row,['grid','gap','cover']))
   }
   const rest=list.filter((_,i)=>!chosen.includes(i))
   const pos=Math.min(...chosen);rest.splice(pos,0,joined)
   return op('run',{site,list:rest,current:pos,download})
 }
 const siteRef=choice||located.point||located.place
 if(siteRef){
   const proposed=choice||(located.point?around(...located.point,radius||500,located.point.join(', ')):knownSite(located.place))
   if(!proposed)return op('locate',{query:located.place,radius:radius||500})
   site={...proposed}
 }
 if(radius)site=around(...center(site.bounds),radius,site.label)
 if(/fresh data|live data|refresh data|重新获取|刷新数据|最新数据/.test(s))site={...site,fresh:true}
 const moved=site!==state.site
 const newArea=moved&&(!same(site.bounds,state.site?.bounds)||site.radius!==state.site?.radius||site.fresh)
 if(exists&&/^(?:duplicate|复制|克隆|再复制|创建副本)/.test(s)){
   if(list.length>=24)throw Error('This canvas holds up to 24 maps.')
   const next=[...list,{...prev,...p,...style}];return op('run',{site,list:next,current:next.length-1,download})
 }
 if(exists&&rm&&!has(style)&&!topics.length&&!has(p)&&/图|张|sheet|map|delete|remove/.test(s)&&!/图层|layers?|筛选|filters?/.test(s)){
  const next=all?[]:list.filter((_,i)=>i!==index)
  return next.length?op('run',{site,list:next,current:Math.min(index,next.length-1)}):op('clear')
 }
 if(exists&&download&&!topics.length&&!has(p)&&!has(style)&&!moved)return op('download',{format:download,index,all})
 if(!topics.length&&p.minutes&&prev.kinds.some(k=>['walk','walkshade','access'].includes(k))===false&&exists&&list.some(r=>r.kinds.includes('walkshade'))){
  const at=list.findIndex(r=>r.kinds.includes('walkshade'))
  if(!explicit&&!all)return op('run',{site,list:list.map((r,i)=>i===at?{...r,...p,...style}:r),current:at,download})
 }
 if(!topics.length&&p.minutes&&!prev.kinds.some(k=>['walk','walkshade','access'].includes(k)))topics=['walk']
 if(!topics.length&&p.times&&!prev.kinds.some(k=>['shade','walkshade','sunpath'].includes(k)))topics=['shade']
 if(!topics.length&&p.grid&&!prev.kinds.some(k=>['poigrid','density','streetgrid','gap','opportunity'].includes(k)))topics=['density']
 if(!topics.length&&/^(?:\/?lidar|激光雷达分析)$/.test(s))topics=['dtm','ndsm','canopy','svf','shade']
 const suite=isSuite&&!topics.length&&!has(style)&&!download&&!(exists&&all&&has(p))
 if(suite||(!exists&&siteRef&&!topics.length))topics=classic.slice()
 if(!topics.length&&exists&&split&&prev.kinds.length>1){
   const parts=prev.kinds.map(k=>{
    const item={...prev,...style,...prev.appearance?.[k],kinds:[k]}
    delete item.appearance;delete item.title
    return item
   })
   const next=list.slice();next.splice(index,1,...parts)
   if(next.length>24)throw Error('This canvas holds up to 24 maps.')
   return op('run',{site,list:next,current:index,download,all})
 }
 if(!topics.length&&exists&&merge&&list.length>1&&!has(style)&&!has(p)&&!siteRef)topics=uniq(list.flatMap(r=>r.kinds))
 if(!topics.length&&!has(p)&&!has(style)&&!moved&&!download){
  if(explicit)return op('select',{index})
  const scores=semantic?.(s)||[]
  if(scores.length&&scores[0].score>.59&&scores[0].score-scores[1].score>.07&&scores[0].key!=='tag')topics=[scores[0].key]
  else return op('clarify',{message:'Which analysis did you mean? I need a mapped feature or a supported method. Nothing changed.',suggest:scores.filter(v=>v.score>.25&&v.key!=='tag').slice(0,3).map(v=>catalog[v.key][1])})
 }
 if(!topics.length&&!exists)return op('clarify',{message:'Choose a map first. I can then change its style, time, extent or format.',suggest:['Urban fabric','10-minute walk','Building density']})
 const allProps={...option,...p,...style}
 const styleOnly=has(style)&&!topics.length&&!has(p)
 const replace=/(?:改成|换成|替换|改为|改画|变成|切换|只看|只要|只显示|仅显示|仅保留|只保留|换到|instead|replace|switch to|change .{0,12}to|only show|show only|keep only)/.test(s)
 let next=list.slice(),at=index,targets=all?list.map((_,i)=>i):[index]
 // The selected map owns its styles. A name in an edit can scope the
 // visual change to one overlay without changing the data of its siblings.
 const drawingKeys=['opacity','accent','stroke','explicitInk']
 const parts=s.split(/[,，;；。]|(?:并且|同时把|然后把)|\s+and\s+(?=(?:make|turn|set|color|style)\b)/).map(part=>({part,keys:extractTopics(part).topics}))
 const inks=pick(style,drawingKeys)
 const related=topics.length===1&&prev.kinds.includes(topics[0])
 const following=!extra&&!suite&&exists&&(add||replace||explicit||rm||all||related||!topics.length||
  prev.kinds.includes('walkshade')&&topics.length===1&&['walk','shade'].includes(topics[0])||
  prev.kinds.includes('access')&&topics.length===1&&['transit','walk'].includes(topics[0])||
  !split&&topics.length===1&&has(style)&&list.some(r=>r.kinds.includes(topics[0])))
 if(following&&topics.length===1&&!related&&!explicit&&!all&&!add&&!rm&&(has(style)||replace)&&!/换成|改成|替换|instead|replace|switch to/.test(s)){
  const match=list.findIndex(r=>r.kinds.includes(topics[0]))
  if(match>=0){at=match;targets=[match]}
 }
 if(following&&(!topics.length||!split)&&!(topics.length>1&&split)){
   if(!explicit&&!all&&!topics.length&&!styleOnly&&has(p)&&!applies(p,prev)){
    const applicable=list.map((r,i)=>applies(p,r)?i:-1).filter(i=>i>=0)
    if(applicable.length){targets=applicable;at=applicable[0]}
   }
   if(newArea&&!topics.length&&!has(p)&&!has(style))targets=list.map((_,i)=>i)
   for(const i of targets){
    const old=list[i]
    let kinds=old.kinds.slice(),patch={...allProps}
    let appearance={...old.appearance}
    const layerOnly=has(inks)&&!all&&!rm&&!extra&&topics.length>0&&(old.kinds.length>1||add)&&topics.every(k=>old.kinds.includes(k)||add)&&!/(?:换成.*(?:分析|图层)|切换到|replace (?:with|the)|whole (?:sheet|map)|全图|整张)/.test(s)
    if(layerOnly){
     const setLayer=(k,ink)=>{appearance[k]={...appearance[k],...ink}}
     if(topics.length===1)setLayer(topics[0],inks)
     else for(const {part,keys} of parts){
      const local=pick(styles(part,old),drawingKeys)
      for(const k of keys)if(has(local))setLayer(k,local)
     }
     if(Object.keys(appearance).length){
      for(const v of drawingKeys)delete patch[v]
      patch.appearance=appearance
     }
    }else if(has(inks)&&old.appearance){
      for(const [k,v] of Object.entries(appearance))appearance[k]=Object.fromEntries(Object.entries(v).filter(([key])=>!Object.hasOwn(inks,key)))
      patch.appearance=appearance
    }
    if(topics.length){
     if(rm&&!styleOnly&&!(has(style)&&/legend|labels?|base ?map|scale bar|图例|比例尺|底图|标签/.test(s))&&!/without shade|no shade|不[要用]遮/i.test(s)){
       if(!topics.some(k=>kinds.includes(k)))throw Error('That layer is not on this map. Select its sheet first.')
       kinds=kinds.filter(k=>!topics.includes(k))
       if(!kinds.length){next[i]=null;continue}
     }else if(layerOnly&&!add){}
     else if(add||merge&&topics.length>1)kinds=uniq([...kinds,...topics])
     else if(kinds.includes('walkshade')&&topics.length===1&&['walk','shade'].includes(topics[0])&&!/replace|换成.*分析图/.test(s)){}
     else if(kinds.includes('access')&&topics.length===1&&['walk','transit'].includes(topics[0])&&p.minutes){}
     else if(replace||!topics.every(k=>kinds.includes(k)))kinds=topics
    }
    for(const k of ['classes','tags','cats','uses'])if(patch[k]?.length===0&&(has(style)||has(p))&&!replace&&!/取消|清除|remove filter/.test(s))delete patch[k]
    if(kinds.length>1&&kinds.includes('walk')&&kinds.includes('shade')&&!/overlay|叠加/.test(s))kinds=['walkshade',...kinds.filter(k=>!['walk','shade'].includes(k))]
    next[i]={...old,...patch,kinds}
   }
   next=next.filter(Boolean)
   if(!next.length)return op('clear')
   at=Math.min(at,next.length-1)
 }else{
   const ref=exists&&(!suite||!newArea)?pick(prev,['accent','opacity','stroke','base','legend','scale','speed','day','times','floor','eye','cap','grid','resolution']):{}
   const make=kinds=>({...defaults,...settings,...ref,...(kinds.includes('walkshade')||kinds.includes('access')?{minutes:[5]}:{}),...allProps,kinds})
   let created=merge&&!suite?[make(topics)]:topics.map(k=>make([k]))
   if(merge&&topics.length>1&&has(inks)){
    const appearance={}
    for(const {part,keys} of parts){
     const local=pick(styles(part,prev),drawingKeys)
     for(const k of keys)if(has(local))appearance[k]=local
    }
    if(Object.keys(appearance).length){
     for(const v of drawingKeys)created[0][v]=ref[v]??defaults[v]
     created[0].appearance=appearance
    }
   }
   if((split||/compare|comparison|对比/.test(s))&&topics.length===1&&p.times?.length>1&&topics[0]==='shade')created=p.times.map(time=>({...make(topics),times:[time]}))
   if(/osm/.test(s)&&/lidar/.test(s)&&topics.length===1&&['shade','walkshade','svf'].includes(topics[0]))created=['osm','lidar'].map(model=>({...make(topics),model}))
   const keep=exists&&!moved&&!suite&&(extra||add||topics.length===1&&!split&&!merge&&!replace)
   next=keep?list.concat(created):created;at=keep?list.length:0
 }
 if(next.length>24)throw Error('This canvas holds up to 24 maps. Remove a sheet or start a new set.')
 if(next.some(r=>r.kinds.length>6))throw Error('Overlay up to six layers, or request separate maps.')
 if(next.some(r=>r.kinds.includes('sunpath')&&r.kinds.length>1))throw Error('The solar path uses angular coordinates. Request it on a separate sheet from geographic layers.')
 return op('run',{site,list:next,current:at,download,all,suite,semantic:!!(topics.length&&!mentions&&!suite&&!has(p)&&!moved&&!merge&&!split)})
}
