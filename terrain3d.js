import {worldHalf} from './world3d.js?v=20261119d';

export const TERRAIN_STEP=10;
export const WATER_LEVEL=-.45;
export const TERRAIN_TOOLS=Object.freeze({hill:6,water:-3,flat:0});

export function validTerrain(terrain,world){
 if(terrain===undefined)return true;
 if(!terrain||typeof terrain!=='object'||Array.isArray(terrain))return false;
 const limit=worldHalf(world)/TERRAIN_STEP;
 return Object.entries(terrain).every(([key,value])=>{
  if(!/^-?\d{1,2},-?\d{1,2}$/.test(key)||![-3,6].includes(value))return false;
  const [x,z]=key.split(',').map(Number);
  return Math.abs(x)<=limit&&Math.abs(z)<=limit&&key===x+','+z;
 });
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

export function paintTerrain(terrain,from,to,height,world){
 const limit=worldHalf(world)/TERRAIN_STEP;
 const steps=Math.max(1,Math.ceil(Math.hypot(from.x-to.x,from.z-to.z)/(TERRAIN_STEP/2)));
 let changed=false;
 for(let i=0;i<=steps;i++){
  const x=Math.round((from.x+(to.x-from.x)*i/steps)/TERRAIN_STEP);
  const z=Math.round((from.z+(to.z-from.z)*i/steps)/TERRAIN_STEP);
  if(Math.abs(x)>limit||Math.abs(z)>limit)continue;
  const key=x+','+z;
  if((terrain[key]||0)===height)continue;
  if(height)terrain[key]=height;else delete terrain[key];
  changed=true;
 }
 return changed;
}

export function waterRuns(terrain,a,b){
 if(!terrain)return [];
 const count=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(TERRAIN_STEP/4))),runs=[];
 let start=null;
 for(let i=0;i<=count;i++){
  const t=(i+.5)/count;
  const water=i<count&&terrainHeight(terrain,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)<WATER_LEVEL;
  if(water)start??=i/count;
  else if(start!==null){runs.push([start,i/count]);start=null;}
 }
 return runs;
}

export function terrainBlocksRoad(terrain,path,clearance=.35){
 if(!terrain)return false;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],samples=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2));
  for(let j=0;j<=samples;j++){
   const t=j/samples,y=(a.y||0)+((b.y||0)-(a.y||0))*t;
   if(terrainHeight(terrain,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>y+clearance)return true;
  }
 }
 return false;
}
