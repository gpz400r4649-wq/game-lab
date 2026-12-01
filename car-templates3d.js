import {fresh3D} from './engine3d.js?v=20261201p';
import {roadArcPlacement,roadStrokePlacement} from './road3d.js?v=20261201f';
import {legacyTerrainWater,riverTerrain,TERRAIN_STEP} from './terrain3d.js?v=20261201f';

export function createCarTemplate(kind){
 const project=fresh3D('car');
 if(kind==='river'){
  project.worldSize=480;
  project.terrain=riverTerrain(project);
  project.water=legacyTerrainWater(project.terrain);
  project.spawn.x=-18;
 }
 if(kind==='mountain')buildMountainPass(project);
 return project;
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
