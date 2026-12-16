import test from 'node:test';
import assert from 'node:assert/strict';
import {create3D,fresh3D,part,step3D,validate3D} from '../engine3d.js';
import {CAR_BODY_STYLES,COMPACT_TALL_ROOF_RISE,CAR_PAINTS,CAR_WHEEL_COLORS,CAR_TUNING,DEFAULT_CAR_TUNING,F1_TOP_SPEED_KMH,carDimensions,carMotion,carSpokeLayout,carTurnRadius,fitRaceGate,isTrackedCarBody,lapCircuit,moveRaceGate,raceGateHeading,raceGateWidth,reverseLapGate,updateRaceGates,updateRoadGateWidths} from '../race3d.js';
import {createRoadNetwork} from '../road-network3d.js';
import {hitRaceSlick} from '../road-part3d.js';
import {createLapGateView,makeCarModel,makeDriverView,makeRaceGateModel,updateCarModel} from '../race-model3d.js';
import {Box3,Quaternion,Raycaster,Scene,Vector3} from '../vendor/three.module.min.js';

function tick(game,project,seconds,input){
 for(let step=0;step<Math.round(seconds/.02);step++)step3D(game,project,input,.02);
}

test('１つの周回ラインから別々につないだ道を一周でき、向きも変えられる',()=>{
 const p=fresh3D('car');
 p.raceLaps=2;
 const corners=[{x:-20,z:20},{x:-20,z:-20},{x:20,z:-20},{x:20,z:20}];
 p.roads=corners.map((a,i)=>({id:'side-'+i,width:8,closed:false,points:[a,corners[(i+1)%4]]}));
 const gate=fitRaceGate({...part('raceGate'),gateRole:'lap'},p.roads,{x:-20,y:0,z:0});
 p.objects=[gate];
 const network=createRoadNetwork(p.roads);
 const forward=lapCircuit(gate,network).path;
 assert.ok(forward[1].z<0);
 reverseLapGate(gate);
 const reverse=lapCircuit(gate,network).path;
 assert.ok(reverse[1].z>0);
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 const game=create3D(saved);
 assert.equal(game.car.laps.markers.length,3);
 assert.deepEqual(game.car.gates.map(g=>g.id),[gate.id]);
 tick(game,saved,3.1,{});
 assert.ok(game.race.startedAt!==null);
 const cross=line=>{
  const yaw=raceGateHeading(line),dx=2*Math.sin(yaw),dz=2*Math.cos(yaw);
  Object.assign(game.player,{x:line.x-dx,y:line.y,z:line.z-dz});
  updateRaceGates(game,{x:line.x+dx,y:line.y,z:line.z+dz},()=>{});
 };
 cross(gate);
 assert.equal(game.car.laps.completed,0);
 for(let i=1;i<=2;i++){
  game.car.laps.markers.forEach(cross);cross(gate);
  assert.equal(game.car.laps.completed,i);
 }
 assert.equal(game.state,'won');
 p.roads.pop();
 const incomplete=lapCircuit(gate,createRoadNetwork(p.roads));
 assert.equal(incomplete.path,null);
 assert.deepEqual(incomplete.openEnd,{x:-20,y:0,z:20});
 const broken=create3D(p);
 assert.equal(broken.race,null);
 assert.equal(broken.car.laps.circuitPath,null);
});

test('一本道は置いた順に関係なくスタートから出発し、ゴールでおわる',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'straight',width:8,closed:false,points:[{x:0,z:0},{x:0,z:-50}]}];
 const gate=(role,z)=>({...fitRaceGate(part('raceGate'),p.roads,{x:0,y:0,z}),gateRole:role});
 const finish=gate('finish',-10),start=gate('start',-30);
 const legacy=fitRaceGate(part('raceGate'),p.roads,{x:0,y:0,z:-20});
 p.objects=[finish,legacy,start];
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 const game=create3D(saved);
 assert.equal(game.player.z,start.z);
 assert.ok(Math.cos(game.car.heading)<-.99,'the car faces the finish even when the road was drawn in reverse');
 assert.deepEqual(game.car.gates.map(g=>g.id),[start.id,finish.id]);
 tick(game,saved,3.1,{z:-1});
 assert.equal(game.car.nextGate,1);
 assert.equal(game.state,'playing');
 for(let i=0;i<20&&game.state==='playing';i++)tick(game,saved,.25,{z:-1});
 assert.equal(game.state,'won');
 assert.ok(game.race.playerFinishedAt>game.race.startedAt);
 assert.throws(()=>validate3D({...saved,objects:[...saved.objects,{...finish,id:'extra'}]}),/スタートとゴール/);
});

test('一本道は片方だけ置いてもゴール判定が出ない',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'straight',width:8,closed:false,points:[{x:0,z:0},{x:0,z:-40}]}];
 for(const role of ['start','finish']){
  const gate={...fitRaceGate(part('raceGate'),p.roads,{x:0,y:0,z:-15}),gateRole:role};
  p.objects=[gate];
  const game=create3D(p);
  if(role==='start')assert.equal(game.player.z,gate.z);
  assert.equal(game.car.gates.length,0);
  assert.equal(game.race,null);
  tick(game,p,5,{z:-1});
  assert.equal(game.state,'playing');
 }
});

test('車やゲートのない従来作と、空の車テンプレートの両方を読み込める',()=>{
 const ordinary=fresh3D(),car=fresh3D('car');
 assert.equal(ordinary.worldSize,60);assert.equal(car.worldSize,240);
 assert.equal(validate3D({...car,worldSize:60}).worldSize,60);
 assert.equal(create3D(validate3D(ordinary)).car,undefined);
 const drive=create3D(validate3D(car));
 assert.equal(drive.car.speed,0);assert.equal(drive.car.gates.length,0);
 tick(drive,car,2,{z:-1});assert.equal(drive.state,'playing');
 assert.ok(drive.player.z<car.spawn.z-8);
});

test('車は加速・旋回・ブレーキ・バックができ、壁で止まれる',()=>{
 const p=fresh3D('car'),g=create3D(p);
 tick(g,p,.6,{z:-1});const before=g.player.z;
 tick(g,p,.5,{x:1,z:-1});assert.ok(g.player.x>0);assert.ok(g.player.z<before);
 tick(g,p,1.2,{z:-1,brake:true});assert.equal(g.car.speed,0);
 assert.equal(g.car.actualSpeed,0);assert.ok(g.car.peakSpeed>3);assert.equal(create3D(p).car.peakSpeed,0);
 const stop=g.player.z;tick(g,p,.8,{z:1});assert.ok(g.player.z>stop);
 const wall=part('wall',0,0);p.objects=[wall];const stopped=create3D(p);
 tick(stopped,p,3,{z:-1});assert.ok(stopped.player.z>=1);assert.ok(stopped.car.speed<1);
});

test('アクセルを離した車は惰性で走り、ブレーキはそれより強く止める',()=>{
 const p=fresh3D('car'),rolling=create3D(p),braking=create3D(p);
 rolling.car.speed=braking.car.speed=8;
 tick(rolling,p,.3,{coast:true});
 tick(braking,p,.3,{coast:true,brake:true});
 assert.ok(rolling.car.speed>7&&rolling.car.speed<8);
 assert.ok(braking.car.speed>4&&braking.car.speed<rolling.car.speed);
 tick(braking,p,1,{brake:true});assert.equal(braking.car.speed,0);
});

test('車は壁と道路の柵に斜めから当たっても横に沿って走れる',()=>{
 const start={x:0,y:0,z:15,heading:-.37};
 for(const kind of ['wall','mini','highway','guardrail']){
  const p=fresh3D('car');
  if(kind==='wall')p.objects=Array.from({length:16},(_,i)=>({...part('wall',4,32-i*4),w:.25,d:4,rotation:90}));
  else p.roads=[{id:'road',width:8,barrier:kind,closed:false,points:[{x:0,z:-36},{x:0,z:36}]}];
  const game=create3D(p,{testSpawn:start});
  tick(game,p,2,{z:-1,coast:true});
  const before=game.player.z;
  assert.ok(game.player.x>2.3&&game.player.x<3.2,kind);
  tick(game,p,1,{z:-1,coast:true});
  assert.ok(game.player.x<3.2&&game.player.z<before-5,kind);
  assert.ok(game.car.actualSpeed>5,kind);
 }
});

test('坂でブレーキを離すと前向きでも後ろ向きでも下り、踏むと止まる',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'hill',width:8,closed:false,points:[{x:0,y:0,z:24},{x:0,y:8,z:-16}]}];
 const start={x:0,y:4,z:4};
 for(const heading of [0,Math.PI]){
  const game=create3D(p,{testSpawn:{...start,heading}});
  tick(game,p,.5,{brake:1,coast:true});
  assert.equal(game.player.z,start.z);
  tick(game,p,1.5,{coast:true});
  assert.ok(game.player.z>start.z+.9&&game.player.y<start.y);
  assert.equal(Math.sign(game.car.speed),heading===0?-1:1);
  tick(game,p,1.5,{brake:1,coast:true});
  const stopped=game.player.z;
  tick(game,p,1,{brake:1,coast:true});
  assert.equal(game.car.speed,0);
  assert.equal(game.player.z,stopped);
 }
 const level=create3D(fresh3D('car'),{testSpawn:{...start,y:0,heading:0}});
 tick(level,fresh3D('car'),1,{coast:true});
 assert.equal(level.player.z,start.z);
});

test('道路をひかずに置いたスロープでも車は下りに転がる',()=>{
 const p=fresh3D('car');p.objects=[part('ramp',0,0)];
 const game=create3D(p,{testSpawn:{x:0,y:p.objects[0].h/2,z:0,heading:0}});
 tick(game,p,1,{coast:true});
 assert.ok(game.player.z>.5&&game.player.y<p.objects[0].h/2);
});

