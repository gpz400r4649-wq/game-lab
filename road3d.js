import {GRID} from './building3d.js?v=20261207s';
import {worldHalf,coordinateLimit} from './world3d.js?v=20261119d';
import {MAX_CAR_ELEVATION} from './limits3d.js?v=20261201f';
import {TERRAIN_STEP,bridgeRuns,terrainHasWater,terrainHeight} from './terrain3d.js?v=20261209f';

export const ROAD_WIDTHS=[4,8,12,16];
export const MAX_ROADS=64;
export const MAX_ROAD_POINTS=64;
export const ROAD_HEIGHT_STEP=1.5;
export const MAX_ROAD_HEIGHT=MAX_CAR_ELEVATION;
const roadEndHeight=(base,rise)=>Math.max(0,Math.min(MAX_ROAD_HEIGHT,base+rise));
export const ROAD_DECK_DEPTH=.32;
export const ROAD_BARRIERS=Object.freeze({
 mini:{height:.45,thickness:.16,bottom:0},
 highway:{height:1.05,thickness:.38,bottom:0},
 guardrail:{height:.83,thickness:.14,bottom:.54}
});
const ROAD_GRID_STEP=GRID.cell/2;
export const ROAD_SIDEWALK_WIDTH=2;
const MIN_SPACING=ROAD_GRID_STEP;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,
 ...(a.y||b.y?{y:(a.y||0)+((b.y||0)-(a.y||0))*t}:{})});

export function roadPoint(ground,world){
 if(!ground||!Number.isFinite(ground.x)||!Number.isFinite(ground.z))return null;
 const half=worldHalf(world);
 if(Math.abs(ground.x)>half||Math.abs(ground.z)>half)return null;
 const limit=coordinateLimit(world),snap=value=>Math.max(-limit,Math.min(limit,Math.round(value/ROAD_GRID_STEP)*ROAD_GRID_STEP))+0;
 return {x:snap(ground.x),z:snap(ground.z)};
}

export function roadGridSites(ground,world){
 if(!roadPoint(ground,world))return [];
 const limit=coordinateLimit(world);
 // The visible cell edges are at 4n + 2, with one point on each half-cell.
 const edge=value=>Math.max(-limit,Math.min(limit-GRID.cell,Math.floor((value+ROAD_GRID_STEP)/GRID.cell)*GRID.cell-ROAD_GRID_STEP));
 const x=edge(ground.x),z=edge(ground.z);
 const offsets=[0,ROAD_GRID_STEP,GRID.cell];
 return offsets.flatMap(dz=>offsets.map(dx=>({x:x+dx,z:z+dz})));
}

export function nearestRoadHandle(points,ground,radius=2.5){
 let nearest=-1,distanceToHandle=radius;
 for(const [index,point] of points.entries()){
  const gap=distance(point,ground);
  if(gap<distanceToHandle){nearest=index;distanceToHandle=gap;}
 }
 return nearest;
}

export function roadPointsFit(points,closed){
 if(closed&&points.length<3)return false;
 const fits=(a,b)=>{
  const span=distance(a,b);
  return span>=MIN_SPACING&&Math.abs((a.y||0)-(b.y||0))<=span;
 };
 return points.every((point,index)=>!index||fits(points[index-1],point))&&(!closed||fits(points[0],points.at(-1)));
}

export function roadSegmentAt(road,point){
 const path=savedRoadPath(road,true);
 let nearest=0,best=Infinity;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
  const length2=dx*dx+dz*dz;
  if(!length2)continue;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/length2));
  const projection=lerp(a,b,t);
  const cost=distance(point,projection)**2+((point.y||0)-(projection.y||0))**2;
  if(cost<best){best=cost;nearest=b.incomingSegment;}
 }
 const points=road.points;
 return {index:nearest,a:points[nearest],b:points[(nearest+1)%points.length],path};
}

export function roadRunBarrier(road,end){
 return road.segmentBarriers?.[end.incomingSegment]??roadSegmentStyle(road,end.incomingSegment).barrier;
}

export const roadSegmentStyle=(road,index)=>road.segmentStyles?.[index]??road;
export function replaceRoadSegmentStyle(road,index,style){
 if(!Number.isInteger(index)||index<0||index>=road.points.length-(road.closed?0:1))return road;
 const keys=['width','markings','sidewalk','barrier'],before=roadSegmentStyle(road,index);
 if(keys.every(key=>style[key]===before[key])&&roadRunBarrier(road,{incomingSegment:index})===style.barrier)return road;
 const segmentStyles={...road.segmentStyles},segmentBarriers={...road.segmentBarriers};
 if(keys.every(key=>style[key]===road[key]))delete segmentStyles[index];
 else segmentStyles[index]=Object.fromEntries(keys.filter(key=>style[key]!==undefined).map(key=>[key,style[key]]));
 delete segmentBarriers[index];
 return {...road,segmentStyles,segmentBarriers};
}

export function toggleRoadGuardrail(road,index){
 const segmentBarriers={...road.segmentBarriers};
 const base=roadSegmentStyle(road,index).barrier,current=segmentBarriers[index]??base;
 const next=current==='guardrail'?(base==='guardrail'?'none':base??'none'):'guardrail';
 if(next===(base??'none'))delete segmentBarriers[index];
 else segmentBarriers[index]=next;
 return {...road,segmentBarriers};
}

const reverseSidewalk=side=>side==='left'?'right':side==='right'?'left':side;
function remapSegments(road,segments,reverse=false){
 const result={};
 for(const key of ['segmentBarriers','segmentStyles'])if(road[key])result[key]=Object.fromEntries(segments.flatMap((old,index)=>{
  const label=Array.isArray(old)?road[key][old[0]]??road[key][old[1]]:road[key][old];
  return label===undefined?[]:[[index,reverse&&key==='segmentStyles'?{...label,sidewalk:reverseSidewalk(label.sidewalk)}:label]];
 }));
 return result;
}

export function reverseOpenRoad(road){
 const points=road.points.slice().reverse(),indices=Array.from({length:Math.max(0,points.length-1)},(_,index)=>points.length-2-index);
 const trafficDirection=road.trafficDirection==='forward'?'backward':road.trafficDirection==='backward'?'forward':undefined;
 return {...road,points,trafficDirection,sidewalk:reverseSidewalk(road.sidewalk),...remapSegments(road,indices,true)};
}

export function removeRoadPoint(road,index){
 const points=road.points.filter((_,i)=>i!==index),closed=road.closed&&roadPointsFit(points,true);
 const starts=road.points.map((_,i)=>i).filter(i=>i!==index);
 const segments=starts.slice(0,points.length-(closed?0:1)).map(i=>
  (i+1)%road.points.length===index?[i,index]:i);
 return {...road,points,closed,...remapSegments(road,segments)};
}

export function splitRoadAt(road,point){
 const {index}=roadSegmentAt(road,point);
 return splitRoadSection(road,index);
}

export function roadDemolitionSection(road,index){
 const points=road.points,edgeCount=points.length-(road.closed?0:1);
 const edge=i=>{
  const a=points[i],b=points[(i+1)%points.length],x=b.x-a.x,z=b.z-a.z;
  return {heading:Math.atan2(z,x),length:Math.hypot(x,z)};
 };
 const picked=edge(index),unit=Math.max(GRID.cell,road.width);
 if(picked.length>=unit)return {index,endIndex:index};
 const turn=(a,b)=>Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading));
 let first=index,last=index,angle=null;
 function follows(a,b){
  const left=edge(a),right=edge(b),bend=turn(left,right);
  if(Math.abs(left.length-right.length)>.001||Math.abs(bend)<.08||Math.abs(bend)>.7)return false;
  if(angle!==null)return Math.abs(bend-angle)<.001;
  angle=bend;return true;
 }
 // Keep the existing curve points, including after a previous cut.
 const count=Math.max(1,Math.round(unit/picked.length));
 const preferred=index-Math.floor((count-1)/2);
 while(first>Math.max(0,preferred)&&follows(first-1,first))first--;
 while(last<edgeCount-1&&last-first+1<count&&follows(last,last+1))last++;
 while(first>0&&last-first+1<count&&follows(first-1,first))first--;
 return {index:first,endIndex:last};
}

