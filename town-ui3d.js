import {setReadingText} from './readings3d.js?v=20261201k';
import {createChoiceControl} from './choices3d.js?v=20261201k';
import {mountLiveRangeEditor} from './range-panel3d.js?v=20261124a';
import {setStageRangePainter} from './stage-range3d.js?v=20261216l';
import {createRoadNetwork} from './road-network3d.js?v=20261216l';
import {townRoute,raceRoute,resolveTownTrip,townConnectionPreview,townRoadBreak} from './town-traffic3d.js?v=20261218a';
import {ARRIVAL_TYPES,AUTO_TOWN_DESTINATION,DEFAULT_RIVAL,MAX_RIVALS,MAX_TOWN_CARS,RIVAL_SPEEDS,RIVAL_CORNERS,TOWN_PARTS,townFleetSettings,townParkingCapacity} from './town3d.js?v=20261216l';

function elem(tag,text,className){
 const el=document.createElement(tag);
 if(text)setReadingText(el,text);
 if(className)el.className=className;
 return el;
}
function choices(parent,label,options,value,change){
 const row=elem('div',null,'town-choice'),caption=elem('span',label),control=createChoiceControl();
 control.setAttribute('aria-label',label);
 for(const [id,name] of options)control.add(new Option(name,id));
 control.value=value;control.onchange=()=>change(control.value);
 row.append(caption,control);parent.append(row);return control;
}

