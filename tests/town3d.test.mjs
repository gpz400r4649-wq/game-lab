import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from '../vendor/three.module.min.js';
import {create3D,fresh3D,part,step3D,validate3D} from '../engine3d.js';
import {createRoadNetwork} from '../road-network3d.js';
import {createRoadView} from '../road-model3d.js';
import {makeTownModel} from '../town-model3d.js';
import {alignRoadEndpoints,createRoadFootprintQuery,reverseOpenRoad,roadArcPlacement,roadConnection,roadStartConnection,roadDemolitionSection,roadPiecePlacement,roadRepairPlan,roadStrokeAim,roadStrokePlacement,sampleRoad,roadSections,roadVertex,splitRoadAt,splitRoadSection,traceRoadPoints,validRoads} from '../road3d.js';
import {fitRaceGate,SIGNAL_GREEN_TIMES,trafficSignalPhase} from '../race3d.js';
import {DEFAULT_FLEET,configureTownPart,fitTownPart,houseGarage,refitTownParts,townLocal,townPlacementReason,townSolids,visitorParking} from '../town3d.js';
import {advanceTownPreview,createTownTraffic,raceStandings,reachableTownDestinations,refreshTownPreview,resolveTownTrip,stepRaceRivals,stepTownTraffic,townConnectionPreview,townRaceRank,townRoadBreak,townRoute} from '../town-traffic3d.js';
import {createCarTemplate} from '../car-templates3d.js';
import {createTownTrafficMap} from '../town-traffic-map3d.js';
import {addTownStroke,townLots} from '../town-lots3d.js';

const road=(id,x,z,a,b,y=0)=>({id,width:8,closed:false,points:[{x,z,y},{x:a,z:b,y}]});
const main=road('east',-40,0,40,0),branch=road('south',0,0,0,40);
const advance=(g,p,seconds,input={coast:true})=>{
 for(let i=0;i<Math.round(seconds/.025);i++)step3D(g,p,input,.025);
};
const places=(roads,kind,x,z,roadId)=>fitTownPart(configureTownPart(part('town'),kind),roads.filter(r=>r.id===roadId),{x,y:0,z});

test('レースがなくても家と行き先の間の切れ目を案内し、橋をつなぐと車で行ける',()=>{
 const project=createCarTemplate('river-town');
 const house=project.objects[0],school=project.objects.find(place=>place.id===house.townFleet.targetId);
 const missing=townRoadBreak(project,house,school);
 assert.equal(missing.kind,'break');
 assert.deepEqual(missing.ends.map(end=>[end.id,end.point.x]),[['river-town-west',-8],['river-town-east',48]]);
 const plan=roadRepairPlan(project,...missing.ends,'riverside-bridge');
 assert.equal(plan.reason,undefined);
 assert.ok(townRoute(createRoadNetwork(plan.roads),house,school));
 assert.equal(townRoadBreak({...project,roads:plan.roads},house,school),null);
});

test('建物への道が一方通行で通れない場合は、切れ目を案内しない',()=>{
 const project=fresh3D('car');
 project.roads=[{...main,trafficDirection:'forward'}];
 const house=places(project.roads,'house',20,10,main.id),shop=places(project.roads,'shop',-20,-10,main.id);
 assert.deepEqual(townRoadBreak(project,house,shop),{kind:'direction'});
});

test('こうつう表示は通過を数え、駐車中の車や別の高さの道路を数えない',()=>{
 const lower=road('ground',0,-40,0,40),upper=road('upper',0,-40,0,40,6);
 const map=createTownTrafficMap([lower,upper]);
 const moving={x:1,y:6,z:-6,heading:0,speed:5,phase:'out'};
 const parked={...moving,y:0,phase:'parked'};
 map.sample(0,[moving,parked]);
 map.sample(1,[moving,parked]);
 assert.equal(map.passages.length,0);
 map.sample(2,[moving,{...moving,z:-4},parked]);
 assert.ok(map.passages.length>0);
 assert.ok(map.passages.every(({a,b,count})=>a.y===6&&b.y===6&&count===2));
 map.sample(33,[]);
 assert.equal(map.passages.length,0);
});

test('こうつう表示は同じ方向で待ち続ける車列だけを示し、孤立した建物に印を付ける',()=>{
 const map=createTownTrafficMap([main,{...main,id:'high',points:main.points.map(p=>({...p,y:6}))}]);
 const waiting={x:-13,y:0,z:0,heading:-Math.PI/2,speed:0,phase:'out'};
 const follower={...waiting,x:-19};
 const opposite={...waiting,x:-21,heading:Math.PI/2};
 const elevated={...follower,y:6};
 map.sample(0,[waiting,follower,opposite,elevated]);
 map.sample(1,[waiting,follower,opposite,elevated]);
 assert.equal(map.queues.length,0);
 map.sample(2.1,[waiting,follower,opposite,elevated]);
 assert.ok(map.queues.length>0);
 assert.ok(map.queues.every(({a,b})=>a.y===0&&b.y===0));
 map.sample(2.5,[waiting,opposite,elevated]);
 assert.equal(map.queues.length,0);
 const connected=places([main],'house',-10,6,main.id);
 const unconnected=configureTownPart(part('town'),'shop');
 const invalid={...connected,id:'old',townAnchor:{...connected.townAnchor,y:9}};
 const marking=configureTownPart(part('town'),'crosswalk');
 map.setPlaces([connected,unconnected,invalid,marking]);
 assert.deepEqual(map.marks,[unconnected,invalid]);
});

test('一方通行の同じ道でも逆方向には直行できず、別の道を通って戻る',()=>{
 const oneWay={...main,trafficDirection:'forward'};
 const west={x:-19,y:0,z:0},east={x:19,y:0,z:0},options={fromRoad:main.id,toRoad:main.id};
 const single=createRoadNetwork([oneWay]);
 assert.deepEqual(single.route(west,east,options),[west,east]);
 assert.equal(single.route(east,west,options),null);
 assert.equal(single.connectedFrom(east,{fromRoad:main.id}).canReach(west,main.id),false);
 const loop=[oneWay,road('right',40,0,40,25),road('back',40,25,-40,25),road('left',-40,25,-40,0)];
 const detour=createRoadNetwork(loop);
 assert.ok(detour.route(east,west,options).some(point=>point.z===25));
 assert.equal(detour.connectedFrom(east,{fromRoad:main.id}).canReach(west,main.id),true);
 assert.deepEqual(createRoadNetwork([reverseOpenRoad(oneWay)]).route(west,east,options),[west,east]);
 const project=fresh3D('car');
 assert.equal(validate3D({...project,roads:[oneWay]}).roads[0].trafficDirection,'forward');
 assert.throws(()=>validate3D({...project,roads:[{...main,trafficDirection:'invalid'}]}),/どうろ/);
});

