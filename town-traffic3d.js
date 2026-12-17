import {performanceFor} from './vehicle3d.js';
import {draftBoost,raceItems} from './race-play3d.js?v=20261218d';
import {createRoadNetwork} from './road-network3d.js?v=20261216l';
import {courseStart,createRoadFootprintQuery,cutRoadTerrain,nearestRoad,roadRepairEnds,roadRepairPlan,roadTerrainConflicts,savedRoadPath,validRoads} from './road3d.js?v=20261216l';
import {lapCircuit,raceCourseGates,raceEndpoint,raceGateHeading,raceGateWidth,trafficSignalPhase} from './race3d.js?v=20261218d';
import {AUTO_TOWN_DESTINATION,MAX_TOWN_CARS,TOWN_PARTS,townDrivewayProfile,townFleetSettings,townLocal,townParkingCapacity,townPlacementReason,visitorParking} from './town3d.js?v=20261216l';
import {worldHalf} from './world3d.js?v=20261119d';
import {DASH_PAD_ACCELERATION,DASH_PAD_SECONDS,collectRaceItem,dashPadBonus,dashPadCrossed,hitRaceSlick,itemBoxCrossed,itemBoxReady,raceSlickAmount,useRaceItem} from './road-part3d.js?v=20261218b';

const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const near=(a,b)=>gap(a,b)<.01&&Math.abs(a.y-b.y)<.04;
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t,z:a.z+(b.z-a.z)*t});
const stepTowards=(from,to,step)=>from+Math.sign(to-from)*Math.min(Math.abs(to-from),step);
const direction=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
const RACE_BODY={width:1.70,length:2.54,height:1.37};

function shapePath(points){
 const unique=points.filter((point,i)=>!i||!near(point,points[i-1]));
 const result=[unique[0]];
 for(let i=1;i<unique.length-1;i++){
  const a=unique[i-1],b=unique[i],c=unique[i+1],before=gap(a,b),after=gap(b,c);
  const bend=Math.abs(angle(direction(a,b)-direction(b,c)));
  if(bend<.18||before<1.8||after<1.8){result.push(b);continue;}
  const corner=Math.min(2,before*.34,after*.34),entry=mix(b,a,corner/before),exit=mix(b,c,corner/after);
  for(let j=0;j<=5;j++){const t=j/5;result.push(mix(mix(entry,b,t),mix(b,exit,t),t));}
 }
 if(unique.length>1)result.push(unique.at(-1));
 return result;
}

function setLane(points,amount){
 return points.map((point,i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],yaw=direction(a,b);
  return {...point,x:point.x-Math.cos(yaw)*amount,z:point.z+Math.sin(yaw)*amount};
 });
}

function raceLanes(path,project,spread){
 const footprint=createRoadFootprintQuery(project.roads,worldHalf(project),{sidewalks:false});
 const points=[path.points[0]];
 for(const [i,b] of path.points.slice(1).entries()){
  const a=path.points[i],steps=Math.max(1,Math.ceil(gap(a,b)/2));
  for(let j=1;j<=steps;j++)points.push(mix(a,b,j/steps));
 }
 const line=pathInfo(points);
 const normals=points.map((point,i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],yaw=direction(a,b);
  return {x:-Math.cos(yaw),z:Math.sin(yaw)};
 });
 const loop=points.length>2&&near(points[0],points.at(-1));
 if(loop){
  const yaw=direction(points.at(-2),points[1]);
  normals[0]=normals[normals.length-1]={x:-Math.cos(yaw),z:Math.sin(yaw)};
 }
 const offset=(point,normal,value)=>({...point,x:point.x+normal.x*value,z:point.z+normal.z*value});
 return [-1,1].map(side=>{
  const limits=points.map((point,i)=>{
   const normal=normals[i],edge=(spread+RACE_BODY.width/2+.28)*side;
   const paved=[edge*.45,spread*side,edge].every(value=>{
    const position=offset(point,normal,value);
    return footprint(position.x,position.z).some(surface=>Math.abs(point.y-surface.y)<.75);
   });
   return paved?spread:0;
  });
  // Ease cars back into the middle before a narrow stretch.
  function taper(start,end,step){
   for(let i=start+step;i!==end+step;i+=step){
    const adjacent=i-step,run=Math.abs(line.cumulative[i]-line.cumulative[adjacent]);
    limits[i]=Math.min(limits[i],limits[adjacent]+.23*run);
   }
  }
  const end=limits.length-1;
  taper(0,end,1);
  if(loop)limits[0]=Math.min(limits[0],limits[end]);
  taper(end,0,-1);
  if(loop){
   limits[end]=Math.min(limits[0],limits[end]);
   taper(0,end,1);
   taper(end,0,-1);
  }
  return {...line,points:points.map((point,i)=>offset(point,normals[i],side*limits[i]))};
 });
}

function parkingPath(part,slot){
 const visitors=visitorParking(part),capacity=townParkingCapacity(part);
 const entrance=townDrivewayProfile(part).x,width=visitors?.width??part.w-.35;
 const lane=entrance+(slot%capacity-(capacity-1)/2)*width/capacity;
 return [townLocal(part,lane,.7),townLocal(part,lane,-part.d/2+.75),
  townLocal(part,visitors?lane:entrance,-part.d/2-(part.townDriveway||0))];
}

const MIN_TOWN_TRIP=.05;
function townRoadAnchor(part){
 const entrance=townLocal(part,townDrivewayProfile(part).x,0);
 const {x,y,z}=part.townAnchor;
 return {x:x+entrance.x-part.x,y,z:z+entrance.z-part.z};
}

export function reachableTownDestinations(network,source,places){
 return townRoadAccess(network,source,places).destinations;
}

function townRoadAccess(network,source,places){
 const access=network.connectedFrom(source?.townRoadId&&source.townAnchor?townRoadAnchor(source):null,{fromRoad:source?.townRoadId,minGap:MIN_TOWN_TRIP});
 const destinations=places.filter(part=>part.id!==source?.id&&part.townRoadId&&part.townAnchor&&townParkingCapacity(part)&&access.canReach(townRoadAnchor(part),part.townRoadId));
 return {...access,destinations};
}

