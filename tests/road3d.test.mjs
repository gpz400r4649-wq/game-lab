import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Scene,Vector3} from '../vendor/three.module.min.js';
import {createRoadView} from '../road-model3d.js';
import {configureTownPart,fitTownPart,refitTownParts,townDrivewayProfile,townLocal,townRoadEntrances} from '../town3d.js';
import {makeTrafficSignal,updateTrafficSignal} from '../race-model3d.js';
import {ROAD_BARRIERS,MAX_ROADS,MAX_ROAD_POINTS,courseStart,createRoadBarrierQuery,createRoadFootprintQuery,createRoadOpenings,createRoadSectionQuery,createRoadSurfaceQuery,nearestRoad,removeRoadPoint,replaceRoadSegmentStyle,reverseOpenRoad,roadBarrierOffset,roadPoint,roadGridSites,roadHalfWidth,roadRepairEnds,roadRepairPlan,roadSections,roadSegmentStyle,roadSidewalkWidth,roadVertex,sampleRoad,splitRoadAt,splitRoadSection,toggleRoadGuardrail,traceRoadPoints,validRoads} from '../road3d.js';
import {create3D,fresh3D,part,step3D,validate3D} from '../engine3d.js';
import {fitRaceGate,updateRaceGates,updateRoadGateWidths} from '../race3d.js';
import {createRoadNetwork} from '../road-network3d.js';
import {createCourseHeadingQuery,fitRoadRepairTerrain,planRaceRoadRepairs,raceRoadBreak} from '../town-traffic3d.js';
import {facingBuildRotation} from '../building3d.js';
import {resizeReason} from '../world3d.js';

const turn=()=>({id:'first',width:8,closed:false,points:[{x:-20,z:0},{x:0,z:0},{x:0,z:-20}]});

test('スロープの向きはスタートとゴールを入れ替えると反転し、曲がった先では道に沿う',()=>{
 const p=fresh3D('car'),road=turn();
 p.roads=[road];
 const endpoints=[{x:-16,y:0,z:0},{x:0,y:0,z:-16}];
 for(const reverse of [false,true]){
  p.objects=(reverse?endpoints.slice().reverse():endpoints).map((point,i)=>
   fitRaceGate({...part('raceGate'),gateRole:i?'finish':'start'},p.roads,point));
  const heading=createCourseHeadingQuery(p);
  assert.equal(facingBuildRotation(heading({x:-10,y:0,z:0},road.id)),reverse?90:270);
  assert.equal(facingBuildRotation(heading({x:0,y:0,z:-10},road.id)),reverse?180:0);
 }
});

test('ゴールのないコースでは出発方向を使い、高さが違う道の向きを混ぜない',()=>{
 const p=fresh3D('car');
 const upper={id:'upper',width:8,closed:false,points:[{x:-25,y:9,z:0},{x:25,y:9,z:0}]};
 const lower={id:'lower',width:8,closed:false,points:[{x:0,y:0,z:25},{x:0,y:0,z:-25}]};
 p.roads=[upper,lower];
 p.carStart={x:14,y:9,z:0,heading:Math.PI/2,roadId:upper.id};
 const heading=createCourseHeadingQuery(p);
 assert.equal(facingBuildRotation(heading({x:0,y:9,z:0},upper.id)),90);
 assert.equal(facingBuildRotation(heading({x:19,y:0,z:19})),90);
 assert.equal(facingBuildRotation(heading({x:0,y:0,z:0},lower.id)),0);
});

test('消した区間のはしをつなぐと、スタートからゴールまでのレースを再開できる',()=>{
 const project=fresh3D('car');
 const original={id:'course',width:8,closed:false,markings:'street',sidewalk:'both',trafficDirection:'forward',
  points:[{x:-38,z:0},{x:-8,z:0},{x:8,z:0},{x:38,z:0}]};
 project.roads=splitRoadSection(original,1);
 const [a,b]=project.roads;
 project.objects=[['start',-30,a],['finish',30,b]].map(([gateRole,x,road])=>
  fitRaceGate({...part('raceGate'),gateRole},[road],{x,y:0,z:0}));
 assert.equal(create3D(project).race,null);
 const ends=roadRepairEnds(project.roads),plan=roadRepairPlan(project,ends[1],ends[2],'repair');
 assert.deepEqual(raceRoadBreak(project),{kind:'break',ends:[ends[1],ends[2]],pairs:[[ends[1],ends[2]]]});
 assert.deepEqual(plan.road.points,[a.points.at(-1),b.points[0]]);
 assert.equal(plan.road.trafficDirection,'forward');
 assert.equal(plan.road.sidewalk,'both');
 assert.deepEqual(plan.roads.slice(0,2),[a,b]);
 assert.equal(roadRepairEnds(plan.roads).length,2);
 const saved=validate3D(JSON.parse(JSON.stringify({...project,roads:plan.roads})));
 assert.ok(create3D(saved).race);
 assert.equal(raceRoadBreak(saved),null);
 assert.deepEqual(saved.objects.map(gate=>gate.gateRoadId),[a.id,b.id]);
});

