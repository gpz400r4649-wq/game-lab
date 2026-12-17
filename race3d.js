import {courseStart,lapRoadMarkers,nearestRoad,ROAD_WIDTHS} from './road3d.js?v=20261216l';
import {DASH_PAD_ACCELERATION,dashPadBonus} from './road-part3d.js?v=20261216d';

export const F1_TOP_SPEED_KMH=360;
export const CAR_WHEELBASE=1.64;
export const CAR_BODY_STYLES=Object.freeze({
 kart:'レーシングカート',compact:'ふつうのくるま',sport:'スポーツカー',formula:'F1マシン',pickup:'ピックアップ',
 truck:'おおがたトラック',carrier:'８りんキャリア',bulldozer:'ブルドーザー',tank:'せんしゃ',tiger2:'ティーガーⅡ',bike:'バイク'
});
export const CAR_BODY_REFERENCES=Object.freeze({
 compact:'トヨタ カローラ スポーツ',sport:'マツダ ロードスター',formula:'ウィリアムズ FW46',
 pickup:'トヨタ ハイラックス',truck:'いすゞ ギガ',bulldozer:'コマツ D61EX',
 tank:'M4A1 シャーマン',tiger2:'ティーガーⅡ（りょうさんがた）',bike:'ホンダ CB400 SUPER FOUR',
});
export const COMPACT_REAR_STYLES=Object.freeze({hatchback:'ハッチバック',sedan:'セダン',wagon:'ワゴン'});
export const COMPACT_ROOF_STYLES=Object.freeze({standard:'ふつう',tall:'たかい'});
export const COMPACT_TALL_ROOF_RISE=.065;
export const isTankBody=body=>body==='tank'||body==='tiger2';
export const isTrackedCarBody=body=>body==='bulldozer'||isTankBody(body);
export const usesTankWheels=appearance=>isTankBody(appearance.body)&&appearance.tankRunningGear==='wheels';
export const CAR_TIRE_SIZES=Object.freeze({small:'ちいさい',regular:'ふつう',large:'おおきい'});
export const CAR_TIRE_STYLES=Object.freeze({street:'ノーマル',slick:'レース',trail:'オフロード',whitewall:'ホワイトリボン',track:'キャタピラ'});
export const DEFAULT_WHEEL_COLOR='#aabbd2';
export const BLACK_WHEEL_COLOR='#303238';
export const DEEP_BLACK_WHEEL_COLOR='#151619';
export const WHEEL_RECESS_LEVELS=Object.freeze({dark:'くらい',medium:'すこしあかるい',light:'あかるい'});
export const CAR_SPOKE_WIDTHS=Object.freeze({wide:'ふとい',regular:'ふつう',thin:'ほそい',fine:'ごくぼそ',wire:'ワイヤー'});
const SPOKE_PROFILES={
 wide:{count:5,root:.145,tip:.075},
 regular:{count:8,root:.069,tip:.044},
 thin:{count:12,root:.035,tip:.025},
 fine:{count:18,root:.019,tip:.014},
 wire:{count:32,root:.014,tip:.012,cross:true},
};
export function carSpokeLayout(width){
 const {count,root,tip,cross}=SPOKE_PROFILES[width];
 return Array.from({length:count},(_,i)=>{
  const angle=i*2*Math.PI/count;
  const sweep=cross?(i%2===0?.48:-.48):0;
  const point=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  return [point(-root,.16,angle),point(root,.16,angle),point(tip,.62,angle+sweep),point(-tip,.62,angle+sweep)];
 });
}
const metallicColors={'#c99a3e':'ゴールド','#a8b4c3':'シルバー'};
export const METALLIC_CAR_PAINTS=Object.freeze({...metallicColors,'#946649':'ブロンズ'});
const bodyColors={
 '#7563db':'むらさき','#cb3b49':'あか','#3186ca':'あお','#e7ae31':'きいろ',
 '#42976d':'みどり','#e7edf4':'しろ','#404958':'グレー',...metallicColors,
 '#23262e':'くろ','#e16fa1':'ピンク','#69c5df':'みずいろ'
};
const wheelColors={
 [DEFAULT_WHEEL_COLOR]:'シルバー',[BLACK_WHEEL_COLOR]:'くろ',[DEEP_BLACK_WHEEL_COLOR]:'まっくろ',
 '#f3efe6':'しろ','#c9a25d':'ゴールド','#946649':'ブロンズ','#c52f3f':'あか'
};
function addMissingColors(colors,other){
 const names=new Set(Object.values(colors));
 return Object.freeze({...colors,...Object.fromEntries(Object.entries(other).filter(([,name])=>!names.has(name)))});
}
export const CAR_PAINTS=addMissingColors(bodyColors,wheelColors);
export const CAR_WHEEL_COLORS=addMissingColors(wheelColors,bodyColors);
export const DEFAULT_CAR_APPEARANCE=Object.freeze({body:'compact',paint:'#7563db'});
export function carTireAppearance(appearance,axle){
 const style=appearance[axle+'TireStyle']??appearance.tireStyle??'street';
 return {size:appearance[axle+'TireSize']??appearance.tireSize??'regular',
  style:style==='track'&&usesTankWheels(appearance)?'trail':style,
  spokeWidth:appearance[axle+'SpokeWidth']??appearance.spokeWidth??'regular',
  wheelFaceColor:appearance[axle+'WheelFaceColor']??appearance.wheelFaceColor??DEFAULT_WHEEL_COLOR,
  wheelRimColor:appearance[axle+'WheelRimColor']??appearance.wheelRimColor??DEFAULT_WHEEL_COLOR,
  wheelRecess:appearance[axle+'WheelRecess']??appearance.wheelRecess??'dark'};
}
const VEHICLE_DIMENSIONS={
 kart:{width:1.48,height:.84,length:2.10,wheelbase:1.28},
 compact:{width:1.79,height:1.46,length:4.375,wheelbase:2.64},
 sport:{width:1.735,height:1.235,length:3.915,wheelbase:2.31},
 formula:{width:2,height:.97,length:5.3,wheelbase:3.4},
 pickup:{width:1.855,height:1.8,length:5.34,wheelbase:3.085},
 truck:{width:2.5,height:3.5,length:8,wheelbase:5.2},
 carrier:{width:2.65,height:2.25,length:6.55,wheelbase:4.7},
 bulldozer:{width:3.25,height:3.34,length:5.48,wheelbase:3},
 tank:{width:2.62,height:2.74,length:5.84,wheelbase:3.86},
 tiger2:{width:3.72,height:2.90,length:7.45,wheelbase:4.9},
 bike:{width:.745,height:1.08,length:2.08,wheelbase:1.41}
};
export const SHARED_BIKE_REFERENCE='ホンダ モンキー125';
const SHARED_BIKE_DIMENSIONS={width:.69,height:.99,length:1.68,wheelbase:1.12};