export function townConnectionPreview(network,source,places){
 const access=townRoadAccess(network,source,places),fleet=townFleetSettings(source);
 const trip=access.connected?resolveTownTrip(network,source,places):null;
 const assigned=fleet.targetId===AUTO_TOWN_DESTINATION?null:places.find(part=>part.id===fleet.targetId);
 const issues=[];
 if(!access.connected)issues.push('この建物の入口を道につなごう。');
 if(!fleet.count)issues.push('くるまが0だい。車のせっていでふやせるよ。');
 if(access.connected&&!trip){
  if(!fleet.targetId)issues.push('ルートのせっていで行き先をえらぼう。');
  else if(fleet.targetId===AUTO_TOWN_DESTINATION)issues.push('車で行けるお店がないよ。道をつなぐか、行き先をえらぼう。');
  else if(!assigned)issues.push('行き先の建物が見つからないよ。もう一度えらぼう。');
  else issues.push('行き先まで道がつながっていないよ。');
 }
 if(trip&&fleet.arrival!=='park'&&!townRoute(network,trip.target,source)){
  issues.push('帰り道がないので、行き先にとまるよ。');
 }
 return {trip,destinations:access.destinations,spans:access.roadSpans(),issues,count:fleet.count};
}

export function townRoute(network,source,target,slot=0){
 if(!source?.townRoadId||!target?.townRoadId||source.id===target.id)return null;
 const road=network.route(townRoadAnchor(source),townRoadAnchor(target),{fromRoad:source.townRoadId,toRoad:target.townRoadId});
 if(!road||road.length<2||gap(road[0],road.at(-1))<MIN_TOWN_TRIP&&road.length===2)return null;
 return shapePath([...parkingPath(source,slot),...setLane(road,.95),...parkingPath(target,slot).reverse()]);
}

export function resolveTownTrip(network,source,places){
 const {targetId}=townFleetSettings(source);
 const auto=targetId===AUTO_TOWN_DESTINATION;
 const targets=auto?places.filter(part=>part.townKind==='shop'&&part.townRoadId).sort((a,b)=>gap(source,a)-gap(source,b)):
  places.filter(part=>part.id===targetId);
 for(const target of targets){
  const path=townRoute(network,source,target);
  if(path)return {target,path,auto};
 }
 return null;
}

export function raceRoute(project,network=createRoadNetwork(project.roads)){
 const roads=project.roads||[],gates=raceCourseGates(project.objects,project.raceLaps);
 if(gates[0]?.gateRole==='lap')return lapCircuit(gates[0],network).path;
 const loop=project.raceLaps&&(gates[0]?roads.find(road=>road.closed&&gates.every(gate=>gate.gateRoadId===road.id)):
  roads[0]?.closed&&roads[0]);
 if(loop){
  const start=gates[0]||courseStart({...project,carStart:undefined}),points=savedRoadPath(loop).slice(0,-1);
  const centerline=pathInfo([...points,points[0]]);
  const distance=projectRaceDistance(centerline,start),point=sample(centerline,distance);
  const forward=Math.cos(point.heading-(gates[0]?raceGateHeading(start):start.heading))>=0;
  const index=Math.max(0,centerline.cumulative.findIndex(at=>at>=distance)-1);
  const ordered=Array.from({length:points.length},(_,i)=>points[(index+(forward?i+1:-i)+points.length)%points.length]);
  return [point,...ordered,point].filter((item,i,path)=>!i||!near(item,path[i-1]));
 }
 if(gates.length<2)return null;
 const path=[],stops=project.raceLaps?[...gates,gates[0]]:gates;
 for(let i=1;i<stops.length;i++){
  const from=stops[i-1],to=stops[i],segment=network.route(from,to,{fromRoad:from.gateRoadId,toRoad:to.gateRoadId});
  if(!segment?.length)return null;
  path.push(...(i===1?segment:segment.slice(1)));
 }
 return shapePath(path);
}

export function createCourseHeadingQuery(project){
 const roads=project.roads||[],network=createRoadNetwork(roads),route=raceRoute(project,network)||[];
 const gate=raceEndpoint(project.objects,project.raceLaps?'lap':'start')??raceEndpoint(project.objects,'start');
 const start=gate?{...gate,heading:raceGateHeading(gate),roadId:gate.gateRoadId}:courseStart(project);
 const startRoad=start.roadId??nearestRoad(roads,start,1)?.roadId;
 let lastPoint=null,lastHeading;
 function headingAt(point,roadId){
  const road=roadId?roads.find(item=>item.id===roadId):null;
  const local=nearestRoad(road?[road]:roads,point,1.5,1);
  let heading,best=Infinity;
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,length2=dx*dx+dz*dz;
   if(length2<1e-8)continue;
   const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/length2));
   const center=mix(a,b,t),vertical=Math.abs((point.y||0)-center.y),lateral=gap(center,point);
   const score=lateral*lateral+vertical*vertical*4;
   if(vertical>1.5||lateral>(local?.width??6)/2+1||score>=best)continue;
   heading=direction(a,b);best=score;
  }
  if(heading!==undefined)return heading;
  if(!local)return start.heading??0;
  const chosen=roads.find(item=>item.id===local.roadId);
  if(chosen.trafficDirection)return local.heading+(chosen.trafficDirection==='backward'?Math.PI:0);
  if(startRoad===local.roadId){
   const approach=nearestRoad([chosen],start,1.5);
   return local.heading+(approach&&Math.cos(approach.heading-(start.heading??0))<0?Math.PI:0);
  }
  const approach=network.route(start,local,{fromRoad:startRoad,toRoad:local.roadId});
  if(approach?.length>1)return direction(approach.at(-2),approach.at(-1));
  return local.heading+(Math.cos(local.heading-(start.heading??local.heading))<0?Math.PI:0);
 }
 return (point,roadId)=>{
  const stamp=[point.x,point.y,point.z,roadId].join(',');
  if(stamp!==lastPoint){lastHeading=headingAt(point,roadId);lastPoint=stamp;}
  return lastHeading;
 };
}