test('道の切れ目が２つある場合はスタート側から順に直す場所を案内する',()=>{
 const project=fresh3D('car'),road=(id,a,b)=>({id,width:8,closed:false,points:[{x:a,z:0},{x:b,z:0}]});
 project.roads=[road('start-side',-80,-34),road('middle',-27,28),road('finish-side',34,82)];
 const [a,,b]=project.roads;
 project.objects=[['start',-75,a],['finish',76,b]].map(([gateRole,x,r])=>
  fitRaceGate({...part('raceGate'),gateRole},[r],{x,y:0,z:0}));
 const first=raceRoadBreak(project);
 assert.deepEqual(first.ends.map(end=>end.point.x),[-34,-27]);
 const original=structuredClone(project);
 const batch=planRaceRoadRepairs(project);
 assert.equal(batch.count,2);
 assert.deepEqual(project,original);
 const saved=validate3D(JSON.parse(JSON.stringify({...project,roads:batch.roads})));
 assert.ok(create3D(saved).race);
 assert.deepEqual(saved.objects,original.objects);
 project.roads=roadRepairPlan(project,...first.ends,'first-repair').roads;
 const next=raceRoadBreak(project);
 assert.deepEqual(next.ends.map(end=>end.point.x),[28,34]);
 project.roads=roadRepairPlan(project,...next.ends,'second-repair').roads;
 assert.equal(raceRoadBreak(project),null);
});

test('一方通行の向きだけで通れない場合は、切れ目として案内しない',()=>{
 const project=fresh3D('car');
 const road={id:'wrong-way',width:8,closed:false,trafficDirection:'backward',points:[{x:-30,z:0},{x:30,z:0}]};
 project.roads=[road];
 project.objects=[['start',-24],['finish',24]].map(([gateRole,x])=>
  fitRaceGate({...part('raceGate'),gateRole},[road],{x,y:0,z:0}));
 assert.deepEqual(raceRoadBreak(project),{kind:'direction'});
 assert.ok(planRaceRoadRepairs(project).reason);
});

test('坂の道をつなぐときは小さな出っ張りだけをならしてレースを再開できる',()=>{
 const project=fresh3D('car');
 const point=x=>({x,y:2+x/20,z:0});
 const road=(id,a,b)=>({id,width:8,closed:false,points:[point(a),point(b)]});
 project.roads=[road('start-side',-35,-8),road('finish-side',8,35)];
 project.terrain={'-1,0':1.5,'0,0':2.5,'1,0':2.5,'2,0':3};
 project.objects=[['start',-30],['finish',30]].map(([gateRole,x],i)=>
  fitRaceGate({...part('raceGate'),gateRole},[project.roads[i]],point(x)));
 const ends=roadRepairEnds(project.roads),plan=roadRepairPlan(project,ends[1],ends[2],'repair');
 const fitted=fitRoadRepairTerrain(project,plan);
 assert.ok(fitted);
 assert.ok(fitted.terrain['0,0']<2.5);
 assert.equal(fitted.terrain['2,0'],3);
 assert.equal(project.terrain['0,0'],2.5);
 const batch=planRaceRoadRepairs(project);
 assert.equal(batch.count,1);
 assert.deepEqual(batch.terrain,fitted.terrain);
 assert.ok(create3D(validate3D(JSON.parse(JSON.stringify({...project,...batch})))).race);
 assert.equal(fitRoadRepairTerrain({...project,terrain:{...project.terrain,'0,0':5}},plan),null);
});

test('切れた周回コースは元の道路IDと区間設定を保ってつなぎ直せる',()=>{
 const project=fresh3D('car'),road={...turn(),closed:true,points:[{x:-20,z:20},{x:-20,z:-20},{x:20,z:-20},{x:20,z:20}],
  segmentStyles:{2:{width:12,sidewalk:'left'}}};
 project.roads=splitRoadSection(road,0);
 const ends=roadRepairEnds(project.roads),plan=roadRepairPlan(project,ends[0],ends[1],'repair');
 assert.equal(plan.road.id,road.id);
 assert.equal(plan.road.closed,true);
 assert.deepEqual(plan.road.segmentStyles[1],project.roads[0].segmentStyles[1]);
 assert.ok(validRoads(plan.roads,project));
 assert.ok(createRoadNetwork(plan.roads).circuit({x:0,z:-20},road.id,-Math.PI/2).path);
});

test('高さの離れた道路を急すぎる坂でつながない',()=>{
 const project=fresh3D('car'),a=turn(),b={...turn(),id:'upper',points:[{x:0,y:32,z:-24},{x:0,y:32,z:-44}]};
 project.roads=[a,b];
 const ends=roadRepairEnds(project.roads);
 assert.match(roadRepairPlan(project,ends[1],ends[2],'repair').reason,/高さ/);
});

test('角で少しずれた道路の外側まで車道と歩道がつながる',()=>{
 const a={id:'west',width:8,sidewalk:'both',closed:false,points:[{x:-30,z:0},{x:-1,z:0}]};
 const b={...a,id:'south',points:[{x:0,z:1},{x:0,z:28}]};
 const scene=new Scene(),view=createRoadView(scene);
 view.sync([a,b],120);
 scene.updateMatrixWorld(true);
 const ray=(x,z)=>new Raycaster(new Vector3(x,2,z),new Vector3(0,-1,0)).intersectObjects(scene.children);
 assert.ok(ray(3,-3).some(hit=>hit.object.userData.roadSurface));
 assert.ok(ray(5,-5).some(hit=>hit.point.y>.14));
 assert.ok(createRoadFootprintQuery([a,b],120)(3,-3).length);
 assert.deepEqual(a.points.at(-1),{x:-1,z:0});
 const raised={...b,points:b.points.map(point=>({...point,y:5}))};
 assert.equal(createRoadFootprintQuery([a,raised],120)(3,-3).length,0);
});