export function installTownUI({$,getProject,getSelected,save,view,pickTownPart,field,onClose,toast,showRoadBreak}){
 const dialog=$('#town-traffic3'),body=$('#town-traffic-body3'),opener=$('#town-traffic-open3');
 const actions=$('#town-selection-actions3'),vehicleOpener=$('#town-vehicle-open3');
 const closePreview=$('#town-route-close3'),previewCard=$('#town-connection3'),previewStatus=$('#town-connection-status3');
 const repairButton=$('#town-route-repair3');
 let activeRoute=null,editorClose=null,renderMap=null,roadSnapshot,network;
 const places=()=>getProject().objects.filter(part=>part.type==='town'&&townParkingCapacity(part));
 const canStart=part=>part?.type==='town'&&!!TOWN_PARTS[part.townKind]?.capacity;
 const syncSelected=part=>{actions.hidden=!canStart(part);};
 const vehicleCount=()=>places().reduce((sum,part)=>sum+(part.townFleet?.count||0),0);
 function roads(){
  const next=getProject().roads;
  if(!network||next!==roadSnapshot){roadSnapshot=next;network=createRoadNetwork(next);}
  return network;
 }
 function labels(all){
  const counts=new Map();
  return new Map(all.map(part=>{
   const count=(counts.get(part.townKind)||0)+1;counts.set(part.townKind,count);
   return [part.id,TOWN_PARTS[part.townKind].name+' '+count];
  }));
 }
 function update(part,patch){
  part.townFleet={...townFleetSettings(part),...patch};
 }
 function changeDestination(part,targetId){
  if(townFleetSettings(part).targetId===targetId)return;
  const firstCar=!part.townFleet&&part.townKind!=='house'&&vehicleCount()<MAX_TOWN_CARS;
  update(part,firstCar?{targetId,count:1}:{targetId});save();
 }
 function disconnectedTarget(part,all,trip){
  if(!part?.townAnchor||!part.townRoadId||trip)return null;
  const {targetId}=townFleetSettings(part);
  const targets=all.filter(place=>place.id!==part.id&&place.townAnchor&&place.townRoadId);
  if(targetId!==AUTO_TOWN_DESTINATION)return targets.find(place=>place.id===targetId);
  return targets.filter(place=>place.townKind==='shop').sort((a,b)=>
   Math.hypot(a.x-part.x,a.z-part.z)-Math.hypot(b.x-part.x,b.z-part.z))[0];
 }
 function suggestRepair(part,target,report){
  const missing=townRoadBreak(getProject(),part,target);
  if(missing?.kind==='direction'){
   report('道はつながっているよ。一方通行のむきをたしかめよう。');return;
  }
  if(!missing?.ends?.length){
   report('つなげる道のはしが見つからないよ。建物の入口と道の高さをたしかめよう。');return;
  }
  clear();showRoadBreak(missing.ends);
 }
 function resetRoute(){
  activeRoute=null;view.showRoute(null);view.showRoutePlaces(null,null);view.showRouteCandidates([]);
  view.showConnectedRoads([]);previewCard.hidden=true;
 }
 function clear(){if(editorClose)editorClose();else resetRoute();}
 closePreview.onclick=clear;
 function renderDrivingSettings(part){
  const capacity=TOWN_PARTS[part.townKind].capacity,fleet=townFleetSettings(part);
  const all=places(),total=vehicleCount();
  const max=Math.max(0,Math.min(capacity,MAX_TOWN_CARS-total+(part.townFleet?.count||0)));
  const set=patch=>{update(part,patch);save();renderDrivingSettings(part);refresh();};
  body.replaceChildren(elem('p',labels(all).get(part.id)));
  choices(body,'くるまの数',Array.from({length:Math.max(max,fleet.count)+1},(_,i)=>[i,i?i+'だい':'なし']),fleet.count,count=>set({count:Number(count)}));
  const numbers=elem('div',null,'town-numbers');
  field(numbers,'何びょう後に出る？',fleet.delay,0,60,1,value=>{update(part,{delay:value});return value;});
  if(capacity>1)field(numbers,'何びょうごとに出る？',fleet.interval,1,30,1,value=>{update(part,{interval:value});return value;});
  body.append(numbers);
  choices(body,'はしる速さ',[[20,'ゆっくり'],[35,'ふつう'],[50,'はやい']],fleet.speed,speed=>set({speed:Number(speed)}));
  choices(body,'着いたらどうする？',Object.entries(ARRIVAL_TYPES),fleet.arrival,arrival=>set({arrival}));
  const trip=resolveTownTrip(roads(),part,all);
  if(trip&&fleet.arrival==='park'&&fleet.count>townParkingCapacity(trip.target)){
   body.append(elem('p','行き先の空いている台数まで、くるまが出るよ。','town-note'));
  }
  if(total>=MAX_TOWN_CARS)body.append(elem('p',MAX_TOWN_CARS+'だいまで走らせられるよ。','town-note'));
 }
 function openMap(){
  clear();
  const selected=getSelected();
  if(!canStart(selected))return;
  const source=()=>places().find(part=>part.id===selected.id&&canStart(part));
  const panel=elem('section',null,'town-route-editor'),heading=elem('div',null,'range-live-heading');
  const title=elem('h2'),done=elem('button','できた','primary');
  const hint=elem('p',null,'road-editor-hint');
  hint.setAttribute('role','status');
  const automatic=elem('button','おみせを自動でえらぶ');
  const repair=elem('button','とぎれた場所へ');
  heading.append(title,done);panel.append(heading,automatic,repair,hint);
  let tap=null;
  const finish=mountLiveRangeEditor(panel,()=>{
   setStageRangePainter(null);editorClose=null;renderMap=null;
   opener.setAttribute('aria-expanded','false');resetRoute();onClose();
  },{host:$('#road-draft3')});
  function applyDestination(part,targetId){
   changeDestination(part,targetId);
   finish();showSourceRoute(part);
   toast('行き先をかえたよ。');
  }
  editorClose=finish;done.onclick=finish;opener.setAttribute('aria-expanded','true');
  renderMap=(message=null,repairTarget=null)=>{
   const all=places(),names=labels(all),part=source();
   const fleet=part&&townFleetSettings(part),preview=part&&townConnectionPreview(roads(),part,all),trip=preview?.trip;
   const target=trip?.target;
   const candidates=preview?.destinations.filter(place=>place.id!==target?.id)??[];
   view.showRoute(trip?.path);view.showRoutePlaces(part,target);
   view.showRouteCandidates(candidates);
   view.showConnectedRoads(preview?.spans??[]);
   setReadingText(title,part?(names.get(part.id)+' → '+(names.get(target?.id)||names.get(fleet.targetId)||'行き先なし')+(trip?.auto?'（自動）':'')):'ルートのせってい');
   automatic.hidden=part?.townKind!=='house';
   automatic.setAttribute('aria-pressed',String(fleet?.targetId===AUTO_TOWN_DESTINATION));
   const missingTarget=repairTarget||disconnectedTarget(part,all,trip);
   repair.hidden=!missingTarget;
   repair.onclick=()=>suggestRepair(part,missingTarget,text=>renderMap(text,missingTarget));
   setReadingText(hint,message||(!part?'車を出すパーツをえらぼう。':candidates.length?'むらさきのしるしをおすと、行き先になるよ。':
    trip?'ほかの建物まで道をつなぐと、行き先をふやせるよ。':'行き先にできる建物まで道をつなごう。'));
  };
  automatic.onclick=()=>{const part=source();if(part)applyDestination(part,AUTO_TOWN_DESTINATION);};
  renderMap();
  setStageRangePainter((kind,id,ground,canceled)=>{
   const event=ground?.pointerEvent;
   if(kind==='start'&&!tap&&event)tap={id,x:event.clientX,y:event.clientY};
   if(kind!=='end'||tap?.id!==id)return true;
   const start=tap;tap=null;
   if(canceled||!event||Math.hypot(start.x-event.clientX,start.y-event.clientY)>10)return true;
   const targetId=pickTownPart(event),target=places().find(part=>part.id===targetId);
   const part=source();
   if(!part)return true;
   if(!target||target.id===part.id){renderMap('ほかのいえ・おみせ・がっこうなどをおそう。');return true;}
   if(!townRoute(roads(),part,target)){
    renderMap('この場所までは道がつながっていないよ。',target.townAnchor&&target.townRoadId?target:null);return true;
   }
   applyDestination(part,target.id);
   return true;
  });
 }
 opener.onclick=()=>{if(!editorClose)openMap();};
 vehicleOpener.onclick=()=>{
  const part=getSelected();
  if(!canStart(part)||dialog.open)return;
  editorClose?.();
  renderDrivingSettings(part);dialog.showModal();
 };
 function refresh(){
  if(renderMap){renderMap();return;}
  if(!activeRoute)return;
  const all=places(),part=all.find(part=>part.id===activeRoute);
  if(!part){resetRoute();return;}
  const {trip,destinations,spans,issues,count}=townConnectionPreview(roads(),part,all),names=labels(all);
  const missingTarget=disconnectedTarget(part,all,trip);
  repairButton.hidden=!missingTarget;
  repairButton.onclick=()=>suggestRepair(part,missingTarget,text=>setReadingText(previewStatus,text));
  view.showRoute(trip?.path);view.showRoutePlaces(part,trip?.target);
  view.showRouteCandidates(destinations.filter(place=>place.id!==trip?.target.id));
  view.showConnectedRoads(spans);
  $('#town-connection-roads3').hidden=!spans.length;
  $('#town-connection-targets3').hidden=!destinations.some(place=>place.id!==trip?.target.id);
  $('#town-connection-current3').hidden=!trip;
  setReadingText(previewStatus,issues.join(' ')||(names.get(trip.target.id)+'へ · '+count+'だい'));
  previewCard.hidden=false;
 }
 function showSourceRoute(part){
  if(!canStart(part)){clear();return;}
  activeRoute=part.id;refresh();
 }
 return {clear,refresh,syncSelected,showSourceRoute};
}