test('優先道路を指定すると同じ高さの交差だけ信号から待ち合わせに変わる',()=>{
 const priority={...main,trafficPriority:true},roads=[priority,branch];
 const network=createRoadNetwork(roads);
 assert.equal(network.signals.length,0);
 assert.equal(network.priorityJunctions.length,1);
 assert.equal(network.priorityJunctions[0].approaches.filter(a=>a.priority).length,2);
 const conflicting=createRoadNetwork([priority,{...branch,trafficPriority:true}]);
 assert.equal(conflicting.signals.length,3);
 assert.equal(conflicting.priorityJunctions.length,0);
 assert.equal(createRoadNetwork([priority,road('over',0,0,0,40,5)]).priorityJunctions.length,0);
 const scene=new Scene(),view=createRoadView(scene);
 view.sync(roads,60);
 assert.ok(scene.getObjectByName('priority-road-yield-lines').visible);
 view.sync([main,branch],60);
 assert.equal(scene.getObjectByName('priority-road-yield-lines').visible,false);
});

test('まちの車は優先道路から車が来る間だけ入口で待ち、通りすぎると進む',()=>{
 const project=fresh3D('car');
 project.roads=[{...main,trafficPriority:true},branch];
 const major=places(project.roads,'house',-25,7,main.id);
 const minor=places(project.roads,'house',-8,20,branch.id);
 const shop=places(project.roads,'shop',22,8,main.id);
 for(const home of [major,minor])home.townFleet={...DEFAULT_FLEET,count:1,targetId:shop.id};
 project.objects=[major,minor,shop];
 const town=createTownTraffic(project),[lead,waiting]=town.cars;
 const majorStop=lead.outStops.find(stop=>stop.priority),minorStop=waiting.outStops.find(stop=>stop.priority===false);
 assert.ok(majorStop&&minorStop);
 Object.assign(lead,{phase:'out',distance:majorStop.at-5,speed:4});
 Object.assign(waiting,{phase:'out',distance:minorStop.at-.02,speed:0});
 const game={town,time:1};
 for(let i=0;i<5;i++)stepTownTraffic(game,.05,{observe:true});
 assert.ok(waiting.distance<=minorStop.at+.00001);
 assert.equal(waiting.speed,0);
 lead.distance=majorStop.at+majorStop.crossing+1;
 stepTownTraffic(game,.1,{observe:true});
 assert.ok(waiting.distance>minorStop.at);
});

test('なぞった側だけに道路向きの家が並び、建物がある区画は次の操作で空きにならない',()=>{
 const p=fresh3D('car');p.roads=[{...main,sidewalk:'both'},branch];
 const lots=townLots(p,'house');
 const row=lots.filter(lot=>lot.townRoadId===main.id&&lot.z<0).sort((a,b)=>a.x-b.x);
 assert.ok(row.length>=5);
 const selected=new Map();addTownStroke(lots,selected,row[0],row.at(-1),p);
 assert.equal(selected.size,row.length);
 for(const lot of selected.values()){
  assert.equal(lot.z,row[0].z);
  assert.ok(Math.abs(townLocal(lot,0,-lot.d/2).z)<Math.abs(lot.z));
  const {id,...fields}=lot;p.objects.push({...part('town'),...fields});
 }
 const remaining=townLots(p,'shop');
 assert.ok(remaining.some(lot=>lot.z>0));
 assert.ok(remaining.every(lot=>!townPlacementReason(lot,p.objects,p)));
 const park=places(p.roads,'park',22,6,main.id);
 assert.equal(validate3D({...p,objects:[...p.objects,park]}).objects.at(-1).townKind,'park');
});

test('家の車は通れる近くのお店へ行き、別の行き先や車なしも選べる',()=>{
 const distant=road('disconnected',-35,16,-10,16);
 const p=fresh3D('car');p.roads=[main,branch,distant];
 const home=places(p.roads,'house',-22,6,main.id);
 const disconnected=places(p.roads,'shop',-22,22,distant.id);
 const shop=places(p.roads,'shop',18,7,main.id),far=places(p.roads,'shop',35,7,main.id);
 const school=places(p.roads,'school',8,32,branch.id);
 p.objects=[home,disconnected,far,shop,school];
 const network=createRoadNetwork(p.roads);
 assert.equal(resolveTownTrip(network,home,p.objects)?.target.id,shop.id);
 const [car]=createTownTraffic(p).cars;
 assert.equal(car.sourceId,home.id);assert.equal(car.arrival,'return');assert.ok(car.back.length>0);
 home.townFleet={...DEFAULT_FLEET,count:1,targetId:school.id};
 assert.equal(resolveTownTrip(network,home,p.objects)?.target.id,school.id);
 home.townFleet={...DEFAULT_FLEET,count:0};
 assert.equal(createTownTraffic(p).cars.length,0);
});

test('行き先のしるしは、駐車できて同じ高さの道で到達できる建物に付く',()=>{
 const bridge=road('bridge',-15,-22,-15,22,6),detached=road('detached',-38,24,-24,24);
 const roads=[main,branch,bridge,detached],network=createRoadNetwork(roads);
 const home=places(roads,'house',-22,8,main.id);
 const nearby=places(roads,'shop',14,-8,main.id),school=places(roads,'school',8,33,branch.id);
 const far=places(roads,'shop',-31,29,detached.id),park=places(roads,'park',22,9,main.id);
 const bridgeShop=fitTownPart(configureTownPart(part('town'),'shop'),[bridge],{x:-20,y:6,z:8});
 const sameEntrance={...home,id:'same-entrance'};
 const all=[home,nearby,school,far,park,bridgeShop,sameEntrance];
 assert.deepEqual(reachableTownDestinations(network,home,all),[nearby,school]);
 assert.deepEqual(reachableTownDestinations(network,far,all),[]);
 for(const place of all.filter(part=>part!==park)){
  assert.equal(!!townRoute(network,home,place),[nearby,school].includes(place));
 }
});

test('つながりの表示は立体交差を区別し、車の数と行き先が原因ならそれぞれ知らせる',()=>{
 const bridge=road('bridge',-15,-25,-15,25,6),detached=road('detached',-38,24,-24,24);
 const roads=[main,branch,bridge,detached],network=createRoadNetwork(roads);
 const home=places(roads,'house',-22,8,main.id);
 const shop=places(roads,'shop',14,-8,main.id),far=places(roads,'shop',-31,29,detached.id);
 const all=[home,shop,far];
 const ready=townConnectionPreview(network,home,all);
 assert.deepEqual(ready.issues,[]);assert.equal(ready.trip.target.id,shop.id);
 assert.deepEqual(ready.destinations,[shop]);
 assert.ok(ready.spans.some(({a,b})=>a.x===0&&b.x===0&&Math.max(a.z,b.z)>5));
 assert.ok(ready.spans.every(({a,b})=>a.y===0&&b.y===0));
 const stopped={...home,townFleet:{...DEFAULT_FLEET,count:0,targetId:far.id}};
 const report=townConnectionPreview(network,stopped,all);
 assert.equal(report.trip,null);
 assert.ok(report.issues.some(issue=>issue.includes('0だい')));
 assert.ok(report.issues.some(issue=>issue.includes('つながっていない')));
 assert.equal(townConnectionPreview(createRoadNetwork([]),home,all).spans.length,0);
});

