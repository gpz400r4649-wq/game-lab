import {roadSegmentStyle,savedRoadPath} from './road3d.js?v=20261210d';

const LEVEL_TOLERANCE=.28,CELL=16;
const clamp=value=>Math.max(0,Math.min(1,value));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
const at=(segment,t)=>({x:segment.a.x+segment.dx*t,y:segment.a.y+segment.dy*t,z:segment.a.z+segment.dz*t});
const project=(segment,point)=>clamp(((point.x-segment.a.x)*segment.dx+(point.z-segment.a.z)*segment.dz)/segment.length2);
const coordinate=point=>({x:point.x,y:point.y||0,z:point.z});

function heapPush(heap,item){
 let i=heap.length;heap.push(item);
 while(i>0){
  const parent=(i-1)>>1;if(heap[parent].cost<=item.cost)break;
  heap[i]=heap[parent];i=parent;
 }
 heap[i]=item;
}
function heapPop(heap){
 const first=heap[0],last=heap.pop();
 if(!heap.length)return first;
 let i=0;
 while(i*2+1<heap.length){
  let child=i*2+1;
  if(child+1<heap.length&&heap[child+1].cost<heap[child].cost)child++;
  if(last.cost<=heap[child].cost)break;
  heap[i]=heap[child];i=child;
 }
 heap[i]=last;return first;
}

function trafficJunctions(links){
 const groups=new Map();
 for(const [a,b] of links){
  const first=groups.get(a),second=groups.get(b);
  const group=first||second||new Set();
  if(first&&second&&first!==second)for(const node of second){group.add(node);groups.set(node,group);}
  group.add(a);group.add(b);groups.set(a,group);groups.set(b,group);
 }
 const junctions=[],priorityJunctions=[];
 const dot=(a,b)=>a.x*b.x+a.z*b.z;
 for(const group of new Set(groups.values())){
  const arms=[];
  const center=[...group].reduce((best,node)=>node.arms.length>best.arms.length?node:best);
  for(const node of group)for(const {to,width,incoming,priority} of node.arms){
   if(group.has(to))continue;
   const length=Math.hypot(to.x-node.x,to.z-node.z);
   if(length<.0001)continue;
   const arm={x:(to.x-node.x)/length,z:(to.z-node.z)/length,slope:(to.y-node.y)/length,width,node,incoming,priority};
   const same=arms.find(other=>dot(other,arm)>.88);
   if(!same)arms.push(arm);
   else{
    const incoming=same.incoming||arm.incoming,priority=same.priority||arm.priority;
    if(width>same.width)Object.assign(same,arm);
    Object.assign(same,{incoming,priority});
   }
  }
  if(arms.length!==3&&arms.length!==4)continue;
  const through=arms.find(arm=>arms.some(other=>dot(arm,other)<-.88));
  const preferred=arms.filter(arm=>arm.priority);
  const usePriority=preferred.length>0&&preferred.length<arms.length&&
   preferred.every(arm=>Math.abs(dot(arm,preferred[0]))>.88);
  // A fork has no automatic signal, but can still have a priority approach.
  if(!through&&!usePriority)continue;
  const signals=[];
  for(const arm of arms){
   if(!arm.incoming)continue;
   const {x,z,slope,width,node}=arm;
   const crossWidth=Math.max(...arms.filter(other=>Math.abs(dot(other,arm))<.88).map(other=>other.width),width);
   const back=crossWidth/2+.65,lateral=width/2+.48;
   const setback=Math.max(0,back-((node.x-center.x)*x+(node.z-center.z)*z));
   const stop={x:node.x+x*setback,y:Math.max(0,node.y+slope*setback),z:node.z+z*setback};
   signals.push({
    x:stop.x-z*lateral,y:stop.y,z:stop.z+x*lateral,stop,
    rotation:Math.atan2(-x,-z)*180/Math.PI,
    phaseOffset:through&&Math.abs(dot(arm,through))>.88?0:11,
    ...(usePriority&&{priority:arm.priority,width})
   });
  }
  if(usePriority)priorityJunctions.push({center:coordinate(center),approaches:signals,width:Math.max(...arms.map(arm=>arm.width))});
  else if(signals.length)junctions.push({center:coordinate(center),signals});
 }
 return {junctions,priorityJunctions};
}

