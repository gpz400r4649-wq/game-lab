import {fresh3D,part} from './engine3d.js?v=20261210c';
import {roadArcPlacement,roadStrokePlacement} from './road3d.js?v=20261210c';
import {createRoadNetwork} from './road-network3d.js?v=20261210c';
import {legacyTerrainWater,riverTerrain,TERRAIN_STEP} from './terrain3d.js?v=20261210c';
import {configureTownPart,DEFAULT_FLEET,fitTownPart} from './town3d.js?v=20261210c';

const WEST_BANK='river-town-west',EAST_BANK='river-town-east';

export function createCarTemplate(kind){
 const project=fresh3D('car');
 if(kind==='river'){
  project.worldSize=480;
  project.terrain=riverTerrain(project);
  project.water=legacyTerrainWater(project.terrain);
  project.spawn.x=-18;
 }
 if(kind==='mountain')buildMountainPass(project);
 if(kind==='river-town')buildRiverTown(project);
 return project;
}

function buildRiverTown(project){
 project.title='かわのあるまち';
 project.terrain=riverTerrain(project);
 project.water=legacyTerrainWater(project.terrain);
 const street=(id,x,z,endX,endZ)=>({
  id,width:8,closed:false,markings:'street',sidewalk:'both',points:[{x,y:0,z},{x:endX,y:0,z:endZ}]
 });
 const west=street(WEST_BANK,-88,0,-8,0),east=street(EAST_BANK,48,0,104,0);
 const cross=street('river-town-cross',80,-32,80,36);
 project.roads=[west,east,cross];
 project.carStart={x:-64,y:0,z:0,heading:-Math.PI/2,roadId:west.id};
 project.spawn.x=-64;
 const place=(kind,road,x,z)=>fitTownPart(configureTownPart(part('town'),kind),[road],{x,y:0,z});
 const school=place('school',cross,90,-19),shop=place('shop',cross,90,18);
 const homes=[[-72,10],[-56,-10],[-40,10],[-24,-10]].map(([x,z],i)=>{
  const home=place('house',west,x,z);
  home.townFleet={...DEFAULT_FLEET,count:1,targetId:(i%2===0?school:shop).id,delay:1+i*.5,arrival:'loop'};
  return home;
 });
 project.objects=[...homes,school,shop,place('park',east,64,-11)];
}

export function riverTownBridgeState(roads){
 const west=roads?.find(road=>road.id===WEST_BANK),east=roads?.find(road=>road.id===EAST_BANK);
 if(!west||!east)return null;
 return createRoadNetwork(roads).route({x:-16,y:0,z:0},{x:56,y:0,z:0},{fromRoad:west.id,toRoad:east.id})!==null;
}

function buildMountainPass(project){
 project.title='とうげみちのテストコース';
 project.worldSize=480;project.terrain={};project.roads=[];
 let start={x:-132,y:0,z:-100};
 const shelves=[];
 for(const [delta,sector,side] of [[264,0,0],[60,0,-1],[-264,4,0],[60,0,1],[96,0,0],[32,0,0]]){
  const lookout=project.roads.length===5;
  const road={id:'mountain-'+project.roads.length,width:lookout?16:8,closed:false,markings:'street',points:[]};
  const settings={start,slope:lookout?0:.1};
  const result=side?roadArcPlacement(road,{x:start.x,z:start.z+delta},project,{...settings,side}):
   roadStrokePlacement(road,{x:delta,z:0},sector,project,settings);
  road.points=result.points;
  project.roads.push(road);
  if(!side)shelves.push([start,result.end]);
  start=result.end;
 }
 for(let gx=-22;gx<=22;gx++)for(let gz=-13;gz<=22;gz++){
  const x=gx*TERRAIN_STEP,z=gz*TERRAIN_STEP;
  let height=Math.max(0,Math.min(80,(z+100)*.47-8,110-2.5*Math.abs(gx)));
  for(const [a,b] of shelves){
   if(x<Math.min(a.x,b.x)||x>Math.max(a.x,b.x)||Math.abs(z-a.z)>28)continue;
   const roadHeight=a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
   const amount=Math.min(1,(28-Math.abs(z-a.z))/18);
   height+=(Math.max(0,roadHeight-.45)-height)*amount;
  }
  const rounded=Math.floor(height*2)/2;
  if(rounded)project.terrain[gx+','+gz]=rounded;
 }
}
