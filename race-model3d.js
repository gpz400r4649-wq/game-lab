import * as T from './vendor/three.module.min.js';
import {CAR_WHEELBASE,DEFAULT_CAR_APPEARANCE,carDimensions,carTireAppearance,raceGateWidth,raceGateHeading,trafficSignalPhase} from './race3d.js?v=20261204c';

const material=(color)=>new T.MeshStandardMaterial({color,roughness:.8});
const paints=new Map(),trim=material(0x443b7d),glass=material(0x86d7de),tire=material(0x27364a),hub=material(0xaabbd2),lamp=material(0xffeeaa),tail=material(0x6c2638);
const brakeLamp=new T.MeshBasicMaterial({color:0xff3344,toneMapped:false});
const gateFrame=material(0x7e83ad),gateReady=material(0x50d5bd),gatePassed=material(0x557978),gateAccent=material(0xf2f4fc);
const unit=new T.BoxGeometry(),wheelShape=new T.CylinderGeometry(.36,.36,.2,16),hubShape=new T.CylinderGeometry(.16,.16,.025,12);
const trackRollerRadius=.09,trackRollerShape=new T.CylinderGeometry(trackRollerRadius,trackRollerRadius,.14,12);
const trackRollerHub=new T.CylinderGeometry(.066,.066,.025,10);
const trackProfiles=new Map();
const slopedCabin=new T.BoxGeometry(),cabVertices=slopedCabin.attributes.position;
for(let i=0;i<cabVertices.count;i++)if(cabVertices.getY(i)>0){
 cabVertices.setX(i,cabVertices.getX(i)*.88);
 cabVertices.setZ(i,cabVertices.getZ(i)*.71+.055);
}
slopedCabin.computeVertexNormals();
function box(parent,mat,x,y,z,w,h,d){
 const mesh=new T.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}

const signalPole=material(0x7c8b92),signalCase=material(0x273138),signalLens=new T.SphereGeometry(1,12,8);
const signalLamps=[0xef4138,0xffc337,0x42ecb2].map(color=>({
 on:new T.MeshBasicMaterial({color}),off:new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(.14)})
}));

function makeSignalHead(previewMaterial){
 const model=new T.Group(),housing=previewMaterial||signalCase;
 box(model,housing,0,0,-.085,.39,1,.28);
 model.userData.signalLamps=signalLamps.map(({on},index)=>{
  const lens=new T.Mesh(signalLens,previewMaterial||on);
  lens.scale.set(.12,.12,.04);lens.position.set(0,.3-index*.3,-.223);model.add(lens);return lens;
 });
 return model;
}

export function makeTrafficSignal(part,previewMaterial){
 const model=new T.Group(),frame=previewMaterial||signalPole,head=makeSignalHead(previewMaterial);
 box(model,frame,0,.07,0,.55,.14,.55);
 box(model,frame,0,1.47,0,.14,2.8,.14);
 head.position.y=2.88;model.add(head);model.userData.signalLamps=head.userData.signalLamps;
 model.rotation.y=(part.rotation||0)*Math.PI/180;
 return model;
}

export function makeJunctionSignal({center,signals},site){
 const model=new T.Group(),heads=[];
 model.position.set(center.x,center.y,center.z);
 const level=Math.max(...signals.map(signal=>signal.y))-center.y+4.45,beamHeight=level+.64;
 if(site){
  const x=site.x-center.x,z=site.z-center.z,base=-center.y;
  const pole=box(model,signalPole,x,(base+beamHeight)/2,z,.22,beamHeight-base,.22);
  pole.userData.signalSupport=true;
  box(model,signalPole,x,base+.06,z,.52,.12,.52);
  const arm=box(model,signalPole,x/2,beamHeight,z/2,.16,.16,Math.hypot(x,z)+.12);
  arm.rotation.y=Math.atan2(x,z);
 }
 box(model,signalCase,0,level+.55,0,1.82,.17,1.82);
 for(const signal of signals){
  const head=makeSignalHead(),yaw=signal.rotation*Math.PI/180;
  head.position.set(-Math.sin(yaw)*.76,level,-Math.cos(yaw)*.76);
  head.rotation.y=yaw;head.userData.roadSignal=signal;
  model.add(head);heads.push(head);
 }
 model.userData.signalHeads=heads;
 return model;
}