test('青信号の長さを作品に保存しても、交差する信号は同時に青にならない',()=>{
 const project=fresh3D('car');
 for(const green of SIGNAL_GREEN_TIMES){
  const p=validate3D({...project,signalGreen:green});
  assert.equal(create3D(p).signalGreen,green);
  assert.equal(trafficSignalPhase(0,green-.1,0,green),2);
  assert.equal(trafficSignalPhase(0,green,0,green),1);
  assert.equal(trafficSignalPhase(0,green+2,0,green),0);
  assert.equal(trafficSignalPhase(0,green+3,11,green),2);
  for(let t=0;t<=2*(green+3);t+=.25)
   assert.ok(trafficSignalPhase(0,t,0,green)!==2||trafficSignalPhase(0,t,11,green)!==2);
 }
 assert.equal(create3D(project).signalGreen,8);
 assert.throws(()=>validate3D({...project,signalGreen:0}),/青しんごう/);
});

test('まちをみる間も信号で止まり、プレイヤーにじゃまされず店に行って家に戻る',()=>{
 const p=fresh3D('car');p.roads=[main,branch];p.signalGreen=4;
 const home=places(p.roads,'house',-26,7,main.id),shop=places(p.roads,'shop',26,-7,main.id);
 home.townFleet={count:1,targetId:shop.id,interval:4,delay:7,arrival:'return',speed:35};
 p.objects=[home,shop];
 const game=create3D(validate3D(p)),[car]=game.town.cars;
 assert.ok(car.outStops.length>0);
 const point=car.out.points[Math.floor(car.out.points.length/2)];
 Object.assign(game.player,point);
 let stopped=false,visited=false;
 for(let i=0;i<3200;i++){
  game.time+=.025;
  stepTownTraffic(game,.025,{observe:true});
  stopped||=car.phase==='out'&&car.speed<.15&&car.outStops.some(s=>Math.abs(s.at-car.distance)<.28&&trafficSignalPhase(s.rotation,game.time,s.phaseOffset,game.signalGreen)===0);
  visited||=car.phase==='waiting';
  if(visited&&car.phase==='parked')break;
 }
 assert.ok(stopped&&visited);
 assert.equal(car.phase,'parked');assert.equal(car.parkedAtSource,true);
 assert.equal(game.time>7,true);
});

test('街を一時停止・早送りでき、別の道を引いても走行中の車は続きから走る',()=>{
 const p=fresh3D('car');p.roads=[main];
 const home=places(p.roads,'house',-26,7,main.id),shop=places(p.roads,'shop',24,-7,main.id);
 p.objects=[home,shop];
 const preview={time:0};
 refreshTownPreview(preview,p);
 for(let i=0;i<45;i++)advanceTownPreview(preview,.025,3);
 const [car]=preview.town.cars,position=car.distance,time=preview.time;
 assert.ok(Math.abs(time-3.375)<.001);
 assert.ok(position>0&&car.phase==='out');
 for(let i=0;i<25;i++)advanceTownPreview(preview,.025,0);
 assert.equal(preview.time,time);assert.equal(car.distance,position);
 p.roads=[main,road('separate',-40,35,40,35)];
 refreshTownPreview(preview,p);
 assert.equal(preview.town.cars[0],car);
 assert.equal(preview.time,time);assert.equal(car.distance,position);
 const other=places(p.roads,'shop',-2,-7,main.id);p.objects.push(other);
 refreshTownPreview(preview,p);
 assert.equal(preview.town.cars[0].targetId,other.id);
 assert.notEqual(preview.town.cars[0],car);
 assert.ok(preview.town.cars[0].startAt>time);
 assert.equal(preview.time,time);
});

test('家の切妻屋根は壁の上に載り、家の幅と道路沿いの向きに合う',()=>{
 for(const [width,heading] of [[9,0],[6,Math.PI/4]]){
  const house={...configureTownPart(part('town'),'house'),w:width,townHeading:heading};
  const {houseX,houseWidth}=houseGarage(house),model=makeTownModel(house);
  model.updateMatrixWorld(true);
  const roof=model.children.find(mesh=>mesh.geometry.type==='ExtrudeGeometry');
  const vertices=roof.geometry.getAttribute('position'),points=[];
  for(let i=0;i<vertices.count;i++)points.push(model.worldToLocal(roof.localToWorld(new Vector3().fromBufferAttribute(vertices,i))));
  const eaves=points.filter(p=>Math.abs(p.y-(house.h*.72-.02))<.00001),ridge=points.filter(p=>Math.abs(p.y-house.h)<.00001);
  assert.ok(eaves.some(p=>p.x<houseX-houseWidth/2)&&eaves.some(p=>p.x>houseX+houseWidth/2));
  assert.ok(eaves.some(p=>p.z<-house.d/2)&&eaves.some(p=>p.z>house.d/2));
  assert.ok(ridge.length>0&&ridge.every(p=>Math.abs(p.x-houseX)<.00001));
 }
});

test('まちの建物の屋根・壁・舗装の箱は、同じ向きの面が重ならない',()=>{
 const axes=['x','y','z'],epsilon=.000001;
 for(const kind of ['house','garage','shop','school','busStop','parking']){
  const model=makeTownModel(configureTownPart(part('town'),kind));
  const boxes=model.children.filter(mesh=>mesh.geometry.type==='BoxGeometry').map(mesh=>
   axes.map(axis=>[mesh.position[axis]-mesh.scale[axis]/2,mesh.position[axis]+mesh.scale[axis]/2]));
  for(const [i,a] of boxes.entries())for(let j=i+1;j<boxes.length;j++){
   const b=boxes[j];
   for(let axis=0;axis<axes.length;axis++){
    const overlap=axes.every((_,k)=>k===axis||Math.min(a[k][1],b[k][1])-Math.max(a[k][0],b[k][0])>epsilon);
    const coplanar=[0,1].some(side=>Math.abs(a[axis][side]-b[axis][side])<epsilon);
    assert.ok(!(overlap&&coplanar),`${kind}: ${axes[axis]} face, parts ${i} and ${j}`);
   }
  }
 }
});

test('押した道路の１区間を取り除き、残りの道を保つ',()=>{
 const points=[-12,-4,4,12].map(x=>({x,y:0,z:0}));
 const road={id:'street',width:8,closed:false,sidewalk:'both',points};
 const pieces=splitRoadAt(road,{x:0,y:0,z:0});
 assert.deepEqual(pieces.map(piece=>piece.points),[points.slice(0,2),points.slice(2)]);
 assert.equal(pieces[0].id,road.id);
 assert.equal(pieces[1].sidewalk,'both');
 assert.equal(validRoads(pieces,240),true);
 const square=points.map((point,i)=>({x:i<2?0:8,y:0,z:i===0||i===3?0:8}));
 const [opened]=splitRoadAt({...road,points:square,closed:true},{x:4,y:0,z:8});
 assert.deepEqual(opened.points,[square[2],square[3],square[0],square[1]]);
 assert.equal(opened.closed,false);
});