export function raceRoadBreak(project,{checkRepair=()=>true}={}){
 if(project.raceLaps)return null;
 const start=raceEndpoint(project.objects,'start'),finish=raceEndpoint(project.objects,'finish');
 if(!start||!finish)return null;
 const roads=project.roads||[],network=createRoadNetwork(roads);
 if(raceRoute(project,network))return null;
 return roadBreakBetween(project,network,start,finish,start.gateRoadId,finish.gateRoadId,checkRepair);
}

export function townRoadBreak(project,source,target){
 if(!source?.townAnchor||!source.townRoadId||!target?.townAnchor||!target.townRoadId||source.id===target.id)return null;
 const network=createRoadNetwork(project.roads||[]);
 if(townRoute(network,source,target))return null;
 return roadBreakBetween(project,network,townRoadAnchor(source),townRoadAnchor(target),source.townRoadId,target.townRoadId);
}

function roadBreakBetween(project,network,start,finish,fromRoad,toRoad,checkRepair=()=>true){
 const roads=project.roads||[];
 const twoWay=roads.some(road=>road.trafficDirection)?createRoadNetwork(roads.map(road=>({...road,trafficDirection:undefined}))):network;
 const startSide=twoWay.connectedFrom(start,{fromRoad});
 if(!startSide.connected)return {kind:'start',point:start};
 const finishSide=twoWay.connectedFrom(finish,{fromRoad:toRoad});
 if(!finishSide.connected)return {kind:'finish',point:finish};
 if(startSide.canReach(finish,toRoad))return {kind:'direction'};
 const ends=roadRepairEnds(roads),take=side=>ends.filter(end=>side.canReach(end.point,end.id));
 const groups=[take(startSide),take(finishSide)];
 if(groups.some(group=>!group.length))return {kind:'break',ends:[]};
 const assigned=new Set(groups.flat());
 for(const end of ends){
  if(assigned.has(end))continue;
  const group=take(twoWay.connectedFrom(end.point,{fromRoad:end.id}));
  group.forEach(member=>assigned.add(member));groups.push(group);
 }
 const roadById=new Map(roads.map(road=>[road.id,road]));
 function facing(end,other,span){
  const points=roadById.get(end.id).points,near=points[end.index===0?1:end.index-1];
  const {x,z}=end.point;
  return ((x-near.x)*(other.point.x-x)+(z-near.z)*(other.point.z-z))/(gap(near,end.point)*span);
 }
 const remaining=new Set(groups.keys()),costs=groups.map((_,i)=>i?Infinity:0),routes=[[]];
 while(remaining.size){
  const current=[...remaining].reduce((best,i)=>costs[i]<costs[best]?i:best);
  if(costs[current]===Infinity)break;
  if(current===1)return {kind:'break',ends:routes[1][0],pairs:routes[1]};
  remaining.delete(current);
  for(const next of remaining)for(const a of groups[current])for(const b of groups[next]){
   const span=gap(a.point,b.point);
   if(span<2)continue;
   const rise=Math.abs((a.point.y||0)-(b.point.y||0));
   if(rise>span)continue;
   const turn=2-facing(a,b,span)-facing(b,a,span);
   const cost=costs[current]+span*(1+turn*.65)+rise*2;
   if(cost>=costs[next])continue;
   const plan=roadRepairPlan(project,a,b,'repair-check');
   if(plan.reason||!checkRepair(plan,a,b))continue;
   costs[next]=cost;routes[next]=[...routes[current],[a,b]];
  }
 }
 const nearest=groups[0].reduce((best,end)=>gap(end.point,finish)<gap(best.point,finish)?end:best);
 return {kind:'break',ends:[],point:nearest.point};
}

export function fitRoadRepairTerrain(project,{roads,road}){
 const terrain=cutRoadTerrain(roads,project,road,1);
 const fitted={...project,terrain};
 const conflict=roadTerrainConflicts(roads,fitted,[road]);
 if(conflict.length||terrain!==project.terrain&&project.objects.some(part=>part.type==='town'&&
  townPlacementReason(part,[],fitted)&&!townPlacementReason(part,[],project)))return null;
 return fitted;
}

export function planRaceRoadRepairs(project){
 const candidate=raceRoadBreak(project,{checkRepair:plan=>
  plan.road.trafficDirection!=='backward'&&!!fitRoadRepairTerrain(project,plan)});
 if(!candidate?.pairs)return {reason:'地面や一方通行のむきで、まとめてつなげないよ。「とぎれた場所へ」でたしかめよう'};
 let world=project;
 const added=[];
 for(const [first,second] of candidate.pairs){
  const plan=roadRepairPlan(world,first,second,crypto.randomUUID());
  if(plan.reason)return {reason:plan.reason};
  const fitted=fitRoadRepairTerrain(world,plan);
  if(!fitted)return {reason:'ここは地面の高さを ちょうせいしよう。「とぎれた場所へ」でたしかめよう'};
  world={...fitted,roads:plan.roads};added.push(plan.road);
 }
 const {roads,terrain}=world;
 if(!validRoads(roads,world)||roadTerrainConflicts(roads,world,added).length)
  return {reason:'このままでは道をおけないよ。「とぎれた場所へ」でたしかめよう'};
 if(!raceRoute({...project,roads}))return {reason:'スタートからゴールまで はしれる道が見つからないよ。一方通行のむきもたしかめよう'};
 return {roads,terrain,count:added.length};
}

function pathInfo(points){
 if(!points?.[1])return null;
 const cumulative=[0];
 for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+Math.max(.00001,gap(points[i-1],points[i])));
 return {points,cumulative,length:cumulative.at(-1)};
}

function pathIndex(cumulative,distance){
 let low=1,high=cumulative.length-1;
 while(low<high){const mid=(low+high)>>1;if(cumulative[mid]<distance)low=mid+1;else high=mid;}
 return low;
}