export function updateTrafficSignal(model,rotation,time,phaseOffset,green){
 // Perpendicular signals have opposite phases, with one second of all red in between.
 const active=trafficSignalPhase(rotation,time,phaseOffset,green);
 if(model.userData.activeLamp===active)return;
 model.userData.activeLamp=active;
 model.userData.signalLamps.forEach((lens,index)=>{lens.material=signalLamps[index][index===active?'on':'off'];});
}

function addCarWheel(model,side,x,z,front,radius=.36,width=.2){
 const options=model.userData.tires;
 const choice=options?.[front?'front':'rear'];
 if(choice){
  const axleLimit=front?Math.abs(z):Math.max(Math.abs(z),options.lastRearAxle);
  radius=Math.min(radius*(choice.size==='small'?.78:choice.size==='large'?1.2:1),options.length/2-axleLimit);
  width*=choice.style==='slick'?1.2:choice.style==='trail'?1.13:1;
 }
 const steering=new T.Group(),axle=new T.Group(),wheel=new T.Group();
 steering.position.set(side*x,radius,z);
 // The cylinder rolls on its local Y axis, which the axle points along the car’s X axis.
 axle.rotation.z=-Math.PI/2;
 const tread=new T.Mesh(wheelShape,tire),cap=new T.Mesh(hubShape,hub);
 const scale=radius/.36;
 tread.scale.set(scale,width/.2,scale);
 cap.scale.set(scale,scale,scale);
 cap.position.y=side*(width/2+.013*scale);
 wheel.add(tread,cap);axle.add(wheel);steering.add(axle);model.add(steering);
 if(choice?.style==='trail')for(let i=0;i<10;i++){
  const angle=i*Math.PI/5,r=radius*.94;
  box(wheel,trim,Math.sin(angle)*r,0,Math.cos(angle)*r,radius*.23,width+.022,radius*.08).rotation.y=angle;
 }
 if(choice?.style==='slick')cap.material=trim;
 model.userData.wheels.push({steering,wheel,front,radius});
 return steering;
}

function makeBike(model,body,{width,height,length,wheelbase}){
 const l=length/2;
 box(model,body,0,.77,-.13,.42,.26,.66);
 const engine=box(model,trim,0,.54,.05,.37,.33,.6);
 engine.rotation.x=.09;
 box(model,trim,0,.83,.43,.34,.13,.55);
 box(model,body,0,.73,l-.2,.32,.14,.4);
 model.userData.brakeLights.push(box(model,tail,0,.73,l-.02,.21,.075,.04));
 box(model,body,0,.65,-l+.19,.39,.21,.36);
 box(model,lamp,0,.7,-l+.02,.25,.1,.04);
 const grips=new T.Group();grips.position.set(0,height-.05,-.41);model.add(grips);
 box(model,trim,0,(height+.83)/2,-.41,.095,height-.83,.084);
 box(grips,trim,0,0,0,width,.075,.085);
 box(grips,trim,-width/2+.06,0,0,.12,.10,.1);
 box(grips,trim,width/2-.06,0,0,.12,.10,.1);
 const rear=addCarWheel(model,1,0,wheelbase/2,false,.31,.2);
 const front=addCarWheel(model,1,0,-wheelbase/2,true,.31,.17);
 for(const side of [-1,1]){
  box(front,hub,side*.10,.27,.09,.046,.63,.055).rotation.x=-.3;
  box(rear,hub,side*.115,.13,-.16,.055,.07,.40).rotation.x=.4;
 }
 model.userData.handlebars=grips;
}

function addTrackRoller(model,side,x,y,z,scale=1){
 const roller=new T.Group();
 roller.position.set(side*x,y,z);
 roller.scale.setScalar(scale);
 const rim=new T.Mesh(trackRollerShape,tire),cap=new T.Mesh(trackRollerHub,hub);
 rim.rotation.z=cap.rotation.z=-Math.PI/2;cap.position.x=side*.076;
 roller.add(rim,cap);
 box(roller,trim,side*.091,.035,0,.009,.025,.025);
 model.add(roller);model.userData.trackRollers.push({roller,radius:trackRollerRadius*scale});
}

