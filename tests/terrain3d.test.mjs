import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Raycaster,Scene,Vector3} from '../vendor/three.module.min.js';
import {create3D,fresh3D,step3D,validate3D} from '../engine3d.js';
import {createRoadView} from '../road-model3d.js';
import {createTerrainView} from '../terrain-view3d.js';
import {createRoadSurfaceQuery,roadTerrainConflicts,savedRoadPath} from '../road3d.js';
import {bridgeRuns,paintTerrain,riverTerrain,terrainHasWater,terrainHeight,validTerrain,WATER_LEVEL,waterRuns} from '../terrain3d.js';

test('平地をなぞって高低差をつくり、保存してから平らにもどせる',()=>{
 const p=fresh3D('car'),terrain={};
 assert.equal(terrainHeight(p.terrain,0,0),0);
 assert.ok(paintTerrain(terrain,{x:-20,z:0},{x:20,z:0},6,p));
 p.terrain=terrain;
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 assert.equal(terrainHeight(saved.terrain,0,0),6);
 assert.equal(terrainHeight(saved.terrain,0,5),3);
 const road={width:8,points:[{x:0,z:-15},{x:0,z:15}]};
 const raised={...road,points:road.points.map(point=>({...point,y:6}))};
 assert.ok(roadTerrainConflicts([road],p).length);
 assert.equal(roadTerrainConflicts([raised],p).length,0);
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

test('丘に接する車道の端と歩道を、中心に当たらなくても確認する',()=>{
 const p=fresh3D('car'),road={width:16,sidewalk:'both',points:[{x:-24,z:0},{x:24,z:0}]};
 p.terrain={'0,1':6};
 assert.equal(terrainHeight(p.terrain,0,0),0);
 const patch=roadTerrainConflicts([road],p);
 assert.ok(patch.length);
 assert.ok(patch.some((v,i)=>i%3===2&&v>=8));
 assert.equal(roadTerrainConflicts([road],p,[road],{...p.terrain}).length,0);
});

test('ほった谷を走れ、水を入れた場所だけ水面ができる',()=>{
 const p=fresh3D('car');p.terrain={'0,0':-3,'3,0':-3};p.water={'3,0':1};
 assert.equal(terrainHasWater(p.terrain,undefined,0,0),true);
 assert.equal(terrainHasWater(p.terrain,p.water,0,0),false);
 const loaded=validate3D(JSON.parse(JSON.stringify(p)));
 const g=create3D(loaded,{testSpawn:{x:-15,y:0,z:0,heading:-Math.PI/2}});
 let lowest=0;
 for(let i=0;i<500;i++){step3D(g,loaded,{z:-1},.02);lowest=Math.min(lowest,g.player.y);}
 assert.ok(lowest<-2.7);assert.ok(g.player.x>15&&g.player.x<30);
 assert.ok(Math.abs(g.player.y-terrainHeight(p.terrain,g.player.x,g.player.z))<.02);
 const view=createTerrainView(new Scene());
 view.sync(p.terrain,[],120,p.water);view.water.updateMatrixWorld();
 const ray=x=>new Raycaster(new Vector3(x,10,0),new Vector3(0,-1,0)).intersectObject(view.water);
 assert.equal(ray(0).length,0);assert.ok(ray(30).length);
 const a={x:15,z:0},b={x:45,z:0};
 const [[start,end]]=waterRuns(p.terrain,a,b,p.water);
 assert.ok(Math.abs(start-6.5/30)<1e-8&&Math.abs(end-23.5/30)<1e-8);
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

test('斜めの橋は低速で往復でき、カーブした橋も路面が途切れない',()=>{
 const p=fresh3D('car');p.worldSize=480;p.terrain=riverTerrain(p);
 const road={id:'diagonal',width:8,closed:false,points:[{x:-20,z:-20},{x:68,z:68}]};
 p.roads=[road];
 const game=create3D(p,{testSpawn:{x:-16,y:0,z:-16,heading:-3*Math.PI/4}});
 for(let i=0;i<2400&&game.player.x<54;i++)step3D(game,p,{z:-.2},.02);
 assert.ok(game.player.x>=54&&Math.abs(game.player.y)<.02);
 for(let i=0;i<130;i++)step3D(game,p,{brake:1},.02);
 assert.ok(game.car.actualSpeed<.03&&Math.abs(game.player.y)<.02);
 for(let i=0;i<3500&&game.player.x>-11;i++)step3D(game,p,{z:.5},.02);
 assert.ok(game.player.x<=-11&&Math.abs(game.player.y)<.02);
 const curve={...road,points:[{x:-18,z:-14},{x:23,y:2,z:16},{x:68,z:-12}]};
 const surface=createRoadSurfaceQuery([curve],p);
 for(const {x,y=0,z} of savedRoadPath(curve))assert.ok(surface(x,z).some(deck=>Math.abs(deck.y-y)<.01));
});

test('平地の上に浮いた道路には橋脚と欄干がつき、下の道路は空けておく',()=>{
 const p=fresh3D('car'),upper={id:'upper',width:8,closed:false,points:[{x:-18,y:5,z:0},{x:18,y:5,z:0}]};
 const lower={id:'lower',width:8,sidewalk:'both',closed:false,points:[{x:0,z:-18},{x:0,z:18}]};
 p.roads=[upper,lower];
 const scene=new Scene(),roadView=createRoadView(scene),terrainView=createTerrainView(scene),matrix=new Matrix4();
 roadView.sync(p.roads,120);
 assert.equal(terrainView.sync(undefined,p.roads,120),false);
 const model=scene.children[0].children[0];
 assert.ok(model.children.some(mesh=>mesh.userData.roadBarrier));
 const piers=scene.children.find(mesh=>mesh.isInstancedMesh&&mesh.material.color.getHex()===0xa2a9ae);
 assert.equal(piers.count,2);
 for(let i=0;i<piers.count;i++){
  piers.getMatrixAt(i,matrix);
  assert.ok(Math.abs(matrix.elements[12])>6);
  assert.ok(matrix.elements[13]>0);
 }
 const {roadBarrierContact}=create3D(p);
 const contact=y=>roadBarrierContact({x:0,y,z:2},{x:0,y,z:6},0);
 assert.ok(contact(5));assert.equal(contact(0),null);
 const a={x:0,y:0,z:0},b={x:10,y:6,z:0};
 assert.deepEqual(bridgeRuns({'1,0':6},a,b,{}),[]);
 assert.deepEqual(bridgeRuns(undefined,{...a,y:5},{...b,y:5}),[[0,1]]);
});
