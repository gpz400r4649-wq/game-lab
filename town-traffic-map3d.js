import {createRoadSectionQuery,nearestRoad,roadHalfWidth} from './road3d.js?v=20261209g';
import {TOWN_PARTS} from './town3d.js?v=20261209g';

const ROAD_INTERVAL=10;
const GRID_SIZE=16;
const SAMPLE_INTERVAL=.25;
const WINDOW_SECONDS=30;
const QUEUE_SECONDS=2;
const SLOW_SPEED=1.4;
const groundY=point=>point.y??0;
const gridKey=(x,z)=>x+':'+z;
const blend=(a,b,t)=>a+(b-a)*t;

function between(a,b,t){
 return {x:blend(a.x,b.x,t),y:blend(groundY(a),groundY(b),t),z:blend(a.z,b.z,t),
  nx:blend(a.nx,b.nx,t),nz:blend(a.nz,b.nz,t)};
}

function indexRoads(roads){
 const sectionsFor=createRoadSectionQuery(roads),grid=new Map(),bands=[];
 for(const road of roads){
  const sections=sectionsFor(road);
  let distance=0,band=null;
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],length=Math.hypot(b.x-a.x,b.z-a.z);
   if(length<.001)continue;
   const startWidth=roadHalfWidth(road,a),endWidth=roadHalfWidth(road,b);
   for(let offset=0;offset<length-.00001;){
    const index=Math.floor((distance+offset+.000001)/ROAD_INTERVAL);
    if(band?.index!==index){
     band={index,spans:[],passages:[]};
     bands.push(band);
    }
    const end=Math.min(length,(index+1)*ROAD_INTERVAL-distance);
    const from=offset/length,to=end/length;
    const span={a:between(a,b,from),b:between(a,b,to),widthA:blend(startWidth,endWidth,from),
     widthB:blend(startWidth,endWidth,to),band};
    band.spans.push(span);
    const margin=Math.max(span.widthA,span.widthB);
    const x0=Math.floor((Math.min(span.a.x,span.b.x)-margin)/GRID_SIZE);
    const z0=Math.floor((Math.min(span.a.z,span.b.z)-margin)/GRID_SIZE);
    const x1=Math.floor((Math.max(span.a.x,span.b.x)+margin)/GRID_SIZE);
    const z1=Math.floor((Math.max(span.a.z,span.b.z)+margin)/GRID_SIZE);
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const key=gridKey(x,z);
     if(!grid.has(key))grid.set(key,[]);
     grid.get(key).push(span);
    }
    offset=end;
   }
   distance+=length;
  }
 }
 return {grid,bands};
}

function roadUnderCar(grid,car){
 const near=grid.get(gridKey(Math.floor(car.x/GRID_SIZE),Math.floor(car.z/GRID_SIZE)))??[];
 let band=null,best=Infinity;
 for(const span of near){
  const {a,b,widthA,widthB}=span,dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz;
  if(length<.000001)continue;
  const t=Math.max(0,Math.min(1,((car.x-a.x)*dx+(car.z-a.z)*dz)/length));
  const dy=Math.abs(car.y-blend(a.y,b.y,t));
  if(dy>.8)continue;
  const gap=(car.x-blend(a.x,b.x,t))**2+(car.z-blend(a.z,b.z,t))**2;
  const score=gap+4*dy*dy;
  if(gap<blend(widthA,widthB,t)**2&&score<best){
   band=span.band;best=score;
  }
 }
 return band;
}

function queueBands(slowCars){
 const bands=new Set();
 for(const {car,band} of slowCars){
  const fx=-Math.sin(car.heading),fz=-Math.cos(car.heading);
  for(const {car:lead,band:leadBand} of slowCars){
   if(lead===car||Math.abs(lead.y-car.y)>.8||Math.cos(lead.heading-car.heading)<.8)continue;
   const dx=lead.x-car.x,dz=lead.z-car.z,along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
   if(along<1||along>9||side>1.6)continue;
   bands.add(band);bands.add(leadBand);
  }
 }
 return bands;
}

export function createTownTrafficMap(roads=[]){
 const {grid,bands}=indexRoads(roads),roadById=new Map(roads.map(road=>[road.id,road]));
 let marks=[],passages=[],queues=[],lastSample=-Infinity,previous=new Map();
 return {
  setPlaces(parts){
   marks=parts.filter(part=>{
    if(!Object.hasOwn(TOWN_PARTS,part.townKind)||TOWN_PARTS[part.townKind].marking)return false;
    const road=roadById.get(part.townRoadId);
    return !road||!part.townAnchor||!nearestRoad([road],part.townAnchor,.65);
   });
  },
  sample(time,cars){
   if(time-lastSample<SAMPLE_INTERVAL)return false;
   lastSample=time;
   const active=new Map(),slowCars=[];
   for(const car of cars){
    if(car.phase!=='out'&&car.phase!=='back')continue;
    const band=roadUnderCar(grid,car);
    if(!band)continue;
    const last=previous.get(car);
    const slowSince=car.speed<=SLOW_SPEED?last?.slowSince??time:null;
    let counted=last?.counted;
    if(counted!==band&&car.speed>.3){
     band.passages.push(time);counted=band;
    }
    active.set(car,{counted,slowSince});
    if(slowSince!==null&&time-slowSince>=QUEUE_SECONDS)slowCars.push({car,band});
   }
   previous=active;
   const queued=queueBands(slowCars),recent=time-WINDOW_SECONDS;
   passages=[];queues=[];
   for(const band of bands){
    while(band.passages.length&&band.passages[0]<recent)band.passages.shift();
    if(queued.has(band))queues.push(...band.spans);
    else if(band.passages.length>=2)passages.push(...band.spans.map(span=>({...span, count:band.passages.length})));
   }
   return true;
  },
  get marks(){return marks;},
  get passages(){return passages;},
  get queues(){return queues;}
 };
}