function sample(path,distance){
 const {points,cumulative}=path,index=pathIndex(cumulative,distance);
 const a=points[index-1],b=points[index],span=cumulative[index]-cumulative[index-1];
 const t=Math.min(1,(distance-cumulative[index-1])/span);
 return {...mix(a,b,t),heading:direction(a,b),pitch:Math.atan2((b.y||0)-(a.y||0),span)};
}

function signalStops(path,signals){
 const stops=[];
 for(const signal of signals){
  const stop=signal.stop;
  const rotation=(signal.rotation||0)*Math.PI/180;let best=null;
  for(let i=1;i<path.points.length;i++){
   const a=path.points[i-1],b=path.points[i],span=gap(a,b);
   if(span<.1||Math.cos(direction(a,b)-rotation)>-.64)continue;
   const along=((stop.x-a.x)*(b.x-a.x)+(stop.z-a.z)*(b.z-a.z))/span;
   if(along<-.35||along>span+.35)continue;
   const t=Math.max(0,Math.min(1,along/span));
   const point=mix(a,b,t),laneGap=gap(point,stop);
   if(laneGap>2.1||Math.abs(point.y-stop.y)>.65||laneGap>=(best?.score??Infinity))continue;
   best={at:Math.max(0,path.cumulative[i-1]+span*t-1.4),rotation:signal.rotation,phaseOffset:signal.phaseOffset,score:laneGap,
    ...(signal.junction!==undefined&&{junction:signal.junction,priority:signal.priority,crossing:signal.crossing})};
  }
  if(best)stops.push(best);
 }
 return stops;
}

function vehicle(path,fields){
 return {...sample(path,0),path,distance:0,speed:0,wheelAngle:0,steering:0,braking:false,...fields};
}

export function createTownTraffic(project,networkOverride){
 const cars=[],rivals=[],roads=project.roads||[],places=project.objects.filter(part=>part.type==='town'&&townParkingCapacity(part));
 const sources=places.filter(part=>TOWN_PARTS[part.townKind].capacity&&townFleetSettings(part).count&&part.townRoadId);
 if(!sources.length)return {cars,rivals};
 const network=networkOverride??createRoadNetwork(roads);
 const signals=[...network.signals,...(network.priorityJunctions??[]).flatMap((junction,index)=>
  junction.approaches.map(approach=>({...approach,junction:index,crossing:junction.width+3})))];
 const targetSlots=new Map(),autoDepartures=new Map();
 const autoSource=source=>townFleetSettings(source).targetId===AUTO_TOWN_DESTINATION;
 for(const source of [...sources.filter(source=>!autoSource(source)),...sources.filter(autoSource)]){
  if(cars.length>=MAX_TOWN_CARS)break;
  const fleet=townFleetSettings(source),trip=resolveTownTrip(network,source,places);
  if(!trip)continue;
  const {target,auto}=trip;
  const taken=targetSlots.get(target.id)||0;
  for(let i=0;i<fleet.count&&cars.length<MAX_TOWN_CARS;i++){
   const points=taken+i?townRoute(network,source,target,taken+i):trip.path,out=pathInfo(points);
   if(!out)continue;
   const back=pathInfo(townRoute(network,target,source,taken+i));
   const wait=taken+i>=townParkingCapacity(target)&&fleet.arrival==='park';
   const startAt=fleet.delay+i*fleet.interval+(auto?(autoDepartures.get(target.id)||0)*6:0);
   cars.push(vehicle(out,{sourceId:source.id,targetId:target.id,fleetIndex:i,departureDelay:startAt,initiallyBlocked:wait,out,back,outStops:signalStops(out,signals),backStops:back?signalStops(back,signals):[],
    phase:wait?'parked':'queued',startAt,limit:fleet.speed/3.6,arrival:fleet.arrival,parkedAtSource:true}));
   if(auto)autoDepartures.set(target.id,(autoDepartures.get(target.id)||0)+1);
  }
  if(fleet.arrival==='park')targetSlots.set(target.id,taken+fleet.count);
 }
 return {cars,rivals};
}

function projectRaceDistance(path,point,from=0,to=path.length){
 let best=Infinity,distance=from;
 for(let i=pathIndex(path.cumulative,from);i<path.points.length;i++){
  const start=path.cumulative[i-1],end=path.cumulative[i];
  if(end<from)continue;
  if(start>to&&i!==1)break;
  const a=path.points[i-1],b=path.points[i],dx=b.x-a.x,dz=b.z-a.z,span=end-start;
  const dot=((point.x-a.x)*dx+(point.z-a.z)*dz)/Math.max(1e-10,dx*dx+dz*dz);
  const t=Math.max(i===1?(from-start)/span:Math.max(0,(from-start)/span),Math.min(1,(to-start)/span,dot));
  const fit=mix(a,b,t),score=(fit.x-point.x)**2+(fit.z-point.z)**2+4*(fit.y-(point.y||0))**2;
  if(score<best){best=score;distance=start+span*t;}
 }
 return distance;
}