function trackGeometry(style,axle,outerRadius,width){
 if(trackProfiles.has(style))return trackProfiles.get(style);
 const profile=new T.Shape(),opening=new T.Path();
 function trace(path,radius){
  path.moveTo(-axle,-radius);path.lineTo(axle,-radius);
  path.absarc(axle,0,radius,-Math.PI/2,Math.PI/2,false);
  path.lineTo(-axle,radius);path.absarc(-axle,0,radius,Math.PI/2,Math.PI*1.5,false);
  path.closePath();
 }
 trace(profile,outerRadius);trace(opening,outerRadius-.075);profile.holes.push(opening);
 const geometry=new T.ExtrudeGeometry(profile,{depth:width,bevelEnabled:false,curveSegments:12});
 trackProfiles.set(style,geometry);return geometry;
}

function addFullSizeTracks(model,body,style,{width,wheelbase}){
 const dozer=style==='bulldozer',axle=wheelbase/2;
 const outerRadius=dozer?.55:.61,trackWidth=dozer?.49:.53;
 const x=width/2-trackWidth/2-(dozer?.12:.025);
 for(const side of [-1,1]){
  const belt=new T.Mesh(trackGeometry(style,axle,outerRadius,trackWidth),tire);
  belt.rotation.y=-Math.PI/2;belt.position.set(side*x+trackWidth/2,outerRadius,0);model.add(belt);
  for(const end of [-1,1]){
   const wheel=addCarWheel(model,side,x,end*axle,false,outerRadius-.08,trackWidth-.065);
   wheel.position.y=outerRadius;
  }
  for(const fraction of [-.58,-.19,.19,.58])addTrackRoller(model,side,x+trackWidth/2-.16,outerRadius-.18,axle*fraction,1.55);
  box(model,body,side*x,2*outerRadius+.11,0,trackWidth+.05,.14,2*(axle+outerRadius)+.06);
 }
}

