import {worldHalf} from './world3d.js?v=20261119d';
import {MAX_CAR_ELEVATION} from './limits3d.js?v=20261216c';

export const TERRAIN_STEP=10;
export const WATER_LEVEL=-.45;
export const WATER_MASK_THRESHOLD=.15;
export const SAND_HEIGHT=-.3;
const BRIDGE_CLEARANCE=1.2;

export function validTerrain(terrain,world,values){
 if(terrain===undefined)return true;
 if(!terrain||typeof terrain!=='object'||Array.isArray(terrain))return false;
 const limit=worldHalf(world)/TERRAIN_STEP;
 return Object.entries(terrain).every(([key,value])=>{
  if(!/^-?\d{1,2},-?\d{1,2}$/.test(key))return false;
  const validHeight=values?values.includes(value):Number.isFinite(value)&&value>=-3&&value<=MAX_CAR_ELEVATION;
  if(!validHeight)return false;
  const [x,z]=key.split(',').map(Number);
  return Math.abs(x)<=limit&&Math.abs(z)<=limit&&key===x+','+z;
 });
}

export function legacyTerrainWater(terrain){
 return Object.fromEntries(Object.entries(terrain||{}).filter(([,height])=>height<0).map(([key])=>[key,1]));
}

export function terrainHasWater(terrain,water,x,z){
 return terrainHeight(terrain,x,z)<WATER_LEVEL&&
  (water===undefined||terrainHeight(water,x,z)>WATER_MASK_THRESHOLD);
}

export function riverTerrain(world){
 const terrain={},edge=worldHalf(world)/TERRAIN_STEP;
 for(let z=-edge;z<=edge;z++){
  const center=2+Math.round(Math.sin(z/4));
  for(let x=center-1;x<=center+1;x++)if(Math.abs(x)<=edge)terrain[x+','+z]=-3;
 }
 return terrain;
}

export function terrainHeight(terrain,x,z){
 if(!terrain)return 0;
 const gx=x/TERRAIN_STEP,gz=z/TERRAIN_STEP,i=Math.floor(gx),j=Math.floor(gz);
 const u=gx-i,v=gz-j;
 const a=terrain[i+','+j]||0,b=terrain[(i+1)+','+j]||0,c=terrain[i+','+(j+1)]||0,d=terrain[(i+1)+','+(j+1)]||0;
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}

export function paintTerrain(terrain,from,to,height,world,accept=()=>true){
 const limit=worldHalf(world)/TERRAIN_STEP;
 const steps=Math.max(1,Math.ceil(Math.hypot(from.x-to.x,from.z-to.z)/(TERRAIN_STEP/2)));
 let changed=false;
 for(let i=0;i<=steps;i++){
  const x=Math.round((from.x+(to.x-from.x)*i/steps)/TERRAIN_STEP);
  const z=Math.round((from.z+(to.z-from.z)*i/steps)/TERRAIN_STEP);
  if(Math.abs(x)>limit||Math.abs(z)>limit)continue;
  const key=x+','+z;
  if(!accept(key))continue;
  if((terrain[key]||0)===height)continue;
  if(height)terrain[key]=height;else delete terrain[key];
  changed=true;
 }
 return changed;
}

export function terrainBrushAnchor(point){
 return {x:Math.round(point.x/TERRAIN_STEP),z:Math.round(point.z/TERRAIN_STEP)};
}

export function forEachTerrainBrushSite(center,extent,radius,visit){
 for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
  const distance=Math.hypot(dx,dz),x=center.x+dx,z=center.z+dz;
  if(distance>radius||Math.abs(x)>extent||Math.abs(z)>extent)continue;
  visit(x,z,radius?1-.8*distance/(radius+1):1);
 }
}

