import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Box3,Vector3} from '../vendor/three.module.min.js';
import {create3D,fresh3D,validate3D,part} from '../engine3d.js';
import {fitRaceGate} from '../race3d.js';
import {makeCarModel,makeDriverView,updateDriverView} from '../race-model3d.js';
import {createTownView} from '../town-model3d.js';
import {startCup} from '../grand-prix3d.js';
import {chaseFrame,rideOf,performanceFor,validRide} from '../vehicle3d.js';
import {vehiclePicker,rideRatings} from '../garage3d.js';

const kart={body:'kart',paint:'#7563db',size:'vehicle'};
const ride=rideOf({carAppearance:kart,handling:'arcade'});

test('カートの運転手、ハンドル、４輪と車体',()=>{
 const model=makeCarModel(kart,{rider:true}),plain=makeCarModel(kart);
 assert.ok(new Box3().setFromObject(model).max.y>new Box3().setFromObject(plain).max.y);
 assert.equal(model.userData.wheels.length,4);
 const driver=makeDriverView(kart);
 updateDriverView(driver,{steering:.2,speed:10,tuning:ride.carTuning});
 assert.ok(driver.userData.wheel.rotation.z>0);
 assert.equal(typeof vehiclePicker,'function');
});

test('アーケードの前後タイヤと車体、色とホイールは走りに影響しない',()=>{
 const tune=props=>performanceFor({...ride,carAppearance:{...kart,...props}});
 assert.ok(tune({frontTireSize:'small'}).tuning.acceleration>tune({rearTireSize:'large'}).tuning.acceleration);
 assert.ok(tune({rearTireStyle:'trail'}).dirt>0);
 assert.ok(tune({frontTireStyle:'slick'}).tuning.maxSpeed>tune({}).tuning.maxSpeed);
 assert.ok(tune({body:'tank'}).resistance>tune({}).resistance);
 assert.deepEqual(tune({paint:'#cb3b49',spokeWidth:'wire'}),tune({}));
 assert.deepEqual(performanceFor({...ride,handling:'classic'}).tuning,ride.carTuning);
 assert.ok(validRide(ride));
});

test('グランプリで車両を固定し、CPUも指定したモデルと性能で走る',()=>{
 const p=fresh3D('car');
 p.roads=[{id:'road',width:8,closed:false,points:[{x:-50,z:0},{x:50,z:0}]}];
 p.objects=['start','finish'].map((gateRole,i)=>fitRaceGate({...part('raceGate'),gateRole},p.roads,{x:i?35:-35,y:0,z:0}));
 const other=rideOf({...ride,carAppearance:{...kart,body:'bike'}});
 const cup=startCup([p,p],ride,[other]);
 for(const round of cup.rounds){
  const game=create3D(validate3D(round)),cpu=game.race.rivals[0];
  assert.equal(cpu.appearance.body,'bike');
  assert.deepEqual(cpu.customTune,performanceFor(other).tuning);
  assert.deepEqual(game.car.tuning,performanceFor(ride).tuning);
  assert.ok(game.car.dimensions.width===1.48);
  const scene=new Scene(),town=createTownView(scene);
  town.sync([cpu]);town.clearDriverSight(new Vector3(0,2,5),game.player);
  let found=false;
  scene.traverse(o=>{if(o.userData.vehicle===cpu)found=o.userData.customLook.body==='bike';});
  assert.ok(found);
  town.sync([game.race.rivals[1]]);
 }
 assert.equal(p.rivals,undefined);
 cup.rounds[0].rivals[0].ride.carAppearance.body='bad';
 assert.throws(()=>validate3D(cup.rounds[0]));
});

test('標準車の追従視点は路面から2.7mで、ダッシュ時は後ろに引いて広く映す',()=>{
 const g={time:0,car:{speed:0,steering:0,tuning:ride.carTuning},player:{grounded:true}};
 const rest=chaseFrame(g,false);
 assert.ok(Math.abs(rest.targetHeight+rest.rise-2.7)<.001);
 assert.equal(rest.distance,4.65);
 g.time=1;g.car.speed=20;
 const cruise=chaseFrame(g,false);
 g.time=2;g.car.dashPadTime=.5;
 const dash=chaseFrame(g,false);
 assert.ok(dash.distance>cruise.distance+.5&&dash.fov>cruise.fov+8);
 g.time=4;g.car.dashPadTime=0;
 assert.ok(chaseFrame(g,false).distance<dash.distance-.5);
});

test('追従カメラがスタート、加速、ドリフト、ジャンプ、ゴールに反応する',()=>{
 const g={time:0,car:{speed:0,steering:0,tuning:ride.carTuning},race:{startedAt:null},player:{grounded:true}};
 const a=chaseFrame(g,false,0);
 assert.ok(a.angle>1);
 g.time=4;g.race.startedAt=3;
 Object.assign(g.car,{speed:25,steering:.25,drifting:true,dashPadTime:.8});
 const b=chaseFrame(g,false,4);
 assert.ok(b.fov>a.fov+8&&b.angle>.2);
 g.time=5;g.player.grounded=false;
 const jump=chaseFrame(g,false,5);
 assert.ok(jump.rise<b.rise);
 g.race.playerFinishedAt=5;
 chaseFrame(g,false,5);
 assert.ok(chaseFrame(g,false,7).angle<0);
});

test('車の星は同じ設定で比べ、タイヤの効果も反映する',()=>{
 const ratings=(body,extra={})=>rideRatings({carAppearance:{...kart,body,...extra}}).map(([,n])=>n);
 assert.deepEqual(ratings('compact'),[3,3,3,1]);
 assert.equal(ratings('formula')[0],5);
 assert.deepEqual(ratings('kart'),[2,5,5,1]);
 assert.equal(ratings('tank')[3],5);
 assert.deepEqual(rideRatings(ride),rideRatings({...ride,handling:'classic'}));
});
