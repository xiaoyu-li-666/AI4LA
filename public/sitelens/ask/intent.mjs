import {names,palette} from './catalog.mjs'
export const has=(o)=>Object.keys(o).length>0
export const uniq=a=>[...new Set(a)]
export const chinese=s=>/[\u3400-\u9fff]/.test(s)
export const spoken=s=>s.normalize('NFKC').toLowerCase().replace(/(\d)\s*分钟/g,'$1分钟').replace(/(\d)\s*[-‐–]\s*(?=minutes?|mins?|m\b|metres?|meters?)/g,'$1 ').replace(/(\d)\s*(?:o['’]?clock)/g,'$1:00').replace(/([零〇一二两三四五六七八九十百千]+)(?=[点时分米公里张个层])/g,(_,n,offset,input)=>{
 if(n==='一'&&input[offset+1]==='点'&&/[浅淡深轻重粗细厚薄窄宽大高速慢快小亮暗低清透多些少短长柔近远简明好美密稀疏宽松紧]/.test(input[offset-1]))return n
 let v=0,q=0;for(const a of n){const b=({十:10,百:100,千:1000})[a];if(b){v+=(q||1)*b;q=0}else q=q*10+(a==='两'?2:Math.max(0,'零一二三四五六七八九'.indexOf(a)))}return v+q
}).replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|sixty)\b(?=[ -]+(?:minute|min\b|meters?|metres?|p\.?m|a\.?m))/g,m=>({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,fifteen:15,twenty:20,thirty:30,forty:40,sixty:60})[m]).replace(/\s+/g,' ').trim()
const words={
 density:/building\s*(?:density|coverage|intensity)|(?:urban|built[\s-]*up|built|footprint|built form)\s*(?:density|coverage)|site coverage|\bbcr\b|建筑(?:物)?(?:基底)?(?:密[集度]|覆盖|占地率)|房子.*[密挤]|盖得.*密|建成密度|建蔽率|建面率/,
 streetgrid:/(?:street|road|network)\s*(?:network\s*)?density|路网密度|道路密度/,
 poigrid:/(?:poi|amenit\w*|shop\w*|business\w*|retail|caf[eé]s?|restaurant\w*)\s*(?:grid|heat|hot\s*spot|density|cluster)|(?:density|heatmap|heat map|hotspots?) of (?:poi|amenit|business|shop|cafe|retail)|(?:poi|设施|门店|兴趣点|商[业店]|餐饮|咖啡|业态|餐厅|服务点).{0,6}(?:热点|热[力点]|密度|聚集|集中)/,
 height:/building heights?|heights? of (?:the )?buildings|tall(?:er|est)? (?:buildings|structures)|buildings? (?:taller|higher|above|over|under)|high[- ]rise|storeys|skyscrapers?|楼高|建筑(?:物)?高度|高层|高[楼度]|层数|楼层|高度分布|天际线|\bheight\b/,
 buildings:/\bbuildings?\b|urban (?:fabric|grain|form|morphology)|figure[ -]?ground|footprints?|built form|built mass|建[筑物]|肌理|基底|图底|轮廓|房屋|楼栋|房子/,
 roads:/\broads?\b|roadways?|street(?:s|\s+(?:map|network|hierarchy|class))?\b|vehicular|highway|motorway|arterial|boulevard|车行|道路|路网|街道|主干|次干|交通结构|交通分[级析]|支路|机动车/,
 paths:/foot[ -]?(?:paths?|ways?)|walkways?|sidewalk|cycle(?:paths?|ways?)|bicycl|bike (?:path|lane)|trails?|pedestrian (?:paths?|network)|人行道|步道|步行道|慢行|骑行|非机动车|自行车/,
 land:/land[ -]?(?:use|cover)|zoning|residential|industrial|commercial (?:land|district|area|parcels?)|institutional|用地|地块类型|分区|功能布局|功能分布|土地利用|住宅|居住区|工业区|商[业务]区/,
 green:/\b(?:green(?:ery|spaces?)?|parks?|gardens?|lawns?|grass|meadows?|recreation)\b|open spaces?|绿(?:地|化|色空间)|园林|公园|花园|草坪|草地|蓝绿|生态/,
 water:/\bwater(?:ways?|front|bodies|courses?)?\b|rivers?|lakes?|ponds?|canals?|streams?|hydrolog|水[系体系面域岸]|河[流道网岸]|湖泊|滨[水河]|运河|蓝绿|生态/,
 transit:/transit|public transport|metro\b|rail (?:stop|station)|railway (?:station|stop)|subway|bus(?:es|\s*stops?)?\b|tram\b|train station|公交|地铁|公共交[通運]|公共出行|站点|车站|轨道交/,
 walk:/\b(?:walk(?:s|ing|able|ability)?|isochron\w*|stroll\w*|on foot|pedestrian (?:access|reach)|reachable|reachability)\b|(?:步行|走路|徒步|可达|行走|等时圈|走得到|走到|步程|走[个0-9])/,
 noise:/nois|quiet(?:er|est)?\b|sound pollution|loud traffic|road (?:buffer|proximity)|噪[声音]|安静|嘈杂|车流干扰|道路影响|交通干扰/,
 gap:/green (?:space )?(?:access|coverage gaps?)|(?:lack|shortage|gaps?(?: in)?|without)\b.{0,24}(?:park|green)|park (?:access|coverage|gaps?)|(?:绿地|公园)(?:服务|可达|覆盖[盲不到]|盲区|缺口)|(?:缺乏|缺少|远离|没有).{0,6}(?:绿地|公园)/,
 opportunity:/pocket[ -]?parks?|new park site|potential park|park siting|where to (?:build|add) (?:a )?park|口袋公园|公园.{0,5}(?:选址|潜力|优先)|(?:增设|建个|增加|适合建).{0,6}公园/,
 sunpath:/sun[ -]?paths?|solar (?:paths?|trajector|angle|position|altitude|azimuth)|solar diagram|sunrise|sunset|(?:太阳|日照|日行|阳光)(?:路径|轨迹|角度|高度角|方位)|日出|日落/,
 shade:/shade|shadows?|unshaded|sunlit|sunny|exposure to (?:the )?sun|exposed (?:streets?|sidewalks?|walk)|direct sun|solar obstruction|sunlight|遮[阴阳荫挡]|影子|暴晒|日晒|阴影|背阴|树[荫阴]|日照|直射|太阳晒|阳光|荫蔽|乘凉|防晒|晒[到不太]|怕晒|最晒|遮蔽/,
 svf:/\bsvf\b|sky[ -]?view|sky (?:visibility|openness)|visible sky|much sky|天空|开敞度/,
 dtm:/\b(?:dtm|dem)\b|bare[ -]earth|elevation|terrain|terrain relief|topograph|altimetry|地形|海拔|地[势貌]|标高|高程/,
 ndsm:/\bndsm\b|above[ -]ground|surface height|relative height|离地高度|相对高度|地表高度/,
 slope:/slope|steep|inclination|terrain gradient|坡度|陡峭|平坦/,
 aspect:/aspect|坡向/,
 canopy:/canop(?:y|ies)|potential tree|vegetation|tall objects|trees?\b|树冠|树木|植被|林冠|乔木|绿荫|林荫/,
 poi:/\bpois?\b|points? of interest|amenities|facilities|destinations|services|shops?|stores?|retail|business(?:es)?|food|dining|eat(?:ing)?\b|restaurants?|caf[eé]s?|coffee|lunch|education|schools?|universit|hospitals?|health|clinic|medical|pharmac|libraries|library|touris|museum|hotel|bars?\b|commercial (?:facilities|amenities|services|shops|businesses)|兴趣点|设施|业态|配套|商[铺店户场超]|商业(?!用地|区|地块)|购物|餐[馆厅饮]|小吃|美食|吃[饭喝的]|饮食|咖啡|饭[店馆]|小学|中学|学校|大学|教育|医院|医疗|药[店房]|卫生|超市|酒[店吧]|博物馆|图书馆|景点/
}
const filters=[
 ['Food',/food|restaurants?|dining|eat|lunch|caf[eé]|coffee|bars?\b|餐|咖啡|吃|饮食|饭店|酒吧/],
 ['Retail',/shop|stores?|retail|business|commercial|商业|商[店铺户场超]|购物|超市/],
 ['Education',/educat|school|universit|librar|[中大]学|教育|学校|图书馆/],
 ['Health',/hospital|health|clinic|medical|pharmac|医院|医疗|药[店房]|卫生/],
 ['Other',/touris|museum|hotel|酒店|景点|博物馆/]
]
const tags=[
 [/caf[eé]|coffee|咖啡/,'amenity','cafe'],[/bar\b|bars\b|酒吧/,'amenity','bar'],
 [/libraries|library|图书馆/,'amenity','library'],[/museum|博物馆/,'tourism','museum'],
 [/hotel|酒店/,'tourism','hotel'],[/pharmac|药[店房]/,'amenity','pharmacy'],
 [/supermarket|超市/,'shop','supermarket'],[/hospital|医院/,'amenity','hospital'],
 [/restaurant|餐[馆厅]/,'amenity','restaurant'],[/\bschools?\b|学校|小学|中学/,'amenity','school'],
 [/universit|大学/,'amenity','university']
]
const landFilter={Residential:/residential|housing|住宅|居住/,Industrial:/industr|工业/,Institutional:/institution|公共服务用地|公共用地/,Commercial:/商业用地|商业区|商[业务]地块|commercial/}
const roadFilter={major:/major|arterial|highway|主干|主要道路|快速路/,collector:/collector|secondary|次干/,local:/local roads?|local streets?|支路/,foot:/footway|人行道/}
export function extractTopics(s){
 const hits=Object.entries(words).map(([k,re])=>[k,s.search(re)]).filter(([,at])=>at>=0).sort((a,b)=>a[1]-b[1])
 const set=new Set(hits.map(([k])=>k))
 const del=(...a)=>a.forEach(k=>set.delete(k))
 const option={}
 const tag=s.match(/\b(amenity|shop|tourism|landuse|waterway|public_transport|natural|building|leisure|railway|highway)\s*=\s*([a-z_0-9:-]{1,60})\b/i)
 if(tag){option.tag=tag.slice(1);return {topics:['tag'],option}}
 if(set.has('sunpath')&&!/shade|shadow|遮阴|阴影|遮荫/.test(s))del('shade')
 if(set.has('ndsm'))del('height','dtm')
 if(set.has('slope')||set.has('aspect')){if(!/\bdtm\b|海拔|高程/.test(s))del('dtm');if(set.has('aspect')&&!/坡度|slopes? and/.test(s))del('slope')}
 if(set.has('poigrid')||set.has('streetgrid')||set.has('density')){
   if(set.has('poigrid'))del('poi')
   if(set.has('streetgrid'))del('roads')
 }
 if((set.has('density')||set.has('height')||set.has('shade')||set.has('svf'))&&!/urban fabric|figure.ground|footprints?|肌理|图底|建筑轮廓|建筑基底/.test(s))del('buildings')
 if(set.has('noise')&&!/分级|路网|hierarchy/.test(s))del('roads')
 if(set.has('gap'))del('green','walk')
 if(set.has('opportunity')){del(...set);set.add('opportunity')}
 if(set.has('walk')&&set.has('paths')&&!/分钟|可达|minutes?|walk /.test(s))del('walk')
 if(set.has('transit')&&!(/\d+\s*(?:米|m\b|km|公里).{0,8}(覆盖|服务|coverage|catchment)/.test(s))&&(/(?:transit|metro|bus|station|stop)s?\s*(?:stop[s ]*)?(?:access|service|catchment|coverage|reach)|(?:access|walk|reach).{0,16}(?:to|from|of)\s+(?:the |a )?(?:transit|bus|train|metro|station|public transport)|(?:公交|地铁).{0,5}(?:可达|覆盖|等时圈|服务范围|站步行)|步行.{0,7}(?:到站|到公交|地铁站)|地铁.{0,4}(?:可达|覆盖)/.test(s))){
  del('transit','walk');set.add('access')
 }
 if((set.has('transit')||set.has('access'))&&/(?:公交|地铁|站点|车站|公交站点).{0,14}(?:缓冲|覆盖|半径|服务区)|(?:buffer|radius|circles?|coverage).{0,24}(?:stops?|transit)|(?:stops?|transit).{0,24}(?:buffer|radius|proximity)|公交站.{0,3}服务范围/.test(s)&&!/分钟|minutes?|mins?\b/.test(s)){
  del('access','transit');set.add('stopbuffer')
 }
 const multi=/separate|分别|各[出画一]|单独|独立|分开|[2-9]张|多张/.test(s)
 if(set.has('shade')&&(set.has('walk')||set.has('roads')||set.has('paths'))&&!multi&&!/overlay|叠加/.test(s)){
  del('shade','walk','roads','paths','canopy');set.add('walkshade')
 }
 if(set.has('shade')&&/树[荫阴]/.test(s))del('canopy')
 if(set.has('poi')||set.has('poigrid')){
  option.cats=filters.filter(([,r])=>r.test(s)).map(([v])=>v)
  option.tags=tags.filter(([r])=>r.test(s)).map(([,k,v])=>[k,v])
  if(option.cats.length>1)option.tags=[]
 }
 if(set.has('green'))option.parks=/(?:parks?\b|公园)/.test(s)&&!/绿地|green space/.test(s)
 if(set.has('paths'))option.bike=/bike|cycl|骑行|自行车/.test(s)
 if(set.has('roads'))option.classes=Object.keys(roadFilter).filter(k=>roadFilter[k].test(s))
 if(set.has('land'))option.uses=Object.keys(landFilter).filter(k=>landFilter[k].test(s))
 if(!set.size&&/密度|density/.test(s))set.add('density')
 if(!set.size&&/热力|heat\s*map/.test(s))set.add('poigrid')
 return {topics:[...set],option}
}
export function styles(s,prev){
 const p={}
 const col=s.match(/#[\da-f]{6}\b/)
 const hues={blue:/blue|蓝(?!绿)/,rose:/pink|rose|粉/,red:/\bred\b|红色/,sage:/sage|green (?:tint|color|palette)|(?:make it|turn it|to|in|use) green\b(?! space)|改(?:成|为)绿|绿色(?!空间)/,violet:/purple|violet|紫/,sand:/beige|sand\b|米色|土黄/,amber:/orange|amber|gold|yellow|橙|橘|黄色/,mono:/monochrom|greyscale|grayscale|gray|grey|black (?:and|&) white|b&w|黑白|灰度|纯灰|灰色|浅灰|深灰|去掉颜色/}
 for(const [k,re] of Object.entries(hues))if(re.test(s))p.accent=k
 if(/orange|amber|橘|橙/.test(s)&&/highlight|only|突出|高亮|强调|标[出注]|加橙|加橘|仅|只用/.test(s))p.accent='amber'
 if(/浅灰|light gr[ae]y/.test(s)&&p.accent==='mono')p.accent='#b4b6b3'
 if(col)p.accent=col[0]
 if(p.accent)p.explicitInk=true
 const n=s.match(/(?:opacity|不透明度|透明度)\s*(?:to|为|改成|改为|设为|调到|=|:|到)?\s*(\d+(?:\.\d+)?)(\s*%)?/)
 if(n){p.opacity=Number(n[1])/((+n[1]>1||n[2])?100:1);if(n[0].startsWith('透明'))p.opacity=1-p.opacity}
 else if(/lighter|fainter|淡一点|浅一[些点]|浅灰|调浅|淡化/.test(s))p.opacity=Math.max(.12,prev.opacity-.18)
 else if(/darker|deepen|深一点|深灰|加深/.test(s))p.opacity=Math.min(1,prev.opacity+.18)
 const pen=s.match(/(?:line\s*width|stroke(?: width)?|line weight|线宽|线条粗细|粗细)\D{0,10}(\d+(?:\.\d+)?)/)
 if(pen)p.stroke=+pen[1]
 else if(/thick|heavier|bolder|加粗|粗一点/.test(s))p.stroke=Math.min(4,prev.stroke*1.4)
 else if(/thinn|finer|细一[些点]|变细|细线|调细/.test(s))p.stroke=Math.max(.25,prev.stroke*.7)
 for(const [k,re] of Object.entries({legend:/legend|图例/,scale:/scale bar|比例尺/,base:/base ?map|background|底图|背景/,labels:/labels?|street names|标注名称|名称标注|路名|标出名字|显示名称/})){
   const i=s.search(re);if(i<0)continue
   const pref=s.slice(Math.max(0,i-22),i).split(/[,。;，]/).pop()
   if(/remove|hide|no\b|without|off|去[除掉]|隐藏|删|不要|不显示|关掉|取消|拿掉/.test(pref)||/off|隐藏|关闭|去掉|去除|不要|删掉|拿掉/.test(s.slice(i,i+12).split(/[,。;，]/)[0]))p[k]=false
   else if(/show|restore|add|on|with|加|保留|显示|恢复|打开|标注|路名|名称|labels?/.test(s))p[k]=true
 }
 const title=s.match(/(?:title|rename|标题|命名|改名)(?:\s+it)?\s*(?:to|as|为|改成|改为|改到|叫|设为|换成|:)?\s*[“"']?([^"”',，。;]{1,58})/)
 if(title)p.title=title[1].trim()
 if(/original (?:style|colors?)|default style|reset style|默认样式|恢复原色|重置样式/.test(s))Object.assign(p,{accent:'amber',stroke:1,opacity:1,legend:true,base:true,scale:true,labels:false})
 if(p.stroke!=null&&(p.stroke<.2||p.stroke>4))throw Error('Choose a line weight from 0.2 to 4.')
 if(p.opacity!=null&&(p.opacity<0||p.opacity>1))throw Error('Opacity must be between 0% and 100%.')
 return p
}
