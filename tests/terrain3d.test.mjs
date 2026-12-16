import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,PlaneGeometry,Raycaster,RepeatWrapping,Scene,Vector3} from '../vendor/three.module.min.js';
import {create3D,fresh3D,movePlayer,part,step3D,validate3D} from '../engine3d.js';
import {editorPlacementReason,snapEditorPiece} from '../building3d.js';
import {COURSE_PART_TYPES,MAX_BUILD_Y,MAX_CAR_ELEVATION} from '../limits3d.js';
import {fitRaceGate} from '../race3d.js';
import {createRoadView} from '../road-model3d.js';
import {createTerrainView} from '../terrain-view3d.js';
import {courseStart,createRoadSurfaceQuery,cutRoadTerrain,roadArcPlacement,roadStrokePlacement,roadTerrainConflicts,savedRoadPath} from '../road3d.js';
import {createCarTemplate,riverTownBridgeState} from '../car-templates3d.js';
import {advanceTownPreview,createTownTraffic,refreshTownPreview} from '../town-traffic3d.js';
import {townPlacementReason} from '../town3d.js';
import {editorViewFromPlay} from '../editor-camera3d.js';
import {bridgeRuns,paintTerrain,riverTerrain,sculptTerrain,terrainHasWater,terrainHeight,validTerrain,WATER_LEVEL,waterRuns} from '../terrain3d.js';
import {roadPartOffset,roadPartSpan} from '../road-part3d.js';
import {blockTextureMap,groundTextureMap,tileGroundTexture} from '../block-textures3d.js';

test('砂のブロックと地面の模様を別々に保存できる',()=>{
 for(const template of [undefined,'car']){
  const project=fresh3D(template);
  project.objects=[{...part('box'),texture:'sand'}];
  project.groundTexture='stone';
  const saved=validate3D(JSON.parse(JSON.stringify(project)));
  assert.equal(saved.objects[0].texture,'sand');
  assert.equal(saved.groundTexture,'stone');
  saved.groundTexture='invalid';
  assert.throws(()=>validate3D(saved));
 }
});

test('地面の模様は広さや起伏が変わっても４mごとに繰り返す',()=>{
 const flat=new PlaneGeometry(60,60),uv=flat.getAttribute('uv');
 tileGroundTexture(flat,240,'y');
 assert.equal(uv.getX(1)-uv.getX(0),60);
 tileGroundTexture(flat,120,'y');
 assert.equal(uv.getX(1)-uv.getX(0),30);
 const terrain={'0,0':10},view=createTerrainView(new Scene());
 assert.equal(view.sync(terrain,[],60,undefined,'sand'),true);
 const {material,geometry}=view.land;
 assert.equal(material.map.name,'sand');
 assert.equal(material.map.wrapS,RepeatWrapping);
 assert.equal(material.vertexColors,false);
 assert.notEqual(material.map.image.data[0],blockTextureMap('sand').image.data[0]);
 assert.equal(geometry.getAttribute('uv').getX(1)-geometry.getAttribute('uv').getX(0),2.5);
 assert.equal(geometry.getAttribute('position').getY(84),10);
 view.sync(terrain,[],60,undefined,'plain');
 assert.equal(material.map,groundTextureMap('plain'));
 assert.equal(material.vertexColors,true);
 assert.strictEqual(view.land.geometry,geometry);
});

test('峠道の高い区間にゴールを置いて保存し直せる',()=>{
 const project=validate3D(createCarTemplate('mountain'));
 const start=fitRaceGate(part('raceGate'),project.roads,project.roads[0].points[2]);
 const lookout=project.roads.at(-1);
 const goal=fitRaceGate(part('raceGate'),project.roads,lookout.points[1]);
 assert.ok(goal.y>MAX_BUILD_Y);
 assert.equal(goal.gateRoadId,lookout.id);
 assert.equal(goal.gateWidth,lookout.width);
 assert.equal(editorPlacementReason(start,[],courseStart(project),project),'');
 assert.equal(editorPlacementReason(goal,[start],courseStart(project),project),'');
 assert.match(editorPlacementReason({...goal,y:MAX_CAR_ELEVATION+.5},[],null,project),/120m/);
 assert.match(editorPlacementReason(goal,[],null,fresh3D()),/60m/);
 project.objects.push(start,{...goal,gateOrder:2});
 const saved=validate3D(JSON.parse(JSON.stringify(project)));
 assert.equal(saved.objects[1].y,goal.y);
 assert.equal(saved.objects[1].gateOrder,2);
 assert.deepEqual(saved.roads,project.roads);
});