function makeFullSizeBody(model,body,style,dimensions){
 const {width:w,height:h,length,wheelbase}=dimensions,l=length/2;
 const tracked=model.userData.tracked;
 const panel=box.bind(null,model);
 let lamps=.49,rear=.49;
 if(tracked){
  const dozer=style==='bulldozer';
  panel(body,0,1.17,dozer?.26:.15,w*.67,.58,dozer?length-1.05:length-.45);
  addFullSizeTracks(model,body,style,dimensions);
  if(dozer){
   panel(body,0,1.57,-.61,w*.48,.61,1.32);
   panel(trim,0,1.8,.81,1.34,.56,1.41);
   panel(glass,0,2.45,.81,1.38,1.14,1.46);
   panel(body,0,h-.085,.81,1.51,.17,1.58);
   for(const side of [-1,1]){
    panel(trim,side*.67,2.45,.81,.08,1.16,1.52);
    panel(body,side*1.05,.65,-1.67,.19,.2,1.48).rotation.x=.16;
   }
   panel(body,0,.62,-l+.19,w,1.05,.24);
   panel(hub,0,.13,-l+.075,w,.12,.15);
   lamps=1.43;rear=1.2;
  }else{
   panel(body,0,1.54,.33,2.28,.31,2.47);
   panel(body,0,1.94,.44,1.93,.58,1.97);
   panel(trim,0,h-.09,.61,.64,.18,.53);
   panel(body,0,1.93,-1.23,.27,.27,2.15);
   panel(trim,0,1.93,-2.26,.35,.33,.27);
   lamps=rear=1.15;
  }
 }else if(style==='truck'){
  panel(body,0,.83,0,1.7,.28,length-.18);
  panel(trim,0,.62,0,1.66,.18,length-.22);
  panel(body,0,1.43,-l+1.02,w-.12,1.1,1.9);
  panel(glass,0,2.25,-l+1.02,w-.1,.56,1.94);
  panel(body,0,2.63,-l+1.02,w-.04,.21,1.98);
  panel(body,0,h-1.1,1.02,w,2.2,length-2.17);
  panel(trim,0,2.34,l-.059,w-.22,1.9,.042);
  for(const side of [-1,1]){
   panel(hub,side*.34,2.32,l-.031,.037,1.75,.018);
   panel(trim,side*(w/2-.09),.67,.46,.14,.14,1.7);
   panel(trim,side*(w/2-.11),1.8,-l+.18,.15,.11,.17);
  }
  panel(trim,0,1.25,-l+.065,1.2,.42,.085);
  for(const y of [1.13,1.24,1.35])panel(hub,0,y,-l+.017,1.02,.019,.026);
  lamps=1.14;rear=.72;
 }else if(style==='formula'){
  panel(body,0,.41,.1,.71,.26,length-1.0);
  panel(body,0,.42,.32,1.32,.33,1.61);
  panel(body,0,.36,-l+.87,.42,.17,1.35);
  panel(trim,0,.26,-l+.17,w,.09,.31);
  panel(trim,0,.57,-.12,.51,.1,.65);
  panel(glass,0,.63,-.49,.43,.12,.1).rotation.x=-.24;
  panel(body,0,.76,.61,.45,.36,.66);
  for(const side of [-1,1]){
   panel(trim,side*.37,.66,l-.28,.08,.52,.16);
   panel(body,side*(w/2-.055),h-.128,l-.24,.09,.25,.41);
  }
  panel(body,0,h-.045,l-.24,w-.08,.09,.41);
  lamps=.28;rear=.49;
 }else{
  const sport=style==='sport',pickup=style==='pickup';
  const sill=sport?.43:.49,belt=pickup?1.08:sport?.72:.86;
  panel(trim,0,sill,0,w-.16,.16,length-.22);
  panel(body,0,(sill+belt)/2,0,w, belt-sill,length-.16);
  const cabLength=pickup?1.44:sport?1.52:1.89,cabZ=pickup?-.38:sport?.22:.12;
  const roofWidth=w*(pickup?.82:.79),roofDepth=cabLength*.74;
  const windows=new T.Mesh(slopedCabin,glass);
  windows.position.set(0,(belt+h-.1)/2,cabZ);
  windows.scale.set(roofWidth+.13,h-.1-belt,cabLength);
  model.add(windows);
  panel(body,0,h-.065,cabZ+cabLength*.055,roofWidth,.13,roofDepth);
  for(const side of [-1,1]){
   const pillar=panel(trim,side*(roofWidth/2+.023),(belt+h-.13)/2,cabZ+.14,.038,h-.13-belt,.06);
   pillar.rotation.z=side*.13;
   panel(trim,side*(w/2-.012),belt-.115,cabZ+.2,.024,.027,.12);
  }
  if(pickup){
   const bedLength=l-cabZ-cabLength/2-.18,bedZ=l-bedLength/2-.12;
   panel(trim,0,belt+.013,bedZ,w-.30,.027,bedLength);
   for(const side of [-1,1])panel(body,side*(w/2-.067),belt+.13,bedZ,.13,.24,bedLength);
   panel(body,0,belt+.13,l-.13,w-.18,.24,.11);
  }
  if(sport){
   for(const side of [-1,1])panel(trim,side*.42,belt+.1,l-.37,.07,.21,.11);
   panel(body,0,belt+.215,l-.37,w-.19,.07,.28);
  }
  lamps=belt-.14;rear=belt-.13;
 }

 // The bumpers and end plates define the dimensions of the car, separate from small fittings.
 if(style!=='bulldozer')panel(trim,0,lamps,-l+.05,w*(tracked?.59:style==='formula'?.75:.87),.12,.1);
 panel(trim,0,rear,l-.05,w*(tracked?.63:.88),.14,.1);
 for(const side of [-1,1]){
  panel(lamp,side*w*.29,lamps,-l+.009,style==='formula'?.12:.24,.087,.018);
  model.userData.brakeLights.push(panel(tail,side*w*.30,rear,l-.009,.22,.085,.018));
  if(tracked)continue;
  const radius=style==='truck'?.51:style==='pickup'?.39:style==='formula'?.34:.32;
  const width=style==='truck'?.31:style==='formula'?.245:.20;
  const x=w/2-width/2-.04;
  for(const end of [-1,1])addCarWheel(model,side,x,end*wheelbase/2,end<0,radius,width);
  if(style==='truck')addCarWheel(model,side,x,wheelbase/2+.85,false,radius,width);
 }
}