test('ペダルを軽く踏むと加速や減速を控えめにできる',()=>{
 const p={...fresh3D('car'),carTuning:{maxSpeed:45/3.6}},half=create3D(p),full=create3D(p);
 tick(half,p,.6,{z:-.5,coast:true});
 tick(full,p,.6,{z:-1,coast:true});
 assert.ok(half.car.speed>0&&half.car.speed<full.car.speed);
 tick(half,p,3,{z:-.5,coast:true});
 assert.equal(half.car.speed,6.25);
 const strongBefore=full.car.speed=half.car.speed;
 tick(half,p,.25,{brake:.25});tick(full,p,.25,{brake:1});
 assert.ok(half.car.speed<strongBefore&&half.car.speed>full.car.speed);
});

test('ハンドルを大きく切るほどスピードが落ち、短いブレーキで急停止しない',()=>{
 const p={...fresh3D('car'),carTuning:{maxSpeed:45/3.6}};
 const [straight,smallTurn,fullTurn,lightBrake]=Array.from({length:4},()=>create3D(p));
 for(const run of [straight,smallTurn,fullTurn,lightBrake])run.car.speed=12.5;
 tick(straight,p,.5,{z:-1,coast:true});
 tick(smallTurn,p,.5,{x:.3,z:-1,coast:true});
 tick(fullTurn,p,.5,{x:1,z:-1,coast:true});
 assert.ok(straight.car.speed>smallTurn.car.speed&&smallTurn.car.speed>fullTurn.car.speed);
 assert.ok(fullTurn.car.speed>0);
 tick(lightBrake,p,.08,{brake:true,coast:true});
 assert.ok(lightBrake.car.speed>11.8);
 tick(lightBrake,p,.5,{brake:true,coast:true});
 assert.ok(lightBrake.car.speed<8);
});

test('ハンドルをいっぱいに切っても高速ではゆるく曲がり、低速では小回りがきく',()=>{
 const p=fresh3D('car');p.carTuning={...DEFAULT_CAR_TUNING,maxSpeed:120/3.6};
 const slow=create3D(p),fast=create3D(p),dt=.02;
 slow.car.speed=3;fast.car.speed=16;
 for(const game of [slow,fast]){
  game.car.steering=.42;
  step3D(game,p,{x:1,z:-1},dt);
 }
 const slowYaw=Math.abs(slow.car.heading)/dt,fastYaw=Math.abs(fast.car.heading)/dt;
 assert.ok(slowYaw>.4&&slowYaw<1);
 assert.ok(fastYaw>0&&fastYaw<slowYaw);
 const corneringAcceleration=fastYaw*fast.car.speed;
 assert.ok(corneringAcceleration>10.5&&corneringAcceleration<12.5);
});

test('高速での曲がりやすさは120〜360km/hに効き、45km/hの小回りは変わらない',()=>{
 const base={...fresh3D('car'),worldSize:960};
 for(const kmh of [45,120,240,360]){
  const speed=kmh/3.6;
  const rates=CAR_TUNING.highSpeedSteering.map(highSpeedSteering=>{
   const p=validate3D(JSON.parse(JSON.stringify({...base,carTuning:{...DEFAULT_CAR_TUNING,maxSpeed:speed,highSpeedSteering}})));
   assert.equal(p.carTuning.highSpeedSteering,highSpeedSteering);
   const game=create3D(p);game.car.speed=speed;game.car.steering=.42;
   step3D(game,p,{x:1,z:-1},.02);
   return Math.abs(game.car.heading)/.02;
  });
  if(kmh===45)assert.ok(rates.every(rate=>rate===rates[0]));
  else assert.ok(rates[1]>rates[0]&&rates[2]>rates[1]);
 }
 const fast={...DEFAULT_CAR_TUNING,maxSpeed:240/3.6};
 assert.ok(Math.abs(carTurnRadius(fast.maxSpeed,fast)-55.1)<.2);
 for(const speed of [110,150]){
  assert.ok(Math.abs(carTurnRadius(speed/3.6,fast)-27)<.01);
 }
 for(const [saved,expected] of [[0,1.45],[1,1.6],[1.6,1.6]]){
  const upgraded=validate3D({...base,carTuning:{...fast,highSpeedSteering:saved}});
  assert.equal(upgraded.carTuning.highSpeedSteering,expected);
  assert.equal(validate3D(upgraded).carTuning.highSpeedSteering,expected);
 }
 assert.throws(()=>validate3D({...base,carTuning:{...fast,highSpeedSteering:2}}),/くるまのせってい/);
});

test('発進直後やバックでは車体がその場で回らず、進んだ距離に合わせて曲がる',()=>{
 const p=fresh3D('car');
 const headings=[];
 for(const direction of [-1,1]){
  const game=create3D(p);const start={...game.player};
  tick(game,p,.5,{x:1,brake:1,coast:true});
  assert.equal(game.car.heading,0);
  tick(game,p,.6,{x:1,z:direction*.25,coast:true});
  const turned=game.car.heading,travel=Math.hypot(game.player.x-start.x,game.player.z-start.z);
  assert.ok(travel>.15&&Math.abs(turned)>.02);
  assert.ok(Math.abs(turned)/travel<.28);
  headings.push(turned);
 }
 assert.ok(headings[0]<0&&headings[1]>0);
});

test('車のせっていは保存でき、速さ・加速・ハンドル・ブレーキに反映される',()=>{
 const base={...fresh3D('car'),worldSize:960};
 const tuning={maxSpeed:65/3.6,acceleration:10,steering:6,braking:32};
 const tuned=validate3D(JSON.parse(JSON.stringify({...base,carTuning:tuning})));
 assert.deepEqual(tuned.carTuning,tuning);
 for(const [oldSpeed,kmh] of [[8,30],[12,45],[18,65]]){
  assert.deepEqual(validate3D({...base,carTuning:{...tuning,maxSpeed:oldSpeed}}).carTuning,{...tuning,maxSpeed:kmh/3.6});
 }
 assert.throws(()=>validate3D({...base,carTuning:{...tuning,maxSpeed:101}}),/くるまのせってい/);
 assert.throws(()=>validate3D({...fresh3D(),carTuning:tuning}),/くるまのせってい/);
 const normal=create3D(base),fast=create3D(tuned);
 tick(normal,base,.5,{z:-1});tick(fast,tuned,.5,{z:-1});
 assert.ok(fast.car.speed>normal.car.speed);
 tick(normal,base,10,{z:-1});tick(fast,tuned,10,{z:-1});
 assert.ok(Math.abs(normal.car.actualSpeed*3.6-120)<1e-9);
 assert.ok(Math.abs(fast.car.actualSpeed*3.6-65)<1e-9);
 const gentle=create3D({...tuned,carTuning:{...tuning,steering:CAR_TUNING.steering[0]}});
 gentle.car.speed=fast.car.speed=8;
 tick(gentle,tuned,.3,{x:1,z:-1});tick(fast,tuned,.3,{x:1,z:-1});
 assert.ok(Math.abs(fast.car.heading)>Math.abs(gentle.car.heading));
 normal.car.speed=fast.car.speed=8;
 tick(normal,base,.1,{brake:true});tick(fast,tuned,.1,{brake:true});
 assert.ok(fast.car.speed<normal.car.speed);
});

test('これまでのよくまがると同じ効き方を、新しい標準とする',()=>{
 const base=fresh3D('car');
 const saved=steering=>validate3D({...base,carTuning:{...DEFAULT_CAR_TUNING,acceleration:4,steering}});
 assert.equal(create3D(base).car.tuning.steering,5);
 for(const steering of [2.4,3.2,4])assert.equal(saved(steering).carTuning.steering,5);
 assert.equal(saved(2.4).carTuning.acceleration,4);
 assert.equal(saved(1.6).carTuning.steering,1.6);
 assert.equal(saved(5).carTuning.steering,5);
 assert.equal(saved(6).carTuning.steering,6);
});

test('重い車は坂でゆっくり加速し、グリップの強い車はカーブで速度を保ちやすい',()=>{
 const base=fresh3D('car');
 const slope={...base,roads:[{id:'hill',width:12,closed:false,points:[{x:0,z:40},{x:0,y:15,z:-10}]}]};
 const light=validate3D({...slope,carTuning:{...DEFAULT_CAR_TUNING,mass:.75}});
 const heavy=validate3D({...slope,carTuning:{...DEFAULT_CAR_TUNING,mass:1.35}});
 const lighter=create3D(light),heavier=create3D(heavy);
 tick(lighter,light,1,{z:-1});tick(heavier,heavy,1,{z:-1});
 assert.ok(lighter.player.y>heavier.player.y&&heavier.player.y>0);
 assert.ok(lighter.car.speed>heavier.car.speed);

 const weak=create3D({...base,carTuning:{...DEFAULT_CAR_TUNING,grip:.72}});
 const strong=create3D({...base,carTuning:{...DEFAULT_CAR_TUNING,grip:1.24}});
 weak.car.speed=strong.car.speed=12.5;
 tick(weak,base,.5,{z:-1,x:1});tick(strong,base,.5,{z:-1,x:1});
 assert.ok(strong.car.speed>weak.car.speed);
 assert.ok(Math.abs(strong.car.heading)>Math.abs(weak.car.heading));
 tick(strong,base,.06,{z:-1});
 assert.ok(strong.car.steering>0&&strong.car.steering<.42);
 tick(strong,base,.2,{z:-1});
 assert.equal(strong.car.steering,0);
 assert.throws(()=>validate3D({...base,carTuning:{...DEFAULT_CAR_TUNING,grip:0}}),/くるまのせってい/);
});

