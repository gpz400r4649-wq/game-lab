import {worldHalf} from './world3d.js?v=20261119d';

export const TERRAIN_STEP=10;
export const WATER_LEVEL=-.45;
export const TERRAIN_TOOLS=Object.freeze({hill:6,dig:-3,flat:0});
export const WATER_MASK_THRESHOLD=.15;

export function validTerrain(terrain,world,values=[-3,6]){
 if(terrain===undefined)return true;
 if(!terrain||typeof terrain!=='object'||Array.isArray(terrain))return false;
 const limit=worldHalf(world)/TERRAIN_STEP;
 return Object.entries(terrain).every(([key,value])=>{
  if(!/^-?\d{1,2},-?\d{1,2}$/.test(key)||!values.includes(value))return false;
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

export function waterRuns(terrain,a,b,water){
 if(!terrain)return [];
 const cuts=[0,1],runs=[];
 // The grid edges and its diagonals divide the line into parts with linear heights.
 for(const [from,to] of [[a.x,b.x],[a.z,b.z],[a.x+a.z,b.x+b.z]]){
  for(let line=(Math.floor(Math.min(from,to)/TERRAIN_STEP)+1)*TERRAIN_STEP;line<Math.max(from,to);line+=TERRAIN_STEP)
   cuts.push((line-from)/(to-from));
 }
 cuts.sort((a,b)=>a-b);
 const at=t=>[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t];
 for(let i=1;i<cuts.length;i++){
  const start=cuts[i-1],end=cuts[i];
  if(end-start<1e-8)continue;
  const p=at(start),q=at(end);
  const tests=[[WATER_LEVEL-terrainHeight(terrain,...p),WATER_LEVEL-terrainHeight(terrain,...q)]];
  if(water)tests.push([terrainHeight(water,...p)-WATER_MASK_THRESHOLD,terrainHeight(water,...q)-WATER_MASK_THRESHOLD]);
  let low=0,high=1;
  for(const [from,to] of tests){
   if(from<=0&&to<=0){high=0;break;}
   if(from<0)low=Math.max(low,-from/(to-from));
   if(to<0)high=Math.min(high,from/(from-to));
  }
  if(high<=low)continue;
  const left=start+(end-start)*low,right=start+(end-start)*high;
  const previous=runs.at(-1);
  if(previous&&left-previous[1]<1e-8)previous[1]=right;
  else runs.push([left,right]);
 }
 return runs;
}