test('丁字路の左右で道の幅や中心が少し違っても車道の縁がそろう',()=>{
 const a={id:'west',width:12,sidewalk:'both',closed:false,points:[{x:-30,z:0},{x:0,z:0}]};
 const b={...a,id:'east',width:8,points:[{x:0,z:2},{x:30,z:2}]};
 const branch={...b,id:'north',points:[{x:0,z:0},{x:0,z:-30}]};
 const sections=createRoadSectionQuery([a,b,branch]);
 for(const side of [-1,1]){
  const edge=(road,point)=>roadVertex(point,side*roadHalfWidth(road,point),120);
  assert.deepEqual(edge(a,sections(a).at(-1)),edge(b,sections(b)[0]));
  const outer=(road,point)=>roadVertex(point,side*(roadHalfWidth(road,point)+roadSidewalkWidth(point,'left')),120);
  assert.deepEqual(outer(a,sections(a).at(-1)),outer(b,sections(b)[0]));
 }
 assert.equal(sections(a)[0].z,0);
 assert.equal(sections(b).at(-1).z,2);
});

test('直角の手前に短い直線があっても路面の内側が折り返さない',()=>{
 const points=[[-30,0],[-2,0],[0,0],[0,30]].map(([x,z])=>({x,z,corner:'straight'}));
 const road={id:'bend',width:8,sidewalk:'both',closed:false,points};
 const path=createRoadSectionQuery([road])(road);
 assert.deepEqual(path.map(({x,z})=>[x,z]),[[-30,0],[0,0],[0,30]]);
 assert.equal(road.points.length,4);
 const painted=replaceRoadSegmentStyle(road,1,{width:8,sidewalk:'both',barrier:'guardrail'});
 assert.ok(createRoadSectionQuery([painted])(painted).some(point=>point.x===-2));
});

test('さくつきの道にかえても、まちの車の出入り口は通れる',()=>{
 const road={id:'street',width:8,sidewalk:'both',closed:false,points:[{x:-40,z:0},{x:40,z:0}]};
 const project=fresh3D('car'),scene=new Scene(),view=createRoadView(scene);
 for(const [i,kind] of ['parking','house','shop','school','garage','busStop'].entries()){
  const side=i%2===0?1:-1;
  const original=fitTownPart(configureTownPart(part('town'),kind),[road],{x:0,y:0,z:side*4});
  for(const barrier of Object.keys(ROAD_BARRIERS)){
   project.roads=[replaceRoadSegmentStyle(road,0,{width:12,markings:'street',barrier})];
   project.objects=refitTownParts([original],project.roads,project);
   const [lot]=project.objects,door=townLocal(lot,townDrivewayProfile(lot).x,-lot.d/2);
   const {roadBarrierContact:contact}=create3D(validate3D(project));
   const at=(z,x=door.x)=>({x,y:0,z:z*side});
   assert.equal(contact(at(2),at(8),0),null,kind+' '+barrier);
   assert.equal(contact(at(8),at(2),0),null,kind+' '+barrier);
   assert.ok(contact(at(2,door.x+12),at(8,door.x+12),0));
   assert.ok(contact(at(-2),at(-8),0));
   view.sync(project.roads,120,townRoadEntrances(project.objects,project.roads));
   const mesh=scene.children[0].children[0].children.find(piece=>piece.userData.roadBarrier);
   const vertices=mesh.geometry.getAttribute('position');
   assert.ok(Array.from({length:vertices.count/3},(_,i)=>i*3).every(i=>{
    if(vertices.getZ(i)*side<0)return true;
    const xs=[i,i+1,i+2].map(j=>vertices.getX(j));
    return Math.max(...xs)<door.x||Math.min(...xs)>door.x;
   }));
  }
 }
});

test('道のはしに接続した分かれ道も、同じ高さならさくを通れる',()=>{
 const main={id:'main',width:8,closed:false,barrier:'highway',points:[{x:-30,z:0},{x:30,z:0}]};
 const project=fresh3D('car'),scene=new Scene(),view=createRoadView(scene);
 for(const y of [0,4]){
  const branch={id:'branch',width:4,closed:false,points:[{x:0,y,z:4},{x:0,y,z:24}]};
  project.roads=[main,branch];
  const {roadBarrierContact:contact}=create3D(project),at=(z,x=0)=>({x,y:0,z});
  assert.equal(!!contact(at(2),at(7),0),y>0);
  assert.ok(contact(at(2,8),at(7,8),0));
  assert.ok(contact(at(-2),at(-7),0));
  view.sync(project.roads,120);
  const mesh=scene.children[0].children[0].children.find(piece=>piece.userData.roadBarrier);
  const vertices=mesh.geometry.getAttribute('position');
  const cuts=Array.from({length:vertices.count},(_,i)=>i)
   .filter(i=>vertices.getZ(i)>0&&Math.abs(vertices.getX(i))<3);
  assert.equal(cuts.length>0,y===0);
 }
});