test('F1の最高速に届き、１フレームでゲートや壁を通りすぎない',()=>{
 const maxSpeed=F1_TOP_SPEED_KMH/3.6;
 const carTuning={...DEFAULT_CAR_TUNING,maxSpeed,acceleration:10};
 const project=validate3D({...fresh3D('car'),worldSize:960,spawn:{x:0,y:0,z:465},carTuning});
 const oldProject={...project,carTuning:{...carTuning,maxSpeed:361.6/3.6}};
 assert.deepEqual(validate3D(oldProject).carTuning,carTuning);
 const fast=create3D(project);
 tick(fast,project,11,{z:-1});
 assert.ok(Math.abs(fast.car.actualSpeed*3.6-F1_TOP_SPEED_KMH)<1e-8);

 const gate=part('raceGate',0,0),wall=part('wall',0,0);
 for(const piece of [gate,wall]){
  const course={...project,objects:[piece],spawn:{x:0,y:0,z:2}};
  const run=create3D(course);
  run.car.speed=maxSpeed;
  step3D(run,course,{z:-1},.033);
  if(piece===gate)assert.equal(run.state,'won');
  else assert.ok(run.player.z>=wall.d/2+.9-1e-8);
 }
});

test('車は低い側からスロープを登り、続く床を走れる',()=>{
 const p=fresh3D('car');p.objects=[part('ramp',0,0),part('floor',0,-4)];p.objects[1].y=3;
 const g=create3D(p);
 let usedRamp=false,usedFloor=false;
 for(let i=0;i<160;i++){
  step3D(g,p,{z:-1},.02);
  assert.ok(!g.player.rampAirborne);
  if(g.player.supportId===p.objects[0].id&&g.player.y>1)usedRamp=true;
  if(g.player.supportId===p.objects[1].id&&g.player.y>3)usedFloor=true;
 }
 assert.ok(usedRamp);assert.ok(usedFloor);
});

test('スロープを勢いよく登ると、先端から上へ飛んで着地まで前進する',()=>{
 const p=fresh3D('car'),ramp=part('ramp',0,0);
 p.objects=[ramp];
 const g=create3D(p,{testSpawn:{x:0,y:0,z:6,heading:0}});
 g.car.speed=20;
 let started,peak=0;
 for(let i=0;i<108;i++){
  step3D(g,p,{z:-1,coast:true},.025);
  peak=Math.max(peak,g.player.y);
  if(!started&&g.player.rampAirborne){
   assert.ok(g.car.actualSpeed>=20);
   assert.ok(!g.player.grounded&&g.player.vy>4);
   assert.ok(g.player.y>=ramp.h);
   started={z:g.player.z};
  }
  if(started&&g.player.grounded)break;
 }
 assert.ok(started&&peak>ramp.h+1.5);
 assert.ok(g.player.grounded&&g.player.y<.01);
 assert.ok(g.player.z<started.z-12);
});

test('ダッシュ床を踏んだ車だけが加速し、別の高さからは反応しない',()=>{
 const p=fresh3D('car'),pad=part('dashPad',2,0);
 p.objects=[pad];
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 assert.equal(saved.objects[0].type,'dashPad');
 const over=create3D(saved,{testSpawn:{x:2,y:0,z:5,heading:0}});
 const inside=create3D(saved,{testSpawn:{x:-2,y:0,z:5,heading:0}});
 over.car.speed=inside.car.speed=20;
 for(let i=0;i<23;i++)for(const g of [over,inside])step3D(g,saved,{z:-1},.025);
 assert.ok(over.car.dashPadTime>0&&over.car.speed>inside.car.speed+3);
 assert.ok(!inside.car.dashPadTime);
 const bridge={...saved,roads:[{id:'bridge',width:8,closed:false,points:[{x:2,y:4,z:18},{x:2,y:4,z:-18}]}]};
 const above=create3D(bridge,{testSpawn:{x:2,y:4,z:5,heading:0}});
 above.car.speed=20;
 for(let i=0;i<23;i++)step3D(above,bridge,{z:-1},.025);
 assert.equal(above.player.y,4);
 assert.ok(!above.car.dashPadTime);
});

test('成立したレースの走行中だけ草地と砂地で減速し、上を通る道路は路面と判定しない',()=>{
 const p=fresh3D('car');
 p.roads=[
  {id:'flat',width:8,closed:false,points:[{x:0,z:50},{x:0,z:-50}]},
  {id:'overhead',width:8,closed:false,points:[{x:20,y:10,z:50},{x:20,y:10,z:-50}]}
 ];
 p.terrain=Object.fromEntries([-5,-4,-3,-2,-1,0,1,2,3,4,5].map(z=>['4,'+z,-1]));
 p.water={};
 const gates=(finishX,finishY)=>[
  fitRaceGate({...part('raceGate'),gateRole:'start'},p.roads,{x:0,y:0,z:45}),
  fitRaceGate({...part('raceGate'),gateRole:'finish'},p.roads,{x:finishX,y:finishY,z:-40})
 ];
 const race={...p,objects:gates(0,0)},disconnected={...p,objects:gates(20,10)};
 const drive=(project,x,y,{test=false,racing=false}={})=>{
  const pose={x,y,z:45,heading:0};
  const g=create3D(project,test?{testSpawn:pose}:undefined);
  tick(g,project,3.1,{});
  assert.equal(g.race?.startedAt!=null,racing);
  Object.assign(g.player,pose);
  g.car.speed=20;
  tick(g,project,2,{z:-1});
  assert.equal(g.player.y,y);
  return g.car.speed;
 };
 const paved=drive(race,0,0,{racing:true}),grass=drive(race,20,0,{racing:true}),sand=drive(race,40,-1,{racing:true});
 assert.ok(paved>grass+4&&grass>sand+3);
 assert.equal(drive(p,20,0),paved);
 assert.equal(drive(disconnected,20,0),paved);
 assert.equal(drive(race,40,-1,{test:true}),paved);
});

test('高い道路から落ちると路面に戻り、同じレースでゴールできる',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'ridge',width:8,closed:false,points:[{x:0,y:12,z:12},{x:0,y:12,z:-35}]}];
 p.objects=[
  fitRaceGate({...part('raceGate'),gateRole:'start'},p.roads,{x:0,y:12,z:0}),
  fitRaceGate({...part('raceGate'),gateRole:'finish'},p.roads,{x:0,y:12,z:-28})
 ];
 const g=create3D(p);
 tick(g,p,3.1,{});
 const started=g.race.startedAt;
 assert.ok(started!==null);
 g.car.heading=Math.PI;
 g.car.speed=14;
 for(let i=0;i<175&&!g.message;i++)step3D(g,p,{z:-1},.02);
 assert.equal(g.message,'コースにもどったよ');
 assert.equal(g.player.y,12);
 assert.ok(g.player.z>5&&g.player.z<11);
 assert.equal(g.car.speed,0);
 assert.equal(g.car.actualSpeed,0);
 assert.equal(g.race.startedAt,started);
 assert.equal(g.car.nextGate,1);
 assert.equal(g.state,'playing');
 g.car.heading=0;
 tick(g,p,5,{z:-1});
 assert.equal(g.state,'won');
 assert.ok(g.race.playerFinishedAt>started+2);
});

test('崖から川に落ちると復帰し、小さな段差では草地を走り続ける',()=>{
 const p=fresh3D('car');
 p.terrain={'0,-1':-3,'0,-2':-3,'0,-3':-3,'0,-4':-3,'1,-1':-3,'1,-2':-3,'1,-3':-3,'1,-4':-3};
 p.water=Object.fromEntries(Object.keys(p.terrain).map(key=>[key,1]));
 const drive=(x,y)=>{
  p.roads=[{id:'ledge',width:8,closed:false,points:[{x,y,z:14},{x,y,z:0}]}];
  const g=create3D(p,{testSpawn:{x,y,z:5,heading:0}});
  g.car.speed=12;
  for(let i=0;i<125&&!g.message;i++)step3D(g,p,{z:-1},.02);
  return g;
 };
 const water=drive(3,9),grass=drive(-15,1);
 assert.equal(water.message,'コースにもどったよ');
 assert.equal(water.player.y,9);
 assert.equal(grass.message,'');
 assert.equal(grass.player.y,0);
 assert.ok(grass.player.z<-8);
});

test('CPUが空いた外側のラインに移ってダッシュ床を踏む',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'turn',width:8,closed:false,points:[{x:-42,z:0},{x:0,z:0},{x:22,z:-22},{x:22,z:-58}]}];
 p.rivals=[{speed:.9,corner:1.25}];
 p.objects=[fitRaceGate({...part('raceGate'),gateRole:'start'},p.roads,{x:-34,y:0,z:0}),
  fitRaceGate({...part('raceGate'),gateRole:'finish'},p.roads,{x:22,y:0,z:-44}),part('dashPad',19,-16)];
 const g=create3D(validate3D(p)),rival=g.town.rivals[0],inside=rival.path;
 g.player.z=30;
 for(let i=0;i<480&&!rival.dashPadTime;i++)step3D(g,p,{coast:true},.025);
 assert.ok(rival.path!==inside&&rival.dashPadTime>0);
 const speed=rival.speed;
 step3D(g,p,{coast:true},.025);
 assert.ok(rival.speed>speed+.25);
});