export function carDimensions(appearance){
 if(appearance?.size!=='vehicle')return appearance?.body==='bike'?SHARED_BIKE_DIMENSIONS:null;
 const base=VEHICLE_DIMENSIONS[appearance.body];
 if(appearance.body!=='compact')return base;
 const length=appearance.compactRear==='sedan'?4.60:appearance.compactRear==='wagon'?4.72:base.length;
 const height=base.height+(appearance.compactRoof==='tall'?COMPACT_TALL_ROOF_RISE:0);
 return {...base,length,height};
}

export function validCarAppearance(appearance){
 return typeof appearance?.body==='string'&&typeof appearance.paint==='string'&&
  Object.hasOwn(CAR_BODY_STYLES,appearance.body)&&Object.hasOwn(CAR_PAINTS,appearance.paint)&&
  (appearance.tankRunningGear===undefined||appearance.tankRunningGear==='tracks'||appearance.tankRunningGear==='wheels')&&
  (appearance.compactRear===undefined||typeof appearance.compactRear==='string'&&Object.hasOwn(COMPACT_REAR_STYLES,appearance.compactRear))&&
  (appearance.compactRoof===undefined||typeof appearance.compactRoof==='string'&&Object.hasOwn(COMPACT_ROOF_STYLES,appearance.compactRoof))&&
  ['tireSize','frontTireSize','rearTireSize'].every(key=>appearance[key]===undefined||
   typeof appearance[key]==='string'&&Object.hasOwn(CAR_TIRE_SIZES,appearance[key]))&&
  ['tireStyle','frontTireStyle','rearTireStyle'].every(key=>appearance[key]===undefined||
   typeof appearance[key]==='string'&&Object.hasOwn(CAR_TIRE_STYLES,appearance[key]))&&
  ['spokeWidth','frontSpokeWidth','rearSpokeWidth'].every(key=>appearance[key]===undefined||
   typeof appearance[key]==='string'&&Object.hasOwn(CAR_SPOKE_WIDTHS,appearance[key]))&&
  ['wheelFaceColor','frontWheelFaceColor','rearWheelFaceColor','wheelRimColor','frontWheelRimColor','rearWheelRimColor'].every(key=>
   appearance[key]===undefined||typeof appearance[key]==='string'&&Object.hasOwn(CAR_WHEEL_COLORS,appearance[key]))&&
  ['wheelRecess','frontWheelRecess','rearWheelRecess'].every(key=>
   appearance[key]===undefined||typeof appearance[key]==='string'&&Object.hasOwn(WHEEL_RECESS_LEVELS,appearance[key]))&&
  (appearance.size===undefined||appearance.size==='shared'||appearance.size==='vehicle');
}
export const CAR_TUNING=Object.freeze({
 maxSpeed:Object.freeze([30,45,65,120,240,F1_TOP_SPEED_KMH].map(kmh=>kmh/3.6)),
 acceleration:Object.freeze([4,7,10]),
 steering:Object.freeze([1.6,5,6]),
 highSpeedSteering:Object.freeze([1.45,1.6,1.8]),
 braking:Object.freeze([12,22,32]),
 mass:Object.freeze([.75,1,1.35]),
 grip:Object.freeze([.72,1,1.24]),
 driftChargeSeconds:Object.freeze([.4,.55,.68,.9,1.2]),
 driftTurboSeconds:Object.freeze([.35,.5,.72,1,1.3]),
 driftTurboPower:Object.freeze([0,.65,1,1.3,1.6])
});
export const DEFAULT_CAR_TUNING=Object.freeze(Object.fromEntries(
 Object.entries(CAR_TUNING).map(([key,levels])=>[key,key==='maxSpeed'?120/3.6:levels[key.startsWith('drift')?2:1]])
));
export const RACE_LAP_OPTIONS=Object.freeze([0,1,2,3,5]);
const DRIFT_STEER_GRACE=.14;
const REVERSE_SPEED=4;
const STEERING_LIMIT=.42;
const CORNERING_ACCELERATION=12.5;
const OLD_CAR_TOP_SPEEDS=new Map([[8,30/3.6],[12,45/3.6],[18,65/3.6],[361.6/3.6,F1_TOP_SPEED_KMH/3.6]]);
const OLD_CAR_STEERING_DEFAULTS=[2.4,3.2,4];

