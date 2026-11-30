import * as T from './vendor/three.module.min.js';
import {TERRAIN_STEP,WATER_LEVEL,WATER_MASK_THRESHOLD,legacyTerrainWater,terrainHasWater,terrainHeight} from './terrain3d.js?v=20261201d';
import {savedRoadPath} from './road3d.js?v=20261201d';

export function createTerrainView(scene){
 const materials={land:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  water:new T.MeshStandardMaterial({color:0x4f9db8,roughness:.62,side:T.DoubleSide}),
  pier:new T.MeshStandardMaterial({color:0xa2a9ae,roughness:.9})};
 const land=new T.Mesh(new T.BufferGeometry(),materials.land),water=new T.Mesh(new T.BufferGeometry(),materials.water);
 const pier=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials.pier,64*64);
 pier.count=0;scene.add(land,water,pier);
 const flat=new T.Color(0xbcd5ac),hill=new T.Color(0x87b377),bed=new T.Color(0x91ab91);
 const tint=new T.Color(),matrix=new T.Matrix4();
 let previous=null,extent=0,previousRoads,previousWater;
 function drawLand(terrain,half){
  land.geometry.dispose();
  const geometry=new T.PlaneGeometry(half*2,half*2,half*2/TERRAIN_STEP,half*2/TERRAIN_STEP);
  geometry.rotateX(-Math.PI/2);
  const points=geometry.attributes.position,colors=[];
  for(let i=0;i<points.count;i++){
   const y=terrainHeight(terrain,points.getX(i),points.getZ(i));points.setY(i,y);
   tint.copy(flat).lerp(y<0?bed:hill,Math.min(1,Math.abs(y)/6));colors.push(tint.r,tint.g,tint.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  land.geometry=geometry;
 }
 function drawWater(terrain,mask,half){
  const cells=new Set(),vertices=[],limit=half/TERRAIN_STEP,coverage=mask??legacyTerrainWater(terrain);
  for(const key of Object.keys(coverage)){
   const [x,z]=key.split(',').map(Number);
   for(const i of [x-1,x])for(const j of [z-1,z])
    if(i>=-limit&&i<limit&&j>=-limit&&j<limit)cells.add(i+','+j);
  }
  function clip(points,axis,limit){
   const result=[];
   for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],u=a[axis]-limit,v=b[axis]-limit;
    if(u>0)result.push(a);
    if((u>0)!==(v>0))result.push(a.map((value,k)=>value+(b[k]-value)*u/(u-v)));
   }
   return result;
  }
  for(const key of cells){
   const [x,z]=key.split(',').map(Number);
   const point=(x,z)=>[x*TERRAIN_STEP,z*TERRAIN_STEP,-(terrain[x+','+z]||0),coverage[x+','+z]||0];
   const a=point(x,z),b=point(x+1,z),c=point(x,z+1),d=point(x+1,z+1);
   for(const triangle of [[a,c,b],[c,d,b]]){
    const clipped=clip(clip(triangle,2,-WATER_LEVEL),3,WATER_MASK_THRESHOLD);
    for(let i=2;i<clipped.length;i++)for(const [x,z] of [clipped[0],clipped[i-1],clipped[i]])vertices.push(x,WATER_LEVEL,z);
   }
  }
  water.geometry.dispose();water.geometry=new T.BufferGeometry();
  water.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  water.geometry.computeVertexNormals();water.visible=vertices.length>0;
 }
 function drawPiers(terrain,roads,mask){
  let count=0;
  for(const road of roads){
   const path=savedRoadPath(road);
   let distance=0,next=6;
   for(let i=1;i<path.length&&count<pier.instanceMatrix.count;i++){
    const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.z-a.z);
    for(;next<=distance+length&&count<pier.instanceMatrix.count;next+=12){
     const t=(next-distance)/length,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
     const bottom=terrainHeight(terrain,x,z),deck=(a.y||0)+((b.y||0)-(a.y||0))*t;
     const height=deck-bottom-.12;
     if(height<.45||!terrainHasWater(terrain,mask,x,z))continue;
     pier.setMatrixAt(count++,matrix.makeScale(1.25,height,1.25).setPosition(x,bottom+height/2,z));
    }
    distance+=length;
   }
  }
  pier.count=count;pier.instanceMatrix.needsUpdate=true;pier.computeBoundingSphere();
 }
 return {land,water,sync(terrain,roads,half,mask){
  land.visible=pier.visible=!!terrain&&Object.keys(terrain).length>0;
  if(!land.visible){water.visible=false;previous=null;return false;}
  const dirty=previous!==terrain||extent!==half;
  if(dirty)drawLand(terrain,half);
  if(dirty||previousWater!==mask)drawWater(terrain,mask,half);
  if(dirty||previousRoads!==roads||previousWater!==mask)drawPiers(terrain,roads||[],mask);
  previous=terrain;extent=half;previousRoads=roads;previousWater=mask;return true;
 }};
}