test('アイテムボックスのダッシュは１つだけ持ち、使う操作まで取っておける',()=>{
 const p=fresh3D('car'),first=part('itemBox',0,4),second=part('itemBox',0,0);
 p.roads=[{id:'straight',width:8,closed:false,points:[{x:0,z:50},{x:0,z:-50}]}];
 p.objects=[first,second];
 const saved=validate3D(JSON.parse(JSON.stringify(p)));
 const g=create3D(saved,{testSpawn:{x:0,y:0,z:8,heading:0},itemRandom:()=>0});
 g.car.speed=12;
 tick(g,saved,.8,{z:-1});
 assert.ok(g.player.z<-1);
 assert.equal(g.car.heldItem,'dash');
 assert.ok(g.itemBoxReadyAt.get(first.id)>g.time);
 assert.equal(g.itemBoxReadyAt.has(second.id),false);
 assert.equal(g.car.dashPadTime,undefined);
 const speed=g.car.speed;
 step3D(g,saved,{z:-1,useItem:true},.02);
 assert.equal(g.car.heldItem,null);
 assert.ok(g.car.dashPadTime>0&&g.car.speed>speed+.3);
 tick(g,saved,3.1,{brake:1});
 Object.assign(g.player,{x:0,y:0,z:8});
 g.car.speed=12;
 tick(g,saved,.4,{z:-1});
 assert.equal(g.car.heldItem,'dash');
 assert.ok(g.itemBoxReadyAt.get(first.id)>g.time);
 const underBox=create3D(saved,{testSpawn:{x:first.x,y:first.y,z:first.z,heading:0},itemRandom:()=>0});
 tick(underBox,saved,.1,{});
 assert.equal(underBox.car.heldItem,undefined);
 tick(underBox,saved,.1,{z:-1});
 assert.equal(underBox.car.heldItem,'dash');
});

test('CPUも同じアイテムボックスを拾い、少し待ってから直線でダッシュする',()=>{
 const p=fresh3D('car'),box=part('itemBox',0,8);
 p.roads=[{id:'straight',width:4,closed:false,points:[{x:0,z:55},{x:0,z:-55}]}];
 p.objects=[
  fitRaceGate({...part('raceGate'),gateRole:'start'},p.roads,{x:0,y:0,z:28}),
  fitRaceGate({...part('raceGate'),gateRole:'finish'},p.roads,{x:0,y:0,z:-45}),
  box
 ];
 p.rivals=[{speed:.9,corner:1}];
 const g=create3D(validate3D(p),{itemRandom:()=>0}),rival=g.town.rivals[0];
 g.player.x=15;
 for(let i=0;i<475&&!rival.heldItem;i++)step3D(g,p,{},.02);
 assert.equal(rival.heldItem,'dash');
 assert.ok(g.itemBoxReadyAt.get(box.id)>g.time);
 const rivalPickup=g.time;
 Object.assign(g.player,{x:0,y:0,z:12});
 g.car.speed=13;
 tick(g,p,.38,{z:-1});
 assert.equal(g.car.heldItem,undefined);
 assert.equal(rival.heldItem,'dash');
 for(let i=0;i<90&&rival.heldItem;i++)step3D(g,p,{brake:1},.02);
 assert.equal(rival.heldItem,null);
 assert.ok(rival.dashPadTime>.8);
 assert.ok(g.time-rivalPickup>=.84);
});

test('同じ箱から別のアイテムを拾え、すべるアイテムは後ろに置いて使う',()=>{
 const p=fresh3D('car'),box=part('itemBox',0,0);
 p.roads=[{id:'bridge',width:8,closed:false,points:[{x:0,y:8,z:45},{x:0,y:8,z:-45}]}];
 box.y=8;
 p.objects=[box];
 const draws=[.9,.1];
 const g=create3D(validate3D(p),{testSpawn:{x:0,y:8,z:5,heading:0},itemRandom:()=>draws.shift()});
 g.car.speed=12;
 tick(g,p,.6,{z:-1});
 assert.equal(g.car.heldItem,'slick');
 assert.equal(g.raceSlicks.length,0);
 const before=g.player.z;
 step3D(g,p,{useItem:true,brake:1},.02);
 assert.equal(g.car.heldItem,null);
 const [slick]=g.raceSlicks;
 assert.ok(slick.z>before+2);
 assert.equal(slick.y,8);
 assert.equal(g.car.dashPadTime,undefined);
 const lower={heading:0,speed:15};
 assert.equal(hitRaceSlick(g,lower,{x:0,y:0,z:slick.z+2},{x:0,y:0,z:slick.z-2},g.time),false);
 assert.equal(hitRaceSlick(g,g.car,{x:0,y:8,z:slick.z+2},{x:0,y:8,z:slick.z-2},g.time),false);
 tick(g,p,3.1,{brake:1});
 Object.assign(g.player,{x:0,y:8,z:5});
 g.car.speed=12;
 tick(g,p,.65,{z:-1});
 assert.equal(g.car.heldItem,'dash');
 assert.equal(g.raceSlicks.length,0);
 assert.ok(g.car.slickUntil>g.time&&g.car.speed>0);
});

test('CPUは後続が近づいてからすべるアイテムを置き、プレイヤーもCPUも踏むと減速する',()=>{
 const p=fresh3D('car'),box=part('itemBox',0,16);
 p.roads=[{id:'straight',width:4,closed:false,points:[{x:0,z:55},{x:0,z:-55}]}];
 p.objects=[
  fitRaceGate({...part('raceGate'),gateRole:'start'},p.roads,{x:0,y:0,z:36}),
  fitRaceGate({...part('raceGate'),gateRole:'finish'},p.roads,{x:0,y:0,z:-48}),box
 ];
 p.rivals=[{speed:.9,corner:1}];
 const g=create3D(validate3D(p),{itemRandom:()=>1}),rival=g.town.rivals[0];
 g.player.x=14;
 for(let i=0;i<450&&!rival.heldItem;i++)step3D(g,p,{},.02);
 assert.equal(rival.heldItem,'slick');
 tick(g,p,1,{});
 assert.equal(rival.heldItem,'slick');
 assert.equal(g.raceSlicks.length,0);
 Object.assign(g.player,{x:0,z:rival.z+6});
 g.car.speed=17;
 for(let i=0;i<30&&!g.raceSlicks.length;i++)step3D(g,p,{z:-1},.02);
 assert.equal(rival.heldItem,null);
 assert.equal(g.raceSlicks[0].owner,rival);
 for(let i=0;i<30&&g.raceSlicks.length;i++)step3D(g,p,{z:-1},.02);
 assert.equal(g.message,'すべった！');
 assert.ok(g.car.speed>0&&g.car.speed<17);
 const ahead=rival.z-5;
 Object.assign(g.player,{x:0,z:ahead});g.car.heldItem='slick';
 step3D(g,p,{useItem:true},.02);
 const speed=rival.speed;
 for(let i=0;i<35&&!rival.slickUntil;i++)step3D(g,p,{z:-1},.02);
 assert.ok(rival.slickUntil>g.time&&rival.speed>0&&rival.speed<speed);
});

test('ゲートの順ばんを入れ替えられ、飛ばすとクリアにならない',()=>{
 const p=fresh3D('car'),later=part('raceGate',0,4),first=part('raceGate',0,0);
 p.objects=[later,first];moveRaceGate(p.objects,first,1);
 assert.equal(first.gateOrder,1);assert.equal(later.gateOrder,2);
 const g=create3D(validate3D(p));tick(g,p,1.65,{z:-1});
 assert.equal(g.car.nextGate,1);assert.equal(g.state,'playing');
 Object.assign(g.player,{x:0,y:0,z:3,vy:0,grounded:true});g.car.speed=0;
 tick(g,p,1,{z:1});assert.equal(g.car.nextGate,2);assert.equal(g.state,'won');
});


test('タイヤの転がる角度を変えても車軸の向きは変わらず、前輪だけがハンドルで向きを変える',()=>{
 const model=makeCarModel();
 const axis=wheel=>new Vector3(0,1,0).applyQuaternion(wheel.getWorldQuaternion(new Quaternion()));
 const axles=model.userData.wheels;
 updateCarModel(model,{wheelAngle:0,steering:0});
 const before=axles.map(({wheel})=>axis(wheel));
 updateCarModel(model,{wheelAngle:-1.5,steering:0});
 axles.forEach(({wheel},index)=>{
  assert.ok(before[index].distanceTo(new Vector3(1,0,0))<1e-10);
  assert.ok(axis(wheel).distanceTo(before[index])<1e-10);
 });
 updateCarModel(model,{wheelAngle:-2,steering:.4});
 axles.forEach(({wheel,front},index)=>assert.equal(axis(wheel).distanceTo(before[index])>.1,front));
});


test('ブレーキを踏むと停車中でも後ろのランプが点灯し、離すと戻る',()=>{
 const model=makeCarModel(),other=makeCarModel(),car={speed:0,wheelAngle:0,steering:0};
 const lights=model.userData.brakeLights;
 assert.equal(lights.length,2);
 const off=lights[0].material;
 updateCarModel(model,car,true);
 assert.ok(lights.every(light=>light.material.isMeshBasicMaterial&&light.material!==off));
 assert.equal(other.userData.brakeLights[0].material,off);
 updateCarModel(model,car,false);
 assert.ok(lights.every(light=>light.material===off));
});

