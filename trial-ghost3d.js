import {MeshBasicMaterial} from './vendor/three.module.min.js';
import {makeCarModel,disposeCarModel} from './race-model3d.js?v=20261218d';
import {courseKey} from './race-play3d.js?v=20261218d';

// Keep one replay in memory. The project file and physics never contain the ghost.
export function createTrialGhost(scene){
 const tint=new MeshBasicMaterial({color:0x58f6ff,transparent:true,opacity:.24,depthWrite:false});
 let active,model,best,frames,key,index,interval;
 return function sync(game,project,body){
  const race=project.racePlay?.mode==='trial'?game?.race:undefined;
  if(active!==race){
   if(model){
    scene.remove(model);
    disposeCarModel(model);
    model=null;
   }
   active=race;
   frames=[];
   index=0;
   interval=.08;
   if(!race)return;
   key=courseKey(project);
   if(best?.key===key){
    model=makeCarModel(project.carAppearance,{rider:true});
    model.traverse(child=>{if(child.isMesh)child.material=tint;});
    model.visible=false;
    scene.add(model);
   }
  }
  if(!race||race.startedAt==null||race.replayDone)return;
  const done=race.playerFinishedAt!=null;
  const time=(race.playerFinishedAt??game.time)-race.startedAt;
  if(done||!frames.length||time-frames.at(-1).time>=interval){
   if(frames.length>=12000){
    frames=frames.filter((_,i)=>i%2===0);
    interval*=2;
   }
   frames.push({time,position:body.position.clone(),rotation:body.quaternion.clone()});
  }
  if(done){
   if(best?.key!==key||time<best.time)best={key,time,frames};
   race.replayDone=true;
   if(model)model.visible=false;
   return;
  }
  if(!model)return;
  const track=best.frames;
  while(index+1<track.length&&track[index+1].time<=time)index++;
  const a=track[index],b=track[index+1];
  model.visible=false;
  if(!b||time<a.time||a.position.distanceTo(b.position)>12)return;
  const t=(time-a.time)/(b.time-a.time);
  model.position.lerpVectors(a.position,b.position,t);
  model.quaternion.slerpQuaternions(a.rotation,b.rotation,t);
  model.visible=model.position.distanceToSquared(body.position)>1;
 };
}