export function sculptTerrain(terrain,from,to,world,{tool,radius=0,strength=6,level=0,visited=new Map()}){
 const extent=worldHalf(world)/TERRAIN_STEP,steps=Math.max(1,Math.ceil(Math.hypot(from.x-to.x,from.z-to.z)/(TERRAIN_STEP/2)));
 const difference=tool==='hill'?strength:tool==='dig'?-strength:0;
 let changed=false;
 for(let i=0;i<=steps;i++){
  const center=terrainBrushAnchor({x:from.x+(to.x-from.x)*i/steps,z:from.z+(to.z-from.z)*i/steps});
  forEachTerrainBrushSite(center,extent,radius,(x,z,weight)=>{
   const key=x+','+z;
   const height=terrain[key]||0;
   const prior=visited.get(key);
   if(prior?.weight>=weight)return;
   const original=prior?.original??height;
   visited.set(key,{original,weight});
   const target=tool==='flat'?0:tool==='level'?level:original+difference*weight;
   const y=Math.round(Math.max(-3,Math.min(MAX_CAR_ELEVATION,target))*2)/2;
   if(y===height)return;
   if(y)terrain[key]=y;else delete terrain[key];
   changed=true;
  });
 }
 return changed;
}

export function waterRuns(terrain,a,b,water){
 if(!terrain)return [];
 return terrainIntervals(a,b,terrain,(p,q)=>{
  const tests=[[WATER_LEVEL-p.ground,WATER_LEVEL-q.ground]];
  if(water)tests.push([terrainHeight(water,p.x,p.z)-WATER_MASK_THRESHOLD,terrainHeight(water,q.x,q.z)-WATER_MASK_THRESHOLD]);
  return tests;
 });
}

export function bridgeRuns(terrain,a,b,water){
 if(!terrain&&Math.max(a.y||0,b.y||0)<=BRIDGE_CLEARANCE)return [];
 const air=terrainIntervals(a,b,terrain,(p,q)=>[[p.y-p.ground-BRIDGE_CLEARANCE,q.y-q.ground-BRIDGE_CLEARANCE]]);
 const runs=[];
 for(const [start,end] of [...air,...waterRuns(terrain,a,b,water)].sort((a,b)=>a[0]-b[0])){
  const previous=runs.at(-1);
  if(previous&&start<=previous[1]+1e-8)previous[1]=Math.max(previous[1],end);
  else runs.push([start,end]);
 }
 return runs;
}

export function roadbedRuns(terrain,a,b){
 return terrainIntervals(a,b,terrain,(p,q)=>[
  [p.y-p.ground-.03,q.y-q.ground-.03],
  [2-(p.y-p.ground),2-(q.y-q.ground)]
 ],false);
}

function terrainIntervals(a,b,terrain,conditions,merge=true){
 const cuts=[0,1],runs=[];
 // The grid edges and its diagonals divide the line into parts with linear heights.
 if(terrain)for(const [from,to] of [[a.x,b.x],[a.z,b.z],[a.x+a.z,b.x+b.z]]){
  for(let line=(Math.floor(Math.min(from,to)/TERRAIN_STEP)+1)*TERRAIN_STEP;line<Math.max(from,to);line+=TERRAIN_STEP)
   cuts.push((line-from)/(to-from));
 }
 cuts.sort((a,b)=>a-b);
 const at=t=>{
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  return {x,z,y:(a.y||0)+((b.y||0)-(a.y||0))*t,ground:terrainHeight(terrain,x,z)};
 };
 for(let i=1;i<cuts.length;i++){
  const start=cuts[i-1],end=cuts[i];
  if(end-start<1e-8)continue;
  let low=0,high=1;
  for(const [from,to] of conditions(at(start),at(end))){
   if(from<=0&&to<=0){high=0;break;}
   if(from<0)low=Math.max(low,-from/(to-from));
   if(to<0)high=Math.min(high,from/(from-to));
  }
  if(high<=low)continue;
  const left=start+(end-start)*low,right=start+(end-start)*high;
  const previous=runs.at(-1);
  if(merge&&previous&&left-previous[1]<1e-8)previous[1]=right;
  else runs.push([left,right]);
 }
 return runs;
}