test('くるまの形と色は作品に保存され、各モデルで同じ車輪とブレーキランプが動く',()=>{
 const base=fresh3D('car');
 assert.equal(validate3D(base).carAppearance,undefined);
 for(const body of Object.keys(CAR_BODY_STYLES)){
  const look={body,paint:'#cb3b49'};
  const project=validate3D(JSON.parse(JSON.stringify({...base,carAppearance:look})));
  assert.deepEqual(project.carAppearance,look);
  assert.deepEqual(create3D(project).car.tuning,create3D(base).car.tuning);
  const model=makeCarModel(project.carAppearance);
  assert.equal(model.children[0].material.color.getHexString(),'cb3b49');
  const car={wheelAngle:1,steering:.3};
  updateCarModel(model,car,true);
  assert.equal(model.userData.wheels.length,body==='bike'?2:body==='carrier'?8:4);
  assert.ok(model.userData.wheels.every(({wheel,steering,front,radius})=>Math.abs(wheel.rotation.y-.36/radius)<.0001&&steering.rotation.y===(front?-.3:0)));
  const rollers=model.userData.trackRollers;
 assert.equal(rollers.length,isTrackedCarBody(body)?8:0);
  assert.ok(rollers.every(({roller})=>roller.rotation.x===4));
  if(rollers.length)assert.ok(model.userData.wheels.every(({steering})=>steering.rotation.y===0));
  assert.ok(model.userData.brakeLights.every(light=>light.material.isMeshBasicMaterial));
 }
 assert.throws(()=>validate3D({...base,carAppearance:{body:'unknown',paint:'#cb3b49'}}),/くるまのみため/);
 assert.throws(()=>validate3D({...base,carAppearance:{body:'sport',paint:'#000000'}}),/くるまのみため/);
});

test('スタートとバイクのタイヤを保存し、ためし乗りは別の場所から始められる',()=>{
 const project=fresh3D('car');
 project.roads=[{id:'slope',width:8,closed:false,points:[{x:0,z:0,y:2},{x:40,z:0,y:6}]}];
 project.carStart={x:20,z:1,y:4,heading:Math.PI/2,roadId:'slope'};
 project.carAppearance={body:'bike',paint:'#7563db',tireStyle:'trail',tireSize:'large'};
 const saved=validate3D(JSON.parse(JSON.stringify(project)));
 const run=create3D(saved);
 assert.ok(Math.abs(run.player.y-4)<.001);
 assert.equal(run.player.x,20);assert.equal(run.player.z,1);assert.equal(run.car.heading,Math.PI/2);
 assert.equal(create3D(saved,{testSpawn:{x:9,y:0,z:11,heading:0}}).player.x,9);
 const bike=makeCarModel(saved.carAppearance),standard=makeCarModel({...saved.carAppearance,tireStyle:'street',tireSize:'regular'});
 assert.equal(bike.userData.wheels.length,2);
 assert.ok(bike.userData.wheels[0].radius>standard.userData.wheels[0].radius);
 assert.ok(bike.userData.wheels[0].wheel.children.length>standard.userData.wheels[0].wheel.children.length);
});

test('前輪と後輪は別々に設定でき、従来のタイヤ設定も引き継ぐ',()=>{
 const base=fresh3D('car');
 const appearance={body:'sport',paint:'#7563db',size:'vehicle',tireSize:'small',tireStyle:'slick',rearTireSize:'large',rearTireStyle:'trail'};
 const loaded=validate3D(JSON.parse(JSON.stringify({...base,carAppearance:appearance})));
 assert.deepEqual(loaded.carAppearance,appearance);
 const {wheels}=makeCarModel(loaded.carAppearance).userData;
 const front=wheels.find(wheel=>wheel.front),rear=wheels.find(wheel=>!wheel.front);
 assert.ok(rear.radius>front.radius);
 assert.ok(rear.wheel.children.length>front.wheel.children.length);
 assert.throws(()=>validate3D({...base,carAppearance:{...appearance,frontTireSize:'invalid'}}),/くるまのみため/);
});

test('キャタピラは選んだ側だけに付き、バイクと8輪キャリアでタイヤと組み合わせられる',()=>{
 const base=fresh3D('car');
 for(const body of ['bike','carrier']){
  for(const size of ['shared','vehicle']){
   const appearance={body,size,paint:'#7563db',frontTireStyle:'trail',rearTireStyle:'track'};
   const saved=validate3D(JSON.parse(JSON.stringify({...base,carAppearance:appearance})));
   assert.deepEqual(saved.carAppearance,appearance);
   const model=makeCarModel(saved.carAppearance,{rider:true});
   const {wheels,convertedTracks}=model.userData;
   assert.equal(wheels.filter(({wheel})=>wheel.visible).length,body==='bike'?1:4);
   assert.ok(wheels.every(({wheel,front})=>wheel.visible===front));
   assert.equal(convertedTracks.length,2);
   const before=convertedTracks.map(({mesh})=>mesh.instanceMatrix.array.slice());
   updateCarModel(model,{steering:.2,wheelAngle:1});
   convertedTracks.forEach(({mesh},i)=>assert.notDeepEqual(mesh.instanceMatrix.array,before[i]));
  }
 }
});

test('戦車は同じ車体のまま8輪に変更でき、以前の作品はキャタピラで開く',()=>{
 const base=fresh3D('car');
 for(const body of ['tank','tiger2']){
  for(const size of ['shared','vehicle']){
   const legacy={body,size,paint:'#7563db'};
   const tracked=makeCarModel(validate3D({...base,carAppearance:legacy}).carAppearance);
   assert.equal(tracked.userData.tracked,true);
   const appearance={...legacy,tankRunningGear:'wheels',frontTireStyle:'track'};
   const saved=validate3D(JSON.parse(JSON.stringify({...base,carAppearance:appearance})));
   assert.deepEqual(saved.carAppearance,appearance);
   const wheeled=makeCarModel(saved.carAppearance);
   const {wheels,trackRollers,convertedTracks}=wheeled.userData;
   assert.equal(wheels.length,8);
   assert.equal(wheels.filter(({front})=>front).length,4);
   assert.ok(wheels.every(({wheel})=>wheel.visible));
   assert.equal(trackRollers.length,0);
   assert.equal(convertedTracks,undefined);
   assert.equal(new Box3().setFromObject(wheeled,true).max.y,new Box3().setFromObject(tracked,true).max.y);
   updateCarModel(wheeled,{steering:.24,wheelAngle:1});
   assert.ok(wheels.every(({front,steering})=>steering.rotation.y===(front?-.24:0)));
   assert.equal(makeCarModel({...appearance,tankRunningGear:'tracks'}).userData.tracked,true);
  }
 }
});

test('おなじおおきさのF1ではタイヤの設定が同じとき前後の径がそろう',()=>{
 const appearance={body:'formula',paint:'#7563db',size:'shared'};
 const tires=options=>makeCarModel({...appearance,...options}).userData.wheels;
 const front=({front})=>front,rear=wheel=>!wheel.front;
 for(const tireSize of ['small','regular','large']){
  const wheels=tires({tireSize});
  assert.equal(new Set(wheels.map(wheel=>wheel.radius)).size,1);
  assert.ok(wheels.find(rear).width>wheels.find(front).width);
 }
 const large=tires({tireSize:'large'})[0],regular=tires({tireSize:'regular'})[0];
 assert.ok(large.radius>regular.radius);
 for(const [frontTireSize,rearTireSize] of [['large','regular'],['regular','large']]){
  const wheels=tires({frontTireSize,rearTireSize});
  assert.equal(wheels.find(front).radius,frontTireSize==='large'?large.radius:regular.radius);
  assert.equal(wheels.find(rear).radius,rearTireSize==='large'?large.radius:regular.radius);
 }
});

test('ホイールのスポークの太さは前後別に保存でき、タイヤの径を変えない',()=>{
 const base=fresh3D('car');
 const appearance={body:'sport',paint:'#7563db',size:'vehicle',spokeWidth:'thin',rearSpokeWidth:'wide'};
 const loaded=validate3D(JSON.parse(JSON.stringify({...base,carAppearance:appearance})));
 assert.deepEqual(loaded.carAppearance,appearance);
 const {wheels}=makeCarModel(loaded.carAppearance).userData;
 const front=wheels.find(wheel=>wheel.front),rear=wheels.find(wheel=>!wheel.front);
 assert.equal(front.radius,rear.radius);
 const standard=makeCarModel({...appearance,spokeWidth:'regular'}).userData.wheels.find(wheel=>wheel.front);
 const standardCount=standard.wheel.children[2].geometry.index.count;
 // Each added spoke contributes two triangles to the shared center geometry.
 assert.deepEqual([front,rear].map(({wheel})=>wheel.children[2].geometry.index.count-standardCount),[4*6,-3*6]);
 const fineAndWire={...appearance,spokeWidth:'fine',rearSpokeWidth:'wire'};
 const {wheels:updatedWheels}=makeCarModel(validate3D(JSON.parse(JSON.stringify({...base,carAppearance:fineAndWire}))).carAppearance).userData;
 const [fine,wire]=[true,false].map(front=>updatedWheels.find(wheel=>wheel.front===front).wheel.children[2].geometry);
 assert.deepEqual([fine.index.count-standardCount,wire.index.count-standardCount],[10*6,24*6]);
 assert.ok(wire.attributes.position.array.some((position,i)=>i%3===2&&position>0));
 assert.throws(()=>validate3D({...base,carAppearance:{...appearance,rearSpokeWidth:'invalid'}}),/くるまのみため/);
});

