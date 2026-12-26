// Intent names are shared between the bilingual semantic index, recipes,
// live controls and SVG output. They do not contain measurements.
export const catalog={
 buildings:['Urban fabric','Map building footprints','figure ground built mass city blocks solid void black plan|building footprints urban fabric built form|建筑肌理 建筑基底 黑白图底关系 实体空间 建筑轮廓'],
 density:['Building density','Building density on a 100 m grid','built coverage ratio concentrated buildings crowded neighbourhood|footprint density grid site coverage|建筑密度 覆盖率 建筑密集程度 城市开发强度'],
 height:['Building heights','Show buildings taller than 30 m','building heights storeys skyscrapers towers tall structures height zoning|建筑高度 高楼 分层 楼层数 建筑层数 天际线'],
 roads:['Street hierarchy','Map the street hierarchy','major streets road classification highways arterial street network vehicles|道路等级 路网 车行交通 主次干道'],
 paths:['Pedestrian paths','Show footpaths and steps','only footpath paths sidewalks cycleways pedestrian trails stairs|人行道 步道 台阶 慢行系统 非机动车道'],
 streetgrid:['Street density','Road network density by grid','street centreline lengths network density per square kilometre|道路密度 路网密度 单位面积道路长度'],
 land:['Land use','Show land use','land use zoning functions residential industrial commercial parcels uses|用地性质 现状功能分区 土地利用 功能类型'],
 green:['Green space','Map green spaces and parks','grass lawns gardens parks outdoor recreation green areas green space|绿化 草地 公园 绿地 开放空间 花园'],
 water:['Water network','Show rivers and water bodies','water bodies streams lakes waterways rivers canals waterfront ponds hydrology|河流水系 水体 水岸 运河 湖泊 滨水'],
 poi:['Points of interest','Map cafés, shops and schools','amenities destinations businesses facilities daily services dining stores points of interest|兴趣点 公共服务设施 业态分布 吃饭 购物 生活配套'],
 poigrid:['POI density','Show a POI heatmap','density of points of interest stores and activity clusters amenity hotspots|设施热点 商业集中度 POI热力图 业态聚集'],
 transit:['Transit stops','Show transit stops','bus stops metro railway transportation stations public transit locations|公交车站 交通站点 地铁站 轨道站点'],
 stopbuffer:['Transit proximity','Map 300 m buffers around transit stops','distance circles bus stop proximity radius|公交站点缓冲区 公交服务半径'],
 access:['Transit access','5-minute walk to transit stops','access to transit reachable by foot from bus stations walking catchment|公交站服务范围 公交可达性 地铁站覆盖 步行到站'],
 walk:['Walking reach','Map a 10-minute walk','walking distance reachable on foot routes pedestrian travel isochrones|步行等时圈 走路可达范围 步行能够到达的地方'],
 walkshade:['Shade on walking routes','Find sunlit streets within a 5 min walk at 3 pm and 5 pm','exposed sidewalks shaded walks walking in the sun sunlit streets shaded route|缺少遮阴的步行路线 路上哪里能乘凉 走路怕晒 遮荫路段'],
 noise:['Road proximity','Show potential road noise zones','potential traffic noise buffers noisy zones near highways sound pollution quiet areas|容易受车流噪声干扰的地方 临路影响 安静区域 噪音'],
 gap:['Green space access','Find gaps over 300 m from green space','neighbourhoods without a park gaps in green space service near park|公园覆盖不到的地方 缺少绿地 绿地服务盲区 可达性'],
 opportunity:['Pocket park screening','Screen for pocket park opportunities','best sites potential for pocket parks underserved dense areas garden placement|口袋公园选址 增设公园 潜力空间 绿地优先改善'],
 sunpath:['Solar path','Draw seasonal sun paths','sun trajectory solar altitude azimuth sun angles summer winter solstice daylight hours|日照轨迹 太阳路径 高度角 方位角 冬至夏至'],
 shade:['Direct shade','Show shade at 3 pm','direct solar obstruction cast shadows sunlit areas shade morning afternoon|光照 遮阴 遮阳 阴影 日晒 暴晒 建筑投影'],
 svf:['Sky view factor','Map sky view factor','how much sky can be seen sky openness urban canyon visible sky factor|天空可视率 天空开敞度 能看到多少天空 视域因子'],
 dtm:['Bare earth','Map ground elevation with LiDAR','bare earth terrain elevations topography altitude levels terrain heights|地形 地势 海拔 地面标高 数字高程'],
 ndsm:['Surface heights','Map surface height above ground','normalized surface heights above terrain vertical differences lidar|地表相对高度 离地高度 归一化地表模型'],
 slope:['Slope','Map terrain slope','steep and flat terrain gradient inclination hills ground slope|坡度 平坦 陡峭 地形起伏'],
 aspect:['Aspect','Show slope aspect','slope aspect downhill direction which way does the terrain face|山坡朝向 坡向 下坡方向'],
 canopy:['Tall objects','Map potential canopy with LiDAR','high objects outside buildings candidate vegetation cover tree canopy|树冠 植被分布 林荫覆盖 高大植被候选'],
 tag:['OSM features','Map amenity=cafe','OpenStreetMap tag values named mapped features|自定义地图要素 特定属性']
}
export const names=Object.fromEntries(Object.entries(catalog).map(([k,row])=>[k,row[0]]))
export const classic=['buildings','density','roads','land','green','water','poi','walk','access','noise','sunpath','height']
export const types3d=new Set(['dtm','ndsm','slope','aspect','canopy'])
export const needsModel=k=>types3d.has(k)||['shade','svf','walkshade'].includes(k)
export const palette={
 amber:'#dc8b32',mono:'#505151',blue:'#6e8eb3',sage:'#7e9e88',rose:'#c98283',violet:'#9482b8',sand:'#c29c6a',red:'#cc6152'
}
export const defaults={
 grid:100,minutes:[5,10,15],speed:1.2,times:['15:00'],day:'2027-06-21',
 model:'auto',eye:1.5,floor:3.3,cap:400,resolution:10,accent:'amber',
 opacity:1,stroke:1,base:true,legend:true,scale:true,labels:false,
 widths:[70,40,18],gap:300,cover:.3
}
export const publicExamples=[
 'Map the street hierarchy and building density',
 'Find sunlit streets within a 5 min walk at 3 pm and 5 pm',
 'Show green space with transit stops',
 'Screen for pocket park opportunities',
 'Draw seasonal sun paths',
 'Map 5-minute access to transit',
 '/site Gongchen Bridge, Hangzhou'
]
export const tintName={Food:'Dining',Transit:'Transit',Retail:'Retail',Health:'Health',Education:'Education',Other:'Other',Green:'Green space',Water:'Water',Residential:'Housing',Commercial:'Commercial',Institutional:'Institutional',Industrial:'Industrial',major:'Arterial',collector:'Collector',local:'Local',foot:'Paths'}
