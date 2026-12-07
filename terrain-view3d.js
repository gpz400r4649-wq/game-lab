import * as T from './vendor/three.module.min.js';
import {TERRAIN_STEP,WATER_LEVEL,WATER_MASK_THRESHOLD,bridgeRuns,legacyTerrainWater,terrainHeight} from './terrain3d.js?v=20261201f';
import {createRoadFootprintQuery,createRoadSectionQuery} from './road3d.js?v=20261207r';

export function createTerrainView(scene){
 const materials={land:new T.MeshStandardMaterial({vertexColors:true,roughness:1}),
  water:new T.MeshStandardMaterial({color:0x4f9db8,roughness:.62,side:T.DoubleSide}),
  pier:new T.MeshStandardMaterial({color:0xa2a9ae,roughness:.9})};
 const land=new T.Mesh(new T.BufferGeometry(),materials.land),water=new T.Mesh(new T.BufferGeometry(),materials.water);
 const pier=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials.pier,64*64);
 pier.count=0;scene.add(land,water,pier);
 const flat=new T.Color(0xbcd5ac),hill=new T.Color(0x87b377),summit=new T.Color(0x9caa90),bed=new T.Color(0x91ab91);
 const tint=new T.Color(),matrix=new T.Matrix4();
 let previous=null,extent=0,previousRoads,previousWater;
 function drawLand(terrain,half){
  land.geometry.dispose();
  const geometry=new T.PlaneGeometry(half*2,half*2,half*2/TERRAIN_STEP,half*2/TERRAIN_STEP);
  geometry.rotateX(-Math.PI/2);
  const points=geometry.attributes.position,colors=[];
  for(let i=0;i<points.count;i++){
   const y=terrainHeight(terrain,points.getX(i),points.getZ(i));points.setY(i,y);
   tint.copy(flat).lerp(y<0?bed:hill,Math.min(1,Math.abs(y)/18));
   tint.lerp(summit,Math.min(1,Math.max(0,(y-36)/84)));colors.push(tint.r,tint.g,tint.b);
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
 function drawPiers(terrain,roads,mask,half){
  let count=0;
  const sections=createRoadSectionQuery(roads);
  let footprint;
  for(const road of roads){
   const path=sections(road),spans=[],runs=[];
   let distance=0;
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],length=Math.hypot(b.x-a.x,b.z-a.z);
    if(length<1e-8)continue;
    spans.push({a,b,length,start:distance});
    for(const [from,to] of bridgeRuns(terrain,a,b,mask)){
     const start=distance+from*length,end=distance+to*length,previous=runs.at(-1);
     if(previous&&start-previous[1]<1e-6)previous[1]=end;
     else runs.push([start,end]);
    }
    distance+=length;
   }
   let i=0;
   for(const [start,end] of runs){
    const supports=Math.max(1,Math.ceil((end-start)/12));
    for(let j=0;j<supports&&count<pier.instanceMatrix.count;j++){
     const site=start+(end-start)*(j+.5)/supports;
     while(i<spans.length-1&&site>spans[i].start+spans[i].length)i++;
     const span=spans[i],{a,b}=span,t=(site-span.start)/span.length;
     const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,deck=(a.y||0)+((b.y||0)-(a.y||0))*t;
     const bottom=terrainHeight(terrain,x,z),height=deck-bottom-.12;
     if(height<.45)continue;
     footprint??=createRoadFootprintQuery(roads,half);
     // Leave the full width of any road under the bridge free of piers.
     const blocked=[[-.7,-.7],[-.7,.7],[0,0],[.7,-.7],[.7,.7]].some(([dx,dz])=>
      footprint(x+dx,z+dz).some(lower=>lower.y>=bottom-.15&&lower.y<deck-.45));
     if(!blocked)pier.setMatrixAt(count++,matrix.makeScale(1.25,height,1.25).setPosition(x,bottom+height/2,z));
    }
   }
  }
  pier.count=count;pier.visible=count>0;pier.instanceMatrix.needsUpdate=true;pier.computeBoundingSphere();
 }
 return {land,water,sync(terrain,roads,half,mask){
  land.visible=!!terrain&&Object.keys(terrain).length>0;
  const dirty=previous!==terrain||extent!==half;
  if(!land.visible)water.visible=false;
  else {
   if(dirty)drawLand(terrain,half);
   if(dirty||previousWater!==mask)drawWater(terrain,mask,half);
  }
  if(dirty||previousRoads!==roads||previousWater!==mask)drawPiers(terrain,roads||[],mask,half);
  previous=terrain;extent=half;previousRoads=roads;previousWater=mask;return land.visible;
 }};
}