test('道路を１区間ずつ置き、選んだ向きに上り・下りをつなげる',()=>{
 const road={id:'pieces',width:8,closed:false,points:[]};
 const first=roadPiecePlacement(road,{x:0,z:0},240,{grade:1});
 assert.deepEqual(first.points,[{x:0,y:0,z:0},{x:0,y:1.5,z:-8}]);
 const second=roadPiecePlacement({...road,points:first.points},{x:9,z:-7.9},240,{grade:1});
 assert.deepEqual(second.end,{x:8,y:3,z:-8});
 const third=roadPiecePlacement({...road,points:second.points},{x:18,z:-16},240,{grade:-1});
 assert.deepEqual(third.end,{x:16,y:1.5,z:-16});
 assert.equal(validRoads([{...road,points:third.points}],240),true);
 assert.equal(roadPiecePlacement({...road,points:first.points},{x:0,z:0},240,{grade:-1}),null);
});

test('区間配置は開始の高さと既存道路への接続を使い、マップ外には置かない',()=>{
 const road={id:'pieces',width:8,closed:false,points:[]};
 const raised=roadPiecePlacement(road,{x:0,z:0},240,{height:6});
 assert.equal(raised.points[0].y,6);assert.equal(raised.end.y,6);
 const existing=roadPiecePlacement(road,{x:0,z:0},240,{connections:[{...main,points:[{x:-40,z:-7},{x:40,z:-7}]}]});
 assert.deepEqual(existing.end,{x:0,y:0,z:-7});
 assert.equal(roadPiecePlacement(road,{x:0,z:-28},60),null);
});

test('短い区間でも、押した既存道路へつなげられる',()=>{
 const from=road('from',0,12,0,4);
 const placement=roadPiecePlacement(from,{x:0,z:.5},240,{connections:[main]});
 assert.deepEqual(placement.end,{x:0,y:0,z:0});
 assert.equal(createRoadNetwork([main,{...from,points:placement.points}]).signals.length,3);
});

test('直線の延長は正面から少しずれたカーブの端に最後の区間だけを合わせる',()=>{
 const straight=road('straight',-16,0,-8,0);
 const curve={id:'curve',width:8,closed:false,points:[]};
 const start={x:17,y:0,z:3.2};
 curve.points=roadArcPlacement(curve,{x:42,z:4},240,{start}).points;
 const extension=roadStrokePlacement(straight,{x:24,z:0},0,240,{connections:[curve]});
 assert.deepEqual(extension.points,[...straight.points,{x:0,y:0,z:0},{x:8,y:0,z:0},start]);
 const connection=createRoadNetwork([{...straight,points:extension.points},curve]);
 assert.ok(connection.route(straight.points[0],curve.points.at(-1),{fromRoad:straight.id,toRoad:curve.id}));
 const elevated={...curve,points:curve.points.map(p=>({...p,y:4}))};
 assert.deepEqual(roadStrokePlacement(straight,{x:24,z:0},0,240,{connections:[elevated]}).end,{x:16,y:0,z:0});
 const tap=roadPiecePlacement({...straight,points:[{x:1,z:0},{x:8,z:0}]},{x:16,z:0},240,{connections:[curve]});
 assert.deepEqual(tap.end,start);
});

test('半円の終点も少しずれた直線の端に吸い付き、つないだ位置で半円を保つ',()=>{
 const draft={id:'arc',width:8,closed:false,points:[]},start={x:0,y:0,z:0};
 const straight=road('straight',24,3.2,40,3.2);
 const arc=roadArcPlacement(draft,{x:24,z:0},240,{start,connections:[straight]});
 const end=straight.points[0],radius=Math.hypot(end.x,end.z)/2;
 assert.deepEqual(arc.end,end);
 assert.ok(arc.points.every(p=>Math.abs(Math.hypot(p.x-end.x/2,p.z-end.z/2)-radius)<.00001));
 const network=createRoadNetwork([{...draft,points:arc.points},straight]);
 assert.ok(network.route(start,straight.points[1],{fromRoad:draft.id,toRoad:straight.id}));
 const upper=road('upper',24,3.2,40,3.2,4);
 assert.deepEqual(roadArcPlacement(draft,{x:24,z:0},240,{start,connections:[upper]}).end,{x:24,y:0,z:0});
});

test('曲がった道を直線の両端に合わせ、舗装の断面が一致する',()=>{
 const draft={id:'curve',width:8,closed:false,points:[]};
 const curve={...draft,...roadArcPlacement(draft,{x:24,z:0},240,{start:{x:0,z:0}})};
 const left=road('left',-10,-5,0,0),right=road('right',24,0,32,-7);
 const roads=alignRoadEndpoints([left,curve,right],240);
 assert.equal(roads[0],left);assert.equal(roads[2],right);assert.notEqual(roads[1],curve);
 assert.deepEqual(roads[1].points[0],curve.points[0]);
 assert.deepEqual(roads[1].points.at(-1),curve.points.at(-1));
 assert.equal(validRoads(roads,240),true);
 const crossSections=roads.map(piece=>roadSections(sampleRoad(piece),false));
 for(const side of [-4,4]){
  for(const [a,b] of [[crossSections[0].at(-1),crossSections[1][0]],[crossSections[1].at(-1),crossSections[2][0]]]){
   const one=roadVertex(a,side,120),two=roadVertex(b,side,120);
   assert.ok(Math.hypot(one.x-two.x,one.z-two.z)<.00001);
  }
 }
 assert.equal(alignRoadEndpoints(roads,240),roads);
 const crossing=road('crossing',0,-6,0,6),intersection=[left,curve,crossing];
 assert.equal(alignRoadEndpoints(intersection,240),intersection);
});

test('直線をなぞると、最初の向きに同じ区間を並べ、マップの端で止まる',()=>{
 const draft={id:'drag',width:8,closed:false,points:[]},start={x:0,y:0,z:0};
 const stroke=roadStrokePlacement(draft,{x:70,z:12},0,60,{start,grade:1});
 assert.deepEqual(stroke.points,[
  start,{x:8,y:1.5,z:0},{x:16,y:3,z:0},{x:24,y:4.5,z:0}
 ]);
 assert.equal(roadStrokePlacement(draft,{x:-16,z:2},0,60,{start}),null);
 const existing=road('straight',-16,0,-8,0);
 const extension=roadStrokePlacement(existing,{x:24,z:4},0,240,{});
 assert.deepEqual(extension.points.map(({x,z})=>[x,z]),[[-16,0],[-8,0],[0,0],[8,0],[16,0]]);
});