test('高いコースに置いたパーツを保存でき、動く足場も元の高さから動く',()=>{
 const p=fresh3D('car');
 p.objects=COURSE_PART_TYPES.map((type,i)=>({...part(type,i*8-24,12),y:80}));
 for(const piece of p.objects)assert.equal(editorPlacementReason(piece,[],null,p),'');
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 assert.ok(saved.objects.every(piece=>piece.y===80));
 const platform=saved.objects.find(piece=>piece.type==='moving');
 platform.settings.axis='y';
 const game=create3D(saved);
 step3D(game,saved,{coast:true},.025);
 assert.ok(game.objects.find(piece=>piece.id===platform.id).y>80);
 const floor=saved.objects.find(piece=>piece.type==='floor'),point={x:floor.x,y:80.25,z:floor.z};
 const stacked=snapEditorPiece(part('box'),point,floor,{x:0,y:1,z:0},saved);
 assert.ok(stacked.y>80);
});

test('道路に沿う床の底は坂に重なり、走る車の高さも傾いた床に沿う',()=>{
 const project=fresh3D('car');
 const roadSlope={x:.4,z:.12},floor={...part('floor',8,0),y:9,roadSlope};
 project.objects=[floor];
 const saved=validate3D(JSON.parse(JSON.stringify(project)));
 assert.deepEqual(saved.objects[0].roadSlope,roadSlope);
 assert.throws(()=>validate3D({...project,objects:[{...floor,roadSlope:{x:3,z:0}}]}));
 for(const [x,z] of [[-2,-2],[2,-2],[2,2],[-2,2]]){
  const offset=roadPartOffset(roadSlope,x,0,z);
  assert.ok(Math.abs(offset.y-offset.x*roadSlope.x-offset.z*roadSlope.z)<1e-8);
 }
 const player={x:7,y:roadPartSpan(floor,7,0).top,z:0,vy:0,grounded:true,supportId:floor.id,
  collisionExtents:{x:.85,z:1.27,height:1.37}};
 for(let i=0;i<8;i++)movePlayer(player,saved.objects,.12,0,.025,false,saved);
 assert.ok(player.x>7.9);
 assert.ok(Math.abs(player.y-roadPartSpan(floor,player.x,player.z).top)<.001);
});

test('かわのあるまちは橋を引くと、家の車が学校と店へ通い始める',()=>{
 const project=validate3D(createCarTemplate('river-town'));
 const [west,east]=project.roads,start=west.points.at(-1),end=east.points[0];
 const draft={id:'first-bridge',width:8,closed:false,points:[]};
 assert.ok(project.objects.every(building=>!townPlacementReason(building,project.objects,project)));
 assert.equal(riverTownBridgeState(project.roads),false);
 assert.equal(createTownTraffic(project).cars.length,0);
 const stroke=roadStrokePlacement(draft,{x:end.x-start.x,z:0},0,project,{start,connections:project.roads});
 assert.deepEqual(stroke.end,end);
 assert.ok(bridgeRuns(project.terrain,start,end,project.water).length>0);
 project.roads.push({...draft,points:stroke.points});
 assert.equal(roadTerrainConflicts(project.roads,project).length,0);
 const saved=validate3D(JSON.parse(JSON.stringify(project)));
 assert.equal(riverTownBridgeState(saved.roads),true);
 const preview={time:0};
 refreshTownPreview(preview,saved);
 assert.equal(preview.town.cars.length,4);
 assert.deepEqual(new Set(preview.town.cars.map(car=>saved.objects.find(part=>part.id===car.targetId).townKind)),
  new Set(['school','shop']));
 let crossed=false,returned=false;
 for(let i=0;i<2500;i++){
  advanceTownPreview(preview,.025,1);
  crossed||=preview.town.cars.some(car=>car.phase==='out'&&car.x>48);
  returned||=preview.town.cars.some(car=>car.phase==='queued'&&car.x<0&&preview.time>35);
 }
 assert.ok(crossed&&returned);
 assert.equal(riverTownBridgeState(saved.roads.slice(0,3)),false);
});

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