export const SIGNAL_GREEN_TIMES=Object.freeze([4,8,16]);
export const DEFAULT_SIGNAL_GREEN=SIGNAL_GREEN_TIMES[1];
export function trafficSignalPhase(rotation,time,offset=rotation%180===90?11:0,green=DEFAULT_SIGNAL_GREEN){
 const half=green+3;
 const phase=(time+offset/11*half)%(2*half);
 return phase<green?2:phase<green+2?1:0;
}

export function upgradeCarTuning(tuning){
 const {highSpeedSteering}=tuning;
 const [gentle,standard]=CAR_TUNING.highSpeedSteering;
 return {...tuning,
  maxSpeed:OLD_CAR_TOP_SPEEDS.get(tuning.maxSpeed)??tuning.maxSpeed,
  ...(highSpeedSteering===0||highSpeedSteering===1?{highSpeedSteering:highSpeedSteering===0?gentle:standard}:{}),
  steering:OLD_CAR_STEERING_DEFAULTS.includes(tuning.steering)?DEFAULT_CAR_TUNING.steering:tuning.steering};
}

export function validCarTuning(tuning){
 if(!tuning)return false;
 const {mass,grip,highSpeedSteering,driftChargeSeconds,driftTurboSeconds,driftTurboPower}=DEFAULT_CAR_TUNING;
 const settings={mass,grip,highSpeedSteering,driftChargeSeconds,driftTurboSeconds,driftTurboPower,...tuning};
 return Object.entries(CAR_TUNING).every(([key,levels])=>levels.includes(settings[key]));
}