export function createRoadNetwork(roads=[]){
 const nodes=[],segments=[],links=[],ends=[],buckets=new Map(),long=[],barrierEntrances=[];
 function node(point){const next={...coordinate(point),edges:[],arms:[]};nodes.push(next);return next;}
 function edge(a,b,width,direction,priority=false){
  if(a===b)return;
  const distance=Math.max(.00001,dist(a,b));
  const forward=direction!=='backward',backward=direction!=='forward';
  if(forward)a.edges.push({to:b,distance});
  if(backward)b.edges.push({to:a,distance});
  if(width!==undefined){
   a.arms.push({to:b,width,incoming:backward,priority});
   b.arms.push({to:a,width,incoming:forward,priority});
  }
 }
 function cut(segment,t){
  const old=segment.cuts.find(item=>Math.abs(item.t-t)<.00001);
  if(old)return old.node;
  const item={t,node:node(at(segment,t))};segment.cuts.push(item);return item.node;
 }
 function connect(a,t,b,u,maximumGap){
  const p=at(a,t),q=at(b,u);
  if(Math.abs(p.y-q.y)>LEVEL_TOLERANCE||Math.hypot(p.x-q.x,p.z-q.z)>maximumGap)return;
  links.push([cut(a,t),cut(b,u)]);
 }
 function cross(a,b){
  if(a.a===b.a||a.a===b.b||a.b===b.a||a.b===b.b)return;
  const det=a.dx*b.dz-a.dz*b.dx;
  if(Math.abs(det)<1e-8)return;
  const x=b.a.x-a.a.x,z=b.a.z-a.a.z,t=(x*b.dz-z*b.dx)/det,u=(x*a.dz-z*a.dx)/det;
  if(t>=-.00001&&t<=1.00001&&u>=-.00001&&u<=1.00001)connect(a,clamp(t),b,clamp(u),.01);
 }
 function cells(minX,maxX,minZ,maxZ){
  const left=Math.floor(minX/CELL),right=Math.floor(maxX/CELL),near=Math.floor(minZ/CELL),far=Math.floor(maxZ/CELL);
  if((right-left+1)*(far-near+1)>96)return null;
  const keys=[];
  for(let x=left;x<=right;x++)for(let z=near;z<=far;z++)keys.push(x+':'+z);
  return keys;
 }
 function query(keys){return keys?new Set([...long,...keys.flatMap(key=>buckets.get(key)||[])]):segments;}
 for(const road of roads){
  const path=savedRoadPath(road,true);
  if(path.length<2)continue;
  let a=node(path[0]),first=a,startSegment=null,endSegment=null;
  for(let i=1;i<path.length;i++){
   const p=coordinate(path[i]),dx=p.x-a.x,dz=p.z-a.z,length2=dx*dx+dz*dz;
   if(length2<1e-8)continue;
   const b=road.closed&&i===path.length-1?first:node(p);
   const s={a,b,dx,dz,dy:b.y-a.y,length2,road,width:roadSegmentStyle(road,path[i].incomingSegment).width,cuts:[{t:0,node:a},{t:1,node:b}]};
   const keys=cells(Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z));
   for(const before of query(keys))cross(s,before);
   if(keys)for(const key of keys){if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(s);}
   else long.push(s);
   segments.push(s);a=b;startSegment??=s;endSegment=s;
  }
  if(!road.closed&&startSegment)ends.push([startSegment,0],[endSegment,1]);
 }
 for(const [s,t] of ends){
  const p=at(s,t),nearby=new Map();
  for(const neighbor of query(cells(p.x-9,p.x+9,p.z-9,p.z+9))){
   if(neighbor.road===s.road)continue;
   const cosine=Math.abs(s.dx*neighbor.dx+s.dz*neighbor.dz)/Math.sqrt(s.length2*neighbor.length2);
   const u=project(neighbor,p),hit=at(neighbor,u),gap=Math.hypot(hit.x-p.x,hit.z-p.z);
   if(Math.abs(hit.y-p.y)>LEVEL_TOLERANCE||gap>(cosine>.92?.32:neighbor.width/2+.04)||gap>=(nearby.get(neighbor.road)?.gap??Infinity))continue;
   nearby.set(neighbor.road,{neighbor,u,gap,cosine});
  }
  for(const {neighbor,u,gap,cosine} of nearby.values()){
   connect(s,t,neighbor,u,gap+.00001);
   if(cosine>.92||gap<neighbor.width/2-.15)continue;
   // The branch can join the network with its pavement ending outside the rail.
   const q=at(neighbor,u),half=s.width/2,length=Math.sqrt(s.length2);
   const dx=s.dz/length*half,dz=-s.dx/length*half;
   const end={x:p.x+(p.x-q.x)*.2/gap,y:p.y,z:p.z+(p.z-q.z)*.2/gap};
   const edge=(point,side)=>({x:point.x+dx*side,y:point.y,z:point.z+dz*side});
   barrierEntrances.push({id:neighbor.road.id,polygon:[edge(q,-1),edge(q,1),edge(end,1),edge(end,-1)]});
  }
 }
 for(const s of segments){
  s.cuts.sort((a,b)=>a.t-b.t);
  for(let i=1;i<s.cuts.length;i++)edge(s.cuts[i-1].node,s.cuts[i].node,s.width,s.road.trafficDirection,s.road.trafficPriority===true);
 }
 const {junctions,priorityJunctions}=trafficJunctions(links),signals=junctions.flatMap(junction=>junction.signals);
 for(const [a,b] of links)edge(a,b);

 function anchor(point,roadId,range){
  if(!point)return null;
  const p=coordinate(point);let best=null,score=Infinity;
  for(const s of query(cells(p.x-range,p.x+range,p.z-range,p.z+range))){
   if(roadId&&s.road.id!==roadId)continue;
   const t=project(s,p),hit=at(s,t),gap=dist(p,hit);
   if(gap<score&&gap<=range&&Math.abs(hit.y-p.y)<=.75){best={s,t,point:hit};score=gap;}
  }
  return best;
 }
 function neighbors({s,t,point},departing){
  const i=s.cuts.findIndex(cut=>cut.t>=t);
  if(Math.abs(s.cuts[i].t-t)<.000001)return [{node:s.cuts[i].node,cost:0}];
  const allowed=departing?['forward','backward']:['backward','forward'];
  return s.cuts.slice(i-1,i+1).flatMap(({node},side)=>s.road.trafficDirection===allowed[side]?[]:[{node,cost:dist(point,node)}]);
 }
 const direct=(start,end)=>start.s===end.s&&(Math.abs(start.t-end.t)<.000001||
  start.s.road.trafficDirection!==(start.t<end.t?'backward':'forward'));
 function routeBetween(start,end,blocked=null,onVisit=null){
  if(!start||!end)return null;
  if(!blocked&&direct(start,end))return [start.point,end.point];
  const queue=[],costs=new Map(),previous=new Map(),targets=new Map(neighbors(end,false).map(({node,cost})=>[node,cost]));
  for(const entry of neighbors(start,true)){heapPush(queue,entry);costs.set(entry.node,entry.cost);}
  let best=null,bestCost=Infinity;
  while(queue.length){
   const {node,cost}=heapPop(queue);
   if(cost>=bestCost)break;
   if(cost!==costs.get(node))continue;
   onVisit?.(node);
   if(targets.has(node)&&cost+targets.get(node)<bestCost){best=node;bestCost=cost+targets.get(node);}
   for(const {to,distance} of node.edges){
    if(blocked&&(node===blocked[0]&&to===blocked[1]||node===blocked[1]&&to===blocked[0]))continue;
    const next=cost+distance;
    if(next>=(costs.get(to)??Infinity))continue;
    costs.set(to,next);previous.set(to,node);heapPush(queue,{node:to,cost:next});
   }
  }
  if(!best)return null;
  const route=[end.point];
  for(let cursor=best;cursor;cursor=previous.get(cursor))route.push(coordinate(cursor));
  route.push(start.point);route.reverse();
  return route.filter((p,i)=>!i||dist(p,route[i-1])>.00001);
 }
 function circuit(point,roadId,heading){
  const start=anchor(point,roadId,1);
  if(!start)return {path:null,openEnd:null};
  const {s,t}=start;
  const index=Math.max(1,s.cuts.findIndex(cut=>cut.t>=t));
  const left=s.cuts[index-1],right=s.cuts[index];
  const forward=-s.dx*Math.sin(heading)-s.dz*Math.cos(heading)>=0;
  const [ahead,behind,direction]=forward?[right,left,'backward']:[left,right,'forward'];
  if(s.road.trafficDirection===direction)return {path:null,openEnd:null};
  let openEnd=null;
  const endpoint=cut=>({s,t:cut.t,point:coordinate(cut.node)});
  const bridge=[left.node,right.node];
  const route=routeBetween(endpoint(ahead),endpoint(behind),bridge,node=>{
   if(!openEnd&&node.arms.length===1&&node.edges.length<=1&&node!==ahead.node&&node!==behind.node)openEnd=coordinate(node);
  });
  const path=route&&[start.point,...route,start.point].filter((p,i,points)=>!i||dist(p,points[i-1])>.00001);
  if(!path||path.reduce((length,p,i)=>length+(i?dist(p,path[i-1]):0),0)<12)
   return {path:null,openEnd:openEnd||coordinate(ahead.node)};
  return {path,openEnd:null};
 }
 function connectedFrom(from,{fromRoad,range=10,minGap=0}={}){
   const start=anchor(from,fromRoad,range);
   if(!start)return {connected:false,canReach:()=>false,roadSpans:()=>[]};
   const pending=neighbors(start,true).map(({node})=>node),seen=new Set(pending);
   for(let i=0;i<pending.length;i++)for(const {to} of pending[i].edges){
    if(!seen.has(to)){seen.add(to);pending.push(to);}
   }
   const canReach=(to,toRoad)=>{
    const end=anchor(to,toRoad,range);
    if(!end||!direct(start,end)&&!neighbors(end,false).some(({node})=>seen.has(node)))return false;
    if(Math.hypot(start.point.x-end.point.x,start.point.z-end.point.z)>=minGap)return true;
    // Nearby entrances can snap to the same point. A direct route needs space to drive.
    return (routeBetween(start,end)?.length||0)>2;
   };
   return {connected:true,canReach,roadSpans:()=>segments.flatMap(s=>s.cuts.slice(1).flatMap(({node:b},i)=>{
    const a=s.cuts[i].node,width=s.width,direction=s.road.trafficDirection;
    if(direction!=='backward'&&seen.has(a)||direction!=='forward'&&seen.has(b))return [{a:coordinate(a),b:coordinate(b),width}];
    if(s!==start.s||start.t<s.cuts[i].t||start.t>s.cuts[i+1].t)return [];
    return [{a:direction==='forward'?start.point:coordinate(a),b:direction==='backward'?start.point:coordinate(b),width}];
   }))};
 }
 return {
  signals,junctions,priorityJunctions,barrierEntrances,connectedFrom,circuit,
  route(from,to,{fromRoad,toRoad,range=10}={}){
   return routeBetween(anchor(from,fromRoad,range),anchor(to,toRoad,range));
  },
  reachableFrom(from,options){
   return connectedFrom(from,options).canReach;
  }
 };
}
