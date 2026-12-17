import {townRaceRank} from '../town-traffic3d.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {create3D,fresh3D,part,step3D,validate3D} from '../engine3d.js';
import {fitRaceGate} from '../race3d.js';
import {bestRun,draftBoost} from '../race-play3d.js';
import {collectRaceItem,useRaceItem,hitRaceSlick} from '../road-part3d.js';
import {createTrialGhost} from '../trial-ghost3d.js';
import {Scene,Group} from '../vendor/three.module.min.js';

function stage(options){
 const p=fresh3D('car');
 p.roads=[{id:'route',width:8,closed:false,points:[{x:-55,z:0},{x:55,z:0}]}];
 p.objects=['start','finish'].map((gateRole,i)=>fitRaceGate({...part('raceGate'),gateRole},p.roads,{x:i?40:-25,y:0,z:0}));
 p.objects.push(part('itemBox',0,0));
 p.rivals=[{speed:.9,corner:1}];
 p.racePlay=options;
 return validate3D(JSON.parse(JSON.stringify(p)));
}

test('タイムアタックの再開と対戦への切り替えで相手と箱を保つ',()=>{
 const p=stage({mode:'trial',items:'mix'}),g=create3D(p);
 assert.equal(g.race.rivals.length,0);
 assert.equal(g.race.itemBoxes.length,0);
 for(let i=0;i<600&&g.state==='playing';i++)step3D(g,p,{z:-1},.02);
 assert.equal(g.state,'won');
 assert.ok(!g.car.heldItem);
 p.racePlay.mode='race';
 const other=create3D(p);
 assert.equal(other.race.rivals.length,1);
 assert.equal(other.race.itemBoxes.length,1);
 assert.throws(()=>stage({items:'invalid'}));
});

test('最後の１秒でアクセルを押し続けたときだけ加速する',()=>{
 for(const [start,enabled,expected] of [[110,'on',true],[0,'on',false],[110,'off',false]]){
  const p=stage({mode:'trial',launch:enabled}),g=create3D(p);
  for(let i=0;i<160;i++)step3D(g,p,{z:i>=start?-1:0},.02);
  assert.equal(g.car.dashPadTime>0,expected);
 }
});

test('並走や立体交差では追走ダッシュがたまらない',()=>{
 const car={heading:0,speed:12},pos={x:0,y:0,z:0};
 const target={...pos,...car,z:-8};
 for(const change of [{y:4},{x:3},{heading:Math.PI},{finishedAt:5}]){
  assert.equal(draftBoost(car,pos,[{...target,...change}],1),false);
 }
 assert.equal(draftBoost(car,pos,[target],.5),false);
 assert.equal(draftBoost(car,pos,[target],.5),true);
 assert.ok(car.dashPadTime>0);
});


for(const mode of ['race','trial'])test(mode+' でアクセルとハンドルだけで２周し、順位とゴールタイムを確定する',()=>{
 const p=fresh3D('car');
 const points=Array.from({length:32},(_,i)=>({x:-35*Math.cos(i*Math.PI/16),z:-35*Math.sin(i*Math.PI/16)}));
 p.roads=[{id:'ring',closed:true,width:12,points}];
 p.racePlay={mode,draft:'on',items:'mix',launch:'on'};
 p.raceLaps=2;
 p.rivals=[{speed:.75,corner:.75}];
 p.objects=[fitRaceGate({...part('raceGate'),gateRole:'lap'},p.roads,{x:-35,z:0,y:0})];
 const g=create3D(validate3D(p));
 for(let i=0;i<4000&&g.state==='playing';i++){
  const {x,z}=g.player,angle=Math.atan2(-z,-x)+.22;
  const error=Math.atan2(x+35*Math.cos(angle),z+35*Math.sin(angle))-g.car.heading;
  step3D(g,p,{x:-Math.sin(error)*2,z:i<130?0:-.45},.02);
 }
 assert.equal(g.state,'won');
 assert.equal(g.car.laps.completed,2);
 assert.ok(g.race.playerFinishedAt>g.race.startedAt);
 const rank=townRaceRank(g);
 if(mode==='trial')assert.equal(rank,null);
 else assert.deepEqual(rank,{rank:2,total:2});
});

test('バリアは１回だけすべりを防ぎ、６秒で消える',()=>{
 const p=stage({items:'mix'}),g=create3D(p,{itemRandom:()=>.94});
 const a={x:0,z:3,y:0},b={x:0,z:-3,y:0};
 assert.ok(collectRaceItem(g,g.car,p.objects[2],a,b,0));
 assert.equal(g.car.heldItem,'shield');
 useRaceItem(g,g.car,a,1);
 const hit=t=>{
  g.raceSlicks.push({x:0,y:0,z:0,w:2,d:2,heading:0,expires:20});
  return hitRaceSlick(g,g.car,a,b,t);
 };
 assert.equal(hit(2),false);
 assert.equal(g.raceSlicks.length,0);
 assert.equal(hit(3),true);
 g.car.heldItem='shield';
 useRaceItem(g,g.car,a,4);
 assert.equal(hit(11),true);
});

test('周回でCPUが箱からバリアを取り、使用して２周走りきる',()=>{
 const p=stage({items:'mix',draft:'on'});
 const corners=[{x:-20,z:20},{x:-20,z:-20},{x:20,z:-20},{x:20,z:20}];
 p.roads=corners.map((a,i)=>({id:'side-'+i,width:4,closed:false,points:[a,corners[(i+1)%4]]}));
 p.raceLaps=2;
 p.objects=[fitRaceGate({...part('raceGate'),gateRole:'lap'},p.roads,{x:-20,y:0,z:0}),part('itemBox',-20,-10)];
 const g=create3D(validate3D(p),{itemRandom:()=>.99}),cpu=g.race.rivals[0];
 Object.assign(g.player,{x:80,z:80});
 let used=false;
 for(let i=0;i<2000&&cpu.finishedAt===null;i++){
  step3D(g,p,{coast:true},.02);
  if(cpu.shieldUntil>g.time)used=true;
 }
 assert.ok(used);
 assert.equal(cpu.laps,2);
 assert.ok(cpu.finishedAt>3);
});

test('自己ベストはルールごとに分け、保存できない端末でも走れる',()=>{
 const p=stage({mode:'trial'}),store={getItem(){return this.data;},setItem(k,v){this.data=v;}};
 assert.equal(bestRun(p,8,store).time,8);
 assert.equal(bestRun(p,10,store).time,8);
 assert.equal(bestRun(p,7,store).improved,true);
 p.raceLaps=2;
 assert.equal(bestRun(p,12,store).time,12);
 assert.equal(bestRun(p,10,{}),null);
});

test('再挑戦で自己走行を補間し、編集へ戻ると消す',()=>{
 const scene=new Scene(),sync=createTrialGhost(scene),body=new Group(),p=stage({mode:'trial'});
 const game={race:{startedAt:3},time:3};
 sync(game,p,body);
 body.position.x=10;
 game.race.playerFinishedAt=4;
 sync(game,p,body);
 sync({race:{startedAt:3},time:3.5},p,body);
 assert.equal(scene.children[0].position.x,5);
 assert.equal(scene.children[0].visible,true);
 sync(null,p);
 assert.equal(scene.children.length,0);
});