export function createRaceGrid(project,network,car){
 if(!car.gates[0]||!car.laps&&car.gates.length<2)return null;
 const path=pathInfo(car.laps?.explicit?car.laps.circuitPath:raceRoute(project,network));
 if(!path||path.length<1)return null;
 const first=car.gates[0],entrants=project.racePlay?.mode==='trial'?[]:project.rivals??[];
 const splitGates=car.laps?.markers.length?car.laps.markers:car.gates.slice(1);
 let last=0;
 const checkpoints=[0,...splitGates.map(gate=>last=projectRaceDistance(path,gate,Math.min(path.length,last+.001)))];
 if(car.laps)checkpoints.push(path.length);
 const width=nearestRoad(project.roads,first,1.25)?.width??raceGateWidth(first);
 const spread=Math.max(1.9,((car.dimensions?.width??1.9)+RACE_BODY.width)/2+.24);
 const lanes=entrants.length?raceLanes(path,project,spread):[];
 const pads=project.objects.filter(part=>part.type==='dashPad');
 const itemBoxes=raceItems(project)==='off'?[]:project.objects.filter(part=>part.type==='itemBox');
 const powerups=[...pads,...itemBoxes];
 const powerupLines=new Map();
 if(powerups.length&&lanes.length){
  const wider=[3.5,5,6.5].filter(offset=>offset>spread+.4).flatMap(offset=>raceLanes(path,project,offset));
  for(const line of [path,...lanes,...wider]){
   const sites=[];
   for(const part of powerups){
    const at=projectRaceDistance(line,part),crossed=part.type==='itemBox'?itemBoxCrossed:dashPadCrossed;
    if(crossed(part,sample(line,at-3),sample(line,at))||
     crossed(part,sample(line,at),sample(line,at+3)))sites.push({part,at});
   }
   if(sites.length)powerupLines.set(line,sites);
  }
 }
 const twoWide=lanes.length>0&&width>=(car.dimensions?.width??1.9)+2.45&&
  gap(sample(lanes[0],0),sample(lanes[1],0))>=spread*1.65;
 const columns=twoWide?2:1;
 const spacing=Math.max(3.25,((car.dimensions?.length??2.54)+2.54)/2+.75);
 const rows=Math.ceil((entrants.length+1)/columns);
 const heading=sample(path,Math.min(1,path.length)).heading,gateHeading=raceGateHeading(first);
 const approach=project.roads?.filter(road=>!first.gateRoadId||road.id===first.gateRoadId);
 const canStartBehind=Array.from({length:rows},(_,row)=>{
  const point=sample(path,-.85-row*spacing),fit=nearestRoad(approach,point,.85,0);
  return fit&&gap(point,fit)<.42;
 }).every(Boolean);
 const laneHasApproach=twoWide&&canStartBehind&&lanes.every(lane=>Array.from({length:rows},(_,row)=>{
  const point=sample(lane,-.85-row*spacing),fit=nearestRoad(approach,point,.85,-RACE_BODY.width/2-.2);
  return !!fit;
 }).every(Boolean));
 const gridEnd=Math.max(0,Math.min((rows-1)*spacing+.35,(checkpoints[1]??path.length)-1));
 const rowDistance=row=>canStartBehind?-.85-row*spacing:gridEnd-row*(rows>1?gridEnd/(rows-1):0);
 const lane=index=>twoWide?lanes[index%2]:path;
 const playerDistance=entrants.length?rowDistance(0):0;
 const startOffset=twoWide?-Math.min(width*.25,Math.max(1.12,(car.dimensions?.width??1.9)*.55)):0;
 const player=entrants.length?sample(pathInfo(setLane(path.points,startOffset)),playerDistance):
  {x:first.x,y:first.y,z:first.z,heading:car.pointToPoint?heading:first.gateYaw??heading};
 const rivals=entrants.map((rival,i)=>{
  const index=i+1,line=lane(index);
  const distance=rowDistance(Math.floor(index/columns));
  const tune=rival.ride&&performanceFor(rival.ride).tuning;
  const corner=tune?rival.corner*Math.max(.7,Math.min(1.4,tune.steering*tune.grip/5)):rival.corner;
  return {appearance:rival.ride?.carAppearance,customTune:tune,...vehicle(line,{speedFactor:rival.speed,corner,rival:true,laps:0,finishedAt:null,index:i+1}),
   ...sample(line,distance),distance};
 });
 return {launch:project.racePlay?.launch==='on',draft:project.racePlay?.draft==='on',path,lanes,laneHasApproach,pads,itemBoxes,powerupLines,checkpoints,player,playerDistance,rivals,startsAt:3,startedAt:null,playerFinishedAt:null,
  direction:Math.cos(heading-gateHeading)>=0?-1:1};
}

export function launchRace(game){
 const {race,car}=game;
 race.startedAt=game.time;
 if(race.armed)car.dashPadTime=1;
 car.nextGate=car.gates.length>1?1:0;
 if(car.laps){
  car.laps.startedAt=car.laps.lapStartedAt=race.startedAt;
  car.laps.direction=race.direction;
 }
}

function equalPath(a,b){
 if(!a||!b)return a===b;
 return a.points.length===b.points.length&&a.points.every((point,index)=>near(point,b.points[index]));
}

export function refreshTownPreview(preview,project){
 const next=createTownTraffic({...project,rivals:[]});
 const previous=new Map((preview.town?.cars||[]).map(car=>[car.sourceId+':'+car.fleetIndex,car]));
 next.cars=next.cars.map(car=>{
  const saved=previous.get(car.sourceId+':'+car.fleetIndex);
  if(saved&&saved.targetId===car.targetId&&saved.departureDelay===car.departureDelay&&saved.limit===car.limit&&
   saved.arrival===car.arrival&&saved.initiallyBlocked===car.initiallyBlocked&&equalPath(saved.out,car.out)&&equalPath(saved.back,car.back)){
   saved.outStops=car.outStops;saved.backStops=car.backStops;
   return saved;
  }
  car.startAt+=preview.time;
  return car;
 });
 preview.town=next;
 preview.signalGreen=project.signalGreen;
}

export function advanceTownPreview(preview,dt,rate){
 for(let step=0;step<rate;step++){
  preview.time+=dt;
  stepTownTraffic(preview,dt,{observe:true});
 }
}

function setLeg(car,phase,path,waitUntil){
 car.phase=phase;car.path=path;car.distance=0;car.speed=0;car.waitUntil=waitUntil;
}

function drive(car,limit,stop,dt,{brakeAt=stop,throughEnd=false,contactSpeed,positionAt,acceleration=4}={}){
 const room=Math.max(0,stop-car.distance);
 const target=Math.min(limit,Math.sqrt(12*Math.max(0,brakeAt-car.distance)));
 car.braking=target+.1<car.speed;
 car.speed=stepTowards(car.speed,target,(car.braking?7:acceleration)*dt);
 const delta=Math.min(car.speed*dt,room);
 car.distance+=delta;car.wheelAngle-=delta/.36;
 const position=positionAt?positionAt(car.distance):sample(car.path,car.distance),turn=angle(position.heading-car.heading);
 car.steering=Math.max(-.42,Math.min(.42,-turn));
 car.heading+=Math.max(-dt*3.5,Math.min(dt*3.5,turn));
 Object.assign(car,{x:position.x,y:position.y,z:position.z,pitch:position.pitch});
 if((room<=.03||delta>=room)&&(!throughEnd||stop<car.path.length)){
  if(contactSpeed!==undefined&&car.speed>contactSpeed+.1)car.braking=true;
  car.speed=Math.min(car.speed,contactSpeed??0);
 }
}