export function renderRivalSettings(parent,project,save,refresh){
 parent.replaceChildren();
 const rivals=project.rivals||[];
 choices(parent,'あいての台数',Array.from({length:MAX_RIVALS+1},(_,i)=>[i,i?i+'だい':'なし']),rivals.length,n=>{
  project.rivals=Array.from({length:Number(n)},(_,i)=>rivals[i]||{...DEFAULT_RIVAL});
  save();refresh();
 });
 if(!rivals.length)return;
 const route=raceRoute(project);
 if(!route?.length)parent.append(elem('p','あいてが走れるように、つながった道にゲートをおこう。１つの道を１しゅうするレースでも走れるよ。','town-note'));
 for(const [i,rival] of rivals.entries()){
  const card=elem('section',null,'town-rival'),heading=elem('strong','あいて '+(i+1));card.append(heading);
  choices(card,'速さ',RIVAL_SPEEDS.map((speed,i)=>[speed,['ゆっくり','ふつう','はやい'][i]]),rival.speed,n=>{rival.speed=Number(n);save();});
  choices(card,'カーブ',RIVAL_CORNERS.map((turn,i)=>[turn,['ゆっくり','ふつう','とくい'][i]]),rival.corner,n=>{rival.corner=Number(n);save();});
  parent.append(card);
 }
}