function approach(value,target,step){
 return value+Math.sign(target-value)*Math.min(Math.abs(target-value),step);
}

function blendSteering(value){
 const t=Math.max(0,Math.min(1,value));
 return t*t*(3-2*t);
}

function steeringYawRate(speed,angle,tuning,wheelbase=CAR_WHEELBASE){
 const {maxSpeed,steering,grip,highSpeedSteering}=tuning;
 const wheel=Math.abs(angle)/STEERING_LIMIT;
 const turnFactor=Math.min(1,speed/2)*(1-.45*Math.min(1,speed/maxSpeed));
 const requested=turnFactor*steering;
 // Blend in additional turning authority at speed. Keep the rolling limit
 // so the car still needs to travel to turn, especially when starting or reversing.
 const assist=.72*speed*highSpeedSteering*blendSteering((speed-22)/18);
 const cornering=(CORNERING_ACCELERATION+assist)*grip;
 const available=requested/Math.hypot(1,requested*speed/cornering);
 // Keep steering authority as the car slows into a tight turn.
 const entryRadius=(27+Math.max(0,speed-42)*1.14)*DEFAULT_CAR_TUNING.highSpeedSteering/highSpeedSteering;
 const entryYaw=Math.min(requested,speed*grip/entryRadius);
 const entryAssist=blendSteering((speed-16.5)/4.5);
 const gripYawRate=wheel*(available+Math.max(0,entryYaw-available)*entryAssist);
 const rollingYawRate=speed*Math.abs(Math.tan(angle))/wheelbase;
 return Math.min(gripYawRate,rollingYawRate);
}

export function carTurnRadius(speed,tuning,dimensions){
 const rate=steeringYawRate(speed,STEERING_LIMIT,tuning,dimensions?.wheelbase);
 return rate>0?speed/rate:Infinity;
}

export function orderedRaceGates(objects){
 return objects.filter(part=>part.type==='raceGate').sort((a,b)=>(a.gateOrder||1)-(b.gateOrder||1));
}

export const RACE_ENDPOINT_LABELS=Object.freeze({start:'スタート',finish:'ゴール',lap:'スタート／ゴール'});

export function raceEndpoint(objects,role){
 return objects.find(part=>part.type==='raceGate'&&part.gateRole===role);
}

export function raceCourseGates(objects,lapCount){
 const ordered=orderedRaceGates(objects).filter(gate=>gate.gateRole!=='lap');
 const lap=lapCount&&raceEndpoint(objects,'lap');
 if(lap)return [lap];
 const start=raceEndpoint(ordered,'start'),finish=raceEndpoint(ordered,'finish');
 if(!start&&!finish)return ordered;
 if(lapCount)return start?[start,...ordered.filter(gate=>!gate.gateRole)]:ordered.filter(gate=>!gate.gateRole);
 return start&&finish?[start,finish]:[];
}