function townStops(car,cars,player,time,signalGreen){
 let stop=car.path.length;
 const look=sample(car.path,Math.min(stop,car.distance+1)),fx=-Math.sin(look.heading),fz=-Math.cos(look.heading);
 for(const other of [...cars,player]){
  if(!other||other===car||Math.abs(other.y-car.y)>.9||other.rival)continue;
  if(other!==player&&(!['out','back'].includes(other.phase)||Math.cos(other.heading-look.heading)<.45))continue;
  const dx=other.x-car.x,dz=other.z-car.z,ahead=dx*fx+dz*fz,cross=Math.abs(dx*fz-dz*fx);
  if(ahead>0&&ahead<12&&cross<1.5)stop=Math.min(stop,car.distance+Math.max(0,ahead-3.3));
 }
 for(const signal of car.phase==='back'?car.backStops:car.outStops){
  if(signal.at<car.distance-.1)continue;
  if(signal.junction===undefined){
   if(trafficSignalPhase(signal.rotation,time,signal.phaseOffset,signalGreen)!==2)stop=Math.min(stop,signal.at);
  }else if(cars.some(other=>other!==car&&['out','back'].includes(other.phase)&&
   (other.phase==='back'?other.backStops:other.outStops).some(approach=>{
    if(approach.junction!==signal.junction)return false;
    const distance=other.distance-approach.at;
    if(distance>approach.crossing)return false;
    if(signal.priority)return !approach.priority&&distance>.15;
    return distance>(approach.priority?-Math.max(11,other.speed*2):.15);
   }))){
   stop=Math.min(stop,signal.at);
  }
 }
 return stop;
}

export function stepTownTraffic(game,dt,{observe=false}={}){
 const {town,player,time}=game;
 if(!town)return;
 for(const vehicle of town.cars){
  if(vehicle.phase==='parked')continue;
  if(vehicle.phase==='queued'){
   if(time<vehicle.startAt)continue;
   vehicle.phase='out';vehicle.parkedAtSource=false;
  }
  if(vehicle.phase==='waiting'){
   if(time<vehicle.waitUntil||!vehicle.back)continue;
   setLeg(vehicle,'back',vehicle.back,0);
  }
  drive(vehicle,vehicle.limit,townStops(vehicle,town.cars,observe?null:player,time,game.signalGreen),dt);
  if(vehicle.distance<vehicle.path.length-.035)continue;
  vehicle.braking=false;
  if(vehicle.phase==='out')vehicle.phase=vehicle.arrival==='park'||!vehicle.back?'parked':'waiting';
  else{
   vehicle.parkedAtSource=true;
   if(vehicle.arrival==='loop')setLeg(vehicle,'queued',vehicle.out,0);
   else vehicle.phase='parked';
  }
  if(vehicle.phase==='waiting')vehicle.waitUntil=time+4;
  if(vehicle.phase==='queued')vehicle.startAt=time+4;
 }
}

function raceBodyOverlap(a,b,contact){
 const {width:aw,length:al,height:ah}=a.body,{width:bw,length:bl,height:bh}=b.body;
 if(a.y+ah<=b.y||b.y+bh<=a.y)return 0;
 const dx=b.x-a.x,dz=b.z-a.z;
 if(Math.hypot(dx,dz)>(Math.hypot(aw,al)+Math.hypot(bw,bl))/2)return 0;
 const as=Math.sin(a.heading),ac=Math.cos(a.heading),bs=Math.sin(b.heading),bc=Math.cos(b.heading);
 const along=Math.abs(as*bs+ac*bc),across=Math.abs(as*bc-ac*bs);
 const af=dx*as+dz*ac,ar=dx*ac-dz*as,bf=dx*bs+dz*bc,br=dx*bc-dz*bs;
 const frontA=(al+bl*along+bw*across)/2-Math.abs(af),sideA=(aw+bw*along+bl*across)/2-Math.abs(ar);
 const frontB=(bl+al*along+aw*across)/2-Math.abs(bf),sideB=(bw+aw*along+al*across)/2-Math.abs(br);
 const depth=Math.min(frontA,sideA,frontB,sideB);
 if(contact&&depth>0){
  const [nx,nz,projection]=depth===frontA?[as,ac,af]:depth===sideA?[ac,-as,ar]:
   depth===frontB?[bs,bc,bf]:[bc,-bs,br];
  const outward=projection<0?1:-1;
  contact.nx=nx*outward;contact.nz=nz*outward;
 }
 return Math.max(0,depth);
}

export function raceCarContact(game,before,after,heading){
 if(!game.race||!game.town.rivals.length)return null;
 const body=game.car.dimensions??RACE_BODY;
 let first=null;
 for(const rival of game.town.rivals){
  if(rival.finishedAt!==null)continue;
  const other={...rival,body:RACE_BODY};
  const initial=raceBodyOverlap({...before,heading,body},other)+.0001;
  const contact={};
  const overlap=t=>raceBodyOverlap({...mix(before,after,t),heading,body},other,contact);
  if(overlap(first?.time??1)<=initial)continue;
  let low=0,high=first?.time??1;
  for(let i=0;i<9;i++){
   const mid=(low+high)/2;
   if(overlap(mid)>initial)high=mid;else low=mid;
  }
  overlap(high);
  first={...contact,time:high,rival};
 }
 return first;
}

