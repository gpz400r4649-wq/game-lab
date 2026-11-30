import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Scene,Vector3} from '../vendor/three.module.min.js';
import {create3D,fresh3D,step3D,validate3D} from '../engine3d.js';
import {createRoadView} from '../road-model3d.js';
import {createTerrainView} from '../terrain-view3d.js';
import {paintTerrain,riverTerrain,terrainBlocksRoad,terrainHeight,validTerrain,WATER_LEVEL} from '../terrain3d.js';

test('平地をなぞって高低差をつくり、保存してから平らにもどせる',()=>{
 const p=fresh3D('car'),terrain={};
 assert.equal(terrainHeight(p.terrain,0,0),0);
 assert.ok(paintTerrain(terrain,{x:-20,z:0},{x:20,z:0},6,p));
 p.terrain=terrain;
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 assert.equal(terrainHeight(saved.terrain,0,0),6);
 assert.equal(terrainHeight(saved.terrain,0,5),3);
 assert.equal(terrainBlocksRoad(terrain,[{x:0,z:-15},{x:0,z:15}]),true);
 assert.equal(terrainBlocksRoad(terrain,[{x:0,y:6,z:-15},{x:0,y:6,z:15}]),false);
 const isolated={'0,0':6},view=createTerrainView(new Scene());
 view.sync(isolated,[],120);view.land.updateMatrixWorld();
 for(const [x,z] of [[1,4],[6,7],[-6,-7]]){
  const ray=new Raycaster(new Vector3(x,12,z),new Vector3(0,-1,0));
  assert.ok(Math.abs(ray.intersectObject(view.land)[0].point.y-terrainHeight(isolated,x,z))<1e-6);
 }
 assert.ok(paintTerrain(terrain,{x:-20,z:0},{x:20,z:0},0,p));
 assert.deepEqual(terrain,{});
 assert.equal(validTerrain({'100,0':6},p),false);
});

test('川は地形だけでは渡れず、道をつなぐと橋を渡れる',()=>{
 const p=fresh3D('car');p.worldSize=480;p.terrain=riverTerrain(p);
 const spawn={x:-18,y:0,z:0,heading:-Math.PI/2};
 const drive=()=>{const game=create3D(p,{testSpawn:spawn});for(let i=0;i<400;i++)step3D(game,p,{z:-1},.02);return game;};
 const stopped=drive();
 assert.ok(stopped.player.x<20);
 assert.ok(terrainHeight(p.terrain,stopped.player.x,0)>=WATER_LEVEL);
 const road={id:'bridge',width:8,closed:false,points:[{x:-18,z:0},{x:62,z:0}]};
 p.roads=[road];
 const crossed=drive();
 assert.ok(crossed.player.x>50);
 const contact=(x)=>crossed.roadBarrierContact({x,y:0,z:2},{x,y:0,z:6},0);
 assert.ok(contact(20));
 assert.equal(contact(-12),null);
 const scene=new Scene(),roads=createRoadView(scene),land=createTerrainView(scene);
 roads.sync(p.roads,240,[],p.terrain);
 land.sync(p.terrain,p.roads,240);
 assert.ok(scene.children[0].children[0].children.some(mesh=>mesh.userData.roadBarrier));
 assert.ok(scene.children.some(mesh=>mesh.isInstancedMesh&&mesh.count>0));
});