export function moveRaceGate(objects,gate,position){
 const ordered=orderedRaceGates(objects).filter(part=>part.id!==gate.id);
 const index=Math.min(ordered.length,Math.max(0,Math.round(position)-1));
 ordered.splice(index,0,gate);
 ordered.forEach((part,index)=>{part.gateOrder=index+1;});
 return index+1;
}

export function createCarRun(objects,heading=0,spawn,tuning=DEFAULT_CAR_TUNING,lapCount=0,roads=[],network){
 const gates=raceCourseGates(objects,lapCount);
 const hasStart=!!raceEndpoint(objects,'start'),hasFinish=!!raceEndpoint(objects,'finish');
 const pointToPoint=!lapCount&&(hasStart||hasFinish);
 let autoStart=null;
 if(lapCount&&!gates.length&&roads.length){
  const road=roads[0],start=courseStart({template:'car',roads});
  autoStart=orientWideGate({x:start.x,y:start.y,z:start.z,h:3,gateRoadId:road.id},nearestRoad([road],start)?.width??road.width,start.heading);
  gates.push(autoStart);
 }
 const first=gates[0],explicit=first?.gateRole==='lap';
 const road=lapCount&&gates.length===1&&roads.find(item=>item.closed&&item.id===first.gateRoadId);
 const circuitPath=explicit?lapCircuit(first,network).path:null;
 const markers=circuitPath?circuitMarkers(circuitPath,roads,first):
  !explicit&&road?lapRoadMarkers(road,first,raceGateHeading(first)).map(point=>
   ({x:point.x,y:point.y||0,z:point.z,h:first.h,gateWidth:nearestRoad([road],point)?.width??road.width,gateYaw:point.heading})):[];
 return {tuning:{...DEFAULT_CAR_TUNING,...tuning},speed:0,actualSpeed:0,peakSpeed:0,heading,wheelAngle:0,steering:0,brakePressure:0,slip:0,drifting:false,driftCharge:0,driftGrace:0,turboTime:0,gates,nextGate:pointToPoint&&gates.length?1:0,pointToPoint,hasStart,hasFinish,startsInFirst:!!(spawn&&gates[0]&&inGate(spawn,gates[0])),
  laps:lapCount?{count:lapCount,completed:0,startedAt:null,lapStartedAt:null,finishedAt:null,best:null,last:null,autoStart,markers,nextMarker:0,direction:0,explicit,circuitPath}:null};
}

export function lapCircuit(gate,network){
 return gate?.gateRoadId&&network?network.circuit(gate,gate.gateRoadId,raceGateHeading(gate)):{path:null,openEnd:null};
}

function circuitMarkers(path,roads,gate){
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z));
 return [.25,.5,.75].map(portion=>{
  const at=lengths.at(-1)*portion,index=lengths.findIndex(length=>length>at);
  const a=path[index-1],b=path[index],t=(at-lengths[index-1])/(lengths[index]-lengths[index-1]);
  const point={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
  return {...point,h:gate.h,gateWidth:nearestRoad(roads,point,1.25)?.width??raceGateWidth(gate),gateYaw:Math.atan2(a.x-b.x,a.z-b.z)};
 });
}