test('直線の引き始めは向きを何度でも変えられ、引き直しで固定を解除できる',()=>{
 const aims=[{x:7,z:0},{x:0,z:-7},{x:-8,z:0},{x:0,z:8}];
 let lock=null;
 for(const [i,displacement] of aims.entries()){
  const {sector,lockedSector}=roadStrokeAim(8,displacement,lock);
  assert.equal(Math.round(Math.cos(sector*Math.PI/4)),[1,0,-1,0][i]);
  assert.equal(Math.round(Math.sin(sector*Math.PI/4)),[0,-1,0,1][i]);
  assert.equal(lockedSector,null);lock=lockedSector;
 }
 assert.deepEqual(roadStrokeAim(8,{x:16,z:0}),{sector:0,lockedSector:0});
 assert.deepEqual(roadStrokeAim(8,{x:19,z:10},0),{sector:0,lockedSector:0});
 assert.deepEqual(roadStrokeAim(8,{x:0,z:-8},0),{sector:-2,lockedSector:null});
 assert.deepEqual(roadStrokeAim(8,{x:.1,z:.1},0),{sector:null,lockedSector:null});
});

test('半円の向きと大きさは両端で決まり、逆向きに重ねずつなぐと同じ半径の円になる',()=>{
 const draft={id:'arc',width:8,closed:false,points:[]},start={x:0,y:3,z:0};
 const first=roadArcPlacement(draft,{x:24,z:0},240,{start});
 assert.deepEqual(first.end,{x:24,y:3,z:0});
 assert.equal(first.closed,false);
 assert.ok(first.points.slice(1,-1).every(p=>p.z>0));
 const second=roadArcPlacement({...draft,points:first.points},{x:1,z:.5},240);
 assert.equal(second.closed,true);
 assert.ok(second.points.slice(first.points.length).every(p=>p.z<0));
 assert.ok(second.points.every(p=>p.y===3&&Math.abs(Math.hypot(p.x-12,p.z)-12)<.00001));
 assert.equal(validRoads([{...draft,...second}],240),true);
 const mirrored=roadArcPlacement(draft,{x:24,z:0},240,{start,side:-1});
 assert.ok(mirrored.points.slice(1,-1).every(p=>p.z<0));
 assert.equal(roadArcPlacement(draft,{x:24,z:26},60,{start:{x:0,y:0,z:26}}),null);
});

test('保存済みのカーブを直線１区間分だけ壊し、両側の道とガードレールを保つ',()=>{
 const straight=road('arc',-8,0,0,0);
 const arc=roadArcPlacement(straight,{x:24,z:0},240);
 const saved={...straight,points:[...arc.points,{x:32,z:0}],
  segmentBarriers:{0:'guardrail',[arc.points.length-1]:'guardrail'}};
 const loaded=JSON.parse(JSON.stringify(saved));
 const section=roadDemolitionSection(loaded,5);
 assert.deepEqual(section,{index:4,endIndex:6});
 const removedLength=loaded.points.slice(section.index,section.endIndex+1).reduce((length,p,index)=>{
  const next=loaded.points[section.index+index+1];
  return length+Math.hypot(next.x-p.x,next.z-p.z);
 },0);
 assert.ok(Math.abs(removedLength-8)<1.2);
 const rest=splitRoadSection(loaded,section.index,section.endIndex);
 assert.equal(rest[0].points[0].x,-8);
 assert.equal(rest[1].points.at(-1).x,32);
 assert.ok(rest.every(r=>r.points.length>2));
 assert.deepEqual(rest.map(r=>r.segmentBarriers),[{0:'guardrail'},{[rest[1].points.length-2]:'guardrail'}]);
 assert.deepEqual(roadDemolitionSection(loaded,0),{index:0,endIndex:0});
});

test('円を１区間ずつ壊せて、切ったあともカーブを続けて壊せる',()=>{
 const draft={id:'circle',width:8,closed:false,points:[]};
 const half=roadArcPlacement(draft,{x:24,z:0},240,{start:{x:0,z:0}});
 const loop={...draft,...roadArcPlacement({...draft,...half},{x:0,z:0},240)};
 for(const picked of [1,loop.points.length-2]){
  const section=roadDemolitionSection(loop,picked);
  const [remaining]=splitRoadSection(loop,section.index,section.endIndex);
  assert.equal(remaining.closed,false);
  assert.equal(remaining.points.length,loop.points.length-2);
  assert.ok(remaining.points.some(p=>p.z>10)&&remaining.points.some(p=>p.z<-10));
  const next=roadDemolitionSection(remaining,1);
  assert.equal(next.endIndex-next.index+1,3);
 }
});

test('道をはじめから延ばしても、元の歩道側とガードレールの区間を保つ',()=>{
 const original={...main,sidewalk:'left',segmentBarriers:{0:'guardrail'}};
 const drawing=reverseOpenRoad(original);
 const extension=roadPiecePlacement(drawing,{x:-48,z:0},240);
 const result=reverseOpenRoad({...drawing,points:extension.points});
 assert.deepEqual(result.points.slice(1),original.points);
 assert.equal(result.points[0].x,-48);
 assert.equal(result.sidewalk,'left');
 assert.deepEqual(result.segmentBarriers,{1:'guardrail'});
 assert.equal(validRoads([result],240),true);
});

test('道路の端と途中に吸い付き、高さの違う道路は接続先にしない',()=>{
 assert.deepEqual(roadConnection([main],{x:-39,z:1},0,240),{x:-40,y:0,z:0});
 const join=roadConnection([main],{x:4.5,z:1},0,240);
 assert.deepEqual([join.x,join.y,join.z],[4.5,0,0]);
 assert.equal(roadConnection([main],{x:4.5,z:1},6,240),null);
 const draft={id:'draft',width:8,closed:false,points:[]};
 const points=traceRoadPoints(draft,[{x:4.5,z:1},{x:16,z:6},{x:4.9,z:22}],120,{straight:true,first:join});
 assert.deepEqual(points,[{x:4.5,y:0,z:0,corner:'straight'},{x:4,z:22,corner:'straight'}]);
 assert.deepEqual(sampleRoad({...draft,points:[{x:-8,z:0},...points]}),[{x:-8,z:0},...points]);
});

test('道を引き始める時は付近の端に吸い付き、押した高架の端の高さも引き継ぐ',()=>{
 const ramp={...road('ramp',-40,0,-20,0),points:[{x:-40,y:6,z:0},{x:-20,y:10,z:0}]};
 const roads=[main,ramp];
 assert.deepEqual(roadStartConnection(roads,{x:-42,z:2.5},0,240),{x:-40,y:0,z:0});
 const ground=roadStartConnection(roads,{x:-20,z:2},0,240);
 assert.deepEqual([ground.x,ground.y,ground.z],[-20,0,0]);
 const start=roadStartConnection(roads,{x:-19,z:2},0,240,{id:ramp.id,point:{x:-22,y:9.625,z:2}});
 assert.deepEqual(start,{x:-20,y:10,z:0});
 const next=roadPiecePlacement({id:'extension',width:8,closed:false,points:[]},start,240,{start});
 assert.deepEqual(next.points,[start,{x:-20,y:10,z:-8}]);
});