test('ブラシの色が付く地面は、坂とマップの端でも編集で変わる範囲とそろう',()=>{
 const p={...fresh3D('car'),worldSize:60},scene=new Scene(),view=createTerrainView(scene);
 const terrain={'2,-1':5,'3,0':8};
 view.sync(terrain,[],30);
 const brush=scene.getObjectByName('terrain-brush');
 for(const [tool,radius,point] of [['hill',0,{x:21,z:-8}],['dig',2,{x:29,z:2}],['hill',5,{x:0,z:0}]]){
  const edited={...terrain};
  sculptTerrain(edited,point,point,p,{tool,radius});
  view.showBrush(point,terrain,30,radius,tool);
  scene.updateMatrixWorld(true);
  const fill=brush.children[0];
  for(let x=-30;x<30;x+=10)for(let z=-30;z<30;z+=10)for(const offset of [3,7]){
   const sampleX=x+offset,sampleZ=z+offset,ground=terrainHeight(terrain,sampleX,sampleZ);
   const ray=new Raycaster(new Vector3(sampleX,20,sampleZ),new Vector3(0,-1,0));
   const hits=ray.intersectObject(fill);
   assert.equal(!!hits.length,Math.abs(terrainHeight(edited,sampleX,sampleZ)-ground)>1e-6);
   if(hits.length)assert.ok(Math.abs(hits[0].point.y-ground-.035)<1e-5);
  }
 }
 view.showBrush(null);
 assert.equal(brush.visible,false);
});

test('高い地面だけを車道と歩道の高さに合わせて削り、他の地形は残せる',()=>{
 const p=fresh3D('car');p.terrain={'8,8':50,'0,-4':-3};
 for(let x=-4;x<=4;x++)for(let z=-2;z<=2;z++)p.terrain[x+','+z]=x===0||x===1?39:34;
 const before={...p.terrain};
 for(const rise of [0,6]){
  const road={id:'cut',width:12,sidewalk:'both',points:[{x:-30,z:0,y:34},{x:30,z:0,y:34+rise}]};
  assert.ok(roadTerrainConflicts([road],p).length>0);
  const terrain=cutRoadTerrain([road],p,road);
  assert.equal(roadTerrainConflicts([road],{...p,terrain}).length,0);
  assert.ok(terrain['0,0']<39);
  assert.equal(terrain['8,8'],50);
  assert.equal(terrain['0,-4'],-3);
  assert.deepEqual(p.terrain,before);
 }
});

