import {extractTopics,uniq} from './intent.mjs'
const valid=(v,a,b,msg)=>{if(!Number.isFinite(v)||v<a||v>b)throw Error(msg);return v}
const pad=n=>String(n).padStart(2,'0')
export const hhmm=m=>pad(Math.floor(m/60))+':'+pad(m%60)
export function timesOf(s){
 const times=[]
 const source=s.replace(/\b(\d{1,2})\s*(?:-|and|to|&|,|–)\s*(\d{1,2})\s*(am|pm)\b/g,'$1$3 and $2$3').replace(/(上午|下午|早上|中午|晚上)(\d{1,2})(?:点)?(和|到|至|、|,)(\d{1,2})点/g,'$1$2点$3$1$4点').replace(/(\d{1,2})点半/g,'$1:30').replace(/utc\s*[-+]?\d+(?::\d+|\.\d+)?/g,'')
 let after=false
 for(const m of source.matchAll(/(上午|下午|早上|中午|晚上|傍晚|凌晨|早晨)?\s*(?<![\d.])(\d{1,2})(?:\s*(?::|点|時|时(?!间))\s*(\d{1,2})?分?\s*(a\.?m\.?|p\.?m\.?)?|\s*(a\.?m\.?|p\.?m\.?)\b)/g)){
  if(m[1])after=/下午|晚上|傍晚|中午/.test(m[1])
  let h=+m[2],mi=+(m[3]||0),suffix=(m[4]||m[5]||'')
  if((suffix[0]==='p'||(!suffix&&after))&&h<12)h+=12
  if((suffix[0]==='a'||m[1]==='凌晨')&&h===12)h=0
  valid(h,0,23,'Enter a valid hour (00–23).');valid(mi,0,59,'Enter minutes between 00 and 59.')
  times.push(pad(h)+':'+pad(mi))
 }
 if(/noon|midday|正午|中午(?!\d)/.test(s)&&!times.length)times.push('12:00')
 if(!times.length&&/afternoon|下午/.test(s))times.push('15:00')
 if(!times.length&&/morning|上午|清晨/.test(s))times.push('09:00')
 const v=uniq(times)
 if(v.length>8)throw Error('Compare up to eight times per map.')
 if(v.length===2&&/\d\s*(?:am|pm|点|时|:\d{2})?\s*(?:至|到|[-–]|to)\s*(?:下午|上午)?\d/.test(s.replace(/\d{4}-\d\d-\d\d/g,''))&&!/分别/.test(s)){
  const m=v.map(t=>Number(t.slice(0,2))*60+Number(t.slice(3)))
  if(m[1]>m[0]+60){
   const pts=[]
   for(let i=m[0];i<m[1];i+=Math.ceil((m[1]-m[0])/420)*60)pts.push(hhmm(i))
   return pts.concat(v[1])
  }
 }
 return v
}
function dateOf(s,day){
 const year=+(s.match(/(?:^|\D)((?:20|19)\d\d)(?:年|[-/,\s]|$)/)?.[1]||day.slice(0,4))
 const md=s.match(/(?:\d{4}[-/年])?(\d{1,2})(?:[-/]|月)(\d{1,2})(?:日|号)?(?!\d|\s*(?:min|am|pm|分))/)
 const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
 const en=s.match(/(?:\b(\d{1,2})(?:st|nd|th|rd)?\s+)?\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})?(?!\d)/)
 let value
 if(md&&(/年|月|[\/]|(?:19|20)\d\d-/.test(md[0])))value=year+'-'+pad(md[1])+'-'+pad(md[2])
 else if(en&&(en[1]||en[3]))value=year+'-'+pad(months.indexOf(en[2])+1)+'-'+pad(en[1]||en[3])
 else if(/summer solstice|夏至/.test(s))value=year+'-06-21'
 else if(/winter solstice|冬至/.test(s))value=year+'-12-21'
 else if(/spring equinox|春分/.test(s))value=year+'-03-20'
 else if(/autumn equinox|秋分/.test(s))value=year+'-09-22'
 if(value&&(!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value))throw Error('Check the date, for example 2027-06-21.')
 return value
}
export function locate(text){
 const at=text.match(/(?:@|地点\s*[:：]|location\s*:)\s*([^;；。\n@]{2,125})/i)
 if(at)return {place:at[1].trim(),rest:text.replace(at[0],' ').trim()}
 const point=text.match(/(?:^|[ @(,，]|坐标[:：]?)(-?\d{1,2}\.\d{2,})\s*[,，]\s*(-?\d{1,3}\.\d{2,})(?:\s*[,，)]|\s|$)/)
 if(point)return {point:[+point[1],+point[2]],rest:text.replace(point[0],' ')}
 let s=text,place=''
 const gong=s.match(/(?:浙江省?)?(?:杭州市?)?(?:拱墅区)?[,，\s]*(?:京杭大运河)?拱宸桥(?:东桥头|东端)?|gong\s*chen[g]?\s*(?:bridge|qiao)(?:,?\s*hangzhou)?/i)
 const hou=s.match(/(?:美国)?(?:德州)?休斯顿(?:市中心|中心|市区|示例)?|(?:downtown\s+)?houston(?:,?\s*(?:texas|tx|downtown))?(?:\s+demo)?/i)
 const slash=s.match(/^\/(?:site analysis|site|atlas|analy[sz]e|场地分析|场地研究)\s+(.+)|^(?:切换到|地址改为|地点换成|换个地点到|change (?:location|site) to|switch to)\s*(.+)/i)
 if(gong){place='Gongchen Bridge';s=s.replace(gong[0],' ')}
 else if(hou&&!/Park,?\s*Houston|Park Houston|休斯顿.{1,8}公园/i.test(s)){place='Downtown Houston';s=s.replace(hou[0],' ')}
 else if(slash){
  const loc=(slash[1]||slash[2]).split(/[;；。\n]|\s+(?:within|at\s+\d|with\s+|radius|show|map|for\s+\d)|(?:周边|附近|半径|范围|，生成|，分析|，做)/i)[0].trim()
  if(loc&&!/^(?:here|current site|this site|当前|这里|此处|本地|本项目|选中|框选|全部|\d+\s*(?:m|米))/i.test(loc)&&(!extractTopics(loc.toLowerCase()).topics.length||/park|bridge|公园|路|街|桥|站|区|市|镇|庄|河/i.test(loc))){place=loc;s=s.replace(loc,' ')}
 }else{
  const en=s.match(/\b(?:in|near|around|at|of|for|within)\s+[a-zA-Z\u4e00-\u9fff][^;；。@]*?(?=\s+(?:at \d|within |using |with |on \d|for \d|around \d|in a \d)|\s+\d+\s*m\b|，|$)/ig)||[]
  const loc=en.at(-1)
  const tail=loc?.replace(/^(?:in|near|around|at|of|for|within)\s+/i,'').replace(/[.?!]+$/,'').trim()
  if(tail&&!/^(?:a |an |the |this |that |my |our |current|selected|both|all |each|here|walking|orange|amber|gr[ae]y|black|blue|white|mono|summer|winter|spring|autumn|june|july|winter|today|degrees|meters|svg|geojson|png|noon|red|green space|more|osm|lidar|transit|public|miles|different|separate|contrast|detail|larger|smaller|light|dark|color|colour|yellow|shade|afternoon|3dep|minutes|english|chinese)/i.test(tail)&&(!extractTopics(tail.toLowerCase()).topics.length||/[A-Z][a-z]+\s+(?:Park|River|Bridge|Square|Station|Street|University|Gardens)/.test(tail))){
   if(/^(?:in|near|around|at)\s/i.test(loc)||/\d+\s*(?:km|m|mi)\s+of\s/i.test(s)){place=tail;s=s.replace(loc,' ')}
  }
  const cn=s.match(/[\u4e00-\u9fffA-Za-z· ]{2,36}?(?:市|县|镇|村|大学|公园|大桥|广场|路口|中心城|花园|街道|中心区|火车站|地铁站|城区|小区|景区|学校|湖|区|桥|站|河|街)(?=周[边围]|附近|半径|方圆|[ ,，的内\d]|做|$)/g)
  if(!place&&cn){
   const v=cn.at(-1).replace(/^(?:帮我|请|给我|制作|地图|查找|画一张|为|一下|先|分析|生成|请帮我|看看|研究|搜索|绘制|在|看看|换到|查看|换成|给|把|我想看看|做一张|基于|定位到)+/g,'').trim()
   if(v.length>=2&&!/^(?:这个|框选|本地|场地|当前|选中|中心|区域|小区|站点|地图|附近|此处|所有|口袋|公交|地铁|建筑|没有|找出|显示|突出|步行|交通|树|公园|学校|道路|街道|水体|范围|功能|住宅|商业|工业|河流|主干|次干|支路|新增|只|屏蔽|加|再|找|请求|要|移除|叠加|增加|加上|隐藏|删除|保留|补充)|[和与及]|公交站$|口袋公园|适合|选址|距(?:离)?|周边|附近|用地|公园分布|主干路|步行街/.test(v)){place=v;s=s.replace(v,' ')}
  }
 }
 return {place,rest:s.trim()}
}