export function makeCarModel(appearance=DEFAULT_CAR_APPEARANCE){
 const {body:style,paint}=appearance;
 const model=new T.Group(),tracked=style==='bulldozer'||style==='tank';
 Object.assign(model.userData,{tracked,wheels:[],trackRollers:[],brakeLights:[]});
 if(!paints.has(paint))paints.set(paint,material(paint));
 const body=paints.get(paint);
 const dimensions=carDimensions(appearance);
 if(!tracked){
  const front=carTireAppearance(appearance,'front'),rear=carTireAppearance(appearance,'rear');
  if([front,rear].some(tire=>tire.size!=='regular'||tire.style!=='street')){
   const lastRearAxle=style==='truck'&&dimensions?dimensions.wheelbase/2+.85:0;
   model.userData.tires={front,rear,length:dimensions?.length??2.54,lastRearAxle};
  }
 }
 if(style==='bike'){makeBike(model,body,dimensions);return model;}
 if(dimensions){
  makeFullSizeBody(model,body,style,dimensions);
  return model;
 }
 let lampHeight=.58,tailHeight=.6;
 if(style==='formula'){
  box(model,body,0,.45,0,.76,.27,1.91);
  box(model,body,0,.48,.17,1.26,.3,.66);
  box(model,body,0,.42,-.86,.4,.16,.79);
  box(model,trim,0,.33,-1.13,1.56,.09,.26);
  box(model,trim,0,.64,-.11,.5,.12,.51);
  box(model,glass,0,.71,-.37,.46,.12,.11).rotation.x=-.24;
  box(model,body,0,.72,.5,.36,.24,.39);
  for(const side of [-1,1]){
   box(model,trim,side*.39,.63,1.09,.09,.45,.15);
   box(model,body,side*.76,.84,1.09,.08,.19,.32);
  }
  box(model,body,0,.84,1.09,1.48,.09,.32);
  box(model,trim,0,.47,1.15,1.39,.14,.15);
  lampHeight=.34;tailHeight=.47;
 }else if(style==='truck'){
  box(model,body,0,.51,0,1.66,.31,2.45);
  box(model,trim,0,.37,0,1.7,.15,2.44);
  box(model,body,0,.92,-.82,1.63,.7,.78);
  box(model,glass,0,1.11,-.821,1.65,.29,.8);
  box(model,body,0,1.31,-.82,1.67,.12,.83);
  box(model,body,0,1.05,.42,1.68,1.03,1.6);
  box(model,trim,0,1.05,1.227,1.48,.85,.04);
  box(model,hub,0,1.02,1.254,.025,.8,.025);
  lampHeight=.65;tailHeight=.47;
 }else if(tracked){
  box(model,body,0,.57,0,1.44,.48,2.45);
  for(const side of [-1,1]){
   box(model,tire,side*.82,.64,0,.29,.12,2.22);
   box(model,tire,side*.82,.09,0,.29,.12,2.22);
   box(model,tire,side*.82,.365,-1.05,.29,.46,.28).rotation.x=-.35;
   box(model,tire,side*.82,.365,1.05,.29,.46,.28).rotation.x=.35;
   box(model,body,side*.84,.72,.04,.31,.12,2.12);
   for(const z of [-.285,-.095,.095,.285])addTrackRoller(model,side,.85,.26,z);
  }
  if(style==='bulldozer'){
   box(model,body,0,.82,-.45,1.18,.26,.8);
   box(model,glass,0,1.03,.38,1.08,.58,.8);
   box(model,body,0,1.34,.38,1.19,.12,.88);
   box(model,body,0,.4,-1.33,1.94,.49,.15).rotation.x=-.14;
   box(model,hub,0,.17,-1.379,1.94,.09,.16);
   for(const side of [-1,1])box(model,trim,side*.67,.42,-.87,.11,.12,.79);
  }else{
   box(model,body,0,.97,.17,1.15,.43,1.26);
   box(model,trim,0,1.105,.53,.49,.19,.36);
   box(model,body,0,1,-.63,.2,.19,.94);
   box(model,trim,0,1,-1.105,.25,.24,.17);
  }
  lampHeight=tailHeight=.57;
 }else if(style==='sport'){
  box(model,body,0,.5,0,1.66,.38,2.45);
  box(model,trim,0,.34,0,1.7,.12,2.44);
  box(model,body,0,.66,-.64,1.58,.13,1.05).rotation.x=-.08;
  box(model,glass,0,.77,.19,1.23,.34,1.04);
  box(model,body,0,.96,.27,1.25,.09,.78);
  for(const side of [-1,1])box(model,trim,side*.43,.78,1.05,.08,.23,.1);
  box(model,body,0,.91,1.07,1.64,.08,.31);
  lampHeight=tailHeight=.52;
 }else if(style==='pickup'){
  box(model,body,0,.5,0,1.66,.4,2.45);
  box(model,trim,0,.35,0,1.7,.14,2.44);
  box(model,body,0,.74,-.8,1.64,.22,.87);
  box(model,body,0,.97,-.22,1.47,.54,.66);
  box(model,glass,0,1.08,-.22,1.49,.3,.69);
  box(model,body,0,1.28,-.22,1.52,.11,.76);
  for(const side of [-1,1])box(model,body,side*.75,.79,.71,.16,.2,1);
  box(model,trim,0,.705,.68,1.28,.025,.86);
  box(model,body,0,.78,1.175,1.36,.2,.1);
  lampHeight=.72;tailHeight=.64;
 }else{
  box(model,body,0,.58,0,1.66,.58,2.45);
  box(model,trim,0,.37,0,1.7,.15,2.44);
  box(model,glass,0,.99,.17,1.36,.59,1.24);
  box(model,body,0,1.31,.23,1.4,.14,1.09);
  box(model,trim,0,.79,-.82,1.5,.12,.54);
 }
 for(const side of [-1,1]){
  box(model,lamp,side*.52,lampHeight,-1.23,.36,.19,.045);
  model.userData.brakeLights.push(box(model,tail,side*.55,tailHeight,1.23,.26,.16,.05));
  for(const end of [-1,1])addCarWheel(model,side,.83,end*CAR_WHEELBASE/2,end<0&&!tracked);
 }
 return model;
}