export function carMotion(car,input,grounded,dt,roadSurface=null,surfaceSpeed=1,slick=0){
 const throttle=Math.max(-1,Math.min(1,-(input.z||0)));
 const pedal=Math.abs(throttle),brake=Math.max(0,Math.min(1,Number(input.brake)||0));
 const steer=Math.max(-1,Math.min(1,input.x||0));
 const {maxSpeed,acceleration,braking,mass,grip,driftChargeSeconds,driftTurboSeconds,driftTurboPower}=car.tuning;
 car.steering=approach(car.steering,steer*STEERING_LIMIT,dt*(steer?2.1:2.7));
 const wheel=car.steering/STEERING_LIMIT;
 const turning=grounded?wheel**2:0;
 const target=brake?0:throttle*(throttle<0?REVERSE_SPEED:maxSpeed)*(1-.36*turning/grip)*surfaceSpeed*(1-.45*slick);
 const speed=Math.abs(car.speed);
 const canDrift=grounded&&!brake&&!slick&&throttle>=0&&car.speed>=8;
 const drifting=!!input.drift&&canDrift&&Math.abs(wheel)>.18;
 car.drifting=drifting;
 if(!driftTurboPower||brake||throttle<0)car.turboTime=0;
 if(driftTurboPower&&drifting){
  car.driftCharge=Math.min(1,car.driftCharge+dt/driftChargeSeconds);
  car.driftGrace=DRIFT_STEER_GRACE;
 }else if(driftTurboPower&&input.drift&&canDrift&&car.driftGrace>dt){
  car.driftGrace-=dt;
 }else{
  if(driftTurboPower&&!input.drift&&canDrift&&car.driftCharge===1)car.turboTime=driftTurboSeconds;
  car.driftCharge=0;car.driftGrace=0;
 }
 const slide=slick?car.slickDirection*.42*slick:drifting?wheel*.39:0;
 car.slip=approach(car.slip??0,slide,dt*(slick?4:drifting?1.5:2.3));
 car.brakePressure=brake?approach(car.brakePressure,brake,dt/.28):0;
 const incline=grounded&&roadSurface?
  -(roadSurface.slopeX*Math.sin(car.heading)+roadSurface.slopeZ*Math.cos(car.heading)):0;
 const grade=incline*Math.sign(throttle||car.speed);
 const gravity=-8*incline/Math.hypot(1,incline);
 const approachFactor=.45+.55*Math.min(1,Math.abs(target-car.speed)/4);
 let rate=Math.max(.35,acceleration/mass*(.2+.8*pedal)-6*grade)*approachFactor;
 if(brake){
  const highSpeed=Math.max(0,Math.min(1,(speed-18)/65));
  const pressure=speed<.05?brake:.33*brake+.67*car.brakePressure;
  rate=braking*(.52+.48*highSpeed)*pressure;
  car.speed=approach(car.speed+gravity*dt,0,dt*rate);
 }else if(drifting){
  car.speed=approach(car.speed+gravity*dt,throttle?Math.min(maxSpeed,Math.max(car.speed,throttle*maxSpeed*.8)):0,dt*(throttle?1.8:2.5));
 }else if(!throttle&&(input.coast||gravity)){
  const resistance=Math.min(2+3*turning,.1+speed*.45)+Math.max(0,speed-maxSpeed)*2;
  car.speed=approach(car.speed+gravity*dt,0,dt*resistance);
 }else{
  if(car.speed!==0&&Math.sign(car.speed)!==Math.sign(target))rate=12;
  else if(speed>Math.abs(target))rate=Math.max(.35,2+(2+speed*.05)*turning+6*grade);
  car.speed=approach(car.speed,target,dt*rate);
 }
 if(car.turboTime>0){
  const active=Math.min(dt,car.turboTime),bonus=Math.min(5,maxSpeed*.18);
  if(grounded&&!slick&&car.speed>=0)car.speed=Math.max(car.speed,
   Math.min(maxSpeed+bonus*driftTurboPower,car.speed+11*driftTurboPower*active));
  car.turboTime-=active;
 }
 if(car.dashPadTime>0){
  if(brake||throttle<0)car.dashPadTime=0;
  const active=Math.min(dt,car.dashPadTime);
  if(grounded&&!slick&&car.speed>=0)car.speed=Math.max(car.speed,
   Math.min(maxSpeed+dashPadBonus(maxSpeed),car.speed+DASH_PAD_ACCELERATION*active));
  car.dashPadTime-=active;
 }
 if(surfaceSpeed<1){
  const limit=(car.speed<0?REVERSE_SPEED:maxSpeed)*surfaceSpeed;
  const excess=Math.max(0,Math.abs(car.speed)-limit);
  car.speed-=Math.sign(car.speed)*excess*(1-Math.exp(-2.8*dt));
 }
 if(grounded&&car.speed!==0){
  car.heading-=Math.sign(wheel*car.speed)*steeringYawRate(Math.abs(car.speed),car.steering,car.tuning,car.dimensions?.wheelbase)*dt*(drifting?1.32:1-.65*slick);
 }
 const distance=car.speed*dt;
 car.wheelAngle-=distance/.36;
 return {x:-Math.sin(car.heading+car.slip)*distance,z:-Math.cos(car.heading+car.slip)*distance};
}