test('見本で区間だけを塗り替え、つながり・さく・建物を置く面・ゲートの幅に反映する',()=>{
 const road={id:'main',width:4,markings:'street',closed:false,points:[-30,-10,10,30].map(x=>({x,z:0,corner:'straight'})),segmentBarriers:{1:'guardrail'}};
 const style={width:12,sidewalk:'left',markings:'street',barrier:'mini'};
 const painted=replaceRoadSegmentStyle(road,1,style);
 assert.equal(painted.id,road.id);assert.equal(painted.points,road.points);assert.equal(painted.segmentBarriers[1],undefined);
 assert.equal(replaceRoadSegmentStyle(painted,1,style),painted);
 assert.equal(nearestRoad([painted],{x:-20,z:0}).width,4);
 assert.equal(nearestRoad([painted],{x:0,z:0}).width,12);
 assert.equal(nearestRoad([painted],{x:0,z:0}).sidewalk,'left');
 const footprint=createRoadFootprintQuery([painted],120);
 assert.ok(footprint(0,-7).length);assert.equal(footprint(-20,-7).length,0);assert.equal(footprint(0,7).length,0);
 const fence=createRoadBarrierQuery([painted],240);
 assert.ok(fence({x:0,y:0,z:4},{x:0,y:0,z:9},0));
 assert.equal(fence({x:-20,y:0,z:4},{x:-20,y:0,z:9},0),null);
 const gate=fitRaceGate(part('raceGate'),[road],{x:0,y:0,z:0});
 assert.equal(updateRoadGateWidths([gate],[road],[painted])[0].gateWidth,12);
 assert.equal(roadSegmentStyle(reverseOpenRoad(painted),1).sidewalk,'right');
 assert.equal(roadSegmentStyle(removeRoadPoint(painted,0),0).width,12);
 const p=fresh3D('car');p.roads=[painted];
 assert.deepEqual(validate3D(JSON.parse(JSON.stringify(p))).roads,p.roads);
});

test('歩道つき道路と細い斜めの道路は同じ断面でつながり、手前で幅と歩道を絞る',()=>{
 const wide={id:'wide',width:8,closed:false,sidewalk:'both',points:[{x:-24,y:4,z:0},{x:0,y:4,z:0}]};
 const narrow={id:'narrow',width:4,closed:false,points:[{x:0,y:4,z:0},{x:12,y:4,z:12}]};
 const sections=createRoadSectionQuery([wide,narrow]),wideEnd=sections(wide).at(-1),narrowStart=sections(narrow)[0];
 assert.equal(sections(wide).length,3);
 assert.equal(sections(wide)[0].widthScale,1);
 assert.equal(wideEnd.widthScale,.5);
 assert.equal(wideEnd.leftWalk,0);
 assert.equal(wideEnd.rightWalk,0);
 for(const sign of [-1,1])assert.deepEqual(roadVertex(wideEnd,sign*4,120),roadVertex(narrowStart,sign*2,120));
 const ground=createRoadSurfaceQuery([wide,narrow],240);
 assert.ok(ground(0,0).some(surface=>surface.y===4));
 assert.equal(ground(-1,3.95).length,0);
});

test('16本を超える道路も保存して再読込できる',()=>{
 const project=fresh3D('car');
 project.roads=Array.from({length:MAX_ROADS},(_,i)=>({
  id:'road-'+i,width:4,closed:false,points:[{x:-5,z:i-32},{x:5,z:i-32}]
 }));
 assert.equal(validate3D(JSON.parse(JSON.stringify(project))).roads.length,64);
 assert.equal(validRoads([...project.roads,{...project.roads[0],id:'too-many'}],project),false);
});

test('区間のガードレールは保存され、その区間だけ表示と衝突に使われる',()=>{
 const project=fresh3D('car');
 const base={id:'street',width:8,closed:false,points:[{x:-30,z:0},{x:-10,z:0},{x:10,z:0},{x:30,z:0}]};
 project.roads=[toggleRoadGuardrail(base,1)];
 const loaded=validate3D(JSON.parse(JSON.stringify(project)));
 const collide=createRoadBarrierQuery(loaded.roads,loaded);
 const cross=(x)=>collide({x,y:0,z:0},{x,y:0,z:8},0);
 assert.ok(cross(0));assert.equal(cross(-20),null);assert.equal(cross(20),null);
 const scene=new Scene(),view=createRoadView(scene);
 view.sync(loaded.roads,60);
 const rail=scene.children[0].children[0].children.find(mesh=>mesh.userData.roadBarrier);
 rail.geometry.computeBoundingBox();
 assert.equal(rail.geometry.boundingBox.min.x,-10);assert.equal(rail.geometry.boundingBox.max.x,10);
 assert.deepEqual(toggleRoadGuardrail(loaded.roads[0],1).segmentBarriers,{});
 assert.deepEqual(toggleRoadGuardrail({...base,barrier:'guardrail'},1).segmentBarriers,{1:'none'});
});

test('道路を分割してもガードレールは残った区間についていく',()=>{
 const road={id:'street',width:8,closed:false,points:[{x:-30,z:0},{x:-10,z:0},{x:10,z:0},{x:30,z:0}],
  segmentBarriers:{0:'guardrail',2:'guardrail'}};
 const pieces=splitRoadAt(road,{x:0,z:0});
 assert.deepEqual(pieces.map(piece=>piece.segmentBarriers),[{0:'guardrail'},{0:'guardrail'}]);
 assert.deepEqual(removeRoadPoint(road,0).segmentBarriers,{1:'guardrail'});
 const loop={...road,closed:true,points:[{x:-10,z:-10},{x:-10,z:10},{x:10,z:10},{x:10,z:-10}]};
 const [opened]=splitRoadAt(loop,{x:-10,z:0});
 assert.deepEqual(opened.segmentBarriers,{1:'guardrail'});
 assert.equal(validRoads(pieces,240),true);
 assert.equal(validRoads([opened],240),true);
});