export function splitRoadSection(road,first,last=first){
 const {points,closed}=road;
 const indices=points.map((_,index)=>index);
 if(closed&&last-first+1>=points.length)return [];
 const pieces=closed?[Array.from({length:points.length-(last-first)},(_,index)=>(last+1+index)%points.length)]:
  [indices.slice(0,first+1),indices.slice(last+1)];
 return pieces.filter(piece=>piece.length>=2).map((piece,index)=>({
  ...road,id:index?crypto.randomUUID():road.id,points:piece.map(i=>points[i]),closed:false,
  ...remapSegments(road,piece.slice(0,-1))
 }));
}

function roadUnitStep(width,sector){
 const direction=sector*Math.PI/4,length=Math.max(GRID.cell,width);
 return {x:length*Math.round(Math.cos(direction)),z:length*Math.round(Math.sin(direction))};
}

function strokeUnits(displacement,step){
 return (displacement.x*step.x+displacement.z*step.z)/(step.x*step.x+step.z*step.z);
}

export function roadStrokeAim(width,displacement,lockedSector=null){
 if(lockedSector!==null&&strokeUnits(displacement,roadUnitStep(width,lockedSector))>1)return {sector:lockedSector,lockedSector};
 if(Math.hypot(displacement.x,displacement.z)<.5)return {sector:null,lockedSector:null};
 const sector=Math.round(Math.atan2(displacement.z,displacement.x)/(Math.PI/4));
 // Stay free to aim until the preview is long enough to add a second section.
 return {sector,lockedSector:strokeUnits(displacement,roadUnitStep(width,sector))>=1.5?sector:null};
}

const roadEndSnapMargin=width=>Math.min(3.8,Math.max(2.5,width*.45));

function straightEndConnection(roads,aim,from,end,unit,world){
 if(!roads.length)return null;
 const dx=end.x-from.x,dz=end.z-from.z,span=Math.hypot(dx,dz);
 const margin=roadEndSnapMargin(unit);
 const accept=point=>{
  const x=point.x-from.x,z=point.z-from.z;
  const forward=(x*dx+z*dz)/span,side=Math.abs(x*dz-z*dx)/span;
  return forward>=MIN_SPACING&&forward<=span+unit*.6&&side<=Math.min(margin,forward*.55)&&
   roadPointsFit([from,point],false);
 };
 const find=(point,range)=>roadConnection(roads,point,end.y,world,{endpointRange:range,centerRange:range,accept});
 return find(aim,2.5)||find(end,margin);
}

export function roadPiecePlacement(road,aim,world,{start=null,height=0,grade=0,slope,connections=[]}={}){
 if(!roadPoint(aim,world)||road.closed)return null;
 const tail=road.points.at(-1),origin=tail||start||roadPoint(aim,world);
 const base=origin.y??height,x=aim.x-origin.x,z=aim.z-origin.z;
 if(tail&&Math.hypot(x,z)<.55)return null;
 const sector=Math.hypot(x,z)<1?-2:Math.round(Math.atan2(z,x)/(Math.PI/4));
 const length=Math.max(GRID.cell,road.width);
 const step=roadUnitStep(road.width,sector);
 const y=roadEndHeight(base,slope===undefined?grade*ROAD_HEIGHT_STEP:slope*Math.hypot(step.x,step.z));
 const nominal={x:origin.x+step.x,y,z:origin.z+step.z};
 const join=straightEndConnection(connections,aim,origin,nominal,length,world);
 const end=join?{x:join.x,y:join.y,z:join.z}:nominal;
 const limit=coordinateLimit(world);
 if(Math.abs(end.x)>limit||Math.abs(end.z)>limit)return null;
 const previous=road.points.at(-2);
 if(previous&&distance(previous,end)<MIN_SPACING&&Math.abs((previous.y||0)-end.y)<.3)return null;
 const points=tail?[...road.points,end]:[{x:origin.x,y:base,z:origin.z},end];
 return points.length<=MAX_ROAD_POINTS&&roadPointsFit(points,false)?{points,end}:null;
}

export function roadStrokePlacement(road,displacement,sector,world,{start,height=0,grade=0,slope,connections=[]}){
 if(road.closed)return null;
 const origin=road.points.at(-1)||start;
 if(!origin)return null;
 const step=roadUnitStep(road.width,sector),limit=coordinateLimit(world);
 const rise=slope===undefined?grade*ROAD_HEIGHT_STEP:slope*Math.hypot(step.x,step.z);
 const distanceInUnits=strokeUnits(displacement,step);
 if(distanceInUnits<=0)return null;
 const points=road.points.length?road.points.slice():[{x:origin.x,y:origin.y??height,z:origin.z}];
 const aim={x:origin.x+displacement.x,z:origin.z+displacement.z},unit=Math.max(GRID.cell,road.width);
 const count=Math.min(MAX_ROAD_POINTS-points.length,Math.max(1,Math.round(distanceInUnits)));
 for(let i=1;i<=count;i++){
  const previous=points.at(-1);
  const end={x:origin.x+step.x*i,y:roadEndHeight(origin.y??height,i*rise),
   z:origin.z+step.z*i};
  if(Math.abs(end.x)>limit||Math.abs(end.z)>limit||distance(previous,end)<MIN_SPACING)break;
  if(points.length>1&&distance(points.at(-2),end)<MIN_SPACING&&Math.abs((points.at(-2).y||0)-end.y)<.3)break;
  if(i===count){
   const join=straightEndConnection(connections,aim,previous,end,unit,world);
   if(join)Object.assign(end,{x:join.x,y:join.y,z:join.z});
  }
  points.push(end);
 }
 return points.length>Math.max(road.points.length,1)?{points,end:points.at(-1)}:null;
}

export function roadArcPlacement(road,aim,world,{start,side=1,slope=0,connections=[]}={}){
 if(road.closed)return null;
 const origin=road.points.at(-1)||start,point=roadPoint(aim,world);
 if(!origin||!point)return null;
 const base=origin.y||0,head=road.points[0],limit=coordinateLimit(world),minDiameter=Math.max(8,road.width+2);
 const heightAt=end=>roadEndHeight(base,slope*distance(origin,end)*Math.PI/2);
 const closes=road.points.length>=2&&Math.abs((head.y||0)-heightAt(head))<=.3&&distance(aim,head)<=2.5;
 const margin=roadEndSnapMargin(road.width);
 const join=closes?head:roadConnection(connections,aim,heightAt(aim),world,{
  endpointRange:margin,centerRange:margin,accept:end=>distance(origin,end)>=minDiameter
 });
 function buildArc(end,closed,snapped=false){
  const dx=end.x-origin.x,dz=end.z-origin.z,diameter=Math.hypot(dx,dz);
  if(diameter<minDiameter)return null;
  // The snapped endpoints define the diameter, so the result stays semicircular.
  const divisions=Math.min(16,Math.floor(Math.PI/(2*Math.asin((MIN_SPACING+.00001)/diameter))));
  const step=diameter*Math.sin(Math.PI/(2*divisions));
  const yAt=i=>snapped?base+((end.y||0)-base)*i/divisions:roadEndHeight(base,slope*i*step);
  const points=road.points.length?road.points.slice():[{x:origin.x,y:base,z:origin.z}];
  if(points.length+divisions-(closed?1:0)>MAX_ROAD_POINTS)return null;
  for(let i=1;i<divisions;i++){
   const angle=Math.PI*i/divisions,along=(1-Math.cos(angle))/2,across=side*Math.sin(angle)/2;
   points.push({x:origin.x+dx*along-dz*across,y:yAt(i),z:origin.z+dz*along+dx*across});
  }
  if(!closed)points.push({x:end.x,y:yAt(divisions),z:end.z});
  if(points.some(p=>Math.abs(p.x)>limit||Math.abs(p.z)>limit)||!roadPointsFit(points,closed))return null;
  return {points,end:closed?end:{...end,y:yAt(divisions)},closed};
 }
 return (join&&buildArc(join,closes,true))||buildArc(point,false);
}