test('道路のプレビューでは、指定した区間のうち橋になるところだけが青くなる',()=>{
 const p=fresh3D('car');
 const road={id:'draft-bridge',width:8,closed:false,points:[{x:-32,y:10,z:0},{x:0,y:10,z:0},{x:32,y:10,z:0}]};
 const scene=new Scene(),view=createRoadView(scene);
 view.sync([],120);
 assert.equal(view.showDraft(road,-1,true,{first:1,last:1}),true);
 const geometry=scene.getObjectByName('road-bridge-preview').geometry;
 const positions=geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++)assert.ok(positions.getX(i)>=-.01);
 p.terrain={};
 for(let x=0;x<=4;x++)for(let z=-1;z<=1;z++)p.terrain[x+','+z]=10;
 view.sync([],120,[],p.terrain);
 assert.equal(view.showDraft(road,-1,true,{first:1,last:1}),false);
 assert.equal(view.showDraft(road,-1,true,{first:0,last:0}),true);
 view.showDraft(null);
 assert.equal(scene.getObjectByName('road-bridge-preview'),undefined);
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

test('120mまで盛り土でき、坂の割合は道幅や曲線に左右されない',()=>{
 const p=fresh3D('car'),terrain={},center={x:0,z:0};
 for(let i=0;i<8;i++)sculptTerrain(terrain,center,center,p,{tool:'hill',radius:2,strength:24});
 assert.equal(terrain['0,0'],120);
 assert.ok(validTerrain(terrain,p)&&!validTerrain({'0,0':121},p));
 const visited=new Map();
 for(let i=0;i<10;i++)sculptTerrain(terrain,center,center,p,{tool:'dig',strength:6,visited});
 assert.equal(terrain['0,0'],114);
 const road={width:8,closed:false,points:[]},start={x:0,y:80,z:0};
 for(const width of [4,8,16]){
  const piece=roadStrokePlacement({...road,width},{x:48,z:0},0,p,{start,slope:.1});
  assert.ok(Math.abs((piece.end.y-80)/piece.end.x-.1)<1e-8);
 }
 const curve=roadArcPlacement(road,{x:40,z:0},p,{start,slope:-.1});
 const along=curve.points.slice(1).reduce((sum,point,i)=>sum+Math.hypot(point.x-curve.points[i].x,point.z-curve.points[i].z),0);
 assert.ok(Math.abs((80-curve.end.y)/along-.1)<1e-8);
 p.terrain=terrain;p.roads=[{id:'summit',...road,points:[{...start,y:120},{x:32,y:120,z:0}]}];
 assert.equal(validate3D(JSON.parse(JSON.stringify(p))).roads[0].points[0].y,120);
 assert.equal(editorViewFromPlay({x:2,y:120,z:0},0,0,p).target.y,121);
});

test('高さ80mまでヘアピンを2回まわり、保存後に上りと下りを走れる',()=>{
 const p=createCarTemplate('mountain');
 assert.equal(p.worldSize,480);
 assert.equal(p.roads.at(-1).width,16);
 assert.equal(p.roads.at(-1).points[0].y,p.roads.at(-1).points.at(-1).y);
 assert.equal(createCarTemplate('flat').roads,undefined);
 assert.ok(createCarTemplate('river').water['2,0']);
 assert.equal(roadTerrainConflicts(p.roads,p).length,0);
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 const nodes=saved.roads.flatMap((road,i)=>savedRoadPath(road).slice(i?1:0)),route=[];
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i],count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z));
  for(let j=0;j<count;j++)route.push({x:a.x+(b.x-a.x)*j/count,z:a.z+(b.z-a.z)*j/count});
 }
 route.push(nodes.at(-1));
 for(const backwards of [false,true]){
  const course=backwards?route.slice().reverse():route;
  const a=course[0],b=course[4],height=backwards?nodes.at(-1).y:nodes[0].y;
  const game=create3D(saved,{testSpawn:{...a,y:height,heading:Math.atan2(a.x-b.x,a.z-b.z)}});
  let i=0,stopped=false;
  for(let ticks=0;ticks<6000&&i<course.length-2;ticks++){
   let best=Infinity,next=i;
   for(let j=i;j<Math.min(course.length,i+9);j++){
    const gap=Math.hypot(course[j].x-game.player.x,course[j].z-game.player.z);
    if(gap<best){best=gap;next=j;}
   }
   i=next;
   if(!stopped&&!backwards&&i>120){
    for(let frame=0;frame<170;frame++)step3D(game,saved,{brake:1},.03);
    assert.ok(game.car.actualSpeed<.05&&game.player.grounded);
    stopped=true;
   }
   const target=course[Math.min(i+5,course.length-1)],turn=Math.atan2(game.player.x-target.x,game.player.z-target.z)-game.car.heading;
   const steer=Math.max(-1,Math.min(1,-Math.atan2(Math.sin(turn),Math.cos(turn))*2.3));
   step3D(game,saved,{x:steer,z:-.56},.03);
  }
  assert.ok(i>=course.length-2);
  assert.ok(backwards?game.player.y<1:stopped&&game.player.y>80);
 }
});

test('峠道の浅いすき間は土台でふさぎ、高い区間には橋脚がある',()=>{
 const project=createCarTemplate('mountain'),scene=new Scene();
 const roads=createRoadView(scene),terrain=createTerrainView(scene);
 roads.sync(project.roads,240,[],project.terrain,project.water);
 terrain.sync(project.terrain,project.roads,240,project.water);
 scene.updateMatrixWorld(true);
 const first=scene.children[0].children[0];
 const base=first.children.find(mesh=>mesh.userData.roadbed);
 assert.ok(base);
 const x=0,z=-104,ground=terrainHeight(project.terrain,x,z);
 const ray=new Raycaster(new Vector3(x,ground+.1,z-1),new Vector3(0,0,1),0,2);
 assert.ok(ray.intersectObject(base).length);
 assert.deepEqual(bridgeRuns(project.terrain,{x:-10,y:12.2,z:-100},{x:10,y:14.2,z:-100}),[]);
 const piers=scene.children.find(mesh=>mesh.isInstancedMesh&&mesh.material.color.getHex()===0xa2a9ae);
 assert.ok(piers.count>0);
});
