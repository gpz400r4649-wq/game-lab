import * as T from './vendor/three.module.min.js';
import {MAX_ROADS,MAX_ROAD_POINTS,ROAD_BARRIERS,ROAD_DECK_DEPTH,createRoadFootprintQuery,createRoadOpenings,createRoadSectionQuery,roadBarrierOffset,roadHalfWidth,roadHasSidewalk,roadRunBarrier,roadSegmentStyle,roadSidewalkWidth,roadVertex} from './road3d.js?v=20261209b';
import {createRoadNetwork} from './road-network3d.js?v=20261209b';
import {bridgeRuns,roadbedRuns,terrainHeight,waterRuns} from './terrain3d.js?v=20261209b';
import {makeJunctionSignal,updateTrafficSignal} from './race-model3d.js?v=20261209b';

const asphalt=new T.MeshStandardMaterial({color:0x333c4e,roughness:.98,side:T.DoubleSide});
const roadbedMaterial=new T.MeshStandardMaterial({color:0x777969,roughness:1,side:T.DoubleSide});
const edges=new T.MeshBasicMaterial({color:0xe2e6ef,side:T.DoubleSide});
const centre=new T.MeshBasicMaterial({color:0xf3d88b,side:T.DoubleSide});
const paving=new T.MeshStandardMaterial({color:0xb6b3ad,roughness:.95,side:T.DoubleSide});
const barrierMaterials={mini:0xd26755,highway:0xb3b9bf,guardrail:0x94a6b8};
for(const [kind,color] of Object.entries(barrierMaterials))barrierMaterials[kind]=new T.MeshStandardMaterial({color,roughness:.8,side:T.DoubleSide});
const draftSurface=new T.MeshStandardMaterial({color:0x404c6f,roughness:.95,side:T.DoubleSide});
const bridgePreview=new T.MeshBasicMaterial({color:0x36bbf0,transparent:true,opacity:.76,depthWrite:false,side:T.DoubleSide});
const pegShape=new T.SphereGeometry(.65,12,8),pegMaterial=new T.MeshBasicMaterial({color:0xa88bff,depthTest:false}),pickedMaterial=new T.MeshBasicMaterial({color:0xffde88,depthTest:false});
const DEFAULT_DASHES={period:5,paint:2.4,phase:0};

function roadPathLength(path){
 return path.slice(1).reduce((sum,p,i)=>{
  const length=Math.hypot(p.x-path[i].x,p.z-path[i].z);
  return length>=.0001?sum+length:sum;
 },0);
}

function roadDashPatterns(roads,sectionsFor){
 const patterns=new Map();
 const join=(road,end)=>{
  const neighbor=sectionsFor.joinedEnd(road,end);
  return neighbor&&!neighbor.road.trafficDirection?neighbor:null;
 };
 function measure(road,end){
  const chain=[],seen=new Set();
  let next={road,end},travelled=0;
  while(next&&!seen.has(next.road)){
   const length=roadPathLength(sectionsFor(next.road));
   seen.add(next.road);
   chain.push({...next,from:travelled,length});
   travelled+=length;
   next=join(next.road,next.end==='start'?'end':'start');
  }
  const loop=road.closed||!!next;
  const period=loop&&travelled>0?travelled/Math.max(1,Math.round(travelled/DEFAULT_DASHES.period)):DEFAULT_DASHES.period;
  const paint=period*DEFAULT_DASHES.paint/DEFAULT_DASHES.period;
  for(const part of chain){
   // Reflect the whole painted span when the road's stored points run backward.
   const phase=part.end==='start'?part.from:paint-part.from-part.length;
   patterns.set(part.road,{period,paint,phase});
  }
 }
 for(const road of roads){
  if(road.trafficDirection||patterns.has(road))continue;
  if(!join(road,'start'))measure(road,'start');
  else if(!join(road,'end'))measure(road,'end');
 }
 for(const road of roads)if(!road.trafficDirection&&!patterns.has(road))measure(road,'start');
 return patterns;
}