test('なぞった道路は小さなぶれを省き、曲がり角と終点をグリッドにそろえる',()=>{
 const road={id:'trace',width:8,closed:false,points:[]};
 const straight=Array.from({length:41},(_,i)=>({x:-20+i,z:i%2?.7:0}));
 assert.deepEqual(traceRoadPoints(road,straight,60),[{x:-20,z:0},{x:20,z:0}]);
 const curve=[...straight.slice(0,21),...Array.from({length:15},(_,i)=>({x:0,z:i+1}))];
 const points=traceRoadPoints(road,curve,60);
 assert.deepEqual(points,[{x:-20,z:0},{x:0,z:0},{x:0,z:16}]);
 assert.equal(validRoads([{...road,points}],60),true);
 assert.deepEqual(road.points,[]);
});

test('なぞって道路をのばすと、元の点と高さを保って上限内で終点まで届く',()=>{
 const points=Array.from({length:MAX_ROAD_POINTS-1},(_,i)=>({x:-100+i*2,y:6,z:0}));
 const road={id:'raised',width:8,closed:false,points};
 const next=traceRoadPoints(road,[points.at(-1),{x:28,z:8},{x:50,z:2}],240);
 assert.equal(next.length,MAX_ROAD_POINTS);
 assert.deepEqual(next.slice(0,-1),points);
 assert.deepEqual(next.at(-1),{x:50,y:6,z:2});
 assert.equal(validRoads([{...road,points:next}],240),true);
 assert.equal(traceRoadPoints(road,[points.at(-1)],240),points);
});

test('曲がり角は滑らかにつながり、一周の道路は最初につながる',()=>{
 const road=turn(),path=sampleRoad(road);
 assert.deepEqual(path[0],road.points[0]);assert.deepEqual(path.at(-1),road.points.at(-1));
 assert.ok(path.some(point=>point.x<0&&point.z<0));
 assert.ok(path.every(point=>point.x>=-20&&point.x<=0&&point.z>=-20&&point.z<=0));
 const loop=sampleRoad({...road,closed:true});assert.deepEqual(loop[0],loop.at(-1));
});

test('直線をつないだ少ない点の周回コースを開けて、最初の直線から試走できる',()=>{
 const project=fresh3D('car');
 project.roads=[{id:'loop',width:8,closed:true,points:[[-20,-12],[20,-12],[20,12],[-20,12]]
  .map(([x,z])=>({x,z,corner:'straight'}))}];
 project.raceLaps=1;
 project.rivals=[{speed:.9,corner:1}];
 const saved=validate3D(JSON.parse(JSON.stringify(project)));
 const start={x:-20,y:0,z:-12,heading:-Math.PI/2};
 assert.deepEqual(courseStart(saved),start);
 const game=create3D(saved);
 assert.ok(Math.hypot(game.player.x-start.x,game.player.z-start.z)<2);
 assert.ok(Math.hypot(game.player.x-game.town.rivals[0].x,game.player.z-game.town.rivals[0].z)>1.8);
 assert.equal(game.race.startedAt,null);
 assert.ok(Math.abs(game.car.heading-start.heading)<.02);
 assert.ok(game.car.laps);assert.equal(game.town.rivals.length,1);
});

test('急カーブの車道の面積を保ち、同じ道路の歩道を舗装に重ねない',()=>{
 const points=[[-30,-16],[-24,-16],[24,-16],[30,-16],[30,-10],[30,10],[30,16],[24,16],[-24,16],[-30,16],[-30,10],[-30,-10]]
  .map(([x,z])=>({x,z}));
 const scene=new Scene(),view=createRoadView(scene);
 for(const width of [4,8,12,16]){
  const road={id:'loop',width,sidewalk:'both',closed:true,points};
  view.sync([road],120);
  const model=scene.children[0].children[0],surface=model.children.find(mesh=>mesh.userData.roadSurface);
  const sections=roadSections(sampleRoad(road),true);
  const expected=[];
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],half=width/2;
   for(const [section,offset] of [[a,-half],[a,half],[b,half],[a,-half],[b,half],[b,-half]]){
    const {x,y,z}=roadVertex(section,offset,120);expected.push(x,y+.025,z);
   }
  }
  assert.deepEqual(surface.geometry.attributes.position.array,new Float32Array(expected));
  if(width!==8)continue;
  const covers=(mesh,x,z)=>{
   const p=mesh.geometry.attributes.position.array;
   for(let i=0;i<p.length;i+=9){
    const cross=(a,b)=>(p[b]-p[a])*(z-p[a+2])-(p[b+2]-p[a+2])*(x-p[a]);
    const signs=[cross(i,i+3),cross(i+3,i+6),cross(i+6,i)];
    if(Math.abs(signs.reduce((sum,v)=>sum+v,0))>1e-6&&(signs.every(v=>v>=-1e-6)||signs.every(v=>v<=1e-6)))return true;
   }
   return false;
  };
  for(const [x,z] of [[-25,-13.5],[-27,-11],[-26.5,-13.3]]){
   assert.ok(covers(surface,x,z));
   assert.equal(covers(model.children.at(-1),x,z),false);
  }
  assert.ok(covers(model.children.at(-1),-25,-11));
 }
});

