import * as T from './vendor/three.module.min.js';
import {TERRAIN_STEP,WATER_LEVEL,terrainHeight} from './terrain3d.js?v=20261201a';
import {savedRoadPath} from './road3d.js?v=20261201a';

export function createTerrainView(scene){
 const materials={land:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  water:new T.MeshStandardMaterial({color:0x4f9db8,roughness:.62}),
  pier:new T.MeshStandardMaterial({color:0xa2a9ae,roughness:.9})};
 const land=new T.Mesh(new T.BufferGeometry(),materials.land),water=new T.Mesh(new T.PlaneGeometry(1,1),materials.water);
 const pier=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials.pier,64*64);
 pier.count=0;scene.add(land,water,pier);
 water.rotation.x=-Math.PI/2;water.position.y=WATER_LEVEL;
 const flat=new T.Color(0xbcd5ac),hill=new T.Color(0x87b377),bed=new T.Color(0x91ab91);
 const tint=new T.Color(),matrix=new T.Matrix4();
 let previous=null,extent=0,previousRoads;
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
  land.geometry=geometry;water.scale.set(half*2,half*2,1);
 }
 function drawPiers(terrain,roads){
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
     if(bottom>=WATER_LEVEL||height<.45)continue;
     pier.setMatrixAt(count++,matrix.makeScale(1.25,height,1.25).setPosition(x,bottom+height/2,z));
    }
    distance+=length;
   }
  }
  pier.count=count;pier.instanceMatrix.needsUpdate=true;pier.computeBoundingSphere();
 }
 return {land,water,sync(terrain,roads,half){
  land.visible=water.visible=pier.visible=!!terrain&&Object.keys(terrain).length>0;
  if(!land.visible){previous=null;return false;}
  const dirty=previous!==terrain||extent!==half;
  if(dirty)drawLand(terrain,half);
  if(dirty||previousRoads!==roads)drawPiers(terrain,roads||[]);
  previous=terrain;extent=half;previousRoads=roads;return true;
 }};
}