function horizontalDirection(a,b){
 const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
 return {x:dx/length,z:dz/length};
}

function roadTurn(a,b){
 return Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z);
}

function isCurvedEnd(points){
 let before=0;
 for(let i=1;i<Math.min(points.length-1,7);i++){
  const a=horizontalDirection(points[i-1],points[i]),b=horizontalDirection(points[i],points[i+1]);
  const turn=roadTurn(a,b);
  if(Math.abs(turn)>.08&&Math.abs(turn)<.8&&before*turn>0)return true;
  before=Math.abs(turn)>.08&&Math.abs(turn)<.8?turn:0;
 }
 return false;
}

function alignCurveEnd(road,atStart,direction,world){
 const points=atStart?road.points:road.points.slice().reverse();
 const origin=points[0],inward=horizontalDirection(origin,points[1]),limit=coordinateLimit(world);
 if(inward.x*direction.x+inward.z*direction.z>.995)return road;
 // Preserve the opposite end and try transitions of increasing length until the
 // old control points can be replaced without folding back or moving too close.
 let best=null,bestScore=Infinity;
 const max=Math.min(9,points.length-2,Math.max(3,Math.floor((points.length-1)*.6)));
 for(let count=3;count<=max;count++){
  const finish=points[count],span=distance(origin,finish);
  if(span<=MIN_SPACING+.05)continue;
  const chord=horizontalDirection(origin,finish);
  if(direction.x*chord.x+direction.z*chord.z<-.4)continue;
  const reach=Math.max(MIN_SPACING+.05,Math.min(distance(origin,points[1]),span/count));
  const p1={x:origin.x+direction.x*reach,y:(origin.y||0)+((finish.y||0)-(origin.y||0))*reach/span,z:origin.z+direction.z*reach};
  const remaining=distance(p1,finish),exit=horizontalDirection(points[count-1],points[count+1]),handle=remaining*.37;
  const a={x:p1.x+direction.x*handle,z:p1.z+direction.z*handle};
  const b={x:finish.x-exit.x*handle,z:finish.z-exit.z*handle};
  const next=[origin,p1];
  for(let i=1;i<count-1;i++){
   const t=i/(count-1),s=1-t;
   next.push({x:p1.x*s*s*s+3*a.x*s*s*t+3*b.x*s*t*t+finish.x*t*t*t,
    y:(p1.y||0)+((finish.y||0)-(p1.y||0))*t,
    z:p1.z*s*s*s+3*a.z*s*s*t+3*b.z*s*t*t+finish.z*t*t*t});
  }
  next.push(...points.slice(count));
  if(next.some(p=>Math.abs(p.x)>limit||Math.abs(p.z)>limit)||!roadPointsFit(next,false))continue;
  let sharpest=0;
  for(let i=1;i<=count;i++){
   const turn=roadTurn(horizontalDirection(next[i-1],next[i]),horizontalDirection(next[i],next[i+1]));
   sharpest=Math.max(sharpest,Math.abs(turn));
  }
  const score=sharpest+count*.018;
  if(score<bestScore){best=next;bestScore=score;}
 }
 return best?{...road,points:atStart?best:best.reverse()}:road;
}

export function alignRoadEndpoints(roads,world){
 if(!roads||roads.length<2)return roads;
 const ends=roads.flatMap((road,index)=>{
  if(road.closed||road.points.length<2)return [];
  return [true,false].map(atStart=>{
   const points=atStart?road.points:road.points.slice().reverse();
   return {index,atStart,point:points[0],direction:horizontalDirection(points[0],points[1]),curve:isCurvedEnd(points)};
  });
 });
 const next=roads.slice();
 for(const end of ends){
  if(!end.curve)continue;
  const matches=ends.filter(other=>other.index!==end.index&&distance(end.point,other.point)<.04&&Math.abs((end.point.y||0)-(other.point.y||0))<.12);
  if(matches.length!==1||matches[0].curve)continue;
  if(roads.some((road,index)=>index!==end.index&&index!==matches[0].index&&
   closestOnPath(savedRoadPath(road),{...end.point,y:end.point.y||0},.14,undefined,.12)))continue;
  const {x,z}=matches[0].direction;
  next[end.index]=alignCurveEnd(next[end.index],end.atStart,{x:-x,z:-z},world);
 }
 return next.some((road,index)=>road!==roads[index])?next:roads;
}

export function roadRepairEnds(roads){
 const paths=roads.map(road=>[road,savedRoadPath(road)]);
 return roads.flatMap(road=>road.closed?[]:[0,road.points.length-1].flatMap(index=>{
  const point=road.points[index];
  const connected=paths.some(([other,path])=>other!==road&&closestOnPath(path,{...point,y:point.y||0},.38,undefined,.27));
  return connected?[]:[{id:road.id,index,point}];
 }));
}

export function roadRepairPlan(world,first,second,id){
 const roads=world.roads;
 const a=roads.find(road=>road.id===first.id),b=roads.find(road=>road.id===second.id);
 const isEnd=(road,end)=>road&&!road.closed&&(end.index===0||end.index===road.points.length-1);
 if(!isEnd(a,first)||!isEnd(b,second)||a===b&&first.index===second.index)return {reason:'べつの道のはしを えらぼう'};
 const closes=a===b;
 if(closes&&a.points.length<3)return {reason:'この道だけでは ひとまわりにできないよ'};
 if(closes&&first.index===0)[first,second]=[second,first];
 const from=a.points[first.index],to=b.points[second.index],span=distance(from,to);
 if(span<MIN_SPACING)return {reason:'２つのはしが近すぎて つなげないよ'};
 if(!roadPointsFit([from,to],false))return {reason:'高さの差が大きすぎるよ。道の高さを ちょうせいしよう'};
 const direction=(road,forward)=>road.trafficDirection?((road.trafficDirection==='forward')===forward?'forward':'backward'):undefined;
 const startDirection=direction(a,first.index!==0),endDirection=direction(b,second.index===0);
 if(startDirection&&endDirection&&startDirection!==endDirection)return {reason:'一方通行のむきを たしかめよう'};
 const across=horizontalDirection(from,to),out=horizontalDirection(a.points[first.index===0?1:first.index-1],from),
  into=horizontalDirection(to,b.points[second.index===0?1:second.index-1]);
 const dot=(x,y)=>x.x*y.x+x.z*y.z;
 let points=[from,to];
 if(span>=6&&dot(out,across)>-.1&&dot(into,across)>-.1&&(dot(out,across)<.97||dot(into,across)<.97)){
  const handle=span*.36,divisions=Math.min(12,Math.floor(span/3));
  const c1={x:from.x+out.x*handle,z:from.z+out.z*handle},c2={x:to.x-into.x*handle,z:to.z-into.z*handle};
  const curve=[from];
  for(let i=1;i<divisions;i++){
   const t=i/divisions,s=1-t,at=key=>s**3*from[key]+3*s*s*t*c1[key]+3*s*t*t*c2[key]+t**3*to[key];
   curve.push({...lerp(from,to,t),x:at('x'),z:at('z')});
  }
  curve.push(to);
  const limit=coordinateLimit(world);
  if(roadPointsFit(curve,false)&&curve.every(p=>Math.abs(p.x)<=limit&&Math.abs(p.z)<=limit))points=curve;
 }
 const index=first.index===0?0:first.index-1,style=roadSegmentStyle(a,index);
 const {width,markings,sidewalk}=style,barrier=roadRunBarrier(a,{incomingSegment:index});
 const repairStyle={width,markings,sidewalk:first.index===0?reverseSidewalk(sidewalk):sidewalk,barrier:barrier==='none'?undefined:barrier};
 if(closes&&a.points.length+points.length-2<=MAX_ROAD_POINTS&&a.points.length+points.length-2>=3){
  const joined={...a,closed:true,points:[...a.points,...points.slice(1,-1)],segmentStyles:{...a.segmentStyles}};
  for(let i=a.points.length-1;i<joined.points.length;i++)joined.segmentStyles[i]=repairStyle;
  return {roads:roads.map(road=>road===a?joined:road),road:joined};
 }
 if(roads.length>=MAX_ROADS)return {reason:'道がいっぱいです。いらない道をへらそう'};
 const road={id,closed:false,points,...repairStyle,trafficDirection:startDirection||endDirection};
 return {roads:[...roads,road],road};
}