test('車体・スポーク・リムで同じ種類の色を選べ、追加色を保存して描画できる',()=>{
 const bodyNames=Object.values(CAR_PAINTS),wheelNames=Object.values(CAR_WHEEL_COLORS);
 assert.equal(new Set(bodyNames).size,bodyNames.length);
 assert.deepEqual(bodyNames.sort(),wheelNames.sort());
 const look={body:'sport',paint:'#946649',frontWheelFaceColor:'#e16fa1',frontWheelRimColor:'#69c5df',rearWheelFaceColor:'#42976d'};
 const saved=validate3D(JSON.parse(JSON.stringify({...fresh3D('car'),carAppearance:look})));
 assert.deepEqual(saved.carAppearance,look);
 const model=makeCarModel(saved.carAppearance);
 assert.equal(model.children[0].material.color.getHexString(),'946649');
 for(const {front,wheel} of model.userData.wheels){
  const colored=new Set();
  wheel.traverse(part=>{
   for(const material of [part.material].flat())if(material?.color)colored.add(material.color.getHexString());
  });
  assert.ok(front?colored.has('e16fa1')&&colored.has('69c5df'):colored.has('42976d'));
 }
});

test('ホワイトリボンとリム・スポークの色を前後別に保存して描画する',()=>{
 const project=fresh3D('car');
 const look={body:'sport',size:'vehicle',paint:'#7563db',frontTireStyle:'whitewall',
  wheelFaceColor:'#c9a25d',wheelRimColor:'#aabbd2',rearWheelFaceColor:'#303238',rearWheelRimColor:'#c52f3f'};
 const saved=validate3D(JSON.parse(JSON.stringify({...project,carAppearance:look}))).carAppearance;
 assert.deepEqual(saved,look);
 const {wheels}=makeCarModel(saved).userData;
 const front=wheels.find(wheel=>wheel.front),rear=wheels.find(wheel=>!wheel.front);
 assert.deepEqual(front.wheel.children[2].material.map(m=>m.color.getHexString()),['aabbd2','c9a25d']);
 const [rearRim,rearSpokes]=rear.wheel.children[2].material;
 assert.equal(rearRim.color.getHexString(),'c52f3f');
 const rearRecess=rear.wheel.children[1].material;
 const luminance=({r,g,b})=>.2126*r+.7152*g+.0722*b;
 assert.ok((luminance(rearSpokes.color)+.05)/(luminance(rearRecess.color)+.05)>2);
 assert.ok(rearSpokes.roughness<rearRecess.roughness);
 assert.deepEqual(front.wheel.children[2].geometry.groups.map(group=>group.materialIndex),[0,1]);
 assert.ok(front.wheel.children.some(mesh=>mesh.geometry.type==='RingGeometry'));
 assert.ok(rear.wheel.children.every(mesh=>mesh.geometry.type!=='RingGeometry'));
 assert.throws(()=>validate3D({...project,carAppearance:{...look,wheelFaceColor:'invalid'}}),/くるまのみため/);
});

test('スポークのおくのあかるさを前後で変えても、まっくろのスポークは同じ色で描く',()=>{
 const project=fresh3D('car');
 const look={body:'sport',paint:'#7563db',wheelFaceColor:'#151619',wheelRecess:'medium',rearWheelRecess:'light'};
 const saved=validate3D(JSON.parse(JSON.stringify({...project,carAppearance:look}))).carAppearance;
 assert.deepEqual(saved,look);
 const {wheels}=makeCarModel(saved).userData;
 const front=wheels.find(wheel=>wheel.front).wheel,rear=wheels.find(wheel=>!wheel.front).wheel;
 assert.ok(rear.children[1].material.color.r>front.children[1].material.color.r);
 for(const wheel of [front,rear])assert.equal(wheel.children[2].material[1].color.getHexString(),'151619');
 assert.throws(()=>validate3D({...project,carAppearance:{...look,wheelRecess:'invalid'}}),/くるまのみため/);
});

test('左右のホイールでワイヤーが最前面、すき間には奥の面が見える',()=>{
 const model=makeCarModel({body:'formula',size:'vehicle',paint:'#7563db',tireStyle:'whitewall',
  spokeWidth:'wire',wheelFaceColor:'#151619',wheelRecess:'light'});
 model.updateMatrixWorld(true);
 const spoke=carSpokeLayout('wire')[0];
 const mid=spoke.reduce(([x,y],[sx,sy])=>[x+sx/4,y+sy/4],[0,0]);
 for(const {wheel,radius} of model.userData.wheels){
  const [ ,recess,face]=wheel.children;
  const hitsAt=(x,y)=>{
   const origin=face.localToWorld(new Vector3(x,y,2));
   const target=face.localToWorld(new Vector3(x,y,0));
   return new Raycaster(origin,target.sub(origin).normalize()).intersectObjects(wheel.children);
  };
  const hits=hitsAt(...mid);
  assert.equal(hits[0].object,face);
  const behind=hits.find(hit=>hit.object===recess);
  assert.ok(behind.distance-hits[0].distance>radius*.09);
  assert.ok(Array.from({length:32},(_,i)=>i*Math.PI/16).some(angle=>
   hitsAt(Math.sin(angle)*.56,Math.cos(angle)*.56)[0]?.object===recess));
 }
});

test('どのホイール色でも、明るさ設定は奥の面だけを変える',()=>{
 const colors=Object.keys(CAR_WHEEL_COLORS);
 const recessByLevel=new Map();
 for(const [index,color] of colors.entries()){
  const rim=colors[(index+1)%colors.length];
  const makeWheel=wheelRecess=>makeCarModel({body:'formula',paint:'#7563db',tireStyle:'slick',
   wheelFaceColor:color,wheelRimColor:rim,wheelRecess}).userData.wheels[0].wheel;
  const [dark,medium,light]=['dark','medium','light'].map(level=>{
   const [,recess,face]=makeWheel(level).children;
   if(!recessByLevel.has(level))recessByLevel.set(level,recess.material);
   assert.equal(recess.material,recessByLevel.get(level));
   return face;
  });
  for(const face of [medium,light]){
   assert.deepEqual(face.material,dark.material);
   assert.equal(face.geometry,dark.geometry);
   assert.equal(face.position.y,dark.position.y);
  }
 }
 assert.equal(new Set(recessByLevel.values()).size,3);
});

test('走っているときにドリフトを押して曲がると横すべりし、はなすとおさまる',()=>{
 const ordinary=create3D(fresh3D('car')).car,drift=structuredClone(ordinary);
 ordinary.speed=drift.speed=16;
 for(let i=0;i<16;i++){
  carMotion(ordinary,{x:1,coast:true},true,.02);
  carMotion(drift,{x:1,drift:true,coast:true},true,.02);
 }
 assert.ok(drift.drifting&&drift.slip>.15);
 assert.ok(Math.abs(drift.heading)>Math.abs(ordinary.heading));
 for(let i=0;i<16;i++)carMotion(drift,{x:1,coast:true},true,.02);
 assert.equal(drift.drifting,false);assert.equal(drift.slip,0);
});

test('ドリフトの途中では加速せず、ためてからはなすと短いダッシュになる',()=>{
 const charged=create3D(fresh3D('car')).car;
 charged.speed=23;
 const turn={x:1,z:-1,drift:true};
 for(let i=0;i<14;i++)carMotion(charged,turn,true,.025);
 assert.ok(charged.driftCharge>0&&charged.driftCharge<1);
 const short=structuredClone(charged);
 carMotion(short,{z:-1},true,.025);
 assert.equal(short.turboTime,0);
 for(let i=0;i<22;i++)carMotion(charged,turn,true,.025);
 assert.equal(charged.driftCharge,1);
 assert.equal(charged.turboTime,0);
 const normal=structuredClone(charged);
 normal.driftCharge=0;
 for(let i=0;i<16;i++){
  carMotion(charged,{z:-1},true,.025);
  carMotion(normal,{z:-1},true,.025);
 }
 assert.ok(charged.turboTime>0);
 assert.ok(charged.speed>normal.speed+3);
 assert.equal(charged.driftCharge,0);
 for(let i=0;i<30;i++)carMotion(charged,{z:-1},true,.025);
 assert.equal(charged.turboTime,0);
});

test('ブレーキ・バック・空中でドリフトをやめてもダッシュは出ない',()=>{
 const car=create3D(fresh3D('car')).car;
 car.speed=20;
 for(let i=0;i<36;i++)carMotion(car,{x:1,z:-1,drift:true},true,.025);
 assert.equal(car.driftCharge,1);
 for(const [input,grounded] of [[{brake:1},true],[{z:1},true],[{z:-1},false]]){
  const canceled=structuredClone(car);
  carMotion(canceled,input,grounded,.025);
  assert.equal(canceled.turboTime,0);
  assert.equal(canceled.driftCharge,0);
 }
 carMotion(car,{z:-1},true,.025);
 assert.ok(car.turboTime>0);
 carMotion(car,{brake:1},true,.025);
 assert.equal(car.turboTime,0);
});

test('保存したドリフトのため時間・強さ・長さが別々に効き、以前の設定も読み込める',()=>{
 const project=fresh3D('car');
 const {driftChargeSeconds,driftTurboSeconds,driftTurboPower,...legacy}=DEFAULT_CAR_TUNING;
 const old=create3D(validate3D({...project,carTuning:legacy})).car;
 assert.deepEqual(old.tuning,DEFAULT_CAR_TUNING);
 const tuned=(settings)=>{
  const carTuning={...legacy,...settings};
  const saved=validate3D(JSON.parse(JSON.stringify({...project,carTuning})));
  assert.deepEqual(saved.carTuning,carTuning);
  const {car}=create3D(saved);
  car.speed=24;
  return car;
 };
 const quick=tuned({driftChargeSeconds:.4,driftTurboSeconds:.35,driftTurboPower:.65});
 const strong=tuned({driftChargeSeconds:.4,driftTurboSeconds:1.3,driftTurboPower:1.6});
 const slow=tuned({driftChargeSeconds:1.2});
 const off=tuned({driftTurboPower:0});
 for(let i=0;i<22;i++)for(const car of [quick,strong,slow,off])
  carMotion(car,{x:1,z:-1,drift:true},true,.025);
 assert.equal(quick.driftCharge,1);
 assert.ok(slow.driftCharge<.5);
 assert.ok(off.drifting);
 assert.equal(off.driftCharge,0);
 for(const car of [quick,strong,slow,off])carMotion(car,{z:-1},true,.025);
 assert.ok(strong.speed>quick.speed);
 assert.equal(quick.turboTime,.35-.025);
 assert.equal(strong.turboTime,1.3-.025);
 assert.equal(slow.turboTime,0);
 assert.equal(off.turboTime,0);
});