const GATE_DEPTH=.6;
export const raceGateWidth=gate=>gate.gateWidth??(gate.rotation===90?gate.d:gate.w);
export const raceGateHeading=gate=>gate.gateYaw??(gate.rotation||0)*Math.PI/180;

function orientWideGate(gate,width,heading){
 const cosine=Math.abs(Math.cos(heading)),sine=Math.abs(Math.sin(heading));
 return Object.assign(gate,{gateWidth:width,gateYaw:heading,rotation:0,w:width*cosine+GATE_DEPTH*sine,d:width*sine+GATE_DEPTH*cosine});
}
export function validGateFit(gate){
 if(gate.lapReverse!==undefined&&(gate.gateRole!=='lap'||typeof gate.lapReverse!=='boolean'))return false;
 if(gate.gateRoadId!==undefined&&(typeof gate.gateRoadId!=='string'||!gate.gateRoadId||gate.gateRoadId.length>80||gate.gateWidth===undefined))return false;
 if(gate.gateWidth===undefined&&gate.gateYaw===undefined)return true;
 if(!ROAD_WIDTHS.includes(gate.gateWidth)||!Number.isFinite(gate.gateYaw)||Math.abs(gate.gateYaw)>Math.PI)return false;
 const expected=orientWideGate({},gate.gateWidth,gate.gateYaw);
 return Math.abs(gate.w-expected.w)<.001&&Math.abs(gate.d-expected.d)<.001;
}
export function fitRaceGate(gate,roads,point){
 if(gate.type!=='raceGate')return gate;
 const fit=nearestRoad(roads,{...point,y:point.y??gate.y},1.25);
 if(!fit){delete gate.gateRoadId;return gate;}
 Object.assign(gate,{x:fit.x,y:fit.y,z:fit.z,gateRoadId:fit.roadId});
 return orientWideGate(gate,fit.width,gate.lapReverse?oppositeHeading(fit.heading):fit.heading);
}
const oppositeHeading=heading=>heading+(heading>0?-Math.PI:Math.PI);
export function reverseLapGate(gate){
 gate.lapReverse=!gate.lapReverse;
 gate.gateYaw=oppositeHeading(raceGateHeading(gate));
}
export function updateRoadGateWidths(objects,previousRoads,nextRoads){
 const next=new Map(nextRoads.map(road=>[road.id,road]));
 return objects.map(gate=>{
  if(gate.type!=='raceGate'||gate.gateWidth===undefined)return gate;
  const linked=gate.gateRoadId&&previousRoads.find(road=>road.id===gate.gateRoadId);
  // Older gates did not store a road ID. A fitted gate at an old centreline
  // with the old road width still identifies which road it was placed on.
  const nearby=linked?nearestRoad([linked],gate,1.25):null;
  const legacy=!nearby&&nearestRoad(previousRoads.filter(road=>road.width===gate.gateWidth),gate,1.25);
  const roadId=nearby?.roadId||(legacy&&legacy.gap<.05?legacy.roadId:null);
  if(!roadId)return gate;
  const road=next.get(roadId);
  if(!road){const detached={...gate};delete detached.gateRoadId;return detached;}
  const fit=nearestRoad([road],gate)??nearestRoad([road],{x:gate.x,z:gate.z});
  const y=fit?.y??gate.y;
  const width=fit?.width??road.width;
  if(width===gate.gateWidth&&Math.abs(y-gate.y)<.0001)return gate;
  return orientWideGate({...gate,y,gateRoadId:road.id},width,gate.gateYaw);
 });
}
export function turnRaceGate(gate){
 if(gate.gateYaw!==undefined){
  const angle=gate.gateYaw+Math.PI/2;
  return orientWideGate(gate,gate.gateWidth,angle>Math.PI?angle-Math.PI*2:angle);
 }
 gate.rotation=gate.rotation===90?0:90;[gate.w,gate.d]=[gate.d,gate.w];return gate;
}
function inGate(player,gate){
 const angle=raceGateHeading(gate),dx=player.x-gate.x,dz=player.z-gate.z;
 const x=dx*Math.cos(angle)-dz*Math.sin(angle),z=dx*Math.sin(angle)+dz*Math.cos(angle);
 const height=player.y-gate.y;
 return Math.abs(x)<raceGateWidth(gate)/2&&Math.abs(z)<GATE_DEPTH/2+.4&&
  (gate.gateYaw!==undefined?Math.abs(height)<.7:height>=-.15&&height<gate.h-.8);
}