const metres=m=>+m[1]*(/km|公里|千米/.test(m[2])?1000:1)
export function parameters(s,prev,topics){
 const p={},v=timesOf(s),date=dateOf(s,prev.day)
 if(v.length)p.times=v
 if(date)p.day=date
 const tz=s.match(/utc\s*([+-]?\d+(?:\.\d+)?)/);if(tz)p.offset=valid(+tz[1],-12,14,'UTC offset must be −12 to +14 hours.')
 const durations=[...s.matchAll(/((?:\d{1,3}\s*(?:(?:,|、|和|及|\/|&|and)\s*))*\d{1,3})\s*[- ]?(?:mins?\b|minutes?\b|分钟|分步行)/g)]
 if(durations.length)p.minutes=uniq(durations.flatMap(m=>m[1].match(/\d+/g).map(a=>valid(+a,1,120,'Use a walk time between 1 and 120 minutes.')))).sort((a,b)=>a-b)
 if(p.minutes?.length>5)throw Error('Use up to five walk intervals on one sheet.')
 if(/(?:半小时|half an hour)/.test(s))p.minutes=[30]
 const speed=s.match(/(\d+(?:\.\d+)?)\s*(?:m\s*\/\s*s\b|米\/秒|米每秒|mps|km\/h)/)||s.match(/(?:速度|步速|speed)\D{0,8}(\d+(?:\.\d+)?)/)
 if(speed)p.speed=valid(+speed[1]/(speed[0].includes('km/h')?3.6:1),.2,3,'Walking speed must be 0.2–3 m/s.')
 if(/\blidar\b|laser|激光雷达|3dep/.test(s))p.model='lidar'
 else if(/\bosm\b|building[ -]only|仅建筑|建筑模型|仅考虑建筑|建筑遮阴|建筑阴影/.test(s))p.model='osm'
 if(/无[遮树]|(?:没有|无|不在)(?:任何)?(?:阴影|阴凉|遮|树[荫阴])|未遮|缺[少乏]?(?:树|遮)|无遮|日晒|暴晒|最晒|晒到|直射|未被遮|阳光下|unshaded|exposed|sunlit|sunny|in the sun|without shade|lack.*shade|no shade/.test(s))p.only='sun'
 if(!p.only&&/只[要看显示保留高亮]*有?(?:遮|阴影|阴凉)|有阴影|在阴影|有树[荫阴]|有[遮阴]|乘凉|只看阴凉|(?<!un)shaded only|only (?:show )?shaded|in the shade|shady/.test(s))p.only='shade'
 if(/全部路段|显示全部|阴阳|both sun|all streets|all segments|show both|sun and shade|sunlit and shaded/.test(s))p.only=null
 if(/仅.*(?:变化|改变)|only (?:changes|changed)/.test(s))p.only='change'
 if(/季节|seasonal|solstice|冬至|夏至/.test(s))p.seasons=true
 if(/half (?:the )?grid|网格减半|网格缩小一半/.test(s))p.grid=prev.grid/2
 const width=s.match(/(\d+)\s*[,/、]\s*(\d+)\s*[,/、]\s*(\d+)\s*(?:m\b|米)/)
 if(width&&(topics.includes('noise')||prev.kinds?.includes('noise')))p.widths=width.slice(1).map(x=>valid(+x,1,1000,'Choose 1–1000 m for each road distance.'))
 let radius,near
 const all=topics.length?topics:prev.kinds||[]
 const area=s.match(/(\d+(?:\.\d+)?)\s*(?:平方米|平米|m²|m2|sqm|square meters?)/)
 if(area){
  if(/小于|小[的于]|低于|under|less|smaller|below|</.test(s))p.maxArea=+area[1]
  else p.minArea=+area[1]
 }
 const ratio=s.match(/(?:coverage|覆盖率|建筑密度|density)[^\d]{0,10}(\d+)\s*%/)
 if(ratio){p.cover=valid(+ratio[1],0,100,'Use 0–100% coverage.')/100;p.filterCover=/below|under|小于|低于|少于|</.test(s)?'lt':'gte'}
 for(const m of s.matchAll(/(\d+(?:\.\d+)?)\s*(km\b|公里|千米|m(?![a-z/²2])|米(?!\/秒)|metres?\b|meters?\b)/g)){
  const metresValue=metres(m),l=s.slice(Math.max(0,m.index-21),m.index),r=s.slice(m.index+m[0].length,m.index+m[0].length+27)
  if(width&&p.widths&&width[0].endsWith(m[0]))continue
  if(all.includes('stopbuffer'))p.buffer=valid(metresValue,5,2000,'Choose a distance of 5–2000 m from transit stops.')
  else if(/(?:grid|cells?|格网|网格|栅格|单元)[^\d,]{0,9}$/.test(l)||/^\s*[- ]?(?:grid|cells?|网格|格网|方格|栅格)/.test(r)){
   if(all.some(k=>['slope','dtm','svf','shade','walkshade','ndsm','canopy','aspect'].includes(k))&&!all.some(k=>['density','poigrid','streetgrid','opportunity'].includes(k)))p.resolution=valid(metresValue,5,100,'Use a model grid of 5–100 m.')
   else p.grid=valid(metresValue,10,2000,'Use a grid of 10–2000 m.')
  }else if(/(?:eye height|视点高度|视高|观察高度)[^\d]{0,9}$/.test(l))p.eye=valid(metresValue,0,5,'Choose an eye height of 0–5 m.')
  else if(/(?:resolution|分辨率)[^\d]{0,9}$/.test(l)||/^\s*(?:resolution|分辨率)/.test(r))p.resolution=valid(metresValue,5,100,'Use a model grid of 5–100 m.')
  else if(/(?:floor height|层高)[^\d]{0,9}$/.test(l))p.floor=valid(metresValue,1,8,'Use a floor height of 1–8 m.')
  else if((/taller|higher|over|above|under|below|[<>]|高度|高于|超过|小于|低于|大于/.test(l)||/^(?:以上|以下|高的)/.test(r))&&all.some(k=>['buildings','height'].includes(k))){
   if(/under|below|小于|低于|</.test(l)||/^以下/.test(r))p.maxHeight=metresValue
   else p.minHeight=metresValue
  }else if((all.includes('gap')||all.includes('opportunity'))&&!/半径|方圆|范围扩大/.test(l))p.gap=valid(metresValue,5,2000,'Choose a green-space threshold from 5 to 2000 m.')
  else if(/(?:near|of|from)\s+(?:a |the )?(?:transit|bus|parks?|water|major roads?|river|schools?|caf[eé]|green|stops?)/.test(r)||/(?:距离?|离)(?:地铁|公交|学校|水体|河流|公园|绿地|主干道|车站|咖啡)/.test(l)){
    const ref=l.split(/(?:距离?|离)/).at(-1)+' '+r
    const target=/park|green|公园|绿地/.test(ref)?'green':/river|水体|water|河流/.test(ref)?'water':/major road|主干/.test(ref)?'roads':/school|学校|caf[eé]|咖啡/.test(ref)?'poi':'transit'
    near={target,d:valid(metresValue,1,2000,'Choose a proximity distance of 1–2000 m.'),park:/\bparks?\b|公园/.test(ref),away:/outside|further|more than|beyond|大于|超过|以外|远离/.test(s),tag:/school|学校/.test(ref)?'school':/咖啡|caf[eé]/.test(ref)?'cafe':null}
  }else if(/(?:扩大|半径|缩小|增大|周边|附近|方圆|范围|radius|extend|expand|within|reduce|around|study area|site|buffer|zoom|扩展)/.test(l+r)||(!all.includes('density')&&!p.minHeight))radius=valid(metresValue,20,2000,'Use a study radius of 20–2000 m (16 km² maximum query box).')
  else p.grid=valid(metresValue,10,2000,'Use 10–2000 m cells.')
 }
 if(near)p.near=near
 if(/remove filter|取消筛选|清除筛选|取消过滤/.test(s))Object.assign(p,{near:null,maxHeight:null,minHeight:null,maxArea:null,minArea:null,filterCover:null,only:null,tags:[],cats:[],classes:[],uses:[]})
 return {p,radius}
}