export function traceRoadPoints(road,samples,world,{straight=false,first=null,last=null}={}){
 if(!samples.length||road.points.length>=MAX_ROAD_POINTS)return road.points;
 // Keep the ends and the bends of a stroke, leaving out small finger movements.
 const ends=new Set([0,samples.length-1]),spans=[[0,samples.length-1]];
 const tolerance=Math.max(1.25,road.width*.16);
 while(!straight&&spans.length&&ends.size<MAX_ROAD_POINTS-road.points.length){
  const [start,end]=spans.pop(),a=samples[start],b=samples[end];
  const dx=b.x-a.x,dz=b.z-a.z,length2=dx*dx+dz*dz;
  let index=-1,furthest=tolerance;
  for(let i=start+1;i<end;i++){
   const x=samples[i].x-a.x,z=samples[i].z-a.z;
   const t=length2?Math.max(0,Math.min(1,(x*dx+z*dz)/length2)):0;
   const gap=Math.hypot(x-t*dx,z-t*dz);
   if(gap>furthest){index=i;furthest=gap;}
  }
  if(index>=0){ends.add(index);spans.push([start,index],[index,end]);}
 }
 const points=[...road.points],height=points.at(-1)?.y||0;
 for(const index of [...ends].sort((a,b)=>a-b)){
  const connection=index===samples.length-1?last||(!index?first:null):index===0?first:null;
  let raw=samples[index];
  if(straight&&!connection&&points.length&&index===samples.length-1){
   const origin=points.at(-1),dx=raw.x-origin.x,dz=raw.z-origin.z,angle=Math.atan2(dz,dx),step=Math.PI/4;
   const snapped=Math.round(angle/step)*step;
   if(Math.abs(angle-snapped)<.12){const length=Math.hypot(dx,dz);raw={x:origin.x+Math.cos(snapped)*length,z:origin.z+Math.sin(snapped)*length};}
  }
  const point=connection?{x:connection.x,y:connection.y,z:connection.z}:roadPoint(raw,world)||roadPoint(samples[index],world);
  const limit=index===samples.length-1?MAX_ROAD_POINTS:MAX_ROAD_POINTS-1;
  if(!point||points.length>=limit)continue;
  if(!connection&&height)point.y=height;
  if(straight)point.corner='straight';
  if(points.length&&distance(points.at(-1),point)<MIN_SPACING)continue;
  points.push(point);
 }
 // A drag almost back to the first point should still allow the loop tool.
 if(points.length>2&&points.length>road.points.length&&distance(points[0],points.at(-1))<MIN_SPACING)points.pop();
 return points.length>road.points.length&&roadPointsFit(points,road.closed)?points:road.points;
}

export function validRoads(roads,world){
 if(roads===undefined)return true;
 if(!Array.isArray(roads)||roads.length>MAX_ROADS)return false;
 const limit=coordinateLimit(world),ids=new Set();
 for(const road of roads){
  if(!road||typeof road.id!=='string'||!road.id||road.id.length>80||ids.has(road.id)||!ROAD_WIDTHS.includes(road.width)||typeof road.closed!=='boolean'||!Array.isArray(road.points)||road.points.length<2||road.points.length>MAX_ROAD_POINTS)return false;
  if(!validStyle(road))return false;
  if(road.trafficDirection!==undefined&&!['forward','backward'].includes(road.trafficDirection)||
   road.trafficPriority!==undefined&&typeof road.trafficPriority!=='boolean')return false;
  const validSegments=(segments,valid)=>segments===undefined||segments&&typeof segments==='object'&&!Array.isArray(segments)&&
   Object.entries(segments).every(([index,value])=>/^\d{1,2}$/.test(index)&&String(Number(index))===index&&
    Number(index)<road.points.length-(road.closed?0:1)&&valid(value));
  if(!validSegments(road.segmentBarriers,barrier=>barrier==='none'||barrier==='guardrail')||!validSegments(road.segmentStyles,validStyle))return false;
  if(!road.points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=limit&&Math.abs(p.z)<=limit&&
   (p.corner===undefined||p.corner==='straight')&&(p.y===undefined||Number.isFinite(p.y)&&p.y>=0&&p.y<=MAX_ROAD_HEIGHT))||!roadPointsFit(road.points,road.closed))return false;
  ids.add(road.id);
 }
 return true;
}
function validStyle(style){
 return !!style&&ROAD_WIDTHS.includes(style.width)&&
  (style.barrier===undefined||typeof style.barrier==='string'&&Object.hasOwn(ROAD_BARRIERS,style.barrier))&&
  (style.markings===undefined||style.markings==='street')&&
  (style.sidewalk===undefined||['left','right','both'].includes(style.sidewalk));
}

// Cut a little off the two sides of each corner. The curve is tangent to both
// straight sections, and all its points stay inside the corner’s triangle.
export function sampleRoad(road,withSegments=false){
 const {points,width,closed}=road;
 const previousIndex=index=>(index+points.length-1)%points.length;
 const tagged=(point,index)=>withSegments?{...point,incomingSegment:index}:{...point};
 if(points.length<3)return points.map((point,index)=>tagged(point,previousIndex(index)));
 const path=[];
 for(const [index,point] of points.entries()){
  if(point.corner==='straight'||!closed&&(index===0||index===points.length-1)){path.push(tagged(point,previousIndex(index)));continue;}
  const previous=points[(index+points.length-1)%points.length],next=points[(index+1)%points.length];
  const from=distance(previous,point),to=distance(next,point);
  if(from<.001||to<.001){path.push(tagged(point,previousIndex(index)));continue;}
  const cut=Math.min(from*.4,to*.4,width*1.4);
  const entry=lerp(point,previous,cut/from),exit=lerp(point,next,cut/to);
  for(let step=0;step<=12;step++){
   const t=step/12;path.push(tagged(lerp(lerp(entry,point,t),lerp(point,exit,t),t),step<=6?previousIndex(index):index));
  }
 }
 if(closed)path.push({...path[0]});
 return path;
}

const roadPaths=new WeakMap(),segmentPaths=new WeakMap();
export function savedRoadPath(road,withSegments=false){
 const cache=withSegments?segmentPaths:roadPaths;
 let path=cache.get(road);
 if(!path){path=sampleRoad(road,withSegments);cache.set(road,path);}
 return path;
}

function bearing(a,b){
 const x=b.x-a.x,z=b.z-a.z,length=Math.hypot(x,z);
 return length<.0001?null:{x:-z/length,z:x/length};
}
export function roadSections(path,closed){
 return path.map((point,i)=>{
  const previous=i?path[i-1]:closed?path.at(-2):null;
  const next=path[i+1]||(closed?path[1]:null);
  const left=previous&&bearing(previous,point),right=next&&bearing(point,next);
  const normal=left||right||{x:1,z:0};
  if(!left||!right)return {...point,nx:normal.x,nz:normal.z};
  const x=left.x+right.x,z=left.z+right.z,length=Math.hypot(x,z);
  if(length<.05)return {...point,nx:right.x,nz:right.z};
  const scale=Math.min(1.5,1/Math.max(.1,(x*right.x+z*right.z)/length))/length;
  return {...point,nx:x*scale,nz:z*scale};
 });
}
function withSegmentWidths(path,road){
 if(path.length<2||!Object.keys(road.segmentStyles||{}).length)return path;
 const widthAt=i=>roadSegmentStyle(road,path[i].incomingSegment).width/2;
 const radii=path.map((_,i)=>{
  const before=i?widthAt(i):road.closed?widthAt(path.length-1):widthAt(1);
  const after=i<path.length-1?widthAt(i+1):road.closed?widthAt(1):before;
  return Math.min(before,after);
 });
 return path.flatMap((point,i)=>{
  const end={...point,roadRadius:radii[i]};
  if(!i||distance(path[i-1],point)<.002)return [end];
  const radius=widthAt(i),a=path[i-1];
  const cuts=[...(radii[i-1]<radius?[1/3]:[]),...(radii[i]<radius?[2/3]:[])];
  const added=cuts.map(t=>({...lerp(a,point,t),roadRadius:radius,incomingSegment:point.incomingSegment,
   ...Object.fromEntries(['widthScale','leftWalk','rightWalk'].map(key=>[key,(a[key]??1)+((point[key]??1)-(a[key]??1))*t]))}));
  return [...added,end];
 });
}
export const roadHalfWidth=(road,point)=>point?.roadRadius??road.width/2;
export const roadHasSidewalk=(style,side)=>style.sidewalk==='both'||style.sidewalk===side;
export const roadSidewalkWidth=(point,side)=>ROAD_SIDEWALK_WIDTH*(point[side+'Walk']??1)/(point.widthScale??1);