test('歩道を道路に沿って表示し、道幅に合わせて横断歩道を広げて家の入口を向ける',()=>{
 const street={...main,sidewalk:'both'},p=fresh3D('car');
 p.roads=[street,branch];
 const crossing=places(p.roads,'crosswalk',-13,0,'east'),house=places(p.roads,'house',-25,7,'east');
 p.objects=[crossing,house];
 assert.deepEqual(validate3D(p).objects.map(o=>o.townKind),['crosswalk','house']);
 assert.equal(house.townHeading,0);assert.ok(house.z>8);
 const [resized,resizedHouse]=refitTownParts(p.objects,[{...street,width:16},branch],p);
 assert.equal(resized.w,15.5);assert.equal(resizedHouse.z,house.z+4);
 const scene=new Scene(),view=createRoadView(scene);view.sync(p.roads,120);
 const pavement=scene.children[0].children[0].children.at(-1);
 pavement.geometry.computeBoundingBox();
 assert.ok(pavement.geometry.boundingBox.max.z>=6);
});

test('丁字路を自動で曲がれ、高さの違う交差や離れた道路をつなげない',()=>{
 const over=road('upper',0,-30,0,30,6),away=road('away',30,30,50,30);
 const net=createRoadNetwork([main,branch,over,away]);
 const path=net.route({x:-20,y:0,z:0},{x:0,y:0,z:20},{fromRoad:'east',toRoad:'south'});
 assert.ok(path.some(p=>p.x===0&&p.z===0));assert.ok(path.every(p=>p.y===0));
 assert.equal(net.route({x:-20,y:0,z:0},{x:0,y:6,z:20},{fromRoad:'east',toRoad:'upper'}),null);
 assert.equal(net.route({x:-20,y:0,z:0},{x:48,y:0,z:30},{fromRoad:'east',toRoad:'away'}),null);
});

test('同じ高さの丁字路と十字路は支柱１本に信号をまとめ、進入方向ごとに切り替わる',()=>{
 const crossing=road('crossing',0,-35,0,35);
 const over=road('over',0,-35,0,35,6),extension=road('extension',40,0,60,0);
 assert.equal(createRoadNetwork([main,over,extension]).signals.length,0);
 assert.equal(createRoadNetwork([main,branch,over]).signals.length,3);
 const selfCrossing={id:'figure-eight',width:8,closed:false,points:[
  {x:-20,z:-20},{x:20,z:20},{x:20,z:-20},{x:-20,z:20}
 ]};
 assert.equal(createRoadNetwork([selfCrossing]).signals.length,4);
 const scene=new Scene(),view=createRoadView(scene);
 view.sync([main,branch,over],120);
 const models=scene.getObjectByName('automatic-traffic-signals');
 assert.equal(models.children.length,1);
 assert.equal(models.children[0].userData.signalHeads.length,3);
 assert.equal(models.children[0].children.filter(mesh=>mesh.userData.signalSupport).length,1);
 view.sync([main,crossing],120);
 assert.equal(models.children.length,1);
 const intersection=models.children[0],heads=intersection.userData.signalHeads;
 assert.equal(intersection.children.filter(mesh=>mesh.userData.signalSupport).length,1);
 assert.equal(heads.length,4);
 const before=heads.map(head=>head.userData.activeLamp);
 assert.deepEqual(before.slice().sort(),[0,0,2,2]);
 view.updateSignals(10.5);
 assert.ok(heads.every(head=>head.userData.activeLamp===0));
 view.updateSignals(11);
 assert.deepEqual(heads.map(head=>head.userData.activeLamp),before.map(value=>2-value));
 view.sync([main],120);
 assert.equal(models.children.length,0);
});

test('信号の支柱は交差点の車道と歩道の外に置く',()=>{
 const crossing=road('crossing',0,-35,0,35);
 const roads=[{...main,width:12,sidewalk:'both'},{...crossing,sidewalk:'both'}];
 const footprint=createRoadFootprintQuery(roads,120);
 const network=createRoadNetwork(roads);
 assert.ok(footprint(network.signals[0].x,network.signals[0].z).length);
 const scene=new Scene(),view=createRoadView(scene);
 view.sync(roads,120);
 const junction=scene.getObjectByName('automatic-traffic-signals').children[0];
 const pole=junction.children.find(mesh=>mesh.userData.signalSupport);
 assert.ok(pole);
 for(const x of [-.5,0,.5])for(const z of [-.5,0,.5]){
  assert.equal(footprint(junction.position.x+pole.position.x+x,junction.position.z+pole.position.z+z).length,0);
 }
});

test('まちの車は赤信号で待ち、青で進み、行き先で待って元の駐車場へ帰る',()=>{
 const p=fresh3D('car');p.roads=[main,branch];
 const from=places(p.roads,'garage',-25,9,'east'),to=places(p.roads,'parking',9,24,'south');
 from.townFleet={...DEFAULT_FLEET,count:3,targetId:to.id,delay:9};
 p.objects=[from,to];
 const route=townRoute(createRoadNetwork(p.roads),from,to);
 assert.ok(route.length>6);
 const game=create3D(validate3D(p),{testSpawn:{x:-85,y:0,z:-80,heading:0}}),[first,second]=game.town.cars;
 const start={x:first.x,z:first.z};
 assert.equal(first.outStops.length,1);
 advance(game,p,10);assert.equal(first.phase,'out');assert.equal(second.phase,'queued');
 advance(game,p,8);const stopped=first.distance;
 advance(game,p,2);assert.equal(first.distance,stopped);assert.equal(first.speed,0);
 advance(game,p,4);assert.ok(first.distance>stopped+5);
 advance(game,p,60);assert.ok(game.town.cars.every(car=>car.phase==='parked'));
 assert.ok(Math.hypot(first.x-start.x,first.z-start.z)<.2);
});

test('レースのあいてがゲート間を走り、先着するとプレイヤーの順位に反映する',()=>{
 const p=fresh3D('car');p.roads=[main];
 p.objects=[fitRaceGate(part('raceGate'),p.roads,{x:-30,y:0,z:0}),fitRaceGate(part('raceGate'),p.roads,{x:15,y:0,z:0})];
 p.objects[1].gateOrder=2;p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p));
 const distance=game.town.rivals[0].distance;
 advance(game,p,1,{z:-.1,coast:true});
 assert.equal(game.town.rivals[0].distance,distance);
 advance(game,p,30,{z:-.1,coast:true});
 assert.equal(game.state,'won');assert.ok(game.town.rivals[0].finishedAt>0);
 assert.deepEqual(townRaceRank(game),{rank:2,total:2});
});

