import test from 'node:test';
import assert from 'node:assert/strict';
import {create3D,step3D,fresh3D,part,validate3D} from '../engine3d.js';
import {fitRaceGate} from '../race3d.js';
import {raceStandings} from '../town-traffic3d.js';
import {courseInfo,startCup,standings,scoreRound} from '../grand-prix3d.js';

function straight(){
 const p=fresh3D('car');
 p.roads=[{id:'main',width:12,closed:false,points:[{x:-50,z:0},{x:50,z:0}]}];
 p.objects=['start','finish'].map((gateRole,i)=>fitRaceGate({...part('raceGate'),gateRole},p.roads,{x:i?30:-25,y:0,z:0}));
 p.rivals=[{speed:.75,corner:.75}];
 return validate3D(p);
}

function ring(){
 const p=fresh3D('car');
 const points=Array.from({length:32},(_,i)=>({x:-35*Math.cos(i*Math.PI/16),z:-35*Math.sin(i*Math.PI/16)}));
 p.roads=[{id:'ring',closed:true,width:12,points}];
 p.raceLaps=2;
 p.racePlay={mode:'trial',items:'off'};
 p.objects=[fitRaceGate({...part('raceGate'),gateRole:'lap'},p.roads,{x:-35,z:0,y:0})];
 return validate3D(p);
}

test('一本道と周回を連戦しても参加者が変わらず、コース原本を保持する',()=>{
 const tracks=[straight(),ring()],original=structuredClone(tracks);
 const cup=startCup(tracks,tracks[0]);
 for(const [round,p] of cup.rounds.entries()){
  const g=create3D(p);
  assert.equal(g.race.rivals.length,1);
  assert.equal(g.itemMode,round?'off':'pair');
  for(let i=0;i<4000&&g.state==='playing';i++){
   const {x,z}=g.player,angle=Math.atan2(-z,-x)+.22;
   const error=Math.atan2(x+35*Math.cos(angle),z+35*Math.sin(angle))-g.car.heading;
   step3D(g,p,round?{x:-Math.sin(error)*2,z:-.45}:{z:-1},.02);
  }
  assert.equal(g.state,'won');
  if(round)assert.equal(g.car.laps.completed,2);
  assert.ok(scoreRound(cup,round,raceStandings(g).map(row=>row.index)));
  assert.equal(scoreRound(cup,round,[0,1]),false);
 }
 assert.equal(cup.totals.reduce((a,b)=>a+b),34);
 assert.deepEqual(tracks,original);
});

test('同点は同順位、同じレースの重複加点と欠員を防ぐ',()=>{
 const p=straight();p.rivals=[];
 const cup=startCup([p,ring()],p);
 assert.deepEqual(cup.totals,[0,0,0,0]);
 assert.throws(()=>scoreRound(cup,0,[0,1,1,2]));
 assert.equal(scoreRound(cup,1,[0,1,2,3]),false);
 scoreRound(cup,0,[0,1,2,3]);
 scoreRound(cup,1,[1,0,2,3]);
 assert.deepEqual(standings(cup).map(row=>[row.rank,row.total]),[[1,17],[1,17],[3,10],[4,6]]);
 assert.equal(scoreRound(cup,2,[0,1,2,3]),false);
});

test('未完成の作品や１コースだけでは大会を始めない',()=>{
 const p=straight(),draft=fresh3D('car');
 assert.equal(courseInfo(draft).ready,false);
 assert.throws(()=>startCup([p],p));
 assert.throws(()=>startCup([p,draft],p));
});