function roadEndJoin(a,b,ends){
 const close=distance(a.point,b.point),height=Math.abs((a.point.y||0)-(b.point.y||0));
 if(height>=.12||a.road===b.road)return null;
 const u=a.inward,v=b.inward,dot=u.x*v.x+u.z*v.z;
 if(dot>.6)return null;
 if(close<.04)return {point:lerp(a.point,b.point,.5),dot,close};
 // Meet at the intersection of the two endpoint directions on older layouts
 // with a short gap at a bend. The approach portions keep their original line.
 if(close>Math.min(2.5,a.width/2,b.width/2))return null;
 const cross=u.x*v.z-u.z*v.x;
 if(dot<-.94&&Math.abs(cross)<.35){
  const meetsBranch=ends.some(end=>end.road!==a.road&&end.road!==b.road&&
   Math.abs(end.inward.x*u.x+end.inward.z*u.z)<.45&&
   distance(end.point,a.point)<=2.5&&distance(end.point,b.point)<=2.5&&
   Math.abs((end.point.y||0)-(a.point.y||0))<.12);
  return close<=.32||meetsBranch?{point:lerp(a.point,b.point,.5),dot,close}:null;
 }
 if(Math.abs(cross)<.35)return null;
 const dx=b.point.x-a.point.x,dz=b.point.z-a.point.z;
 const alongA=(dx*v.z-dz*v.x)/cross,alongB=(dx*u.z-dz*u.x)/cross;
 if(Math.abs(alongA)>Math.min(2.5,a.length/3)||Math.abs(alongB)>Math.min(2.5,b.length/3))return null;
 const point={x:a.point.x+u.x*alongA,z:a.point.z+u.z*alongA,y:((a.point.y||0)+(b.point.y||0))/2};
 return {point,dot,close};
}

function roadSectionPath(road){
 const path=savedRoadPath(road,true);
 // A redundant peg immediately before a square corner can make the inside
 // edge double back. Keep the peg editable, but use one strip up to the corner.
 return path.filter((point,i)=>{
  const before=path[i-1],after=path[i+1];
  if(point.corner!=='straight'||!before||!after)return true;
  const a=roadSegmentStyle(road,point.incomingSegment),b=roadSegmentStyle(road,after.incomingSegment);
  if(a.width!==b.width||a.sidewalk!==b.sidewalk||a.markings!==b.markings||roadRunBarrier(road,point)!==roadRunBarrier(road,after))return true;
  const reach=a.width/2+(a.sidewalk?ROAD_SIDEWALK_WIDTH:0);
  if(distance(before,point)>=reach&&distance(point,after)>=reach)return true;
  const length=distance(before,after),ratio=distance(before,point)/length;
  if(!(ratio>0&&ratio<1))return true;
  const projected=lerp(before,after,ratio);
  return distance(point,projected)>.00001||Math.abs((point.y||0)-(projected.y||0))>.00001;
 });
}

export function createRoadSectionQuery(roads,onlyRoad=null){
 const ends=roads.flatMap(road=>{
  if(road.closed||road.points.length<2)return [];
  const points=road.points;
  return [true,false].map(first=>{
   const point=first?points[0]:points.at(-1),next=first?points[1]:points.at(-2);
   const style=roadSegmentStyle(road,first?0:points.length-2);
   return {road,point,first,style,width:style.width,inward:horizontalDirection(point,next),length:distance(point,next)};
  });
 });
 const joints=new Map(),cache=new Map();
 const partners=new Map(ends.map(end=>{
  const candidates=ends.flatMap(other=>{
   const join=roadEndJoin(end,other,ends);
   return join?[{...join,other}]:[];
  });
  candidates.sort((a,b)=>(a.dot>=-.94)-(b.dot>=-.94)||(a.close>=.04)-(b.close>=.04)||a.dot-b.dot||a.close-b.close);
  return [end,candidates[0]];
 }));
 for(const end of ends){
  const {road,point,first,inward}=end;
  if(onlyRoad&&road!==onlyRoad)continue;
  const match=partners.get(end);
  if(!match||partners.get(match.other)?.other!==end)continue;
  const {other}=match,outward=other.inward;
  // At a T junction the two through arms still share their cross-section.
  if(match.dot>-.9&&roads.some(item=>item!==road&&item!==other.road&&
   closestOnPath(savedRoadPath(item),{...point,y:point.y||0},.14,undefined,.12)))continue;
  const direction=first?1:-1,sameOrientation=first!==other.first;
  const dx=(inward.x-outward.x)*direction,dz=(inward.z-outward.z)*direction;
  const divisor=Math.max(.7*Math.hypot(dx,dz),direction*(dx*inward.x+dz*inward.z));
  const hasWalk=side=>roadHasSidewalk(other.style,sameOrientation?side:side==='left'?'right':'left');
  const joint={point:match.point,nx:-dz/divisor,nz:dx/divisor,scale:Math.min(1,other.width/end.width),
   neighbor:{road:other.road,end:other.first?'start':'end'},
   leftWalk:hasWalk('left')?1:0,rightWalk:hasWalk('right')?1:0};
  if(!joints.has(road))joints.set(road,{});
  joints.get(road)[first?'start':'end']=joint;
 }
 const sectionsFor=road=>{
  if(cache.has(road))return cache.get(road);
  let path=roadSectionPath(road);
  const joint=joints.get(road);
  if(joint){
   path=path.map((point,i)=>({...point,...(i===0?joint.start?.point:i===path.length-1?joint.end?.point:null)}));
   const distances=[0];
   for(let i=1;i<path.length;i++)distances.push(distances[i-1]+distance(path[i-1],path[i]));
   const length=distances.at(-1),reach=Math.min(road.width*1.25,length/(joint.start&&joint.end?2:1));
   const cuts=[...new Set([...(joint.start?[reach]:[]),...(joint.end?[length-reach]:[])])].sort((a,b)=>a-b);
   path=path.flatMap((point,i)=>{
    if(!i)return [{...point,along:0}];
    const from=distances[i-1],to=distances[i];
    const added=cuts.filter(cut=>cut>from+.001&&cut<to-.001).map(cut=>
     ({...lerp(path[i-1],point,(cut-from)/(to-from)),incomingSegment:point.incomingSegment,along:cut}));
    return [...added,{...point,along:to}];
   }).map((point,i,expanded)=>{
    const after=joint.end&&(!joint.start||length-point.along<point.along),end=after?joint.end:joint.start;
    if(!end||!reach)return point;
    const fraction=Math.max(0,1-(after?length-point.along:point.along)/reach);
    return {...point,widthScale:1+(end.scale-1)*fraction,leftWalk:1+(end.leftWalk-1)*fraction,rightWalk:1+(end.rightWalk-1)*fraction,
     ...(i===0&&joint.start||i===expanded.length-1&&joint.end?{jointNormal:{nx:end.nx,nz:end.nz}}:{})};
   });
  }
  const sections=roadSections(withSegmentWidths(path,road),road.closed).map(point=>point.jointNormal?{...point,...point.jointNormal}:point);
  cache.set(road,sections);return sections;
 };
 sectionsFor.joinedEnd=(road,end)=>{
  const neighbor=joints.get(road)?.[end]?.neighbor;
  return neighbor&&joints.get(neighbor.road)?.[neighbor.end]?.neighbor?.road===road?neighbor:null;
 };
 return sectionsFor;
}