test('車の作品は道路を保存でき、道幅・近すぎる点・マップ外の点を検証する',()=>{
 const project=fresh3D('car');project.roads=[turn()];
 assert.deepEqual(validate3D(JSON.parse(JSON.stringify(project))).roads,project.roads);
 const invalid=structuredClone(project);invalid.roads[0].points[2]={x:0,z:-.5};
 assert.equal(validRoads(invalid.roads,invalid),false);assert.throws(()=>validate3D(invalid));
 invalid.roads[0].width=5;assert.throws(()=>validate3D(invalid));
 assert.deepEqual(roadPoint({x:30,z:-29.6},60),{x:28,z:-28});
 assert.equal(roadPoint({x:31,z:0},60),null);
 project.worldSize=240;project.roads[0].points[0].x=-110;assert.match(resizeReason(project,60),/どうろ/);
});

test('道幅がマップ端に達しても舗装が外へ出ず、編集中だけ元の道路を隠す',()=>{
 const scene=new Scene(),view=createRoadView(scene);
 const road={id:'edge',width:12,closed:false,points:[{x:28,z:24},{x:28,z:-24}]};
 view.sync([road],30);
 const [saved,draft]=scene.children,model=saved.children[0];
 assert.equal(model.children.length,3);
 for(const mesh of model.children){
  const vertices=mesh.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++){assert.ok(Math.abs(vertices.getX(i))<=30);assert.ok(Math.abs(vertices.getZ(i))<=30);}
 }
 view.showDraft(road,1);assert.equal(saved.children[0].visible,false);assert.equal(draft.children.length,3);
 view.showDraft(null);assert.equal(saved.children[0].visible,true);assert.equal(draft.children.length,0);
});


test('１マスの四隅・辺のまんなか・中心の９点に道路が吸い付く',()=>{
 const sites=roadGridSites({x:0,z:0},60);
 assert.deepEqual(sites,[-2,0,2].flatMap(z=>[-2,0,2].map(x=>({x,z}))));
 for(const site of sites)assert.deepEqual(roadPoint({x:site.x+.3,z:site.z-.2},60),site);
 assert.deepEqual(roadPoint({x:5.9,z:1.2},60),{x:6,z:2});
 const next=roadGridSites({x:3.5,z:0},60);
 assert.deepEqual(next.filter(site=>site.x===2),sites.filter(site=>site.x===2));
 assert.equal(roadGridSites({x:120,z:0},240).length,9);
 assert.ok(roadGridSites({x:120,z:0},240).every(site=>site.x<=118));
});

test('以前に保存した道路のグリッドに合わない点は読み込み時に動かない',()=>{
 const p=fresh3D('car');p.roads=[{id:'legacy',width:8,closed:false,points:[{x:3,z:7},{x:19,z:11}]}];
 assert.deepEqual(validate3D(p).roads,p.roads);
});

const bridge=()=>({id:'upper',width:8,closed:false,points:[
 {x:0,y:0,z:36},{x:0,y:6,z:16},{x:0,y:6,z:-16},{x:0,y:0,z:-36}
]});
const underpass=()=>({id:'lower',width:8,closed:false,points:[{x:-36,z:0},{x:36,z:0}]});

test('立体交差の道路は高さを保存し、通る道に合わせて坂を上り下りできる',()=>{
 const p=fresh3D('car');p.roads=[bridge(),underpass()];
 assert.deepEqual(validate3D(JSON.parse(JSON.stringify(p))).roads,p.roads);
 const invalid={...bridge(),points:[{x:0,z:0,y:0},{x:0,z:2,y:6}]};
 assert.equal(validRoads([invalid],p),false);
 const query=createRoadSurfaceQuery(p.roads,p);
 assert.ok(query(0,0).some(point=>Math.abs(point.y-6)<1e-8));
 assert.ok(query(0,28).some(point=>point.y>0&&point.y<6));
 assert.equal(query(9,0).length,0);
 const upper=create3D(p),lower=create3D(p,{testSpawn:{x:-14,y:0,z:0,heading:-Math.PI/2}});
 let crossedAbove=false,crossedBelow=false;
 for(let i=0;i<400;i++){
  step3D(upper,p,{z:-1},.02);step3D(lower,p,{z:-1},.02);
  if(Math.abs(upper.player.z)<1){
   assert.ok(Math.abs(upper.player.y-6)<.01);crossedAbove=true;
  }
  if(Math.abs(lower.player.x)<1){
   assert.equal(lower.player.y,0);crossedBelow=true;
  }
 }
 assert.ok(crossedAbove&&crossedBelow);
 assert.equal(upper.player.y,0);
 assert.ok(upper.player.z<-36&&lower.player.x>6);
});