export function updateCarModel(model,car,braking=false){
 for(const {wheel,steering,front,radius} of model.userData.wheels){
  steering.rotation.y=front?-car.steering:0;
  wheel.rotation.y=car.wheelAngle*.36/radius;
 }
 for(const {roller,radius} of model.userData.trackRollers)roller.rotation.x=car.wheelAngle*.36/radius;
 if(model.userData.handlebars)model.userData.handlebars.rotation.y=-car.steering;
 for(const light of model.userData.brakeLights)light.material=braking?brakeLamp:tail;
}

export function makeDriverView(bike=false){
 const model=new T.Group(),dark=new T.MeshBasicMaterial({color:0x23283c}),accent=new T.MeshBasicMaterial({color:0x687893});
 const wheel=new T.Group();
 wheel.position.set(0,bike?-.44:-.35,bike?-.94:-.74);model.add(wheel);model.userData.wheel=wheel;
 if(bike){
  box(wheel,dark,0,0,0,.68,.042,.06);
  for(const side of [-1,1])box(wheel,accent,side*.31,0,0,.12,.063,.07);
  box(model,dark,0,-.49,-.95,.20,.11,.12);
 }else{
  box(model,dark,0,-.49,-.88,1.65,.26,.34);
  box(model,accent,0,-.365,-.92,.32,.08,.12);
  wheel.add(new T.Mesh(new T.TorusGeometry(.15,.029,8,26),dark));
  box(wheel,accent,0,-.03,0,.23,.042,.03);
  box(wheel,dark,0,0,.017,.105,.066,.035);
 }
 return model;
}

