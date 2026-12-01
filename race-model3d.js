import * as T from './vendor/three.module.min.js';
import {CAR_WHEELBASE,DEFAULT_CAR_APPEARANCE,carDimensions,raceGateWidth,raceGateHeading,trafficSignalPhase} from './race3d.js?v=20261201q';

const material=(color)=>new T.MeshStandardMaterial({color,roughness:.8});
const paints=new Map(),trim=material(0x443b7d),glass=material(0x86d7de),tire=material(0x27364a),hub=material(0xaabbd2),lamp=material(0xffeeaa),tail=material(0x6c2638);
const brakeLamp=new T.MeshBasicMaterial({color:0xff3344,toneMapped:false});
const gateFrame=material(0x7e83ad),gateReady=material(0x50d5bd),gatePassed=material(0x557978),gateAccent=material(0xf2f4fc);
const unit=new T.BoxGeometry(),wheelShape=new T.CylinderGeometry(.36,.36,.2,16),hubShape=new T.CylinderGeometry(.16,.16,.025,12);
const trackRollerRadius=.09,trackRollerShape=new T.CylinderGeometry(trackRollerRadius,trackRollerRadius,.14,12);
const trackRollerHub=new T.CylinderGeometry(.066,.066,.025,10);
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

export function updateTrafficSignal(model,rotation,time,phaseOffset){
 // Perpendicular signals have opposite phases, with one second of all red in between.
 const active=trafficSignalPhase(rotation,time,phaseOffset);
 if(model.userData.activeLamp===active)return;
 model.userData.activeLamp=active;
 model.userData.signalLamps.forEach((lens,index)=>{lens.material=signalLamps[index][index===active?'on':'off'];});
}

export function makeCarModel(appearance=DEFAULT_CAR_APPEARANCE){
 const {body:style,paint}=appearance;
 const model=new T.Group(),wheels=[],trackRollers=[],brakeLights=[];
 if(!paints.has(paint))paints.set(paint,material(paint));
 const body=paints.get(paint);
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
 }else if(style==='bulldozer'||style==='tank'){
  box(model,body,0,.57,0,1.44,.48,2.45);
  for(const side of [-1,1]){
   box(model,tire,side*.82,.64,0,.29,.12,2.22);
   box(model,tire,side*.82,.09,0,.29,.12,2.22);
   box(model,tire,side*.82,.365,-1.05,.29,.46,.28).rotation.x=-.35;
   box(model,tire,side*.82,.365,1.05,.29,.46,.28).rotation.x=.35;
   box(model,body,side*.84,.72,.04,.31,.12,2.12);
   for(const z of [-.285,-.095,.095,.285]){
    const roller=new T.Group();
    roller.position.set(side*.85,.26,z);
    const rim=new T.Mesh(trackRollerShape,tire),cap=new T.Mesh(trackRollerHub,hub);
    rim.rotation.z=cap.rotation.z=-Math.PI/2;cap.position.x=side*.076;
    roller.add(rim,cap);
    box(roller,trim,side*.091,.035,0,.009,.025,.025);
    model.add(roller);trackRollers.push(roller);
   }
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
  brakeLights.push(box(model,tail,side*.55,tailHeight,1.23,.26,.16,.05));
  for(const end of [-1,1]){
   const steering=new T.Group(),axle=new T.Group(),wheel=new T.Group();
   steering.position.set(side*.83,.36,end*CAR_WHEELBASE/2);
   // The cylinder rolls on its local Y axis, which the axle points along the car’s X axis.
   axle.rotation.z=-Math.PI/2;
   const tread=new T.Mesh(wheelShape,tire),cap=new T.Mesh(hubShape,hub);cap.position.y=side*.113;
   wheel.add(tread,cap);axle.add(wheel);steering.add(axle);model.add(steering);wheels.push({steering,wheel,front:end<0});
  }
 }
 model.userData.wheels=wheels;
 model.userData.trackRollers=trackRollers;
 model.userData.brakeLights=brakeLights;
 const dimensions=carDimensions(appearance);
 if(dimensions){
  const bounds=new T.Box3().setFromObject(model,true),offset=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  offset.y=bounds.min.y;
  model.scale.set(dimensions.width/size.x,dimensions.height/size.y,dimensions.length/size.z);
  for(const child of model.children)child.position.sub(offset);
  for(const {steering,front} of wheels)steering.position.z=(front?-1:1)*dimensions.wheelbase/(2*model.scale.z);
 }
 return model;
}

export function updateCarModel(model,car,braking=false){
 for(const {wheel,steering,front} of model.userData.wheels){
  steering.rotation.y=front?-car.steering:0;
  wheel.rotation.y=car.wheelAngle;
 }
 for(const roller of model.userData.trackRollers)roller.rotation.x=car.wheelAngle*.36/trackRollerRadius;
 for(const light of model.userData.brakeLights)light.material=braking?brakeLamp:tail;
}

export function createCarPreview(renderer,canvas){
 const context=canvas.getContext('2d'),scene=new T.Scene(),camera=new T.OrthographicCamera();
 scene.background=new T.Color('#aabed5');
 scene.add(new T.HemisphereLight(0xf2f7ff,0x758299,2));
 const key=new T.DirectionalLight(0xfff0df,2);
 key.position.set(-3,5,-4);scene.add(key);
 const deck=new T.Mesh(new T.CircleGeometry(2,40),material(0x8ea2bc));
 deck.rotation.x=-Math.PI/2;scene.add(deck);
 let model;
 return function draw(appearance){
  const source=renderer.domElement;
  if(!context||!source.width||!source.height)return;
  if(model)scene.remove(model);
  model=makeCarModel(appearance);scene.add(model);
  const zoom=carDimensions(appearance)?3:1;
  deck.scale.setScalar(zoom);
  camera.position.set(4*zoom,3*zoom,-5*zoom);camera.lookAt(0,.58*zoom,0);
  const aspect=canvas.width/canvas.height;
  const height=Math.min(source.height,source.width/aspect),width=height*aspect;
  camera.top=1.23*zoom*source.height/height;camera.bottom=-camera.top;
  camera.right=camera.top*source.width/source.height;camera.left=-camera.right;
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  context.drawImage(source,(source.width-width)/2,(source.height-height)/2,width,height,0,0,canvas.width,canvas.height);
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