export function roadVertex(point,offset,half){
 const clip=value=>Math.max(-half,Math.min(half,value));
 offset*=point.widthScale??1;
 return {x:clip(point.x+point.nx*offset),y:point.y||0,z:clip(point.z+point.nz*offset)};
}

export function roadTerrainConflicts(roads,world,check=roads,previousTerrain,visitConflict=null){
 const terrain=world.terrain;
 if(!terrain||!Object.values(terrain).some(height=>height>0))return [];
 const half=worldHalf(world),getSections=createRoadSectionQuery(roads),vertices=[];
 const nearHill=points=>{
  const xs=points.map(point=>point.x/TERRAIN_STEP),zs=points.map(point=>point.z/TERRAIN_STEP);
  const right=Math.ceil(Math.max(...xs)),end=Math.ceil(Math.max(...zs));
  for(let x=Math.floor(Math.min(...xs));x<=right;x++)for(let z=Math.floor(Math.min(...zs));z<=end;z++)
   if(terrain[x+','+z]>0)return true;
  return false;
 };
 for(const road of check){
  const sections=getSections(road);
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],style=roadSegmentStyle(road,b.incomingSegment);
   const edge=(point,side,sign)=>roadVertex(point,sign*(roadHalfWidth(road,point)+(roadHasSidewalk(style,side)?roadSidewalkWidth(point,side):0)),half);
   const leftA=edge(a,'left',-1),rightA=edge(a,'right',1),leftB=edge(b,'left',-1),rightB=edge(b,'right',1);
   if(!nearHill([leftA,rightA,leftB,rightB]))continue;
   const rows=Math.max(1,Math.ceil(Math.max(distance(leftA,leftB),distance(rightA,rightB))));
   const cols=Math.max(1,Math.ceil(Math.max(distance(leftA,rightA),distance(leftB,rightB))));
   const strip=t=>{
    const left=lerp(leftA,leftB,t),right=lerp(rightA,rightB,t);
    return Array.from({length:cols+1},(_,j)=>{
     const point=lerp(left,right,j/cols);
     return {...point,ground:terrainHeight(terrain,point.x,point.z)};
    });
   };
   let first=strip(0);
   for(let row=1;row<=rows;row++){
    const last=strip(row/rows);
    for(let col=0;col<cols;col++){
     const p=first[col],q=first[col+1],r=last[col+1],s=last[col];
    const blocksRoad=point=>point.ground>(point.y||0)+.035&&
     (!previousTerrain||point.ground>terrainHeight(previousTerrain,point.x,point.z)+.001);
    if(visitConflict){
     for(const point of [p,q,r,s])if(blocksRoad(point))visitConflict(point,a,b);
    }else if([p,q,r,s].some(blocksRoad))
     for(const point of [p,q,r,p,r,s])vertices.push(point.x,Math.max(point.ground,point.y||0)+.08,point.z);
    }
    first=last;
   }
  }
 }
 return vertices;
}

export function cutRoadTerrain(roads,world,road,maxDepth=Infinity){
 const terrain={...world.terrain},caps=new Map(),limit=worldHalf(world)/TERRAIN_STEP;
 roadTerrainConflicts(roads,world,[road],undefined,(point,a,b)=>{
  const gx=point.x/TERRAIN_STEP,gz=point.z/TERRAIN_STEP;
  const x=Math.floor(gx),z=Math.floor(gz),u=gx-x,v=gz-z;
  // Use the same triangle as terrainHeight. Extrapolate the road grade to its corners
  // so a road on a slope does not turn into a series of flat cuts.
  const corners=u+v<=1?[[x,z,1-u-v],[x+1,z,u],[x,z+1,v]]:[[x+1,z+1,u+v-1],[x+1,z,1-v],[x,z+1,1-u]];
  const dx=b.x-a.x,dz=b.z-a.z,span=dx*dx+dz*dz,dy=(b.y||0)-(a.y||0);
  for(const [i,j,weight] of corners){
   if(weight<=1e-6||Math.abs(i)>limit||Math.abs(j)>limit)continue;
   const along=span?((i*TERRAIN_STEP-point.x)*dx+(j*TERRAIN_STEP-point.z)*dz)/span:0;
   const cap=Math.max(0,Math.floor(((point.y||0)+along*dy-.035)*2)/2);
   const key=i+','+j;
   if(terrain[key]>cap)caps.set(key,Math.min(caps.get(key)??Infinity,cap));
  }
 });
 if(!caps.size)return world.terrain;
 for(const [key,cap] of caps){
  const height=Math.max(cap,terrain[key]-maxDepth);
  if(height)terrain[key]=height;else delete terrain[key];
 }
 return terrain;
}

export function roadBarrierOffset(road,side,point){return side*(roadHalfWidth(road,point)-.12);}

// Keep lines and sidewalk surfaces outside overlapping pavement at the same level.
export function createRoadOpenings(roads,half,sectionsFor=createRoadSectionQuery(roads),entrances=[]){
 const cell=16,buckets=new Map(),long=[],triangles=[];
 function addTriangle(p,q,r,id,span,entrance=false){
  const ux=q.x-p.x,uz=q.z-p.z,vx=r.x-p.x,vz=r.z-p.z,det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-8)return;
  const t={id,span,entrance,p,ux,uz,vx,vz,det,uy:q.y-p.y,vy:r.y-p.y,minX:Math.min(p.x,q.x,r.x),maxX:Math.max(p.x,q.x,r.x),minZ:Math.min(p.z,q.z,r.z),maxZ:Math.max(p.z,q.z,r.z)};
  triangles.push(t);
  const left=Math.floor(t.minX/cell),right=Math.floor(t.maxX/cell),near=Math.floor(t.minZ/cell),far=Math.floor(t.maxZ/cell);
  if((right-left+1)*(far-near+1)>64){long.push(t);return;}
  for(let x=left;x<=right;x++)for(let z=near;z<=far;z++){
   const key=x+':'+z;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(t);
  }
 }
 for(const road of roads){
  const sections=sectionsFor(road);
  const sides=sections.map(point=>{const radius=roadHalfWidth(road,point);return [roadVertex(point,-radius,half),roadVertex(point,radius,half)];});
  for(let i=1;i<sides.length;i++){
   const [a,b]=sides[i-1],[d,c]=sides[i];
   addTriangle(a,b,c,road.id,i);addTriangle(a,c,d,road.id,i);
  }
 }
 for(const {id,polygon:[a,b,c,d]} of entrances){addTriangle(a,b,c,id,null,true);addTriangle(a,c,d,id,null,true);}
 function coordinates(t,point){
  const x=point.x-t.p.x,z=point.z-t.p.z;
  const u=(x*t.vz-z*t.vx)/t.det,v=(t.ux*z-t.uz*x)/t.det;
  const height=(point.y||0)-(t.p.y+u*t.uy+v*t.vy);
  const clearance=t.entrance ? .85 : .25;
  return [u,v,1-u-v,clearance+height,clearance-height];
 }
 function candidatesFor(points){
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
  const minZ=Math.min(...points.map(p=>p.z)),maxZ=Math.max(...points.map(p=>p.z));
  const left=Math.floor(minX/cell),right=Math.floor(maxX/cell),near=Math.floor(minZ/cell),far=Math.floor(maxZ/cell);
  let candidates=triangles;
  if((right-left+1)*(far-near+1)<=64){
   candidates=new Set(long);
   for(let x=left;x<=right;x++)for(let z=near;z<=far;z++)for(const t of buckets.get(x+':'+z)||[])candidates.add(t);
  }
  return [...candidates].filter(t=>maxX>=t.minX&&minX<=t.maxX&&maxZ>=t.minZ&&minZ<=t.maxZ);
 }
 const openings=(id,a,b,span,includeEntrances=false)=>{
  const cuts=[];
  for(const t of candidatesFor([a,b])){
   if(t.entrance&&(!includeEntrances||t.id!==id))continue;
   if(!t.entrance&&t.id===id&&(span===undefined||t.span===span))continue;
    const first=coordinates(t,a),last=coordinates(t,b);
    let start=0,end=1;
    for(let i=0;i<first.length&&start<end;i++){
     const f=first[i]+1e-8,l=last[i]+1e-8;
     if(f<0&&l<0){end=0;break;}
     if(f<0)start=Math.max(start,f/(f-l));
     if(l<0)end=Math.min(end,f/(f-l));
    }
    if(end-start>1e-7)cuts.push([start,end]);
  }
  const runs=[];let cursor=0;
  for(const [start,end] of cuts.sort((a,b)=>a[0]-b[0])){
   if(start-cursor>1e-7)runs.push([cursor,start]);
   cursor=Math.max(cursor,end);
  }
  if(1-cursor>1e-7)runs.push([cursor,1]);
  return runs;
 };
 openings.outsidePavement=polygon=>{
  let pieces=[polygon];
  for(const t of candidatesFor(polygon)){
   if(t.entrance)continue;
   pieces=pieces.flatMap(piece=>subtractPavementTriangle(piece,point=>coordinates(t,point)));
   if(!pieces.length)break;
  }
  return pieces;
 };
 return openings;
}