function raceLaneLimit(path,rival,traffic,continues){
 const {distance,speed}=rival;
 const horizon=distance+Math.max(9,speed*.5+speed**2/12+4),to=Math.min(path.length,horizon);
 const wrapped=continues&&horizon>path.length?Math.min(distance,horizon-path.length):0;
 let limit=Infinity;
 for(const other of traffic){
  const options=[projectRaceDistance(path,other,distance,to)];
  if(wrapped>0)options.push(projectRaceDistance(path,other,0,wrapped)+path.length);
  for(const at of options){
   const position=sample(path,at>path.length?at-path.length:at);
   if(position.y+RACE_BODY.height<=other.y||other.y+other.body.height<=position.y)continue;
   const ahead=at-distance,cos=Math.abs(Math.cos(position.heading-other.heading)),sin=Math.abs(Math.sin(position.heading-other.heading));
   if(ahead<=0||gap(other,position)>=(RACE_BODY.width+other.body.width*cos+other.body.length*sin)/2)continue;
   const room=Math.max(0,ahead-(RACE_BODY.length+other.body.length*cos+other.body.width*sin)/2-.4);
   const leaderSpeed=Math.max(0,other.speed*Math.cos(position.heading-other.heading));
   limit=Math.min(limit,leaderSpeed+Math.sqrt(12*Math.max(0,room-leaderSpeed*.3)));
  }
 }
 return limit;
}

function passingLane(rival,race,traffic){
 const {distance,speed,path}=rival,look=Math.max(8,Math.min(24,5+speed*.8));
 if((distance<0&&!race.laneHasApproach)||distance+look>=path.length)return null;
 for(const lane of race.lanes){
  if(lane===path)continue;
  if([0,look/2,look].some(ahead=>gap(sample(lane,distance+ahead),sample(path,distance+ahead))<1.7))continue;
  if(raceLaneClear(lane,rival,traffic,look))return lane;
 }
 return null;
}

function raceLaneClear(lane,rival,traffic,look){
 const {distance,speed}=rival;
 return traffic.every(other=>{
   const rear=Math.max(4.5,Math.min(18,4.5+(other.speed-speed)*.6));
   const at=projectRaceDistance(lane,other,distance-rear,distance+look);
   const position=sample(lane,at),yaw=angle(position.heading-other.heading);
   const width=(RACE_BODY.width+other.body.width*Math.abs(Math.cos(yaw))+other.body.length*Math.abs(Math.sin(yaw)))/2;
   return position.y+RACE_BODY.height<=other.y||other.y+other.body.height<=position.y||gap(other,position)>=width+.19;
 });
}

function laneForPowerup(game,rival,traffic,time){
 const {race}=game;
 if(!race.powerupLines.size)return null;
 const {path,speed,distance}=rival;
 const minimum=Math.max(5,speed*.95+2),look=minimum+12;
 const ready=part=>part.type==='dashPad'||!rival.heldItem&&itemBoxReady(game,part,time);
 const ahead=(sites)=>sites?.some(({at,part})=>at>=distance&&at<=distance+look&&ready(part));
 if((distance<0&&!race.laneHasApproach)||ahead(race.powerupLines.get(path)))return null;
 for(const [lane,sites] of race.powerupLines){
  if(lane===path)continue;
  const available=sites.some(({at,part})=>at>=distance+minimum&&at<=distance+look&&ready(part));
  if(available&&raceLaneClear(lane,rival,traffic,look))return lane;
 }
 return null;
}

function raceLanePose(path,lane,distance,progress){
 const from=sample(path,distance);
 if(!lane)return from;
 const to=sample(lane,distance),blend=progress*progress*(3-2*progress);
 return {...mix(from,to,blend),heading:from.heading+angle(to.heading-from.heading)*blend,
  pitch:from.pitch+(to.pitch-from.pitch)*blend};
}

function raceMovement(rival,traffic,dt,acceleration,slick){
 const {path,distance,speed,laneChange}=rival;
 let progress=laneChange?Math.min(1,laneChange.progress+dt/.95):0;
 const positionAt=at=>{
  const pose=raceLanePose(path,laneChange?.lane,at,progress);
  if(laneChange&&at-distance>.04){
   const turn=angle(direction(rival,pose)-pose.heading);
   pose.heading+=Math.max(-.28,Math.min(.28,turn));
  }
  if(slick)pose.heading+=rival.slickDirection*.36*slick;
  return pose;
 };
 const before={...rival,body:RACE_BODY};
 const bodies=traffic.map(other=>({other,overlap:raceBodyOverlap(before,other)}));
 const blockingCar=delta=>{
  const next={...positionAt(distance+delta),body:RACE_BODY};
  return bodies.find(({other,overlap})=>raceBodyOverlap(next,other)>overlap+.0001)?.other;
 };
 if(laneChange){
  // Leave room for side-by-side traffic even when the car has stopped moving forward.
  if(blockingCar(0))progress=laneChange.progress;
  laneChange.progress=progress;
 }
 // Only actual body contact can clamp travel. The following gap controls speed.
 const travel=Math.min(path.length-distance,(speed+acceleration*dt)*dt);
 const steps=Math.ceil(travel/.5);
 for(let i=1;i<=steps;i++){
  let low=travel*(i-1)/steps,high=travel*i/steps;
  let obstacle=blockingCar(high);
  if(!obstacle)continue;
  for(let j=0;j<7;j++){
   const mid=(low+high)/2,hit=blockingCar(mid);
   if(hit){high=mid;obstacle=hit;}
   else low=mid;
  }
  const heading=positionAt(distance+low).heading;
  return {stop:distance+low,positionAt,contactSpeed:Math.max(0,obstacle.speed*Math.cos(heading-obstacle.heading))};
 }
 return {stop:path.length,positionAt,contactSpeed:0};
}

function trailingCar(rival,traffic){
 const sine=Math.sin(rival.heading),cosine=Math.cos(rival.heading);
 return traffic.some(other=>{
  const dx=other.x-rival.x,dz=other.z-rival.z,behind=dx*sine+dz*cosine;
  return behind>3&&behind<14&&Math.abs(dx*cosine-dz*sine)<1.55&&
   Math.abs(other.y-rival.y)<1.9&&Math.cos(other.heading-rival.heading)>.6&&other.speed>3;
 });
}