test('スタートに全車が並び、カウントダウン中は進まず、一斉に出発する',()=>{
 const stage=fresh3D('car');
 stage.roads=[main];
 stage.objects=[-28,30].map((x,i)=>({...fitRaceGate(part('raceGate'),stage.roads,{x,y:0,z:0}),gateOrder:i+1}));
 stage.rivals=Array.from({length:4},()=>({speed:.75,corner:1}));
 const game=create3D(validate3D(stage));
 const racers=[game.player,...game.town.rivals];
 assert.equal(new Set(racers.map(({x,z})=>x+','+z)).size,5);
 const starting=racers.map(({x,z})=>[x,z]);
 advance(game,stage,2.9,{z:-1,coast:true});
 assert.equal(game.race.startedAt,null);
 assert.deepEqual(racers.map(({x,z})=>[x,z]),starting);
 advance(game,stage,.3,{z:-1,coast:true});
 assert.ok(Math.abs(game.race.startedAt-3)<.001);
 assert.ok(racers.every((racer,i)=>racer.x>starting[i][0]));
 assert.equal(create3D(stage,{testSpawn:{x:4,y:0,z:0,heading:0}}).race,undefined);
});

test('同じ列のあいては止まった車のうしろに並び、前が空くと走り出す',()=>{
 const p=fresh3D('car');
 p.roads=[{...main,width:4}];
 p.objects=[-20,35].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=Array.from({length:4},()=>({speed:.9,corner:1}));
 const game=create3D(validate3D(p));
 advance(game,p,8,{coast:true});
 const cars=[game.player,...game.town.rivals];
 assert.ok(cars.slice(1).every((car,i)=>cars[i].x-car.x>=2.54));
 assert.ok(game.town.rivals.every(car=>car.speed<.15));
 const rear=game.town.rivals.at(-1),stopped=rear.x;
 advance(game,p,4,{z:-1,coast:true});
 assert.ok(rear.x>stopped+5);
});

test('となりの列は進み、プレイヤーも相手をすりぬけず横から追いぬける',()=>{
 const p=fresh3D('car');
 p.roads=[main];
 p.objects=[-20,35].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=Array.from({length:2},()=>({speed:.9,corner:1}));
 const game=create3D(validate3D(p)),[adjacent,behind]=game.town.rivals;
 behind.speedFactor=0;
 advance(game,p,5,{coast:true});
 assert.ok(adjacent.x>game.player.x+4);
 assert.ok(behind.x<game.player.x-2.54);
 Object.assign(game.player,{x:behind.x-6,z:behind.z});
 advance(game,p,3,{z:-1,coast:true});
 assert.ok(game.player.x>behind.x-4&&game.player.x<=behind.x-2.53);
 game.player.z=adjacent.z;
 advance(game,p,3,{z:-1,coast:true});
 assert.ok(game.player.x>behind.x+3);
});

test('せまい周回コースでは周回ラインをまたいでも車間を保てる',()=>{
 const p=fresh3D('car'),corners=[{x:-20,z:20},{x:-20,z:-20},{x:20,z:-20},{x:20,z:20}];
 p.roads=corners.map((a,i)=>({id:'side-'+i,width:4,closed:false,points:[a,corners[(i+1)%4]]}));
 p.raceLaps=2;p.rivals=[{speed:.75,corner:.75},{speed:1.05,corner:1.25}];
 p.objects=[fitRaceGate({...part('raceGate'),gateRole:'lap'},p.roads,{x:-20,y:0,z:0})];
 const game=create3D(validate3D(p)),[front,back]=game.town.rivals;
 Object.assign(game.player,{x:90,z:90});
 let minimum=Infinity;
 for(let i=0;i<1200&&back.finishedAt===null;i++){
  step3D(game,p,{coast:true},.025);
  if(front.finishedAt!==null)continue;
  minimum=Math.min(minimum,(front.laps-back.laps)*front.path.length+front.distance-back.distance);
 }
 assert.ok(minimum>=2.54);
 assert.equal(back.laps,2);
 assert.ok(back.finishedAt>front.finishedAt);
});

test('横から相手の車にかすると、前への速度を保ちながら外側へ軽くはじかれる',()=>{
 const p=fresh3D('car');
 p.roads=[main];
 p.objects=[-20,35].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival]=game.town.rivals;
 game.race.startedAt=3;
 rival.speedFactor=0;
 const angle=.12,heading=-Math.PI/2+angle;
 const {width,length}=game.car.dimensions??{width:1.7,length:2.54};
 const clearance=(1.7+width*Math.cos(angle)+length*Math.sin(angle))/2;
 const x=rival.x-.85;
 Object.assign(game.player,{x,z:rival.z+clearance+.02});
 Object.assign(game.car,{heading,speed:16});
 step3D(game,p,{coast:true},.025);
 assert.ok(game.player.x>x+.33);
 assert.ok(game.player.z<rival.z+clearance+.019);
 assert.ok(game.player.z>=rival.z+clearance-.001);
 assert.ok(game.car.actualSpeed>13);
 assert.ok(game.car.speed>14.5&&game.car.speed<15.7);
 const edge=game.player.z;
 game.car.heading=-Math.PI/2;
 step3D(game,p,{coast:true},.025);
 assert.ok(game.player.z>edge+.02);
});

test('止まっている相手に後ろからぶつかると、横の接触より大きく減速する',()=>{
 const p=fresh3D('car');
 p.roads=[main];
 p.objects=[-20,35].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival]=game.town.rivals;
 game.race.startedAt=3;
 rival.speedFactor=0;
 const clearance=((game.car.dimensions?.length??2.54)+2.54)/2;
 Object.assign(game.player,{x:rival.x-clearance-.32,z:rival.z});
 Object.assign(game.car,{heading:-Math.PI/2,speed:24});
 step3D(game,p,{coast:true},.025);
 assert.ok(game.player.x<=rival.x-clearance+.001);
 assert.ok(game.car.speed>16&&game.car.speed<18);
});

test('すぐ横から追いぬかれても、車体がかさならなければ相手は減速しない',()=>{
 const p=fresh3D('car');
 p.roads=[road('straight',-100,0,100,0)];
 p.objects=[-50,80].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival]=game.town.rivals;
 game.race.startedAt=3;
 game.car.tuning.maxSpeed=40;
 const gap=((game.car.dimensions?.width??1.7)+1.7)/2+.04;
 Object.assign(rival,{speed:20});
 Object.assign(game.player,{x:rival.x-3,z:rival.z+gap});
 Object.assign(game.car,{actualSpeed:28,speed:28});
 for(let i=0;i<25;i++){
  game.player.x+=game.car.actualSpeed*.025;
  stepRaceRivals(game,.025);
  assert.ok(rival.speed>=20);
  assert.equal(rival.braking,false);
 }
 assert.ok(game.player.x>rival.x);
});