function polygonArea(points){
 let area=0;
 for(let i=2;i<points.length;i++){
  const a=points[0],b=points[i-1],c=points[i];
  area+=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 }
 return Math.abs(area)*.5;
}

function subtractPavementTriangle(polygon,coordinates){
 const outside=[];
 let inside=polygon;
 // Each edge leaves one disjoint outside piece and passes the rest to the next edge.
 for(let edge=0;edge<5;edge++){
  const kept=[],removed=[];
  let a=inside.at(-1),u=coordinates(a)[edge];
  for(const b of inside){
   const v=coordinates(b)[edge];
   if((u>=0)!==(v>=0)){
    const cut=lerp(a,b,u/(u-v));
    kept.push(cut);removed.push(cut);
   }
   (v>=0?kept:removed).push(b);
   a=b;u=v;
  }
  if(polygonArea(kept)<1e-8)return [polygon];
  if(polygonArea(removed)>=1e-8)outside.push(removed);
  inside=kept;
 }
 return outside;
}

export function createRoadBarrierQuery(roads=[],world,entrances=[],dimensions=null){
 const fenced=roads.filter(road=>road.barrier||Object.values(road.segmentBarriers||{}).includes('guardrail')||Object.values(road.segmentStyles||{}).some(style=>style.barrier));
 for(const road of roads)if(!fenced.includes(road)&&(world?.terrain||road.points.some(point=>point.y>0)))fenced.push(road);
 if(!fenced.length)return ()=>null;
 const barriers=[],half=worldHalf(world);
 const sectionsFor=createRoadSectionQuery(roads),openings=createRoadOpenings(roads,half,sectionsFor,entrances);
 for(const road of fenced){
  const sections=sectionsFor(road);
  for(const side of [-1,1]){
   const points=sections.map(section=>roadVertex(section,roadBarrierOffset(road,side,section),half));
   for(let i=1;i<points.length;i++){
    const from=points[i-1],to=points[i];
    const kind=roadRunBarrier(road,sections[i]),profile=ROAD_BARRIERS[kind||'guardrail'];
    const railRuns=kind?[[0,1]]:bridgeRuns(world?.terrain,sections[i-1],sections[i],world?.water);
    for(const [left,right] of railRuns)for(const [openStart,openEnd] of openings(road.id,from,to,i,true)){
     const start=Math.max(left,openStart),end=Math.min(right,openEnd);
     if(end<=start)continue;
     const a=lerp(from,to,start),b=lerp(from,to,end),length=distance(a,b);
     if(length<.0001)continue;
     const along={x:(b.x-a.x)/length,z:(b.z-a.z)/length};
     const normal={x:-along.z,z:along.x};
     barriers.push({a,b,length,along,normal,profile,minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z)});
    }
   }
  }
 }
 const dot=(a,b)=>a.x*b.x+a.z*b.z;
 // The rendered car is longer than it is wide. Sweep its full outline, including the nose and rear.
 const halfWidth=dimensions?dimensions.width/2:.87,halfLength=dimensions?dimensions.length/2:1.27,carHeight=dimensions?.height??1.4;
 const reachLimit=Math.max(1.8,Math.hypot(halfWidth,halfLength)+.25);
 return (before,after,heading)=>{
  const right={x:Math.cos(heading),z:-Math.sin(heading)},forward={x:-right.z,z:right.x};
  const move={x:after.x-before.x,z:after.z-before.z},stationary=!move.x&&!move.z;
  const left=Math.min(before.x,after.x)-reachLimit,rightEdge=Math.max(before.x,after.x)+reachLimit;
  const near=Math.min(before.z,after.z)-reachLimit,far=Math.max(before.z,after.z)+reachLimit;
  let contact=null;
  for(const edge of barriers){
   if(rightEdge<edge.minX||left>edge.maxX||far<edge.minZ||near>edge.maxZ)continue;
   const {a,b,length,along,normal,profile}=edge;
   const start={x:before.x-(a.x+b.x)/2,z:before.z-(a.z+b.z)/2};
   let enter=0,exit=1,entryAxis=null,initiallyOverlaps=true;
   for(const axis of [right,forward,along,normal]){
    const reach=halfWidth*Math.abs(dot(right,axis))+halfLength*Math.abs(dot(forward,axis))+
      (length/2+.01)*Math.abs(dot(along,axis))+profile.thickness/2*Math.abs(dot(normal,axis));
    const position=dot(start,axis),speed=dot(move,axis);
    initiallyOverlaps&&=Math.abs(position)<reach;
    if(Math.abs(speed)<1e-8){if(Math.abs(position)>=reach)exit=-1;}
    else{
     const first=(-reach-position)/speed,last=(reach-position)/speed;
     const entry=Math.min(first,last);
     if(entry>=enter){enter=entry;entryAxis=axis;}
     exit=Math.min(exit,Math.max(first,last));
    }
    if(exit<=enter)break;
   }
   if(exit<=enter||(contact&&contact.time<=enter))continue;
   const alongStart=dot(start,along)+length/2,alongSpeed=dot(move,along);
   const deckAt=t=>(a.y||0)+((b.y||0)-(a.y||0))*Math.max(0,Math.min(1,(alongStart+t*alongSpeed)/length));
   const clearance=t=>before.y+(after.y-before.y)*t-deckAt(t)-.025;
   const samples=[clearance(enter),clearance(exit)];
   if(alongSpeed)for(const boundary of [0,length]){
    const t=(boundary-alongStart)/alongSpeed;
    if(t>enter&&t<exit)samples.push(clearance(t));
   }
   if(Math.min(...samples)>=profile.height||Math.max(...samples)<=-carHeight)continue;
   const startHeight=clearance(0);
   if(initiallyOverlaps&&!stationary&&startHeight<profile.height&&startHeight>-carHeight){
    // Let a car already touching a fence back away on its own side.
    const side=dot(start,normal),across=dot(move,normal);
    if(!across||side*across>=0)continue;
   }
   const axis=entryAxis||normal;
   const sign=stationary?Math.sign(dot(start,axis))||1:-Math.sign(dot(move,axis));
   contact={time:enter,nx:axis.x*sign,nz:axis.z*sign};
   if(enter===0)break;
  }
  return contact;
 };
}

export function createRoadSurfaceQuery(roads=[],world){
 return createPavementQuery(roads,worldHalf(world),false,!!world?.terrain&&Object.keys(world.terrain).length>0);
}

export function createRoadFootprintQuery(roads,half,{sidewalks=true}={}){
 return createPavementQuery(roads,half,true,false,sidewalks);
}