export function createCarPreview(renderer,canvas,restoreStage){
 const context=canvas.getContext('2d'),scene=new T.Scene(),camera=new T.OrthographicCamera();
 scene.background=new T.Color('#aabed5');
 scene.add(new T.HemisphereLight(0xf2f7ff,0x758299,2));
 const key=new T.DirectionalLight(0xfff0df,2);
 key.position.set(-3,5,-4);scene.add(key);
 const deck=new T.Mesh(new T.CircleGeometry(2,40),material(0x8ea2bc));
 deck.rotation.x=-Math.PI/2;scene.add(deck);
 const target=new T.Vector3();
 const maxPitch=.60;
 let model,lastAppearance,fit=1,yaw=2.47,pitch=.35,drag=null,pending=false;
 function render(){
  const source=renderer.domElement;
  if(!model||!context||!source.width||!source.height||!canvas.getClientRects().length)return;
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  camera.position.multiplyScalar(fit*4).add(target);camera.lookAt(target);
  const aspect=canvas.width/canvas.height;
  const height=Math.min(source.height,source.width/aspect),width=height*aspect;
  camera.top=fit*source.height/height;camera.bottom=-camera.top;
  camera.right=camera.top*source.width/source.height;camera.left=-camera.right;
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  context.drawImage(source,(source.width-width)/2,(source.height-height)/2,width,height,0,0,canvas.width,canvas.height);
  restoreStage();
 }
 function turn(dx,dy){
  yaw+=dx*.012;
  pitch=Math.min(maxPitch,Math.max(.12,pitch+dy*.008));
  if(pending)return;
  pending=true;
  requestAnimationFrame(()=>{pending=false;render();});
 }
 canvas.addEventListener('pointerdown',event=>{
  if(drag||event.button!==0)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY};
  canvas.setPointerCapture(drag.id);
 });
 canvas.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  turn(event.clientX-drag.x,event.clientY-drag.y);
  drag.x=event.clientX;drag.y=event.clientY;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>{
  if(drag?.id===event.pointerId)drag=null;
 });
 canvas.addEventListener('keydown',event=>{
  const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[event.key];
  if(!delta)return;
  event.preventDefault();event.stopPropagation();turn(...delta);
 });
 return function draw(appearance){
  if(appearance!==lastAppearance){
   if(model)scene.remove(model);
   lastAppearance=appearance;
   model=makeCarModel(appearance);scene.add(model);
   const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3());
   bounds.getCenter(target);
   const radius=Math.hypot(size.x,size.z)/2,halfHeight=size.y/2;
   const maxVertical=radius*Math.sin(maxPitch)+halfHeight*Math.cos(maxPitch);
   fit=Math.max(radius/(canvas.width/canvas.height),maxVertical)*1.09;
   deck.scale.setScalar(radius*.71);
  }
  render();
 };
}

export function makeRaceGateModel(part){
 const model=new T.Group(),lights=[],width=raceGateWidth(part);
 for(const side of [-1,1]){
  const x=side*width/2;
  box(model,gateFrame,x,1.44,0,.22,2.88,.24);
  lights.push(box(model,gateReady,x,1.53,0,.26,1.8,.28));
 }
 box(model,gateFrame,0,2.89,0,width+.22,.22,.26);
 for(let x=-width/2+.25;x<=width/2-.25;x+=.5)box(model,gateAccent,x,2.9,-.142,.225,.11,.02);
 model.rotation.y=raceGateHeading(part);
 model.userData.lights=lights;
 return model;
}

export function updateRaceGateModel(model,active,passed){
 for(const light of model.userData.lights)light.material=passed?gatePassed:active?gateReady:gateFrame;
}

const gateNumbers=new Map();
export function updateRaceGateNumber(model,number){
 if(!model)return;
 let texture=gateNumbers.get(number);
 if(!texture){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#334160';ctx.beginPath();ctx.roundRect(6,5,116,54,18);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(number),64,34);
  texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;gateNumbers.set(number,texture);
 }
 if(model.userData.number){model.userData.number.material.map=texture;return;}
 const sign=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}));sign.position.y=3.31;sign.scale.set(1.48,.74,1);
 model.add(sign);model.userData.number=sign;
}

export function createLapGateView(scene){
 const group=new T.Group();
 group.name='automatic-lap-gates';
 scene.add(group);
 let previousLap=null,startGate=null,markerGates=[];
 return function sync(laps,racing){
  const run=laps??null;
  if(run!==previousLap){
   for(const gate of group.children)gate.userData.number.material.dispose();
   group.clear();
   previousLap=run;
   function addGate(marker,number){
    const gate=makeRaceGateModel(marker);
    gate.position.set(marker.x,marker.y,marker.z);
    updateRaceGateNumber(gate,number);
    group.add(gate);
    return gate;
   }
   startGate=laps?.autoStart?addGate(laps.autoStart,1):null;
   markerGates=laps?.markers.map((marker,index)=>addGate(marker,index+2))??[];
  }
  if(!laps)return;
  const started=laps.startedAt!==null;
  if(startGate)updateRaceGateModel(startGate,racing&&(!started||laps.nextMarker===markerGates.length),!racing);
  markerGates.forEach((gate,index)=>
   updateRaceGateModel(gate,racing&&started&&index===laps.nextMarker,started&&index<laps.nextMarker));
 };
}