test('立体交差のゲートは選んだ道の高さに合い、下から通っても上のゲートは反応しない',()=>{
 const p=fresh3D('car');p.roads=[bridge(),underpass()];
 const high=fitRaceGate(part('raceGate'),p.roads,{x:0,y:6.025,z:0});
 const low=fitRaceGate(part('raceGate'),p.roads,{x:0,y:.025,z:0});
 assert.deepEqual([high.gateRoadId,high.y,low.gateRoadId,low.y],['upper',6,'lower',0]);
 p.objects=[high];
 const g=create3D(validate3D(p));
 Object.assign(g.player,{x:0,y:0,z:0});
 updateRaceGates(g,{x:0,y:0,z:1},()=>{});
 assert.equal(g.state,'playing');
 Object.assign(g.player,{x:0,y:6,z:0});
 updateRaceGates(g,{x:0,y:6,z:1},()=>{});
 assert.equal(g.state,'won');
 const raised=p.roads.map(road=>road.id==='upper'?{...road,width:16,points:road.points.map(point=>({...point,y:point.y+1.5}))}:road);
 const [changed]=updateRoadGateWidths(p.objects,p.roads,raised);
 assert.equal(changed.y,7.5);
 assert.equal(changed.gateWidth,16);
});

test('保存した立体道路の見た目と編集ハンドルも道路の高さを使う',()=>{
 const scene=new Scene(),view=createRoadView(scene),road=bridge();
 view.sync([road],120);
 const [mesh]=view.surfaces();
 mesh.geometry.computeBoundingBox();
 assert.ok(mesh.geometry.boundingBox.max.y>6);
 view.showDraft(road,1);
 assert.equal(view.handles()[1].position.y,6.34);
});

test('道路ごとの柵と白い中央線を保存し、坂に沿って描く',()=>{
 const p=fresh3D('car'),scene=new Scene(),view=createRoadView(scene);
 for(const [barrier,profile] of Object.entries(ROAD_BARRIERS)){
  const road={...bridge(),barrier,markings:'street'};
  p.roads=[road,underpass()];
  assert.deepEqual(validate3D(JSON.parse(JSON.stringify(p))).roads,p.roads);
  view.sync(p.roads,120);
  const [upper,lower]=scene.children[0].children;
  const fence=upper.children.find(mesh=>mesh.userData.roadBarrier);
  fence.geometry.computeBoundingBox();
  const {min,max}=fence.geometry.boundingBox;
  assert.ok(Math.abs(max.y-6-.025-profile.height)<.001);
  assert.ok(min.y<.03&&min.x<-3.8&&max.x>3.8);
  assert.equal(upper.children[2].material.color.getHex(),0xe2e6ef);
  assert.equal(lower.children[2].material.color.getHex(),0xf3d88b);
  assert.ok(!lower.children.some(mesh=>mesh.userData.roadBarrier));
 }
 assert.equal(validRoads([{...bridge(),barrier:'unknown'}],p),false);
 assert.equal(validRoads([{...bridge(),markings:'unknown'}],p),false);
});

test('修復した区間の両端で、白い破線の長さと間隔がそろう',()=>{
 const project=fresh3D('car'),road=(id,from,to)=>({id,width:8,markings:'street',closed:false,
  points:[{x:from,z:0},{x:to,z:0}]});
 const left=road('left',-20,-4),right=road('right',10.5,20);
 project.roads=[left,right];
 const ends=roadRepairEnds(project.roads);
 const repair=roadRepairPlan(project,ends[2],ends[1],'repair');
 const scene=new Scene(),view=createRoadView(scene);
 view.sync(repair.roads,120);
 const intervals=[];
 for(const model of scene.children[0].children){
  const positions=model.children.find(mesh=>mesh.userData.roadCenterLine).geometry.getAttribute('position');
  for(let i=0;i<positions.count;i+=6){
   const xs=Array.from({length:6},(_,j)=>positions.getX(i+j));
   intervals.push([Math.min(...xs),Math.max(...xs)]);
  }
 }
 const painted=[];
 for(const [start,end] of intervals.sort((a,b)=>a[0]-b[0])){
  const previous=painted.at(-1);
  if(previous&&start<=previous[1]+.0001)previous[1]=Math.max(previous[1],end);
  else painted.push([start,end]);
 }
 assert.deepEqual(painted.map(([start,end])=>[Math.round(start*1000),Math.round(end*1000)]),
  Array.from({length:8},(_,i)=>[-20000+i*5000,-17600+i*5000]));
});

test('走っている車は柵を通り抜けず、立体交差の下の道は走れる',()=>{
 const p=fresh3D('car'),road={id:'flat',width:8,closed:false,points:[{x:0,z:-36},{x:0,z:36}]};
 const start={x:0,y:0,z:0,heading:-Math.PI/2};
 for(const barrier of [...Object.keys(ROAD_BARRIERS),undefined]){
  p.roads=[{...road,barrier}];
  const g=create3D(p,{testSpawn:start});
  for(let i=0;i<100;i++)step3D(g,p,{z:-1},.02);
  assert.ok(barrier?g.player.x>2&&g.player.x<3.1:g.player.x>8);
 }
 p.roads=[{...bridge(),barrier:'guardrail'},underpass()];
 const query=createRoadBarrierQuery(p.roads,p);
 assert.ok(query({x:2.3,y:6,z:0},{x:3.2,y:6,z:0},-Math.PI/2));
 assert.ok(!query({x:2.3,y:0,z:0},{x:3.2,y:0,z:0},-Math.PI/2));
 const lower=create3D(p,{testSpawn:{...start,x:-14}});
 for(let i=0;i<200;i++)step3D(lower,p,{z:-1},.02);
 assert.ok(lower.player.x>8&&lower.player.y===0);
});

