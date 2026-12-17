export const raceOptions={
 mode:['あそびかた',{race:'たいせん',trial:'タイムアタック'}],
 items:['アイテムのはこ',{pair:'ダッシュ・すべる',mix:'バリアも入れる',dash:'ダッシュだけ',off:'なし'}],
 launch:['スタートダッシュ',{off:'なし',on:'あり'}],
 draft:['スリップストリーム',{off:'なし',on:'あり'}]
};

export function validRacePlay(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,v])=>
  Object.hasOwn(raceOptions,key)&&typeof v==='string'&&Object.hasOwn(raceOptions[key][1],v));
}

export function raceItems(project){
 return project.racePlay?.mode==='trial'?'off':project.racePlay?.items??'pair';
}

export function readyLaunch(race,input,time){
 if(!race.launch)return;
 const pressed=input.z<-.3&&!input.brake;
 if(!pressed)race.armed=false;
 else if(!race.pressed)race.armed=race.startsAt-time<=1;
 race.pressed=pressed;
}

// A short burst after following a moving rival on the same level.
export function draftBoost(car,position,traffic,dt){
 const sin=Math.sin(car.heading),cos=Math.cos(car.heading);
 const following=car.speed>5&&!(car.dashPadTime>0)&&traffic.some(other=>{
  if(other.finishedAt!=null||other.speed<5||Math.abs(other.y-position.y)>1.3||
   Math.cos(other.heading-car.heading)<.94)return false;
  const x=position.x-other.x,z=position.z-other.z,lead=x*sin+z*cos;
  return lead>3&&lead<14&&Math.abs(x*cos-z*sin)<1.45;
 });
 car.draftTime=following?(car.draftTime||0)+dt:0;
 if(car.draftTime>=1){
  car.draftTime=0;
  car.dashPadTime=.85;
  return true;
 }
 return false;
}

// Local records only. Keep a bounded list and separate different course/rule setups.
export function courseKey(project){
 const {roads,objects,terrain,water,raceLaps,racePlay,carTuning,carAppearance,rivals,worldSize}=project;
 const trial=racePlay?.mode==='trial';
 const data=JSON.stringify([roads,objects,terrain,water,raceLaps,trial,raceItems(project),
  racePlay?.launch==='on',!trial&&racePlay?.draft==='on',carTuning,carAppearance,project.handling??"classic",trial?null:rivals,worldSize]);
 let hash=2166136261;
 for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619);
 return hash+'-'+data.length;
}

export function bestRun(project,seconds,storage){
 const id=courseKey(project),key='game-lab-race-times-v1';
 try{
  storage??=window.localStorage;
  const records=JSON.parse(storage.getItem(key)||'[]');
  const previous=records.find(row=>row.id===id)?.time;
  if(previous>0&&previous<=seconds)return {time:previous,improved:false};
  storage.setItem(key,JSON.stringify([{id,time:seconds},...records.filter(row=>row.id!==id)].slice(0,100)));
  return {time:seconds,improved:previous>0};
 }catch{return null;}
}