function signalSupportSite({center,signals},half,footprint){
 const top=Math.max(...signals.map(signal=>signal.y))+5.2;
 const clear=(x,z)=>{
  if(Math.abs(x)>half-.5||Math.abs(z)>half-.5)return false;
  for(const dx of [-.5,0,.5])for(const dz of [-.5,0,.5]){
   if(footprint(x+dx,z+dz).some(surface=>surface.y<=top+.15))return false;
  }
  return true;
 };
 // Try the road corners first, then look around the intersection for a free verge.
 for(let extra=0;extra<=6;extra++)for(const point of signals){
  const dx=point.x-center.x,dz=point.z-center.z,length=Math.hypot(dx,dz);
  if(!length)continue;
  const x=point.x+dx*extra/length,z=point.z+dz*extra/length;
  if(clear(x,z))return {x,z};
 }
 for(let radius=4;radius<=40;radius+=2)for(let i=0;i<24;i++){
  const angle=i*Math.PI/12,x=center.x+Math.cos(angle)*radius,z=center.z+Math.sin(angle)*radius;
  if(clear(x,z))return {x,z};
 }
 return null;
}

function roadMesh(road,half,preview,openings,path,ownOpenings=openings,terrain,water,bridgeFrom=null,dashes=DEFAULT_DASHES){
 const group=new T.Group();
 const pavement=[],roadbed=[],borders=[],streetLine=[],raceLine=[],barriers={mini:[],highway:[],guardrail:[]},walk=[],bridges=[];
 const at=(point,offset,height)=>{
  if(point.from){
   const {from,to,t}=point;
   const a=at(from,typeof offset==='function'?offset(from):offset,height);
   const b=at(to,typeof offset==='function'?offset(to):offset,height);
   return a.map((value,i)=>value+(b[i]-value)*t);
  }
  const {x,y,z}=roadVertex(point,typeof offset==='function'?offset(point):offset,half);
  return [x,y+height,z];
 };
 const height=preview ? .051 : .025;
 function strip(buffer,a,b,min,max,level){
  const p=at(a,min,level),q=at(a,max,level),r=at(b,max,level),s=at(b,min,level);
  buffer.push(...p,...q,...r,...p,...r,...s);
 }
 function rail(buffer,a,b,offset,base,top,thickness){
  const left=point=>offset(point)-thickness/2,right=point=>offset(point)+thickness/2;
  strip(buffer,a,b,left,right,height+top);
  for(const side of [left,right]){
   const p=at(a,side,height+base),q=at(b,side,height+base),r=at(b,side,height+top),s=at(a,side,height+top);
   buffer.push(...p,...q,...r,...p,...r,...s);
  }
 }
 const blend=(from,to,t)=>t===0?from:t===1?to:{from,to,t};
 function visibleRuns(a,b,offset,span,includeEntrances=false){
  const vertex=point=>roadVertex(point,typeof offset==='function'?offset(point):offset,half);
  const from=vertex(a),to=vertex(b);
  const runs=openings(road.id,from,to,span,includeEntrances);
  if(span===undefined||ownOpenings===openings)return runs;
  const ownRuns=ownOpenings(road.id,from,to,span,includeEntrances);
  return runs.flatMap(([start,end])=>ownRuns.map(([left,right])=>[Math.max(start,left),Math.min(end,right)]).filter(([l,r])=>r>l));
 }
 function supportEdge(from,to,edgeRuns,deckRuns){
  const groundPoint=([x,y,z])=>({x,y:y-height,z});
  const a=groundPoint(from),b=groundPoint(to);
  const support=roadbedRuns(terrain,a,b);
  if(!support.length)return;
  const visible=edgeRuns();
  if(!visible.length)return;
  const elevated=[...deckRuns,...waterRuns(terrain,a,b,water)].sort((a,b)=>a[0]-b[0]);
  const point=t=>from.map((value,i)=>value+(to[i]-value)*t);
  const base=([x,,z])=>[x,terrainHeight(terrain,x,z)-.01,z];
  function face(start,end){
   if(end-start<1e-8)return;
   const p=point(start),q=point(end),r=base(q),s=base(p);
   roadbed.push(...p,...q,...r,...p,...r,...s);
  }
  for(const [min,max] of support)for(const [left,right] of visible){
   let start=Math.max(min,left);
   const end=Math.min(max,right);
   for(const [bridgeStart,bridgeEnd] of elevated){
    if(bridgeStart>=end)break;
    if(bridgeEnd<=start)continue;
    face(start,bridgeStart);
    start=bridgeEnd;
   }
   face(start,end);
  }
 }
 function sidewalkTop(a,b,inner,outer){
  const point=(section,offset)=>{const [x,y,z]=at(section,offset,0);return {x,y,z};};
  const p=point(a,inner),q=point(b,inner),r=point(b,outer),s=point(a,outer);
  for(const triangle of [[p,q,r],[p,r,s]]){
   const outside=openings.outsidePavement(triangle);
   const pieces=ownOpenings===openings?outside:outside.flatMap(piece=>ownOpenings.outsidePavement(piece));
   for(const piece of pieces)for(let i=2;i<piece.length;i++){
    for(const {x,y=0,z} of [piece[0],piece[i-1],piece[i]])walk.push(x,y+height+.13,z);
   }
  }
 }
 const roadLength=road.trafficDirection?roadPathLength(path):0;
 const firstArrow=Math.min(3,roadLength/2),arrowScale=Math.min(1,roadLength/3);
 let travelled=0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],length=Math.hypot(a.x-b.x,a.z-b.z);
  const style=roadSegmentStyle(road,b.incomingSegment),street=style.markings==='street';
  const radius=point=>roadHalfWidth(road,point),left=point=>-radius(point),right=radius;
  if(length<.0001)continue;
  const preset=roadRunBarrier(road,b),kind=preset||'guardrail',profile=ROAD_BARRIERS[kind];
  const deckRuns=bridgeRuns(terrain,a,b,water);
  strip(pavement,a,b,left,right,height);
  for(const [side,sideName] of [[-1,'left'],[1,'right']]){
   const offset=roadHasSidewalk(style,sideName)?point=>side*(radius(point)+roadSidewalkWidth(point,sideName)):side===-1?left:right;
   supportEdge(at(a,offset,height),at(b,offset,height),()=>visibleRuns(a,b,offset,i),deckRuns);
  }
  for(const [deckStart,deckEnd] of deckRuns){
   if(bridgeFrom&&b.incomingSegment>=bridgeFrom.first&&b.incomingSegment<=bridgeFrom.last){
    const band=point=>radius(point)*.78;
    strip(bridges,blend(a,b,deckStart),blend(a,b,deckEnd),point=>-band(point),band,height+.075);
   }
   for(const offset of [left,right]){
    for(const [openStart,openEnd] of visibleRuns(a,b,offset,i)){
     const start=Math.max(deckStart,openStart),end=Math.min(deckEnd,openEnd);
     if(end<=start)continue;
     const l=blend(a,b,start),r=blend(a,b,end);
     const p=at(l,offset,height),q=at(r,offset,height),s=at(l,offset,height-ROAD_DECK_DEPTH),t=at(r,offset,height-ROAD_DECK_DEPTH);
     pavement.push(...p,...q,...t,...p,...t,...s);
    }
   }
   strip(pavement,blend(a,b,deckEnd),blend(a,b,deckStart),left,right,height-ROAD_DECK_DEPTH);
  }
  const edgeInset=preset&&profile ? profile.thickness/2+.19 : .16;
  for(const [side,sideName] of [[-1,'left'],[1,'right']])if(roadHasSidewalk(style,sideName)){
   const inner=point=>side*radius(point),outer=point=>side*(radius(point)+roadSidewalkWidth(point,sideName));
   sidewalkTop(a,b,inner,outer);
   for(const offset of [inner,outer]){
    for(const [start,end] of visibleRuns(a,b,offset,i)){
     const l=blend(a,b,start),r=blend(a,b,end);
     const p=at(l,offset,height),q=at(r,offset,height),s=at(l,offset,height+.13),t=at(r,offset,height+.13);
     walk.push(...p,...q,...t,...p,...t,...s);
    }
   }
  }
  for(const side of [-1,1]){
   const edge=point=>side*(radius(point)-edgeInset-.055);
   for(const [start,end] of visibleRuns(a,b,edge,i))strip(borders,blend(a,b,start),blend(a,b,end),point=>edge(point)-.055,point=>edge(point)+.055,height+.008);
  }
  if(road.trafficDirection)for(const [from,to] of visibleRuns(a,b,0)){
   const first=travelled+from*length,last=travelled+to*length;
   for(let mark=Math.ceil((first-firstArrow)/10)*10+firstArrow;mark<last;mark+=10){
    const sign=road.trafficDirection==='forward'?1:-1;
    const dx=sign*(b.x-a.x)/length,dz=sign*(b.z-a.z)/length,grade=sign*((b.y||0)-(a.y||0))/length;
    const [x,y,z]=at(blend(a,b,(mark-travelled)/length),0,height+.017);
    const point=(along,side)=>[Math.max(-half,Math.min(half,x+dx*along*arrowScale-dz*side)),y+grade*along*arrowScale,
     Math.max(-half,Math.min(half,z+dz*along*arrowScale+dx*side))];
    const p=point(-.9,-.11),q=point(-.9,.11),r=point(.03,.11),s=point(.03,-.11);
    borders.push(...p,...q,...r,...p,...r,...s,...point(-.05,-.42),...point(-.05,.42),...point(.75,0));
   }
  }
  if(!road.trafficDirection&&(!street||style.width>=8))for(const [from,to] of visibleRuns(a,b,0)){
   const offset=travelled+dashes.phase;
   for(let mark=Math.floor((offset+from*length)/dashes.period)*dashes.period;mark<offset+to*length;mark+=dashes.period){
    const start=Math.max(from,(mark-offset)/length),end=Math.min(to,(mark+dashes.paint-offset)/length);
    if(end-start>1e-8)strip(street?streetLine:raceLine,blend(a,b,start),blend(a,b,end),-.065,.065,height+.009);
   }
  }
  for(const [railStart,railEnd] of preset?[[0,1]]:deckRuns)for(const side of [-1,1]){
   const offset=point=>roadBarrierOffset(road,side,point);
   for(const [openStart,openEnd] of visibleRuns(a,b,offset,i,true)){
    const from=Math.max(railStart,openStart),to=Math.min(railEnd,openEnd);
    if(to<=from)continue;
    rail(barriers[kind],blend(a,b,from),blend(a,b,to),offset,profile.bottom,profile.height,profile.thickness);
    if(kind==='guardrail'){
     for(let post=Math.floor((travelled+from*length)/4)*4;post<travelled+to*length;post+=4){
      const start=Math.max(from,(post-travelled)/length),end=Math.min(to,(post+.18-travelled)/length);
      if(end>start)rail(barriers[kind],blend(a,b,start),blend(a,b,end),offset,0,profile.bottom,.16);
     }
    }
   }
  }
  travelled+=length;
 }
 const rails=Object.entries(barriers).map(([kind,vertices])=>[vertices,barrierMaterials[kind],'roadBarrier']);
 for(const [vertices,material,role] of [[pavement,preview?draftSurface:asphalt,'roadSurface'],[roadbed,roadbedMaterial,'roadbed'],[borders,edges],[streetLine,edges,'roadCenterLine'],[raceLine,centre,'roadCenterLine'],...rails,[walk,paving]]){
  if(!vertices.length)continue;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  if(role)mesh.userData[role]=true;
  group.add(mesh);
 }
 if(bridges.length){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(bridges,3));
  const overlay=new T.Mesh(geometry,bridgePreview);
  overlay.name='road-bridge-preview';overlay.renderOrder=3;group.add(overlay);
 }
 group.userData.hasBridgePreview=bridges.length>0;
 return group;
}