export function stepRaceRivals(game,dt,time=game.time){
 const {town,car,race,player}=game;
 if(!race||race.startedAt===null)return;
 const moving=town.rivals.filter(rival=>rival.finishedAt===null).sort((a,b)=>
  (b.laps+b.distance/b.path.length)-(a.laps+a.distance/a.path.length));
 const lapCount=car.laps?.count||1;
 const playerTraffic=race.playerFinishedAt===null?{...player,heading:car.heading,
  speed:Math.sign(car.speed)*car.actualSpeed,body:car.dimensions??RACE_BODY}:null;
 for(const rival of moving){
  const now=sample(rival.path,rival.distance),ahead=sample(rival.path,Math.min(rival.path.length,rival.distance+5));
  const bend=Math.abs(angle(ahead.heading-now.heading));
  const topSpeed=(rival.customTune??car.tuning).maxSpeed*rival.speedFactor;
  const speedForBend=topSpeed/(1+2*bend/rival.corner);
  const traffic=moving.filter(other=>other!==rival&&other.finishedAt===null).map(other=>({...other,body:RACE_BODY}));
  if(playerTraffic)traffic.push(playerTraffic);
  const continues=rival.laps+1<lapCount;
  const currentLimit=raceLaneLimit(rival.path,rival,traffic,continues);
  const slick=raceSlickAmount(rival,time-dt);
  if(race.draft&&!slick)draftBoost(rival,rival,traffic,dt);
  if(!rival.laneChange&&time>=(rival.nextLaneChange??0)){
   const passingSpeed=speedForBend+(rival.dashPadTime>0?dashPadBonus(topSpeed):0);
   const lane=(passingSpeed>currentLimit+1.5?passingLane(rival,race,traffic):null)??laneForPowerup(game,rival,traffic,time);
   if(lane)rival.laneChange={lane,progress:0};
  }
  const target=rival.laneChange?.lane;
  const laneLimit=target?raceLaneLimit(target,rival,traffic,continues):currentLimit;
  if(rival.heldItem&&time-rival.itemPickedAt>=.85&&!target&&!slick){
   if(rival.heldItem==='shield'){
    if(game.raceSlicks.some(s=>Math.abs(s.y-rival.y)<1.3&&Math.hypot(s.x-rival.x,s.z-rival.z)<12)||
       time-rival.itemPickedAt>4)useRaceItem(game,rival,rival,time-dt);
   }else if(rival.heldItem==='slick'){
    if(trailingCar(rival,traffic))useRaceItem(game,rival,rival,time-dt);
   }else if(!(rival.dashPadTime>0)&&laneLimit>rival.speed+2){
    const next=sample(rival.path,rival.distance+Math.max(8,rival.speed*.9));
    if(bend<.2&&Math.abs(angle(next.heading-now.heading))<.26)useRaceItem(game,rival,rival,time-dt);
   }
  }
  const boosting=rival.dashPadTime>0&&!slick;
  const limit=(speedForBend+(boosting?dashPadBonus(topSpeed):0))*(1-.45*slick);
  const accel=rival.customTune?rival.customTune.acceleration/rival.customTune.mass*.65:4;
  const acceleration=boosting?DASH_PAD_ACCELERATION:accel*(1-.65*slick);
  const following=raceMovement(rival,traffic,dt,acceleration,slick);
  const previous={x:rival.x,y:rival.y,z:rival.z};
  drive(rival,Math.min(limit,laneLimit),following.stop,dt,{brakeAt:Infinity,throughEnd:continues,
   contactSpeed:following.contactSpeed,positionAt:following.positionAt,acceleration});
  if(rival.dashPadTime>0)rival.dashPadTime=Math.max(0,rival.dashPadTime-dt);
  if(race.pads.some(pad=>dashPadCrossed(pad,previous,rival)))rival.dashPadTime=DASH_PAD_SECONDS;
  if(!rival.heldItem)race.itemBoxes.some(box=>collectRaceItem(game,rival,box,previous,rival,time));
  hitRaceSlick(game,rival,previous,rival,time);
  if(rival.laneChange?.progress>=1){
   rival.path=target;
   rival.laneChange=null;
   rival.nextLaneChange=time+1.35;
  }
  if(rival.distance<rival.path.length-.035)continue;
  rival.laps++;
  if(rival.laps<lapCount){rival.distance=0;}
  else{rival.finishedAt=time;rival.braking=false;}
 }
}

function playerRaceDistance({race,car,player}){
 if(race.startedAt===null)return race.playerDistance;
 const {laps}=car,marks=race.checkpoints;
 const interval=laps?.markers.length?laps.nextMarker:
  car.nextGate>0?car.nextGate-1:marks.length-2;
 const from=marks[Math.max(0,interval)]??0,to=marks[interval+1]??race.path.length;
 const distance=projectRaceDistance(race.path,player,from,to);
 if(!distance&&!laps?.completed){
  const start=race.path.points[0],heading=race.player.heading;
  return Math.min(0,-(player.x-start.x)*Math.sin(heading)-(player.z-start.z)*Math.cos(heading));
 }
 return (laps?.completed??0)*race.path.length+distance;
}

export function raceStandings(game){
 const {race,town}=game;
 if(!race)return [];
 const roster=[{index:0,distance:playerRaceDistance(game),finishedAt:race.playerFinishedAt},
  ...town.rivals.map(rival=>({index:rival.index,distance:(rival.laps+rival.distance/rival.path.length)*race.path.length,
   finishedAt:rival.finishedAt}))];
 return roster.sort((a,b)=>{
  if(a.finishedAt===null&&b.finishedAt===null)return b.distance-a.distance||a.index-b.index;
  if(a.finishedAt===null)return 1;
  if(b.finishedAt===null)return -1;
  return a.finishedAt-b.finishedAt||a.index-b.index;
 });
}

export function townRaceRank(game){
 if(!game.town?.rivals.length)return null;
 const standings=raceStandings(game);
 return {rank:standings.findIndex(entry=>entry.index===0)+1,total:standings.length};
}