function createPavementQuery(roads,half,allRoads,terrain=false,sidewalks=allRoads){
 const cell=16,buckets=new Map(),long=[];
 const sectionsFor=createRoadSectionQuery(roads);
 for(const road of roads){
  if(!allRoads&&!terrain&&!road.points.some(point=>point.y>0))continue;
  const path=sectionsFor(road);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   const style=roadSegmentStyle(road,b.incomingSegment);
   const edge=(point,side,name)=>side*(roadHalfWidth(road,point)+(sidewalks&&roadHasSidewalk(style,name)?roadSidewalkWidth(point,name):0));
   const p=roadVertex(a,edge(a,-1,'left'),half),q=roadVertex(a,edge(a,1,'right'),half);
   const r=roadVertex(b,edge(b,1,'right'),half),s=roadVertex(b,edge(b,-1,'left'),half);
   for(const [first,second,third] of [[p,q,r],[p,r,s]]){
    const ux=second.x-first.x,uz=second.z-first.z,vx=third.x-first.x,vz=third.z-first.z,det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-7)continue;
    const minX=Math.min(first.x,second.x,third.x),maxX=Math.max(first.x,second.x,third.x);
    const minZ=Math.min(first.z,second.z,third.z),maxZ=Math.max(first.z,second.z,third.z);
    const uy=second.y-first.y,vy=third.y-first.y;
    const triangle={first,ux,uz,vx,vz,det,minX,maxX,minZ,maxZ,
     slopeX:(uy*vz-vy*uz)/det,slopeZ:(ux*vy-vx*uy)/det};
    const left=Math.floor(minX/cell),right=Math.floor(maxX/cell),near=Math.floor(minZ/cell),far=Math.floor(maxZ/cell);
    if((right-left+1)*(far-near+1)>64){long.push(triangle);continue;}
    for(let x=left;x<=right;x++)for(let z=near;z<=far;z++){
     const key=x+':'+z;
     if(!buckets.has(key))buckets.set(key,[]);
     buckets.get(key).push(triangle);
    }
   }
  }
 }
 return (x,z)=>{
  const matches=[],local=buckets.get(Math.floor(x/cell)+':'+Math.floor(z/cell))||[];
  for(const triangles of [local,long])for(const t of triangles){
   if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)continue;
   const dx=x-t.first.x,dz=z-t.first.z,u=(dx*t.vz-dz*t.vx)/t.det,v=(t.ux*dz-t.uz*dx)/t.det;
   if(u<-.000001||v<-.000001||u+v>1.000001)continue;
   matches.push({y:t.first.y+t.slopeX*dx+t.slopeZ*dz,slopeX:t.slopeX,slopeZ:t.slopeZ});
  }
  return matches;
 };
}

function closestOnPath(path,point,maxGap,last=path.length-1,maxHeightGap=Infinity){
 const limit=typeof maxGap==='function'?maxGap:()=>maxGap;
 let nearest=null,best=Infinity;
 const end=Math.min(last,path.length-1);
 for(let index=1;index<=end;index++){
  const a=path[index-1],b=path[index],dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz;
  if(length<.000001)continue;
  const fraction=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/length));
  const x=a.x+dx*fraction,z=a.z+dz*fraction,y=(a.y||0)+((b.y||0)-(a.y||0))*fraction;
  const vertical=Number.isFinite(point.y)?Math.abs(y-point.y):0;
  const gap=(x-point.x)**2+(z-point.z)**2,score=gap+vertical**2;
  if(vertical<=maxHeightGap&&score<best&&score<limit(b)**2){best=score;nearest={x,y,z,heading:Math.atan2(-dx,-dz),grade:((b.y||0)-(a.y||0))/Math.sqrt(length),gap,score,index,fraction};}
 }
 return nearest;
}

export function nearestRoad(roads,point,maxHeightGap=Infinity,extra=.65){
 let nearest=null;
 for(const road of roads||[]){
  const path=savedRoadPath(road,true);
  const match=closestOnPath(path,point,end=>Math.max(0,roadSegmentStyle(road,end.incomingSegment).width/2+extra),undefined,maxHeightGap);
  if(match&&(!nearest||match.score<nearest.score)){
   const {x,y,z,heading,grade,gap,score}=match,{width,sidewalk}=roadSegmentStyle(road,path[match.index].incomingSegment);
   nearest={x,y,z,heading,grade,gap,score,width,roadId:road.id,...(sidewalk&&{sidewalk})};
  }
 }
 return nearest;
}

export function roadConnection(roads,point,height,world,{endpointRange=2.5,endpointHeightGap=.3,centerRange=2.5,accept=()=>true}={}){
 if(!roadPoint(point,world))return null;
 const limit=coordinateLimit(world);
 let best=endpointRange,connection=null;
 for(const road of roads){
  const path=savedRoadPath(road);
  if(!road.closed)for(const end of [path[0],path.at(-1)]){
   if(!end||Math.abs((end.y||0)-height)>endpointHeightGap||!accept(end))continue;
   const gap=distance(point,end);
   if(gap<best){connection={x:end.x,y:end.y||0,z:end.z};best=gap;}
  }
 }
 if(connection)return connection;
 best=centerRange;
 for(const road of roads){
  const fit=closestOnPath(savedRoadPath(road),{...point,y:height},best,undefined,.3);
  if(fit&&Math.abs(fit.x)<=limit&&Math.abs(fit.z)<=limit&&accept(fit)){connection=fit;best=Math.sqrt(fit.score);}
 }
 return connection;
}

export function roadStartConnection(roads,point,height,world,surface=null){
 const touched=surface&&roads.find(road=>road.id===surface.id);
 if(touched){
  // An actual pavement hit determines the level, even on a bridge or a slope.
  const attached=roadConnection([touched],surface.point,surface.point.y,world,{
   endpointRange:Math.min(5,Math.max(3.8,touched.width/2)),endpointHeightGap:2.5,centerRange:touched.width/2+.25
  });
  if(attached)return attached;
 }
 return roadConnection(roads,point,height,world,{endpointRange:4});
}

export function lapRoadMarkers(road,point,heading){
 const path=savedRoadPath(road),start=closestOnPath(path,point,road.width/2+.65);
 if(!start)return [];
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+distance(path[i-1],path[i]));
 const length=lengths.at(-1);
 const offset=lengths[start.index-1]+start.fraction*(lengths[start.index]-lengths[start.index-1]);
 const direction=Math.cos(heading-start.heading)>=0?1:-1;
 return [.25,.5,.75].map(portion=>{
  const at=((offset+direction*length*portion)%length+length)%length;
  const index=lengths.findIndex(value=>value>at);
  const a=path[index-1],b=path[index];
  const position=lerp(a,b,(at-lengths[index-1])/(lengths[index]-lengths[index-1]));
  return {...position,heading:Math.atan2(direction*(a.x-b.x),direction*(a.z-b.z))};
 });
}

export function courseStart(project){
 const chosen=project.template==='car'&&project.carStart;
 if(chosen){
  const road=chosen.roadId&&project.roads?.find(item=>item.id===chosen.roadId);
  const surface=road&&nearestRoad([road],chosen,Infinity,0);
  const land=terrainHeight(project.terrain,chosen.x,chosen.z);
  return {...chosen,y:Math.max(land,surface?.y??land)};
 }
 const road=project.template==='car'&&project.roads?.[0];
 if(!road){
  if(!project.terrain)return project.spawn;
  const start={...project.spawn};
  while(terrainHasWater(project.terrain,project.water,start.x,start.z)&&start.x<coordinateLimit(project))start.x=Math.min(coordinateLimit(project),start.x+2);
  if(terrainHasWater(project.terrain,project.water,start.x,start.z))start.x=project.spawn.x;
  return {...start,y:terrainHeight(project.terrain,start.x,start.z)};
 }
 const path=savedRoadPath(road);
 const {x,z,corner}=road.points[0];
 const start=closestOnPath(path,{x,z},Infinity,road.closed&&corner!=='straight'?12:1);
 return start?{x:start.x,y:Math.max(start.y,terrainHeight(project.terrain,start.x,start.z)),z:start.z,heading:start.heading}:project.spawn;
}