test('車の先端と後ろが接触し、一度の移動で柵の向こうに飛び越せない',()=>{
 const p=fresh3D('car'),road={id:'straight',width:8,closed:false,points:[{x:0,z:-36},{x:0,z:36}]};
 for(const barrier of Object.keys(ROAD_BARRIERS)){
  p.roads=[{...road,barrier}];
  const query=createRoadBarrierQuery(p.roads,p),at=x=>({x,y:0,z:0});
  assert.ok(query(at(2.1),at(2.61),Math.PI/2));
  assert.ok(query(at(2.1),at(2.61),-Math.PI/2));
  assert.ok(query(at(0),at(8),-Math.PI/2));
  assert.ok(query(at(2.7),at(2.7),Math.PI/2));
  assert.ok(!query(at(2.7),at(2.7),0));
  assert.ok(!query(at(2.7),at(2.3),-Math.PI/2));
  const car=create3D(p,{testSpawn:{...at(0),heading:-Math.PI/2}});
  car.car.speed=100;
  step3D(car,p,{z:-1},.033);
  assert.ok(car.player.x>1.5&&car.player.x+1.27<=3.88-ROAD_BARRIERS[barrier].thickness/2);
 }
});

test('坂のあるカーブの途中でも柵に当たる',()=>{
 const p=fresh3D('car'),road={...turn(),barrier:'mini',points:[{x:-20,y:0,z:0},{x:0,y:4,z:0},{x:0,y:6,z:-20}]};
 p.roads=[road];
 const query=createRoadBarrierQuery(p.roads,p),sections=roadSections(sampleRoad(road),false);
 const offset=roadBarrierOffset(road,1),a=roadVertex(sections[6],offset,120),b=roadVertex(sections[7],offset,120);
 const length=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/length,nz=(a.x-b.x)/length;
 const middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2};
 const side=(distance,y=middle.y)=>({x:middle.x+distance*nx,y,z:middle.z+distance*nz});
 assert.ok(query(side(2),side(-2),Math.atan2(nx,nz)));
 assert.ok(!query(side(2,0),side(-2,0),Math.atan2(nx,nz)));
});

test('十字路と丁字路では白線と柵が切れ、分かれ道に入れる',()=>{
 const p=fresh3D('car'),main={...underpass(),barrier:'highway',markings:'street'};
 const branch={id:'branch',width:8,closed:false,barrier:'guardrail',markings:'street',points:[{x:0,z:0},{x:0,z:36}]};
 const scene=new Scene(),view=createRoadView(scene);
 for(const crossing of [branch,{...branch,points:[{x:0,z:-36},branch.points[1]]}]){
  p.roads=[main,crossing];
  const runs=createRoadOpenings(p.roads,120)(main.id,{x:-36,y:0,z:3.88},{x:36,y:0,z:3.88});
  assert.equal(runs.length,2);
  assert.ok(Math.abs(runs[0][1]-32/72)<1e-6&&Math.abs(runs[1][0]-40/72)<1e-6);
  const query=createRoadBarrierQuery(p.roads,p);
  const blocked=(x,z)=>!!query({x,y:0,z:z*2.3},{x,y:0,z:z*3.2},0);
  assert.equal(blocked(0,1),false);
  assert.equal(blocked(0,-1),crossing===branch);
  assert.equal(blocked(10,1),true);
  const g=create3D(p,{testSpawn:{x:0,y:0,z:0,heading:Math.PI}});
  for(let i=0;i<120;i++)step3D(g,p,{z:-1},.02);
  assert.ok(g.player.z>8);
  view.sync(p.roads,120);
  for(const mesh of scene.children[0].children[0].children.slice(1)){
   const vertices=mesh.geometry.getAttribute('position');
   for(let i=0;i<vertices.count;i++)if(crossing!==branch||vertices.getZ(i)>0)assert.ok(Math.abs(vertices.getX(i))>3.999);
  }
 }
 view.sync([main],120);view.showDraft(branch);
 const draftOpening=scene.children[0].children[0].children.find(mesh=>mesh.userData.roadBarrier);
 const vertices=draftOpening.geometry.getAttribute('position');
 for(let i=0;i<vertices.count;i++)if(vertices.getZ(i)>0)assert.ok(Math.abs(vertices.getX(i))>3.999);
 view.sync([main],120);view.showDraft(null);
 const savedModel=scene.children[0].children[0];
 view.showDraft(branch,-1,true);
 assert.equal(scene.children[0].children[0],savedModel);
 view.showDraft({...branch,points:[branch.points[0],{x:0,z:26}]},-1,true);
 assert.equal(scene.children[0].children[0],savedModel);
});

test('旧作品の手置き信号を取り除き、信号は交互に青になる',()=>{
 const p=fresh3D('car'),signal=part('trafficSignal'),side={...part('trafficSignal'),rotation:90};
 p.objects=[signal,side];
 assert.deepEqual(validate3D(p).objects,[]);
 const front=makeTrafficSignal(signal),cross=makeTrafficSignal(side);
 assert.equal(cross.rotation.y,Math.PI/2);
 for(const [second,expected] of [[0,[2,0]],[8,[1,0]],[10,[0,0]],[11,[0,2]],[19,[0,1]],[21,[0,0]],[22,[2,0]]]){
  updateTrafficSignal(front,signal.rotation,second);updateTrafficSignal(cross,side.rotation,second);
  assert.deepEqual([front.userData.activeLamp,cross.userData.activeLamp],expected);
 }
});
