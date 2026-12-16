import {halfFloorMasks,fencePresetKey} from './architecture3d.js?v=20261216j';
import * as T from './vendor/three.module.min.js';
import {MAX_PARTS} from './limits3d.js?v=20261216c';
import {blockTexture,blockTextureGeometry,blockTextureMap} from './block-textures3d.js?v=20261216l';
export const BATCH_TYPES=new Set(['wall','floor','roof','ramp','stairs','box','platform']);
export const isBatchedStructure=o=>BATCH_TYPES.has(o.type);
const batchKey=o=>o.furnitureKind?'furniture:'+o.furnitureKind:o.roofStyle?'roof:'+o.roofStyle:o.wallGable?'wall:'+o.wallGable:o.rampStyle?'ramp:'+o.rampStyle:o.wallStyle?'wall:'+fencePresetKey(o):o.type;
// Logical meshes remain available for precise selection and raycasts on layer 1.
// Visible copies share a draw call per shape on layer 2, independent of part count.
export function createStructureRenderer(scene,materials,geometries){
 const batches=new Map(),stamp=new Map(),matrix=new T.Matrix4(),white=new T.Color('white'),bright=white.clone().multiplyScalar(1.5);
 function getBatch(key,shape,texture,index){
  const previous=batches.get(key);
  if(previous&&index<previous.instanceMatrix.count)return previous;
  const source=geometries[shape]||geometries.box,geometry=texture?blockTextureGeometry(source):source;
  const material=previous?.material??new T.MeshStandardMaterial({color:'white',roughness:.9,
   vertexColors:!!geometry.getAttribute('color'),map:texture?blockTextureMap(texture):null,
   transparent:texture==='glass',depthWrite:texture!=='glass'});
  const capacity=previous?Math.min(MAX_PARTS,2*previous.instanceMatrix.count):64;
  const batch=new T.InstancedMesh(geometry,material,capacity);
  if(previous){
   batch.instanceMatrix.array.set(previous.instanceMatrix.array);
   if(previous.instanceColor){
    batch.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);
    batch.instanceColor.array.set(previous.instanceColor.array);
   }
   scene.remove(previous);previous.dispose();
  }else stamp.set(key,[]);
  batch.count=0;batch.layers.set(2);batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(batch);batches.set(key,batch);
  return batch;
 }
 return {mark(mesh){mesh.traverse(child=>child.layers.set(1));},sync(objects,meshes,time=0){
  const masks=halfFloorMasks(objects),counts=new Map();for(const o of objects){if(!isBatchedStructure(o)||o.hidden||o.collected)continue;const mask=o.floorHalf?masks.get(o.id)??3:3,source=meshes.get(o.id);if(!source)continue;if(o.floorHalf){const shape=source.children[0];shape.visible=mask!==0;shape.geometry=mask===1?geometries['floor:halfLow']:mask===2?geometries['floor:halfHigh']:geometries.floor||geometries.box;if(!mask)continue;}
   const shapeKind=o.floorHalf&&mask!==3?(mask===1?'floor:halfLow':'floor:halfHigh'):batchKey(o);
   const texture=blockTexture(o),kind=`${shapeKind}|${texture}`;
   const i=counts.get(kind)||0,batch=getBatch(kind,shapeKind,texture==='plain'?null:texture,i);counts.set(kind,i+1);
   const hit=o.hitUntil>time,key=[o.id,o.x,o.y,o.z,o.w,o.h,o.d,o.rotation||0,o.roadSlope?.x,o.roadSlope?.z,mask,hit].join(':');if(stamp.get(kind)[i]===key)continue;stamp.get(kind)[i]=key;source.updateMatrixWorld(true);const shape=source.children[0];matrix.copy(shape.matrixWorld);batch.setMatrixAt(i,matrix);
   batch.setColorAt(i,hit?(texture!=='plain'?bright:white):o.furnitureKind||texture!=='plain'?white:materials[o.type].color);
   batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  }
  for(const [type,batch]of batches)batch.count=counts.get(type)||0;
 }};
}