test('ティーガーⅡの履帯は前後の曲がりと横から見える上側が車体に隠れない',()=>{
 const model=makeCarModel({body:'tiger2',paint:'#7563db',size:'vehicle'});
 model.updateMatrixWorld(true);
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const ray=new Raycaster(new Vector3(side*1.58,.83,end*5),new Vector3(0,0,-end));
   assert.equal(ray.intersectObject(model,true)[0]?.object.geometry.type,'ExtrudeGeometry');
  }
  const ray=new Raycaster(new Vector3(side*3,1.214,0),new Vector3(-side,0,0));
  assert.equal(ray.intersectObject(model,true)[0]?.object.geometry.type,'ExtrudeGeometry');
 }
});

test('車種のおおきさは見た目と壁・柵の当たり判定に反映される',()=>{
 const base=fresh3D('car'),paint='#7563db',wall=part('wall',0,0);
 const referenceSizes={compact:[4.375,1.79,1.46,2.64],sport:[3.915,1.735,1.235,2.31],pickup:[5.34,1.855,1.8,3.085]};
 for(const body of Object.keys(CAR_BODY_STYLES)){
  const look={body,paint,size:'vehicle'},dims=carDimensions(look);
  const model=makeCarModel(look),bounds=new Box3().setFromObject(model,true),size=bounds.getSize(new Vector3());
  assert.ok(Math.abs(size.x-dims.width)<.001&&Math.abs(size.y-dims.height)<.001&&Math.abs(size.z-dims.length)<.001,body);
  assert.ok(Math.abs(bounds.min.y)<.001,body);
  assert.deepEqual(model.scale.toArray(),[1,1,1]);
  if(referenceSizes[body]){
   assert.deepEqual([dims.length,dims.width,dims.height,dims.wheelbase],referenceSizes[body]);
   const front=model.userData.wheels.find(wheel=>wheel.front),rear=model.userData.wheels.find(wheel=>!wheel.front);
   assert.ok(Math.abs(rear.steering.position.z-front.steering.position.z-dims.wheelbase)<.001,body);
  }
  updateCarModel(model,{steering:.32,wheelAngle:1});
  for(const {steering,wheel,front} of model.userData.wheels){
   const tread=wheel.children[0];
   assert.equal(tread.scale.x,tread.scale.z,body);
   assert.equal(steering.rotation.y,front?-.32:0,body);
  }
  if(isTrackedCarBody(body))assert.ok(model.userData.wheels.every(({front})=>!front),body);
 }
 const shared={...base,objects:[wall],carAppearance:{body:'truck',paint}};
 const real=validate3D(JSON.parse(JSON.stringify({...shared,carAppearance:{...shared.carAppearance,size:'vehicle'}})));
 assert.equal(real.carAppearance.size,'vehicle');
 const small=create3D(shared),large=create3D(real);
 tick(small,shared,3,{z:-1});tick(large,real,3,{z:-1});
 assert.ok(Math.abs(small.player.z-wall.d/2-.9)<.01);
 assert.ok(Math.abs(large.player.z-wall.d/2-4)<.01);
 const road={id:'size-check',width:8,barrier:'guardrail',points:[{x:0,z:-36},{x:0,z:36}]};
 const sharedRail=create3D({...shared,objects:[],roads:[road]});
 const largeRail=create3D({...real,objects:[],roads:[road]});
 const at={x:2.75,y:0,z:0};
 assert.equal(sharedRail.roadBarrierContact(at,at,0),null);
 assert.ok(largeRail.roadBarrierContact(at,at,0));
 assert.throws(()=>validate3D({...shared,carAppearance:{...shared.carAppearance,size:'custom'}}),/くるまのみため/);
});

test('同じ車台で後ろと屋根を別々に組み合わせ、タイヤ設定も引き継ぐ',()=>{
 const project=fresh3D('car');
 for(const size of ['shared','vehicle']){
  const silhouettes=[];
  for(const compactRear of ['hatchback','sedan','wagon']){
   const look={body:'compact',paint:'#7563db',size,compactRear,compactRoof:'standard',
    frontTireSize:'large',rearTireStyle:'whitewall',rearWheelFaceColor:'#c52f3f'};
   const saved=validate3D(JSON.parse(JSON.stringify({...project,carAppearance:look}))).carAppearance;
   assert.deepEqual(saved,look);
   const model=makeCarModel(saved),high=makeCarModel({...saved,compactRoof:'tall'});
   const dims=carDimensions(saved),bounds=new Box3().setFromObject(model,true),higher=new Box3().setFromObject(high,true);
   assert.ok(Math.abs(higher.max.y-bounds.max.y-COMPACT_TALL_ROOF_RISE)<.001);
   const glassHeight=mesh=>{
    const glass=mesh.children.find(child=>child.material?.color?.getHexString()==='435d6c');
    return new Box3().setFromObject(glass,true).getSize(new Vector3()).y;
   };
   assert.ok(glassHeight(high)-glassHeight(model)<.025);
   assert.ok(model.userData.bodyLift>0);
   assert.deepEqual(model.userData.wheels.map(w=>w.radius),high.userData.wheels.map(w=>w.radius));
   const front=model.userData.wheels.find(wheel=>wheel.front),rear=model.userData.wheels.find(wheel=>!wheel.front);
   assert.ok(Math.abs(rear.steering.position.z-front.steering.position.z-(dims?.wheelbase??1.64))<.001);
   assert.ok(rear.wheel.children.some(mesh=>mesh.geometry.type==='RingGeometry'));
   const interior=makeDriverView(saved),tallInterior=makeDriverView({...saved,compactRoof:'tall'});
   assert.deepEqual(interior.userData.eye.toArray(),tallInterior.userData.eye.toArray());
   const liftedInterior=makeDriverView(saved,{bodyLift:model.userData.bodyLift});
   assert.equal(liftedInterior.userData.eye.y,interior.userData.eye.y+model.userData.bodyLift);
   silhouettes.push(model.children.filter(mesh=>mesh.isMesh&&mesh.geometry.attributes.position.count>50)
    .map(mesh=>Array.from(mesh.geometry.attributes.position.array)));
  }
  assert.notDeepEqual(silhouettes[0],silhouettes[1]);
  assert.notDeepEqual(silhouettes[1],silhouettes[2]);
 }
});

test('最初の道路のはじめを向いて走り出し、ここからためすは選んだ場所を使う',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'first',width:8,closed:false,points:[{x:12,z:20},{x:32,z:20}]},
  {id:'second',width:8,closed:false,points:[{x:-30,z:-25},{x:-20,z:-25}]}];
 const g=create3D(validate3D(p));
 assert.equal(g.player.x,12);assert.equal(g.player.z,20);assert.equal(g.car.heading,-Math.PI/2);
 tick(g,p,1,{z:-1});assert.ok(g.player.x>14);assert.equal(g.player.z,20);
 const test=create3D(p,{testSpawn:{x:5,y:0,z:12}});assert.equal(test.player.x,5);assert.equal(test.player.z,12);
});

test('斜めの道に幅12mのゲートをそろえ、道の端近くでも通過できる',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'diagonal',width:12,closed:false,points:[{x:0,z:0},{x:20,z:-20}]}];
 const gate=fitRaceGate(part('raceGate'),p.roads,{x:9,z:-11,y:0});p.objects=[gate];
 assert.equal(gate.x,10);assert.equal(gate.z,-10);assert.equal(raceGateWidth(gate),12);assert.equal(raceGateHeading(gate),-Math.PI/4);
 const model=makeRaceGateModel(gate);assert.equal(model.rotation.y,-Math.PI/4);
 assert.deepEqual(model.userData.lights.map(light=>light.position.x),[-6,6]);
 const g=create3D(validate3D(p),{testSpawn:{x:6,y:0,z:-14,heading:-Math.PI/4}});
 Object.assign(g.player,{x:10+4/Math.sqrt(2)-3/Math.sqrt(2),z:-10+4/Math.sqrt(2)+3/Math.sqrt(2)});
 tick(g,p,1.4,{z:-1});assert.equal(g.state,'won');
});

test('スタートに置いた最初のゲートは、そのまま走り抜けて通過できる',()=>{
 const p=fresh3D('car');p.roads=[{id:'straight',width:8,closed:false,points:[{x:0,z:0},{x:0,z:-20}]}];
 p.objects=[fitRaceGate(part('raceGate'),p.roads,{x:0,y:0,z:0})];
 const g=create3D(p);tick(g,p,.8,{z:-1});assert.equal(g.state,'won');
});