export function createRoadView(scene){
 const saved=new T.Group(),draft=new T.Group(),snapGuide=new T.Group(),signals=new T.Group();
 const priorityLines=new T.Mesh(new T.BufferGeometry(),edges);
 priorityLines.name='priority-road-yield-lines';
 signals.name='automatic-traffic-signals';
 scene.add(saved,draft,snapGuide,signals,priorityLines);
 const styleMarkers=new T.InstancedMesh(pegShape,new T.MeshBasicMaterial({depthTest:false,depthWrite:false}),MAX_ROADS*MAX_ROAD_POINTS);
 styleMarkers.name='road-style-points';styleMarkers.visible=false;styleMarkers.renderOrder=7;scene.add(styleMarkers);
 let stylePoints=[];
 const snapDot=new T.SphereGeometry(.29,10,6);
 const snapMaterial=new T.MeshBasicMaterial({color:0x4595a0,depthTest:false,depthWrite:false});
 const activeMaterial=new T.MeshBasicMaterial({color:0x39e5d0,depthTest:false,depthWrite:false});
 const dots=Array.from({length:9},()=>{
  const dot=new T.Mesh(snapDot,snapMaterial);dot.renderOrder=5;snapGuide.add(dot);return dot;
 });
 snapGuide.visible=false;
 let stamp='',roads=[],entrances=[],terrain,water,half=30,draftId=null,draftStamp='',previewIndex=null;
 function clear(group){for(const model of [...group.children]){group.remove(model);model.traverse(child=>{if(child.isMesh&&child.geometry!==pegShape)child.geometry.dispose();});}}
 function showSaved(currentDraft){
  clear(saved);
  const visible=roads.filter(road=>road.id!==draftId);
  const active=currentDraft?[...visible,currentDraft]:visible;
  const sections=createRoadSectionQuery(active),openings=createRoadOpenings(active,half,sections,entrances);
  const dashes=roadDashPatterns(active,sections);
  for(const road of roads){const model=roadMesh(road,half,false,openings,sections(road),openings,terrain,water,null,dashes.get(road));model.visible=road.id!==draftId;model.userData.roadId=road.id;saved.add(model);}
  return {openings,sections,dashes};
 }
 function previewOpenings(){
  if(previewIndex?.id!==draftId)previewIndex={id:draftId,openings:createRoadOpenings(roads.filter(road=>road.id!==draftId),half,undefined,entrances)};
  for(const model of saved.children)model.visible=model.userData.roadId!==draftId;
  return previewIndex.openings;
 }
 const highlightMaterial=new T.MeshBasicMaterial({color:0xe2646b,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
 const eraseLine=new T.Mesh(new T.BufferGeometry(),highlightMaterial);
 eraseLine.visible=false;scene.add(eraseLine);
 const conflicts=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
  color:0xef646e,opacity:.65,transparent:true,side:T.DoubleSide,depthWrite:false
 }));
 conflicts.visible=false;conflicts.renderOrder=4;scene.add(conflicts);
 function showTerrainConflicts(vertices=[]){
  conflicts.visible=vertices.length>0;
  if(!conflicts.visible)return;
  conflicts.geometry.dispose();conflicts.geometry=new T.BufferGeometry();
  conflicts.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 }
 let highlightedPath=null,highlightedIndex=-1,highlightedEnd=-1;
 function showRoadMarkers(points,{repair=false,selected=null}={}){
  stylePoints=points;styleMarkers.count=points.length;styleMarkers.visible=points.length>0;
  if(!points.length)return;
  const matrix=new T.Matrix4(),color=new T.Color();
  for(const [i,{id,index,point}] of points.entries()){
   const active=id===selected?.id&&index===selected.index,scale=active?1.85:repair?1.4:.82;
   styleMarkers.setMatrixAt(i,matrix.makeScale(scale,scale,scale).setPosition(point.x,(point.y||0)+.35,point.z));
   styleMarkers.setColorAt(i,color.setHex(active?0xffcb48:repair?0x23c4cb:0x8770db));
  }
  styleMarkers.instanceMatrix.needsUpdate=styleMarkers.instanceColor.needsUpdate=true;
  styleMarkers.computeBoundingSphere();
 }
 return {
  showTerrainConflicts,
  showSegment(segment,color=0xe2646b){
   eraseLine.visible=!!segment;
   if(!segment)return;
   highlightMaterial.color.setHex(color);
   const {path,index,endIndex=index}=segment;
   if(highlightedPath===path&&highlightedIndex===index&&highlightedEnd===endIndex)return;
   highlightedPath=path;highlightedIndex=index;highlightedEnd=endIndex;
   const vertices=[];
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    if(b.incomingSegment<index||b.incomingSegment>endIndex)continue;
    const span=Math.hypot(b.x-a.x,b.z-a.z);
    if(span<.0001)continue;
    const halfWidth=endIndex===index ? .275 : .5;
    const dx=(b.z-a.z)*halfWidth/span,dz=(a.x-b.x)*halfWidth/span;
    const l=[a.x+dx,(a.y||0)+.09,a.z+dz],r=[a.x-dx,(a.y||0)+.09,a.z-dz];
    const m=[b.x+dx,(b.y||0)+.09,b.z+dz],n=[b.x-dx,(b.y||0)+.09,b.z-dz];
    vertices.push(...l,...r,...m,...r,...n,...m);
   }
   eraseLine.geometry.dispose();eraseLine.geometry=new T.BufferGeometry();
   eraseLine.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  },
  surfaces(){return saved.children.filter(model=>model.visible).flatMap(model=>model.children.filter(mesh=>mesh.userData.roadSurface));},
  handles(){return draft.children.filter(mesh=>Number.isInteger(mesh.userData.roadHandle));},
  styleMarkerSurface:styleMarkers,
  stylePointAt(index){return stylePoints[index];},
  showStylePoints(roads){
   showRoadMarkers(roads.flatMap(road=>road.points.map((point,i)=>({point,id:road.id,index:Math.min(i,road.points.length-(road.closed?1:2))}))));
  },
  showRepairEnds(points,selected){showRoadMarkers(points,{repair:true,selected});},
  sync(next,extent,townEntrances=[],nextTerrain,nextWater){
   const key=JSON.stringify([next||[],extent,townEntrances,nextTerrain,nextWater]);if(key===stamp)return;
   stamp=key;roads=next||[];half=extent;terrain=nextTerrain;water=nextWater;draftStamp='';previewIndex=null;
   const {junctions,priorityJunctions,barrierEntrances}=createRoadNetwork(roads);
   entrances=[...townEntrances,...barrierEntrances];showSaved();
   signals.clear();
   const footprint=junctions.length?createRoadFootprintQuery(roads,half):null;
   for(const junction of junctions){
    const model=makeJunctionSignal(junction,signalSupportSite(junction,half,footprint));
    for(const head of model.userData.signalHeads){
     const {rotation,phaseOffset}=head.userData.roadSignal;
     updateTrafficSignal(head,rotation,0,phaseOffset);
    }
    signals.add(model);
   }
   const vertices=[];
   for(const junction of priorityJunctions)for(const approach of junction.approaches){
    if(approach.priority)continue;
    const {stop,width}=approach,angle=approach.rotation*Math.PI/180,x=Math.sin(angle),z=Math.cos(angle);
    const point=(along,side)=>[Math.max(-half,Math.min(half,stop.x+x*along+z*side)),stop.y+.075,
     Math.max(-half,Math.min(half,stop.z+z*along-x*side))];
    const a=point(0,0),b=point(0,width*.45),c=point(.20,width*.45),d=point(.20,0);
    vertices.push(...a,...b,...c,...a,...c,...d);
   }
   priorityLines.geometry.dispose();priorityLines.geometry=new T.BufferGeometry();
   priorityLines.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   priorityLines.visible=vertices.length>0;
  },
  updateSignals(time,green){
   for(const model of signals.children)for(const head of model.userData.signalHeads){
    const {rotation,phaseOffset}=head.userData.roadSignal;
    updateTrafficSignal(head,rotation,time,phaseOffset,green);
   }
  },
  showSnap(sites,point){
   snapGuide.visible=sites.length>0;
   for(const [index,dot] of dots.entries()){
    const site=sites[index];dot.visible=!!site;if(!site)continue;
    const active=site.x===point?.x&&site.z===point?.z;
    dot.position.set(site.x,(site.y??point?.y??0)+.25,site.z);dot.material=active?activeMaterial:snapMaterial;dot.scale.setScalar(active?1.7:1);
   }
  },
  showDraft(road,selected=-1,transient=false,bridgeFrom=null){
   const key=JSON.stringify([road,transient,bridgeFrom]);
   if(key!==draftStamp){
    clear(draft);draftId=road?.id||null;draftStamp=key;
    const context=transient?null:showSaved(road);
    if(road){
     const sections=context?.sections??createRoadSectionQuery([...roads.filter(saved=>saved.id!==draftId),road],road);
     const openings=context?.openings??previewOpenings();
     const ownOpenings=transient?createRoadOpenings([road],half,sections):openings;
     draft.add(roadMesh(road,half,true,openings,sections(road),ownOpenings,terrain,water,bridgeFrom,context?.dashes.get(road)));
     road.points.forEach((point,index)=>{const peg=new T.Mesh(pegShape,pegMaterial);peg.position.set(point.x,(point.y||0)+.34,point.z);peg.userData.roadHandle=index;peg.renderOrder=6;draft.add(peg);});
    }
   }
   for(const peg of draft.children)if(Number.isInteger(peg.userData.roadHandle))peg.material=peg.userData.roadHandle===selected?pickedMaterial:pegMaterial;
   return draft.children[0]?.userData.hasBridgePreview===true;
  }
 };
}