test('前の車との間が詰まっても、走っている相手に合わせて追走する',()=>{
 const p=fresh3D('car');
 p.roads=[{...road('straight',-100,0,100,0),width:4}];
 p.objects=[-50,80].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival]=game.town.rivals;
 game.race.startedAt=3;
 const gap=((game.car.dimensions?.length??2.54)+2.54)/2;
 Object.assign(rival,{speed:12});
 Object.assign(game.player,{x:rival.x+gap+.02,z:rival.z});
 Object.assign(game.car,{actualSpeed:12,speed:12});
 for(let i=0;i<25;i++){
  game.player.x+=game.car.actualSpeed*.025;
  stepRaceRivals(game,.025);
  assert.ok(game.player.x-rival.x>=gap-.0001);
  assert.ok(rival.speed>11.9);
 }
});

test('追い抜ける幅があってもとなりに車がいる間は待ち、空くと横から抜く',()=>{
 const p=fresh3D('car');
 p.roads=[road('straight',-100,0,100,0)];
 p.objects=[-50,80].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1},{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival,alongside]=game.town.rivals;
 game.race.startedAt=3;
 const originalZ=rival.z;
 Object.assign(rival,{distance:25,x:-25,speed:4});
 Object.assign(alongside,{distance:26,x:-24,speedFactor:0});
 Object.assign(game.player,{x:-19,z:originalZ});
 let time=3;
 for(let i=0;i<80;i++)stepRaceRivals(game,.025,time+=.025);
 assert.ok(Math.abs(rival.z-originalZ)<.01);
 assert.ok(rival.x<game.player.x-2.5);
 assert.ok(rival.speed<.15);
 alongside.finishedAt=time;
 let sideTravel=0,steered=false;
 for(let i=0;i<140;i++){
  const z=rival.z;
  stepRaceRivals(game,.025,time+=.025);
  assert.ok(Math.abs(rival.z-z)<.2);
  sideTravel=Math.max(sideTravel,Math.abs(rival.z-originalZ));
  steered||=Math.abs(rival.steering)>.1;
 }
 assert.ok(sideTravel>3);
 assert.ok(steered);
 assert.ok(rival.x>game.player.x+3);
});

test('追い抜きのあと道がせまくなると車は中央に戻る',()=>{
 const p=fresh3D('car');
 p.roads=[{...road('straight',-100,0,100,0),points:[{x:-100,z:0},{x:30,z:0},{x:100,z:0}],
  segmentStyles:{1:{width:4,sidewalk:'both'}}}];
 p.objects=[-50,85].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 p.rivals=[{speed:.9,corner:1}];
 const game=create3D(validate3D(p)),[rival]=game.town.rivals;
 game.race.startedAt=3;
 const startZ=rival.z;
 Object.assign(rival,{distance:25,x:-25,speed:8});
 Object.assign(game.player,{x:-17,z:startZ});
 let time=3;
 for(let i=0;i<280&&rival.x<45;i++)stepRaceRivals(game,.025,time+=.025);
 assert.ok(rival.x>=45);
 assert.ok(Math.abs(rival.z)<.05);
 assert.ok(rival.path===game.race.lanes[0]);
});

test('走行中の位置で順位が入れ替わり、先にゴールした後も全車の着順とタイムがそろう',()=>{
 const p=fresh3D('car');
 p.roads=[main];p.rivals=[{speed:.75,corner:1}];
 p.objects=[-30,35].map((x,i)=>({...fitRaceGate(part('raceGate'),p.roads,{x,y:0,z:0}),gateOrder:i+1}));
 const game=create3D(validate3D(p));
 advance(game,p,3.6,{coast:true});
 assert.deepEqual(townRaceRank(game),{rank:2,total:2});
 const rival=game.town.rivals[0];
 game.player.x+=10;
 assert.deepEqual(townRaceRank(game),{rank:1,total:2});
 for(let i=0;i<600&&game.state==='playing';i++)step3D(game,p,{z:-1,coast:true},.025);
 assert.equal(game.state,'won');
 assert.equal(rival.finishedAt,null);
 advance(game,p,5,{coast:true});
 assert.deepEqual(raceStandings(game).map(row=>row.index),[0,1]);
 assert.ok(raceStandings(game).every(row=>row.finishedAt>=game.race.startedAt));
});

test('家に付いたガレージから車が出て、駐車場で待って家に帰る',()=>{
 const p=fresh3D('car');p.roads=[{...main,sidewalk:'both'}];
 const house=places(p.roads,'house',-24,9,'east'),parking=places(p.roads,'parking',24,-9,'east');
 house.townFleet={...DEFAULT_FLEET,count:1,targetId:parking.id};
 p.objects=[house,parking];
 const garage=houseGarage(house),inside=townLocal(house,garage.garageX,0);
 assert.equal(house.townDriveway,2.65);
 assert.ok(townSolids(house).every(box=>Math.abs(box.x-inside.x)>=box.w/2+.9||Math.abs(box.z-inside.z)>=box.d/2+.9));
 const game=create3D(validate3D(p),{testSpawn:{x:-85,y:0,z:-80,heading:0}}),[car]=game.town.cars;
 assert.ok(Math.abs(car.x-inside.x)<.01);
 advance(game,p,3);assert.equal(car.phase,'out');assert.ok(car.z<inside.z-1);
 advance(game,p,36);assert.equal(car.phase,'parked');assert.ok(Math.hypot(car.x-inside.x,car.z-inside.z)<.8);
});

test('家の車はお店と学校を行き先にでき、建物に入らず駐車して帰る',()=>{
 for(const kind of ['shop','school']){
  const p=fresh3D('car');p.roads=[{...main,sidewalk:'both'}];
  const house=places(p.roads,'house',-24,9,'east'),destination=places(p.roads,kind,24,-9,'east');
  destination.townDriveway=0;
  house.townFleet={...DEFAULT_FLEET,count:1,targetId:destination.id};
  p.objects=[house,destination];
  const loaded=validate3D(p),target=loaded.objects[1],parking=visitorParking(target);
  assert.equal(target.townDriveway,2.65);
  const game=create3D(loaded,{testSpawn:{x:-85,y:0,z:-80,heading:0}}),[car]=game.town.cars;
  const end=car.out.points.at(-1);
  assert.ok(Math.hypot(end.x-target.x,end.z-target.z)<target.w/2);
  assert.ok(townSolids(target).every(box=>Math.abs(box.x-end.x)>=box.w/2+.8||Math.abs(box.z-end.z)>=box.d/2+.8));
  assert.equal(parking.slots,kind==='school'?2:1);
  advance(game,loaded,48);assert.equal(car.phase,'parked');
  assert.ok(Math.hypot(car.x-house.x,car.z-house.z)<house.w/2);
 }
});

test('保存済みの家にも車の出入口が付き、道路を直しても家のはばが変わらない',()=>{
 const p=fresh3D('car');p.roads=[{...main,sidewalk:'both'}];
 const previousHouse={...places(p.roads,'house',-24,9,'east'),w:6,townDriveway:0};
 p.objects=[previousHouse];
 const [house]=validate3D(p).objects;
 assert.equal(house.w,6);assert.equal(house.townDriveway,2.65);
 const [refitted]=refitTownParts([house],[{...main,width:12}],p);
 assert.equal(refitted.w,6);assert.equal(refitted.townDriveway,.65);
});
