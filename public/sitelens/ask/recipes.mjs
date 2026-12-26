import {catalog,defaults,types3d} from './catalog.mjs'

// Each preview and its live map share a recipe. No site or result is stored here.
const form='Urban form',move='Mobility',land='Land & places',sun='Sun & shade',terrain='LiDAR',combine='Combined'
export const categories=[form,move,land,sun,terrain,combine]
const one=(id,group,detail,options={},title=catalog[id]?.[0],kind=id)=>({
 id,group,title,detail,specs:[{kinds:[kind],...options}]
})
const pair=(kind,title)=>({
 id:'compare-'+kind,group:combine,title,detail:'Buildings and LiDAR · Two sheets',
 specs:['osm','lidar'].map(model=>({kinds:[kind],model}))
})
export const examples=[
 one('buildings',form,'Building footprints and open space'),
 one('roads',move,'Streets by road class'),
 one('shade',sun,'Buildings only · 15:00 local time',{model:'osm'}),
 one('poi',land,'Mapped amenities by category'),
 one('density',form,'Building coverage by grid cell'),
 one('walk',move,'5, 10 and 15 min from the site center'),
 one('land',land,'Mapped uses and open space'),
 one('height',form,'Reported heights and floor estimates'),
 one('green',land,'Parks, gardens and grass'),
 one('streetgrid',form,'Street length by grid cell'),
 one('water',land,'Mapped waterways and water bodies'),
 one('paths',move,'Footways, steps and cycle paths'),
 one('poigrid',land,'Amenities by grid cell'),
 one('transit',move,'Stops, stations and platforms'),
 one('stopbuffer',move,'150 m straight-line buffers',{buffer:150}),
 one('access',move,'1, 3 and 5 min on foot to transit',{minutes:[1,3,5]}),
 one('noise',move,'Distance bands, not measured noise'),
 one('gap',land,'Areas over 300 m from green space'),
 one('opportunity',land,'Screening based on mapped features'),
 one('tag',land,'Exact tag · amenity=restaurant',{tag:['amenity','restaurant']}),
 one('sunpath',sun,'Seasonal sun angles and direction'),
 one('svf',sun,'Sky visibility between buildings',{model:'osm'}),
 one('walkshade',sun,'Buildings · 5 min walk at 15:00',{model:'osm',minutes:[5]}),
 one('dtm',terrain,'Ground elevation · DTM'),
 one('ndsm',terrain,'Height above ground · nDSM'),
 one('slope',terrain,'Terrain steepness in degrees'),
 one('aspect',terrain,'Downhill direction'),
 one('canopy',terrain,'Potential vegetation outside buildings'),
 one('lidar-shade',terrain,'Surface model · 15:00 local time',{model:'lidar'},'LiDAR shade','shade'),
 one('lidar-svf',terrain,'Sky visibility from surface heights',{model:'lidar'},'LiDAR sky view','svf'),
 one('lidar-walkshade',terrain,'5 min walk at 15:00 and 17:00',{model:'lidar',minutes:[5],times:['15:00','17:00']},'LiDAR route shade','walkshade'),
 one('parks-transit',combine,'Parks and transit stops',{kinds:['green','transit']},'Green space + transit'),
 one('near-parks',combine,'Footprints within 100 m of parks',{near:{target:'green',park:true,d:100,away:false}},'Buildings near parks','buildings'),
 one('time-shade',combine,'Buildings · 15:00 and 17:00',{model:'osm',times:['15:00','17:00']},'Shade over time','shade'),
 pair('shade','Compare direct shade'),
 pair('svf','Compare sky view')
]
export const usesLidar=item=>item.specs.some(s=>s.model==='lidar'||s.kinds.some(k=>types3d.has(k)))
export function sheetsFor(item,settings={}){
 return item.specs.map(s=>({...defaults,...settings,...s}))
}
export function planFor(item,base){
 const sheets=sheetsFor(item,base.settings)
 const list=base.list.slice()
 let current
 for(const sheet of sheets){
  let i=list.findIndex(s=>JSON.stringify(s)===JSON.stringify(sheet))
  if(i<0){i=list.length;list.push(sheet)}
  current??=i
 }
 if(list.length>24)throw Error('Canvas full. Remove a sheet or start a new canvas first.')
 return {action:'run',site:base.site,list,current,fromGallery:true,pair:sheets.length>1}
}