test('周回レースはスタートで計り始め、ゲートの順番を守った周だけ数える',()=>{
 const p=fresh3D('car');
 p.raceLaps=2;
 const road={id:'straight',width:8,closed:false,points:[{x:0,z:0},{x:0,z:-30}]};
 p.roads=[road];
 p.objects=[0,-10,-20].map((z,index)=>({...fitRaceGate(part('raceGate'),[road],{x:0,y:0,z}),gateOrder:index+1}));
 const game=create3D(validate3D(JSON.parse(JSON.stringify(p))));
 const cross=(z,time,{reverse=false,x=0,y=0}={})=>{
  const side=reverse?-2:2;
  Object.assign(game.player,{x,y,z:z-side});
  updateRaceGates(game,{x,y,z:z+side},()=>{},time);
 };
 assert.equal(game.car.laps.startedAt,null);
 cross(0,1,{reverse:true});
 assert.equal(game.car.laps.startedAt,null);
 cross(0,2);
 assert.equal(game.car.laps.startedAt,2);
 cross(-20,3);
 cross(0,4);
 assert.equal(game.car.laps.completed,0);
 assert.equal(game.car.nextGate,1);
 cross(-10,5,{y:4});
 cross(-10,6,{x:5});
 assert.equal(game.car.nextGate,1);
 cross(-10,7);
 cross(-20,8);
 cross(0,12);
 assert.equal(game.car.laps.completed,1);
 assert.equal(game.car.laps.best,10);
 assert.equal(game.state,'playing');
 cross(-10,13);
 cross(-20,15);
 cross(0,20);
 assert.equal(game.car.laps.best,8);
 assert.equal(game.car.laps.finishedAt-game.car.laps.startedAt,18);
 assert.equal(game.state,'won');
 assert.throws(()=>validate3D({...p,raceLaps:99}),/しゅうかい/);
});

test('周回の最初のゲート上から走り出すと計測を開始し、ゲートのないコースは自由に走れる',()=>{
 const p=fresh3D('car');
 p.raceLaps=1;
 p.roads=[{id:'straight',width:8,closed:false,points:[{x:0,z:0},{x:0,z:-20}]}];
 p.objects=[0,-10].map((z,index)=>({...fitRaceGate(part('raceGate'),p.roads,{x:0,y:0,z}),gateOrder:index+1}));
 const game=create3D(p);
 tick(game,p,3,{z:-1});
 tick(game,p,.5,{z:-1});
 assert.notEqual(game.car.laps.startedAt,null);
 assert.equal(game.car.nextGate,1);
 const incomplete={...p,objects:[],roads:[]},run=create3D(incomplete);
 tick(run,incomplete,.5,{z:-1});
 assert.equal(run.car.laps.startedAt,null);
 assert.equal(run.state,'playing');
});

test('周回レースは手動のゲートがなければ、車の初期位置に同じ幅と向きのゲートを出す',()=>{
 const p=fresh3D('car');
 p.raceLaps=3;
 p.roads=[{id:'loop',width:16,closed:true,points:[{x:-30,z:30},{x:-30,z:-30},{x:30,z:-30},{x:30,z:30}]}];
 const before=JSON.stringify(p),run=create3D(p),gate=run.car.laps.autoStart;
 assert.ok(gate);
 assert.equal(run.car.gates[0],gate);
 assert.deepEqual([gate.x,gate.y,gate.z],[run.player.x,run.player.y,run.player.z]);
 assert.equal(raceGateWidth(gate),16);
 assert.equal(raceGateHeading(gate),run.car.heading);
 assert.equal(run.car.laps.markers.length,3);
 tick(run,p,3.5,{z:-1});
 assert.notEqual(run.car.laps.startedAt,null);
 assert.equal(run.car.laps.completed,0);
 assert.equal(JSON.stringify(p),before);
 const elsewhere=create3D(p,{testSpawn:{x:0,y:0,z:0}});
 assert.deepEqual(elsewhere.car.laps.autoStart,gate);
 assert.equal(elsewhere.car.startsInFirst,false);
 const manual=part('raceGate',0,0);
 const custom=create3D({...p,objects:[manual]});
 assert.equal(custom.car.laps.autoStart,null);
 assert.equal(custom.car.gates[0].id,manual.id);
});

test('閉じた道路では１つのゲートでスタートとゴールを兼ね、コースをひと回りしたときだけ数える',()=>{
 const p=fresh3D('car');
 p.raceLaps=2;
 p.roads=[{id:'loop',width:8,closed:true,points:[{x:-24,z:24},{x:-24,z:-24},{x:24,z:-24},{x:24,z:24}]}];
 p.objects=[fitRaceGate(part('raceGate'),p.roads,{x:-24,y:0,z:1})];
 const run=create3D(validate3D(p)),gate=run.car.gates[0];
 const cross=(marker,time,sign=1)=>{
  const x=Math.sin(marker.gateYaw)*sign,z=Math.cos(marker.gateYaw)*sign;
  Object.assign(run.player,{x:marker.x-x,y:0,z:marker.z-z});
  updateRaceGates(run,{x:marker.x+x,y:0,z:marker.z+z},()=>{},time);
 };
 cross(gate,1);
 assert.equal(run.car.laps.startedAt,1);
 cross(gate,2,-1);
 cross(gate,3);
 assert.equal(run.car.laps.completed,0);
 const markers=run.car.laps.markers;
 assert.equal(markers.length,3);
 markers.forEach((marker,i)=>cross(marker,5+i));
 cross(gate,9);
 assert.equal(run.car.laps.completed,1);
 assert.equal(run.car.laps.best,8);
 markers.forEach((marker,i)=>cross(marker,11+i));
 cross(gate,15);
 assert.equal(run.state,'won');
 assert.equal(run.car.laps.best,6);
});

test('道路に結びつけない１つのゲートでも、進行方向に戻れば１周になる',()=>{
 const p=fresh3D('car');p.raceLaps=1;p.objects=[part('raceGate',0,0)];
 const game=create3D(p);
 const cross=(before,after,time)=>{
  game.player.z=after;
  updateRaceGates(game,{x:0,y:0,z:before},()=>{},time);
 };
 cross(2,-2,1);
 cross(-2,2,2);
 assert.equal(game.car.laps.completed,0);
 cross(2,-2,10);
 assert.equal(game.state,'won');
});

test('自動の通過地点を判定と同じ場所と幅のゲートにし、次のゲートを光らせる',()=>{
 const labels=[],context={beginPath(){},roundRect(){},fill(){},fillText(label){labels.push(label);}};
 const oldDocument=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>context})};
 try{
  const scene=new Scene(),sync=createLapGateView(scene);
  const markers=[{x:20,y:0,z:-8,gateYaw:Math.PI/2,gateWidth:16},{x:0,y:0,z:-20,gateYaw:0,gateWidth:12}];
  const autoStart={x:0,y:0,z:0,gateYaw:0,gateWidth:16};
  const laps={autoStart,markers,startedAt:0,nextMarker:0};
  sync(laps,true);
  const [group]=scene.children,[start,first,second]=group.children;
  assert.deepEqual(labels,['1','2','3']);
  assert.deepEqual(first.position.toArray(),[20,0,-8]);
  assert.equal(first.rotation.y,Math.PI/2);
  assert.deepEqual(first.userData.lights.map(light=>light.position.x),[-8,8]);
  const light=gate=>gate.userData.lights[0].material;
  const active=light(first);
  assert.notEqual(light(second),active);
  laps.nextMarker=1;sync(laps,true);
  assert.equal(light(second),active);
  assert.notEqual(light(first),active);
  laps.nextMarker=2;sync(laps,true);
  assert.equal(light(start),active);
  sync(null,false);
  assert.equal(group.children.length,0);
 }finally{
  if(oldDocument===undefined)delete globalThis.document;
  else globalThis.document=oldDocument;
 }
});


test('道幅の変更は、その道路に合わせた新旧のゲートだけに伝わる',()=>{
 const road={id:'main',width:8,closed:false,points:[{x:0,z:0},{x:32,z:-32}]};
 const other={id:'other',width:8,closed:false,points:[{x:20,z:0},{x:52,z:-32}]};
 const onRoad=fitRaceGate(part('raceGate'),[road,other],{x:15,y:0,z:-17});
 const legacy=fitRaceGate(part('raceGate'),[road,other],{x:10,y:0,z:-10});delete legacy.gateRoadId;
 const unrelated=fitRaceGate(part('raceGate'),[road,other],{x:30,y:0,z:-10});
 const detached={...onRoad,id:crypto.randomUUID(),x:-20};const plain=part('raceGate',1,-1);
 const wider={...road,width:16};
 const next=updateRoadGateWidths([onRoad,legacy,unrelated,detached,plain],[road,other],[wider,other]);
 for(const [index,gate] of next.slice(0,2).entries()){
  const previous=[onRoad,legacy][index];
  assert.equal(raceGateWidth(gate),16);assert.equal(gate.x,previous.x);assert.equal(gate.z,previous.z);
  assert.equal(gate.gateYaw,previous.gateYaw);assert.equal(gate.gateRoadId,road.id);
  assert.deepEqual(makeRaceGateModel(gate).userData.lights.map(light=>light.position.x),[-8,8]);
 }
 assert.deepEqual(next.slice(2),[unrelated,detached,plain]);
 const narrowed=updateRoadGateWidths(next,[wider,other],[{...road,width:4},other]);
 assert.deepEqual(narrowed.slice(0,2).map(raceGateWidth),[4,4]);
 const project=fresh3D('car');project.objects=next;project.roads=[wider,other];
 assert.deepEqual(validate3D(JSON.parse(JSON.stringify(project))).objects,next);
 const straight={...wider,points:[{x:0,z:0},{x:0,z:-32}]};
 const edgeGate=fitRaceGate(part('raceGate'),[straight],{x:7.5,y:0,z:-16});
 const course=validate3D({...fresh3D('car'),roads:[straight],objects:[edgeGate]});
 const run=create3D(course,{testSpawn:{x:7.5,y:0,z:-12,heading:0}});
 tick(run,course,1.4,{z:-1});
 assert.equal(run.state,'won');
});