function crossedLapGate(before,after,gate,launch=false,direction=0){
 const angle=raceGateHeading(gate),sin=Math.sin(angle),cos=Math.cos(angle);
 const depth=point=>(point.x-gate.x)*sin+(point.z-gate.z)*cos;
 const a=depth(before),b=depth(after),sign=Math.sign(b-a);
 if(!sign||gate.gateRole!=='finish'&&(gate.gateYaw!==undefined?sign!==-1:direction&&sign!==direction))return 0;
 const t=a/(a-b);
 if(t>=0&&t<1)return inGate({
  x:before.x+(after.x-before.x)*t,y:before.y+(after.y-before.y)*t,z:before.z+(after.z-before.z)*t
 },gate)?sign:0;
 return launch&&inGate(before,gate)&&Math.abs(b)>=GATE_DEPTH/2+.4?sign:0;
}

function updateLaps(game,before,notify,time){
 const {car}=game,laps=car.laps;
 if(laps.explicit&&!laps.circuitPath)return;
 if(!car.gates.length)return;
 const marker=laps.markers[laps.nextMarker];
 if(laps.startedAt!==null&&marker){
  if(crossedLapGate(before,game.player,marker))laps.nextMarker++;
  return;
 }
 const gate=car.gates[car.nextGate];
 const launching=laps.startedAt===null;
 const direction=crossedLapGate(before,game.player,gate,launching&&car.startsInFirst,car.nextGate===0?laps.direction:0);
 if(!direction)return;
 if(launching){
  laps.startedAt=laps.lapStartedAt=time;
  laps.direction=direction;
  car.nextGate=car.gates.length>1?1:0;
  return;
 }
 if(car.nextGate>0){
  car.nextGate=(car.nextGate+1)%car.gates.length;
  return;
 }
 laps.last=time-laps.lapStartedAt;
 laps.best=laps.best===null?laps.last:Math.min(laps.best,laps.last);
 laps.completed++;
 if(laps.completed===laps.count){
  laps.finishedAt=time;
  game.state='won';
 }else{
  laps.lapStartedAt=time;
  car.nextGate=car.gates.length>1?1:0;
  laps.nextMarker=0;
  notify(`${laps.completed}しゅう めを はしったよ！`);
 }
}

export function updateRaceGates(game,before,notify,time=game.time){
 const car=game.car;
 if(car.laps){updateLaps(game,before,notify,time);return;}
 if(!car.gates.length||car.nextGate>=car.gates.length)return;
 const gate=car.gates[car.nextGate];
 const wasIn=inGate(before,gate),isIn=inGate(game.player,gate);
 const passed=game.race||car.pointToPoint?crossedLapGate(before,game.player,gate):
  isIn&&!wasIn||!isIn&&wasIn&&car.nextGate===0&&car.startsInFirst;
 if(passed){
  car.nextGate++;
  if(car.nextGate===car.gates.length)game.state='won';
  else notify(`ゲート ${car.nextGate} をとおったよ！`);
 }
}
