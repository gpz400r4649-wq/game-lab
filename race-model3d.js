import * as T from './vendor/three.module.min.js';
import {CAR_WHEELBASE,COMPACT_TALL_ROOF_RISE,DEFAULT_CAR_APPEARANCE,DEFAULT_WHEEL_COLOR,BLACK_WHEEL_COLOR,METALLIC_CAR_PAINTS,carDimensions,carSpokeLayout,carTireAppearance,isTankBody,isTrackedCarBody,usesTankWheels,raceGateWidth,raceGateHeading,trafficSignalPhase} from './race3d.js?v=20261218d';

const material=(color)=>new T.MeshStandardMaterial({color,roughness:.8});
const paints=new Map(),trim=material(0x443b7d),glass=material(0x86d7de),tire=material(0x27364a),hub=material(0xaabbd2),lamp=material(0xffeeaa),tail=material(0x6c2638);
const whitewallRubber=material(0xede6d4);
// Satin black painted faces still catch light. The recess behind them stays dark.
const blackWheelFinish=new T.MeshStandardMaterial({color:0x515761,roughness:.44});
const wheelRecessMaterials={dark:material(0x171b22),medium:material(0x414750),light:material(0x626b76)};
const wheelColors=new Map([[DEFAULT_WHEEL_COLOR,hub],[BLACK_WHEEL_COLOR,blackWheelFinish]]);
function wheelColor(color){
 if(!wheelColors.has(color))wheelColors.set(color,material(color));
 return wheelColors.get(color);
}
const brakeLamp=new T.MeshBasicMaterial({color:0xff3344,toneMapped:false});
const gateFrame=material(0x7e83ad),gateReady=material(0x50d5bd),gatePassed=material(0x557978),gateAccent=material(0xf2f4fc);
const unit=new T.BoxGeometry(),wheelShape=new T.CylinderGeometry(.36,.36,.2,16),hubShape=new T.CylinderGeometry(.16,.16,.025,12);
// The rubber sidewalls leave an opening for the metal face and the recessed disc behind it.
const openWheelTread=new T.LatheGeometry([
 [.242,-.1],[.36,-.1],[.36,.1],[.242,.1],[.242,-.1]
].map(([r,y])=>new T.Vector2(r,y)),32);
const wheelRecessDisc=new T.CylinderGeometry(.248,.248,.018,32);
const whitewallBand=new T.RingGeometry(.715,.932,48);
const trackRollerRadius=.09,trackRollerShape=new T.CylinderGeometry(trackRollerRadius,trackRollerRadius,.14,12);
const trackRollerHub=new T.CylinderGeometry(.066,.066,.025,10);
const trackProfiles=new Map(),spokeFaces=new Map();
const ovalShape=new T.SphereGeometry(1,16,10),rodShape=new T.CylinderGeometry(.5,.5,1,12);
const roadCarGlass=new T.MeshStandardMaterial({color:0x435d6c,roughness:.37});
const roadCarRoof=material(0x252c36),roadCarGrille=material(0x222b35);
const trackWheelFace=material(0x586475);
const roadCarHeadlight=material(0xe0edf3),roadCarTaillight=material(0xae3043);
const roadsterTailLens=new T.CircleGeometry(.057,18);
function box(parent,mat,x,y,z,w,h,d){
 const mesh=new T.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}

function oval(parent,mat,x,y,z,w,h,d){
 const mesh=new T.Mesh(ovalShape,mat);
 mesh.position.set(x,y,z);mesh.scale.set(w/2,h/2,d/2);parent.add(mesh);
 return mesh;
}

const rodAxis=new T.Vector3(),rodUp=new T.Vector3(0,1,0);
function aimRod(mesh,from,to,diameter){
 const axis=rodAxis.subVectors(to,from);
 mesh.position.copy(from).addScaledVector(axis,.5);
 mesh.scale.set(diameter,axis.length(),diameter);
 mesh.quaternion.setFromUnitVectors(rodUp,axis.normalize());
}

function rod(parent,mat,from,to,diameter){
 const mesh=new T.Mesh(rodShape,mat);
 aimRod(mesh,new T.Vector3(...from),new T.Vector3(...to),diameter);
 parent.add(mesh);
 return mesh;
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

function spokeFace(width){
 if(spokeFaces.has(width))return spokeFaces.get(width);
 const rim=new T.Shape(),opening=new T.Path(),center=new T.Shape();
 rim.absarc(0,0,.69,0,2*Math.PI,false);
 opening.absarc(0,0,.61,0,2*Math.PI,true);
 rim.holes.push(opening);
 center.absarc(0,0,.22,0,2*Math.PI,false);
 const shapes=[rim,center,...carSpokeLayout(width).map(points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y))))];
 const geometry=new T.ShapeGeometry(shapes,16);
 if(width==='wire'){
  // Stagger the crossing sets so the spoke faces stay separated where they overlap.
  const {index,attributes:{position}}=geometry;
  for(const {start,count} of geometry.groups.slice(2).filter((_,i)=>i%2===0)){
   for(let j=start;j<start+count;j++)position.setZ(index.getX(j),.009);
  }
 }
 // Draw the rim separately, then the center cap and all spokes in one pass.
 const rimIndexCount=geometry.groups[0].count;
 geometry.clearGroups();
 geometry.addGroup(0,rimIndexCount,0);
 geometry.addGroup(rimIndexCount,geometry.index.count-rimIndexCount,1);
 spokeFaces.set(width,geometry);
 return geometry;
}

function addCarWheel(model,side,x,z,front,radius=.36,width=.2,radiusLimit=Infinity){
 const options=model.userData.tires;
 const choice=options?.[front?'front':'rear'];
 if(choice){
  if(choice.size!=='regular'){
   const axleLimit=front?Math.abs(z):Math.max(Math.abs(z),options.lastRearAxle);
   radius=Math.min(radius*(choice.size==='small'?.78:1.2),options.length/2-axleLimit,radiusLimit);
  }
  width*=choice.style==='slick'?1.2:choice.style==='trail'?1.13:1;
 }
 const steering=new T.Group(),axle=new T.Group(),wheel=new T.Group();
 steering.position.set(side*x,radius,z);
 // The cylinder rolls on its local Y axis, which the axle points along the car’s X axis.
 axle.rotation.z=-Math.PI/2;
 const tread=new T.Mesh(model.userData.tracked?wheelShape:openWheelTread,tire);
 const scale=radius/.36;
 tread.scale.set(scale,width/.2,scale);
 wheel.add(tread);axle.add(wheel);steering.add(axle);model.add(steering);
 if(model.userData.tracked){
  const cap=new T.Mesh(hubShape,hub);
  cap.scale.setScalar(scale);
  cap.position.y=side*(width/2+.013*scale);
  wheel.add(cap);
 }else{
  const rim=wheelColor(choice?.wheelRimColor??DEFAULT_WHEEL_COLOR);
  const center=wheelColor(choice?.wheelFaceColor??DEFAULT_WHEEL_COLOR);
  const inset=wheelRecessMaterials[choice?.wheelRecess??'dark'];
  for(const outward of x===0?[-1,1]:[side]){
   const backing=new T.Mesh(wheelRecessDisc,inset);
   backing.scale.setScalar(scale);
   backing.position.y=outward*(width/2-.034*scale);
   const face=new T.Mesh(spokeFace(choice?.spokeWidth??'regular'),rim===center?rim:[rim,center]);
   face.scale.setScalar(radius);
   face.rotation.x=-outward*Math.PI/2;
   face.position.y=outward*(width/2+.012*scale);
   wheel.add(backing,face);
   if(choice?.style==='whitewall'){
    const band=new T.Mesh(whitewallBand,whitewallRubber);
    band.scale.setScalar(radius);band.rotation.x=face.rotation.x;
    band.position.y=outward*(width/2+.005*scale);
    wheel.add(band);
   }
  }
 }
 if(choice?.style==='trail')for(let i=0;i<10;i++){
  const angle=i*Math.PI/5,r=radius*.94;
  box(wheel,trim,Math.sin(angle)*r,0,Math.cos(angle)*r,radius*.23,width+.022,radius*.08).rotation.y=angle;
 }
 model.userData.wheels.push({steering,wheel,front,radius,width});
 return steering;
}

// CB400 SUPER FOUR: round lamp and twin gauges over an exposed engine.
function makeNakedBike(model,body,{width,height,length,wheelbase}){
 const end=length/2,axle=wheelbase/2;
 oval(model,body,0,.827,-.157,.435,.287,.64);
 oval(model,roadCarRoof,0,.749,.387,.312,.125,.733);
 oval(model,body,0,.683,.659,.343,.232,2*(end-.659));
 box(model,roadCarGrille,0,.476,.009,.407,.342,.453);
 for(let i=0;i<5;i++)box(model,hub,0,.459+i*.039,-.061,.443,.014,.287);
 box(model,roadCarGrille,0,.552,-.286,.392,.224,.047);
 box(model,roadCarRoof,0,.285,.097,.306,.101,.412);
 const tailLight=box(model,tail,0,.684,end-.016,.204,.072,.032);
 model.userData.brakeLights.push(tailLight);

 const axleOffset=end-axle-.294;
 const rear=addCarWheel(model,1,0,axle-axleOffset,false,.303,.16);
 const front=addCarWheel(model,1,0,-axle-axleOffset,true,.294,.12);
 const grips=new T.Group();
 grips.position.set(0,height-.055,-.445);model.add(grips);model.userData.handlebars=grips;
 rod(grips,hub,[-width/2+.025,-.022,0],[width/2-.025,-.022,0],.023);
 for(const side of [-1,1]){
  const x=side*.101;
  box(grips,roadCarRoof,side*(width/2-.059),-.02,0,.118,.048,.049);
  oval(grips,roadCarRoof,side*(width/2-.07),.02,.048,.137,.07,.079);
  rod(grips,hub,[side*.235,-.013,.010],[side*(width/2-.07),-.008,.049],.011);
  oval(grips,roadCarGrille,side*.058,-.04,-.123,.096,.09,.11);
  oval(grips,roadCarGlass,side*.058,-.018,-.132,.077,.057,.074);
  rod(front,hub,[x,-.03,.038],[x,.64,.264],.045);
  rod(rear,roadCarGrille,[x,-.021,-.018],[side*.147,.191,-.543],.048);
  rod(model,roadCarRoof,[side*.179,.712,-.302],[side*.181,.404,.407],.056);
  rod(model,hub,[side*.16,.48,.614],[x,.323,.34],.058);
 }
 const lampCenter=-.66;
 rod(model,roadCarRoof,[0,.844,lampCenter+.116],[0,.844,lampCenter-.021],.202);
 rod(model,lamp,[0,.844,lampCenter-.021],[0,.844,lampCenter-.041],.178);
 oval(front,body,0,.326,0,.156,.094,.421);
 oval(rear,roadCarRoof,0,.335,0,.218,.069,.358);
 for(const x of [-.132,-.047,.047,.132])rod(model,hub,[x,.472,-.259],[x,.233,-.177],.027);
 rod(model,hub,[.193,.258,.229],[.193,.343,.827],.102);
}

const miniBikeChrome=new T.MeshStandardMaterial({color:0xc6ced5,roughness:.34,metalness:.28,side:T.DoubleSide});
const miniBikePiping=material(0xc8c2b3),miniBikeStitch=material(0x4e5056),miniBikeAmber=material(0xe19b41);
const miniBikeMirror=new T.MeshStandardMaterial({color:0xa6bdca,roughness:.24,metalness:.24});
const miniBikeLens=new T.MeshStandardMaterial({color:0xdbeaf2,roughness:.27,metalness:.09});
const miniBikeTankBottom=material(0xe3e7ec),miniBikeTankSplit=1.78;
const miniBikeTankTopShape=new T.SphereGeometry(1,24,12,0,Math.PI*2,0,miniBikeTankSplit);
const miniBikeTankBottomShape=new T.SphereGeometry(1,24,8,0,Math.PI*2,miniBikeTankSplit,Math.PI-miniBikeTankSplit);

function miniBikeTube(model,material,points,radius,parent=model){
 const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
 const geometry=new T.TubeGeometry(curve,Math.max(12,points.length*2),radius,6);
 (model.userData.bodyGeometries??=[]).push(geometry);
 parent.add(new T.Mesh(geometry,material));
}

function makeMiniBikeSeat(model){
 const profile=[
  [.020,.052,.681,.740],[.052,.107,.653,.766],[.113,.144,.630,.762],
  [.186,.159,.622,.756],[.264,.164,.623,.758],[.340,.159,.630,.770],
  [.407,.140,.647,.790],[.455,.101,.671,.796],[.477,.054,.704,.778],[.485,.002,.746,.748]
 ];
 const point=([z,width,bottom,top],angle)=>{
  const x=Math.cos(angle),y=Math.sin(angle);
  return [width*Math.sign(x)*Math.abs(x)**.54,(bottom+top)/2+(top-bottom)/2*Math.sign(y)*Math.abs(y)**.62,z];
 };
 const sides=24,positions=profile.flatMap(section=>Array.from({length:sides},(_,i)=>point(section,i*2*Math.PI/sides)).flat());
 const indices=[];
 for(let ring=1;ring<profile.length;ring++)for(let side=0;side<sides;side++){
  const a=(ring-1)*sides+side,b=(ring-1)*sides+(side+1)%sides,c=a+sides,d=b+sides;
  indices.push(a,b,c,b,d,c);
 }
 for(let side=1;side<sides-1;side++){
  const rear=(profile.length-1)*sides;
  indices.push(0,side+1,side,rear,rear+side,rear+side+1);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 (model.userData.bodyGeometries??=[]).push(geometry);
 model.add(new T.Mesh(geometry,roadCarRoof));
 for(const angle of [.47,Math.PI-.47])miniBikeTube(model,miniBikePiping,profile.map(section=>point(section,angle)),.0027);
 for(const section of profile.slice(2,8)){
  const seam=Array.from({length:9},(_,i)=>point(section,.56+(Math.PI-1.12)*i/8)).map(([x,y,z])=>[x,y+.0019,z]);
  miniBikeTube(model,miniBikeStitch,seam,.0015);
 }
}

function miniBikeFender(model,wheel,{start,end,z=0,y=0,parent=model}){
 const {radius,width}=wheel,archRadius=radius+.042;
 const arc=(angle,side)=>[side*(width/2+.023),y+Math.cos(angle)*archRadius-(side?.009:0),z+Math.sin(angle)*archRadius];
 const panels=[];
 for(let i=0;i<12;i++){
  const a=start+(end-start)*i/12,b=start+(end-start)*(i+1)/12;
  for(const [left,right] of [[-1,0],[0,1]])panels.push([arc(a,left),arc(b,left),arc(b,right),arc(a,right)]);
 }
 const mesh=addPanels(model,miniBikeChrome,panels);
 if(parent!==model)parent.add(mesh);
 return arc(end,0);
}

function makeMiniBikeRear(model,body,hubZ,rearWheel){
 const {radius}=rearWheel;
 const [,endY,endZ]=miniBikeFender(model,rearWheel,{start:-.77,end:.95,z:hubZ,y:radius});
 const plate=box(model,roadCarRoof,0,endY-.058,endZ+.026,.155,.135,.021);
 plate.rotation.x=-.58;
 box(model,roadCarGrille,0,endY-.063,endZ+.04,.127,.062,.015).rotation.x=-.58;
 box(model,tail,0,endY-.020,endZ+.030,.081,.022,.017).rotation.x=-.58;
 rod(model,roadCarRoof,[0,.651,.403],[0,.608,.581],.067);
 rod(model,miniBikeChrome,[0,.609,.538],[0,.609,.606],.114);
 model.userData.brakeLights.push(oval(model,tail,0,.609,.610,.093,.081,.033));
 for(const side of [-1,1]){
  rod(model,roadCarRoof,[side*.051,.588,.565],[side*.15,.589,.566],.022);
  oval(model,miniBikeChrome,side*.154,.589,.570,.058,.050,.065);
  oval(model,miniBikeAmber,side*.154,.589,.597,.046,.037,.022);
  rod(model,miniBikeChrome,[side*.101,radius+.013,hubZ],[side*.135,.369,.171],.063);
  const lower=new T.Vector3(side*.123,radius+.024,hubZ-.033),upper=new T.Vector3(side*.133,.634,.384);
  rod(model,miniBikeChrome,lower.toArray(),upper.toArray(),.034);
  const axis=upper.clone().sub(lower).normalize(),across=new T.Vector3(1,0,0),sideways=new T.Vector3().crossVectors(axis,across).normalize();
  const spring=Array.from({length:39},(_,i)=>{
   const t=i/38,angle=t*10*Math.PI;
   return lower.clone().lerp(upper,.16+.72*t).addScaledVector(across,.026*Math.cos(angle)).addScaledVector(sideways,.026*Math.sin(angle)).toArray();
  });
  miniBikeTube(model,roadCarRoof,spring,.0048);
  rod(model,body,[side*.154,.619,.356],[side*.134,.644,.424],.037);
 }
 const heatShield=oval(model,miniBikeChrome,.219,.531,.400,.048,.096,.281);
 heatShield.rotation.x=-.19;
 rod(model,roadCarRoof,[.169,.493,.229],[.173,.560,.587],.109);
 for(const z of [.329,.378,.427,.476]){
  const slot=oval(model,roadCarGrille,.242,.531+(z-.4)*.19,z,.009,.042,.017);
  slot.rotation.x=-.41;
 }
 rod(model,roadCarRoof,[.174,.556,.578],[.174,.567,.623],.070);
}

function makeMiniBikeFront(model,body,front,grips,width){
 const wheel=model.userData.wheels.at(-1);
 miniBikeFender(model,wheel,{start:-.98,end:.72,parent:front});
 rod(grips,roadCarRoof,[0,-.20,-.024],[0,-.074,-.028],.081);
 for(const side of [-1,1]){
  const gripX=side*(width/2-.070);
  rod(grips,miniBikeChrome,[side*.071,-.093,-.035],[gripX,-.012,.018],.024);
  rod(grips,roadCarRoof,[side*(width/2-.132),-.012,.018],[side*(width/2-.013),-.012,.019],.046);
  rod(grips,miniBikeChrome,[side*.202,-.012,-.002],[side*(width/2-.019),-.033,-.031],.017);
  rod(grips,miniBikeChrome,[side*.224,.006,.012],[gripX,.182,-.034],.013);
  oval(grips,roadCarRoof,gripX,.204,-.033,.099,.084,.028).rotation.y=side*.22;
  oval(grips,miniBikeMirror,gripX,.204,-.020,.083,.068,.012).rotation.y=side*.22;
  miniBikeTube(model,roadCarRoof,[[side*.207,-.023,-.023],[side*.142,-.072,-.109],[side*.083,-.161,-.104],[side*.067,-.186,-.052]],.004,grips);
  rod(front,roadCarRoof,[side*.086,-.022,.007],[side*.093,.125,.058],.052);
  rod(front,miniBikeChrome,[side*.091,.104,.053],[side*.098,.276,.120],.037);
  rod(front,body,[side*.098,.238,.104],[side*.103,.521,.206],.058);
  rod(front,miniBikeChrome,[side*.098,.235,.104],[side*.099,.260,.113],.064);
  rod(front,miniBikeChrome,[side*.101,.438,.176],[side*.103,.467,.187],.066);
  rod(front,roadCarRoof,[side*.073,.407,.091],[side*.155,.407,.025],.024);
  rod(front,miniBikeChrome,[side*.155,.407,.048],[side*.155,.407,.001],.046);
  oval(front,miniBikeAmber,side*.155,.407,-.006,.038,.032,.020);
 }
 const headlight=new T.Group();
 headlight.name='minibike-headlight';headlight.position.y=.489;front.add(headlight);
 rod(front,roadCarRoof,[-.099,.458,.181],[.099,.458,.181],.047);
 rod(front,roadCarRoof,[0,.458,.183],[0,headlight.position.y,.036],.063);
 rod(headlight,roadCarRoof,[0,0,.055],[0,0,-.067],.191);
 rod(headlight,miniBikeChrome,[0,0,-.063],[0,0,-.093],.196);
 oval(headlight,miniBikeLens,0,0,-.094,.168,.168,.035);
 oval(grips,roadCarGrille,0,-.056,-.098,.119,.092,.112).rotation.x=-.38;
 oval(grips,miniBikeChrome,0,-.039,-.103,.113,.070,.110).rotation.x=-.38;
 oval(grips,roadCarGlass,0,-.027,-.106,.095,.051,.092).rotation.x=-.38;
}

function makeMiniBike(model,body,{width,height,wheelbase}){
 const hubZ=wheelbase/2;
 for(const [geometry,material] of [[miniBikeTankTopShape,body],[miniBikeTankBottomShape,miniBikeTankBottom]]){
  const tank=new T.Mesh(geometry,material);
  tank.position.set(0,.661,-.173);tank.scale.set(.1685,.114,.208);model.add(tank);
 }
 oval(model,hub,0,.775,-.202,.079,.024,.096);
 makeMiniBikeSeat(model);
 oval(model,body,0,.564,.215,.315,.126,.238);
 box(model,roadCarGrille,0,.345,.022,.29,.213,.332);
 for(let i=0;i<4;i++)box(model,hub,0,.315+i*.032,-.158,.296,.013,.162);
 rod(model,roadCarRoof,[0,.550,-.30],[0,.478,.335],.094);
 rod(model,roadCarRoof,[0,.484,.301],[0,.650,.335],.069);
 rod(model,hub,[.162,.387,-.161],[.183,.473,.203],.071);

 const rearRadius=.254,frontRadius=.242;
 addCarWheel(model,1,0,hubZ,false,rearRadius,.167);
 makeMiniBikeRear(model,body,hubZ,model.userData.wheels.at(-1));
 const front=addCarWheel(model,1,0,-hubZ,true,frontRadius,.145);
 const grips=new T.Group();
 grips.position.set(0,height-.044,-.336);model.add(grips);model.userData.handlebars=grips;
 makeMiniBikeFront(model,body,front,grips,width);
}

const riderJacket=material(0xb04534),riderAccent=material(0xe2e9ed);
const riderLeather=material(0x253044),riderVisor=new T.MeshStandardMaterial({color:0x273c51,roughness:.28,metalness:.18});
const riderHand=new T.Vector3(),riderElbow=new T.Vector3();

function addBikeRider(model,{width},mini){
 const rider=new T.Group(),grips=model.userData.handlebars;
 model.add(rider);
 const seatY=mini ? .763 : .811,seatZ=mini ? .207 : .374;
 const shouldersY=seatY+.452,shouldersZ=seatZ-(mini ? .162 : .300);
 oval(rider,riderLeather,0,seatY+.051,seatZ,.298,.172,.298);
 const chest=oval(rider,riderJacket,0,seatY+.271,seatZ-(mini ? .088 : .162),.438,.469,.279);
 chest.rotation.x=mini ? -.31 : -.58;
 const backPanel=oval(rider,riderLeather,0,seatY+.279,seatZ+(mini ? .015 : -.066),.297,.342,.112);
 backPanel.rotation.x=chest.rotation.x;
 rod(rider,riderLeather,[0,shouldersY-.013,shouldersZ+.013],[0,shouldersY+.103,shouldersZ-.108],.138);
 const helmet=new T.Group();
 helmet.position.set(0,shouldersY+.176,shouldersZ-.106);
 helmet.rotation.x=-.09;
 oval(helmet,riderAccent,0,0,0,.231,.256,.257);
 oval(helmet,riderVisor,0,-.012,-.084,.215,.116,.120);
 oval(helmet,riderAccent,0,-.082,-.050,.190,.090,.175);
 rider.add(helmet);
 const arms=[];
 for(const side of [-1,1]){
  const shoulder=new T.Vector3(side*.171,shouldersY-.038,shouldersZ+.046);
  const grip=new T.Vector3(side*(width/2-.060),mini ? -.012 : -.020,mini ? .018 : .015);
  oval(grips,riderLeather,...grip.toArray(),.104,.083,.094);
  oval(rider,riderAccent,shoulder.x,shoulder.y,shoulder.z,.139,.134,.149);
  const upper=new T.Mesh(rodShape,riderJacket),forearm=new T.Mesh(rodShape,riderLeather);
  rider.add(upper,forearm);
  arms.push({side,shoulder,grip,upper,forearm});

  const hip=[side*.105,seatY+.057,seatZ+.015];
  const knee=[side*.229,seatY-.188,seatZ-(mini ? .299 : .343)];
  const foot=[side*.235,mini ? .299 : .364,seatZ-(mini ? .13 : .176)];
  rod(rider,riderLeather,hip,knee,.169);
  rod(rider,riderLeather,knee,foot,.118);
  oval(rider,riderLeather,...knee,.142,.152,.139);
  oval(rider,riderLeather,foot[0],foot[1]-.018,foot[2]-.044,.125,.108,.238);
  rod(model,hub,[side*.171,foot[1]-.056,foot[2]],[side*.281,foot[1]-.056,foot[2]],.026);
 }
 model.userData.rider={arms,steering:NaN};
 updateBikeRider(model,0);
}

function updateBikeRider(model,steering){
 const {rider,handlebars}=model.userData;
 if(!rider||rider.steering===steering)return;
 rider.steering=steering;
 for(const {side,shoulder,grip,upper,forearm} of rider.arms){
  riderHand.copy(grip).applyQuaternion(handlebars.quaternion).add(handlebars.position);
  riderElbow.copy(shoulder).lerp(riderHand,.46);
  riderElbow.x+=side*.045;riderElbow.y-=.070;riderElbow.z+=.038;
  aimRod(upper,shoulder,riderElbow,.111);
  aimRod(forearm,riderElbow,riderHand,.084);
 }
}

function addTrackRoller(model,side,x,y,z,scale=1,depthScale=scale){
 const roller=new T.Group();
 roller.position.set(side*x,y,z);
 roller.scale.set(depthScale,scale,scale);
 const rim=new T.Mesh(trackRollerShape,depthScale===scale?tire:trackWheelFace),cap=new T.Mesh(trackRollerHub,hub);
 rim.rotation.z=cap.rotation.z=-Math.PI/2;cap.position.x=side*.076;
 roller.add(rim,cap);
 box(roller,trim,side*.091,.035,0,.009,.025,.025);
 model.add(roller);model.userData.trackRollers.push({roller,radius:trackRollerRadius*scale});
}

function trackGeometry(style,axle,outerRadius,width){
 if(style&&trackProfiles.has(style))return trackProfiles.get(style);
 const profile=new T.Shape(),opening=new T.Path();
 function trace(path,radius){
  path.moveTo(-axle,-radius);path.lineTo(axle,-radius);
  path.absarc(axle,0,radius,-Math.PI/2,Math.PI/2,false);
  path.lineTo(-axle,radius);path.absarc(-axle,0,radius,Math.PI/2,Math.PI*1.5,false);
  path.closePath();
 }
 trace(profile,outerRadius);trace(opening,outerRadius-Math.min(.075,outerRadius*.22));profile.holes.push(opening);
 const geometry=new T.ExtrudeGeometry(profile,{depth:width,bevelEnabled:false,curveSegments:12});
 if(style)trackProfiles.set(style,geometry);
 return geometry;
}

const treadCleat=material(0x536073),treadPose=new T.Object3D();
function updateTrackCleats(track,distance){
 const {mesh,x,z,half,radius,run,curve,length}=track;
 const shift=((distance%length)+length)%length;
 for(let i=0;i<mesh.count;i++){
  let along=(i*length/mesh.count+shift)%length;
  let y=0,localZ=0,angle=0;
  if(along<run){
   y=2*radius;localZ=half-along;
  }else if((along-=run)<curve){
   angle=along/radius;y=radius*(1+Math.cos(angle));localZ=-half-radius*Math.sin(angle);
  }else if((along-=curve)<run){
   y=.012;localZ=-half+along;angle=Math.PI;
  }else{
   angle=Math.PI+(along-run)/radius;y=radius*(1+Math.cos(angle));localZ=half-radius*Math.sin(angle);
  }
  treadPose.position.set(x,Math.max(.024,y),z+localZ);
  treadPose.rotation.x=-angle;
  treadPose.scale.set(track.width,.024,.040);
  treadPose.updateMatrix();mesh.setMatrixAt(i,treadPose.matrix);
 }
 mesh.instanceMatrix.needsUpdate=true;
}

function convertAxlesToTracks(model,appearance){
 if(isTrackedCarBody(appearance.body))return;
 const frontChoice=carTireAppearance(appearance,'front'),rearChoice=carTireAppearance(appearance,'rear');
 if(frontChoice.style!=='track'&&rearChoice.style!=='track')return;
 const bike=appearance.body==='bike',dimensions=carDimensions(appearance);
 const wheels=model.userData.wheels;
 const axleWheels=front=>wheels.filter(wheel=>wheel.front===front);
 const divide=(Math.max(...axleWheels(true).map(w=>w.steering.position.z))+
  Math.min(...axleWheels(false).map(w=>w.steering.position.z)))/2;
 const limit=(dimensions?.length??2.54)/2;
 const tracks=[];
 for(const front of [true,false]){
  if((front?frontChoice:rearChoice).style!=='track')continue;
  const original=axleWheels(front);
  for(const {wheel} of original)wheel.visible=false;
  const preferredRadius=Math.max(...original.map(w=>w.radius))*.79;
  const rearBike=bike&&!front;
  const origin=original.map(w=>w.steering.position.z);
  const first=Math.min(...origin),last=Math.max(...origin);
  const pad=preferredRadius*(rearBike?1.92:1.49);
  const min=Math.max(front?-limit:divide+.028,first-pad*(rearBike?2.02:1));
  const max=Math.min(front?divide-.028:limit,last+pad);
  const radius=Math.min(preferredRadius,(max-min)*.37);
  const z=(min+max)/2,half=(max-min)/2-radius;
  const bandWidth=bike?.186:Math.min(.37,Math.max(.19,original[0].width));
  const width=bike?(dimensions.width-bandWidth)/2+.014:Math.abs(original[0].steering.position.x);
  for(const side of [-1,1]){
   const x=side*width;
   const geometry=trackGeometry(null,half,radius,bandWidth);
   (model.userData.bodyGeometries??=[]).push(geometry);
   const belt=new T.Mesh(geometry,tire);
   belt.rotation.y=-Math.PI/2;belt.position.set(x+bandWidth/2,radius,z);model.add(belt);
   box(model,roadCarGrille,x,radius,z,bandWidth*.75,radius*1.38,2*half+.09);
   const rollerRadius=Math.min(radius*.69,.185),outer=width+bandWidth/2-.072;
   const count=Math.max(3,Math.round(half*2/.26)+1);
   for(let i=0;i<count;i++){
    addTrackRoller(model,side,outer,radius,z-half+2*half*i/(count-1),rollerRadius/.09,.78);
   }
   const run=2*half,curve=Math.PI*radius,length=2*(run+curve);
   const mesh=new T.InstancedMesh(unit,treadCleat,Math.max(18,Math.ceil(length/.096)));
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;model.add(mesh);
   const track={mesh,x,z,radius,half,run,curve,length,width:bandWidth+.014};
   tracks.push(track);updateTrackCleats(track,0);
  }
  if(rearBike){
   box(model,roadCarGrille,0,radius*1.54,z,width*1.95,radius*.67,2*half+.39);
   for(const side of [-1,1]){
    box(model,paints.get(appearance.paint),side*width,radius*2+.045,z,bandWidth+.065,.054,2*(half+radius));
   }
  }
 }
 model.userData.convertedTracks=tracks;
}

function addFullSizeTracks(model,body,style,{width,wheelbase}){
 const dozer=style==='bulldozer',tiger=style==='tiger2',axle=wheelbase/2;
 const outerRadius=dozer?.52:tiger?.62:.61,trackWidth=dozer?.61:tiger?.70:.53;
 const x=width/2-trackWidth/2-(dozer?.375:.025);
 // Place the lower chassis behind the tracks and support the visible wheel assemblies from inside.
 const baseY=dozer?.41:.43,deckY=outerRadius*2+.09;
 box(model,roadCarGrille,0,(baseY+deckY)/2,0,2*x-.22,deckY-baseY,2*axle+.38);
 for(const side of [-1,1]){
  const belt=new T.Mesh(trackGeometry(style,axle,outerRadius,trackWidth),tire);
  belt.rotation.y=-Math.PI/2;belt.position.set(side*x+trackWidth/2,outerRadius,0);model.add(belt);
  for(const end of [-1,1]){
   const wheel=addCarWheel(model,side,x,end*axle,false,outerRadius-.08,trackWidth-.065);
   wheel.position.y=outerRadius;
  }
  const frameX=side*(x-.08);
  box(model,roadCarGrille,frameX,outerRadius+.027,0,trackWidth*.75,outerRadius*1.56,2*axle+.27);
  if(!tiger)box(model,body,side*x,deckY+.02,0,trackWidth+.05,dozer?.20:.18,2*(axle+outerRadius)+.06);
  if(dozer){
   // The long track frame covers the upper part of the roller row.
   box(model,roadCarRoof,side*(x+.06),.55,0,trackWidth*.62,.24,2*axle+.15);
   box(model,body,side*(x+.18),.65,0,.17,.13,2*axle-.20);
   for(const fraction of [-.73,-.52,-.31,-.10,.10,.31,.52,.73]){
    addTrackRoller(model,side,x+trackWidth/2-.124,.278,axle*fraction,1.94,1.24);
   }
  }else if(tiger){
   for(let i=-4;i<=4;i++){
    const offset=i*.478,stagger=Math.abs(i)%2===0?.12:.159;
    addTrackRoller(model,side,x+trackWidth/2-stagger,.345,offset,3,1.13);
   }
  }else{
   // Three groups of paired road wheels with visible supports above their hubs.
   const rowX=x+trackWidth/2-.126;
   for(const fraction of [-.62,0,.62]){
    const z=axle*fraction;
    box(model,roadCarRoof,side*(x+.10),.64,z,.19,.43,.54);
    for(const offset of [-.266,.266]){
     rod(model,roadCarRoof,[side*rowX,.43,z+offset],[side*(rowX-.041),.69,z+offset*.38],.115);
     addTrackRoller(model,side,rowX,.335,z+offset,2.83,1.25);
    }
   }
  }
 }
}

function addTankWheels(model,width,wheelbase,radius,tireWidth,hullBottom){
 const x=(width-tireWidth)/2-.035;
 box(model,roadCarGrille,0,hullBottom*.77,0,2*x-.10,hullBottom*.52,wheelbase+.20);
 for(const [axle,fraction] of [-.5,-1/6,1/6,.5].entries()){
  const z=wheelbase*fraction;
  box(model,roadCarRoof,0,Math.min(hullBottom,radius),z,2*x,tireWidth*.48,tireWidth*.60);
  for(const side of [-1,1])addCarWheel(model,side,x,z,axle<2,radius,tireWidth);
 }
}

// Corolla Sport, ND Roadster and Hilux proportions. Z runs from the front bumper to the tail.
// Body stations are [fraction of length, half-width ratio, height].
const ROAD_CAR_PROFILES={
 compact:{
  frontOverhang:.93,track:[1.53,1.53],tire:[.318,.225],sill:.29,
  stations:[[0,.87,.67],[.036,.96,.76],[.17,1,.85],[.30,.97,.91],[.71,.99,.94],[.84,1,.935],[.966,.95,.87],[1,.86,.79]],
  cabin:[.30,.95,.884,.46,.82,.83,.80,.863],
  lights:[.61,.74,.30,.29,.073,.044],
 },
 sport:{
  frontOverhang:.79,track:[1.495,1.505],tire:[.30,.195],sill:.165,
  stations:[[0,.72,.51],[.043,.87,.60],[.125,.98,.734],[.202,1,.812],[.267,.98,.80],
   [.36,.941,.763],[.50,.925,.776],[.62,.941,.825],[.717,.973,.865],[.792,1,.862],
   [.88,.984,.823],[.952,.927,.777],[1,.84,.70]],
  cabin:[.412,.795,.733,.532,.664,.83,.71,.805],
  lights:[.47,.626,.274,.184,.043,.028],
 },
 pickup:{
  frontOverhang:.99,track:[1.535,1.55],tire:[.388,.265],sill:.40,
  stations:[[0,.88,1.08],[.036,.95,1.17],[.18,1,1.22],[.30,.97,1.23],[.67,.97,1.23],[.689,.96,1.055],[.78,1,1.055],[.969,.98,1.055],[1,.90,1.03]],
  cabin:[.30,.66,1.205,.416,.627,.84,.82,1.205],
  lights:[.958,.932,.32,.245,.113,.052],
 },
};

// Rear body stations and rear window anchors attach to the same front body and wheelbase.
const COMPACT_REAR_PROFILES={
 sedan:{
  stations:[[.69,.99,.94],[.81,1,.927],[.94,.95,.889],[1,.87,.798]],
  cabinRear:[.767,.622,.871],
 },
 wagon:{
  stations:[[.69,.99,.94],[.84,1,.946],[.965,.97,.918],[1,.90,.824]],
  cabinRear:[.975,.908,.872],
 },
};
const COMPACT_STOCK=carDimensions({body:'compact',size:'vehicle'});
const COMPACT_SHARED={width:1.70,height:1.37,length:2.54,wheelbase:CAR_WHEELBASE};

function makeCompactCarBody(model,body,appearance,dimensions){
 const base=ROAD_CAR_PROFILES.compact,rear=COMPACT_REAR_PROFILES[appearance.compactRear];
 const tall=appearance.compactRoof==='tall';
 const size=dimensions??{...COMPACT_SHARED,height:COMPACT_SHARED.height+(tall?COMPACT_TALL_ROOF_RISE:0)};
 const lengthScale=COMPACT_STOCK.length/size.length;
 const frontScale=dimensions?1:COMPACT_SHARED.length/COMPACT_STOCK.length;
 const widthScale=size.width/COMPACT_STOCK.width;
 const verticalScale=dimensions?1:.90;
 const fromFront=fraction=>fraction*lengthScale*frontScale;
 const front=base.stations.slice(0,4).map(([z,x,y])=>[fromFront(z),x,y]);
 const stations=[...front,...(rear?.stations??base.stations.slice(4))]
  .map(([z,x,y])=>[z,x,y*verticalScale]);
 const [frontBase,rearBase,frontY,frontRoof,rearRoof,baseWidth,roofWidth,rearY]=base.cabin;
 const cabin=[fromFront(frontBase),rear?.cabinRear[0]??rearBase,frontY*verticalScale,
  fromFront(frontRoof),rear?.cabinRear[1]??rearRoof,baseWidth,roofWidth,(rear?.cabinRear[2]??rearY)*verticalScale];
 const [frontLampY,rearLampY,...lamps]=base.lights;
 const profile={...base,stations,cabin,frontOverhang:base.frontOverhang*frontScale,
  track:base.track.map(width=>width*widthScale),sill:base.sill*verticalScale,
  tire:dimensions?base.tire:[.266,.20],lights:[frontLampY*verticalScale,rearLampY*verticalScale,...lamps],
  cargoWindow:appearance.compactRear==='wagon',roundedRoof:tall};
 makeRoadCarBody(model,body,'compact',size,profile);
}

function addPanels(model,material,faces){
 const vertices=faces.flatMap(face=>face.length===3?face:[face[0],face[1],face[2],face[0],face[2],face[3]]).flat();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.computeVertexNormals();
 (model.userData.bodyGeometries??=[]).push(geometry);
 const mesh=new T.Mesh(geometry,material);
 model.add(mesh);
 return mesh;
}

export function disposeCarModel(model){
 for(const geometry of model.userData.bodyGeometries??[])geometry.dispose();
 for(const {mesh} of model.userData.convertedTracks??[])mesh.dispose();
}

function facetedShell(model,material,bottom,top){
 const faces=[[...bottom].reverse(),top];
 for(let i=0;i<bottom.length;i++){
  const j=(i+1)%bottom.length;
  faces.push([bottom[i],bottom[j],top[j],top[i]]);
 }
 // The six-corner ends are convex and can be triangulated as a fan.
 const triangles=faces.flatMap(face=>face.length===4?[face]:face.slice(2).map((point,i)=>[face[0],face[i+1],point]));
 addPanels(model,material,triangles);
}

function tigerOutline(front,rear,frontWidth,rearWidth,y,chamfer){
 return [[-frontWidth+chamfer,y,front],[-frontWidth,y,front+chamfer],[-rearWidth,y,rear],
  [rearWidth,y,rear],[frontWidth,y,front+chamfer],[frontWidth-chamfer,y,front]];
}

const SHARED_CARRIER={width:1.84,height:1.23,length:2.54,wheelbase:1.70};
function makeCarrierBody(model,body,{width,height,length,wheelbase},fullSize){
 const end=length/2,shoulder=height*.73;
 const lower=tigerOutline(-end,end,width*.406,width*.442,height*.47,width*.078);
 const belt=tigerOutline(-end*.88,end*.96,width*.493,width*.493,shoulder,width*.07);
 const roof=tigerOutline(-end*.49,end*.91,width*.392,width*.439,height,width*.047);
 facetedShell(model,body,lower,belt);
 facetedShell(model,body,belt,roof);
 const windshield=box(model,glass,0,shoulder+(height-shoulder)*.56,-end*(.88-.39*.56)-.013,
  width*.665,Math.hypot(height-shoulder,end*.39)*.72,.025);
 windshield.rotation.x=Math.atan2(end*.39,height-shoulder);
 const doorHeight=shoulder-lower[0][1],doorSlope=end*.04;
 box(model,roadCarRoof,0,shoulder-doorHeight*.43,end-doorSlope*.57+.006,width*.50,
  Math.hypot(doorHeight,doorSlope)*.68,.015).rotation.x=-Math.atan2(doorSlope,doorHeight);
 for(const side of [-1,1]){
  box(model,lamp,side*width*.29,height*.556,-end*.973,width*.105,height*.07,.04).rotation.x=.20;
  model.userData.brakeLights.push(box(model,tail,side*width*.33,height*.552,end-.015,width*.106,height*.06,.025));
 }
 const tireWidth=fullSize?.38:.20,radius=fullSize?.50:.236;
 box(model,roadCarGrille,0,height*.365,0,width*.74,height*.22,wheelbase+.16);
 for(const [index,offset] of [-.5,-.17,.17,.5].entries()){
  for(const side of [-1,1])addCarWheel(model,side,(width-tireWidth)/2-.017,offset*wheelbase,index<2,radius,tireWidth);
 }
}

// Angular silhouette based on the flat-front production turret. The forward detail is fixed scenery.
function addTigerTurret(model,body,width,height,length,deck){
 const z=length*.048,turretWidth=width*.31,span=length*.185,rise=height-deck;
 const ringY=deck+rise*.08;
 rod(model,roadCarRoof,[0,deck,z],[0,ringY,z],width*.55);
 facetedShell(model,body,
  tigerOutline(z-span,z+span,turretWidth*.85,turretWidth,ringY,width*.054),
  tigerOutline(z-span*.89,z+span*.65,turretWidth*.72,turretWidth*.78,height-rise*.12,width*.05));
 rod(model,roadCarGrille,[-width*.15,height-rise*.12,z+.20*span],[-width*.15,height,z+.20*span],width*.141);
 const trimY=deck+rise*.51,front=z-span*.93;
 box(model,body,0,trimY,front,width*.28,rise*.41,span*.30);
 rod(model,roadCarRoof,[0,trimY,front],[0,trimY,front-length*.24],width*.075);
}

function makeTigerBody(model,body,dimensions){
 const {width:w,height:h,length,wheelbase}=dimensions,end=length/2,deck=1.62;
 if(model.userData.tracked)addFullSizeTracks(model,body,'tiger2',dimensions);
 else addTankWheels(model,w,wheelbase,.56,.54,.76);
 facetedShell(model,body,
  // Keep the lower hull inside the tracks, including where the belts curve back at each end.
  tigerOutline(-end,end,w*.281,w*.292,.76,w*.046),
  tigerOutline(-end*.69,end*.955,w*.458,w*.459,deck,w*.047));
 // Short fenders sit above the upper runs so the front and rear curves stay exposed.
 for(const side of [-1,1]){
  box(model,body,side*(w/2-.19),1.425,0,.38,.11,wheelbase+.38);
  box(model,roadCarRoof,side*(w/2-.21),1.524,-wheelbase/2-.048,.16,.09,.235);
  model.userData.brakeLights.push(box(model,tail,side*w*.32,1.06,end-.035,.16,.089,.07));
 }
 addTigerTurret(model,body,w,h,length,deck);
}

function castShermanShell(model,body,sections){
 const rings=sections.map(([z,x,base,top,shift=0])=>{
  const section=[[-.68,0],[.68,0],[.96,.16],[1,.43],[.86,.79],[.60,.97],[0,1],
   [-.60,.97],[-.86,.79],[-1,.43],[-.96,.16]];
  return section.map(([u,v])=>[shift+x*u,T.MathUtils.lerp(base,top,v),z]);
 });
 const panels=[];
 for(const [ring,reverse] of [[rings[0],true],[rings.at(-1),false]]){
  const cap=reverse?[...ring].reverse():ring;
  for(let i=2;i<cap.length;i++)panels.push([cap[0],cap[i-1],cap[i]]);
 }
 for(let i=1;i<rings.length;i++){
  for(let j=0;j<rings[i].length;j++){
   const k=(j+1)%rings[i].length;
   panels.push([rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]]);
  }
 }
 addPanels(model,body,panels);
}

function makeShermanBody(model,body,dimensions){
 const {width,height,length}=dimensions,end=length/2;
 if(model.userData.tracked)addFullSizeTracks(model,body,'tank',dimensions);
 else addTankWheels(model,width,dimensions.wheelbase,.52,.42,.70);
 box(model,body,0,1.04,.08,2.11,.69,length-.61);
 // The cast front shoulders rise in a curve into a short, almost level rear deck.
 castShermanShell(model,body,[
  [-end+.015,.65,.90,1.27],[-end+.15,.98,.83,1.50],[-end+.39,1.16,.90,1.67],
  [-1.98,1.275,1.08,1.83],[-1.43,1.29,1.11,1.89],[-.65,1.285,1.11,1.84],
  [.48,1.29,1.11,1.79],[1.48,1.275,1.09,1.78],[2.28,1.23,1.07,1.71],[end-.05,1.07,1.04,1.56],
 ]);
 oval(model,body,0,1.09,-end+.28,2.11,.72,.56);
 rod(model,roadCarRoof,[0,1.75,-.16],[0,1.88,-.16],1.66);
 // The turret has a rounded front, a level crown and a bustle that swells to one side.
 castShermanShell(model,body,[
  [-1.18,.46,1.92,2.34],[-1.03,.71,1.865,2.47],[-.68,.93,1.845,2.52],
  [-.12,.96,1.846,2.54],[.48,.91,1.847,2.53,-.075],[.87,.74,1.875,2.475,-.105],
  [1.035,.51,1.94,2.39,-.09],
 ]);
 oval(model,body,0,2.12,-1.16,1.01,.51,.44);
 rod(model,roadCarRoof,[0,2.135,-1.29],[0,2.135,-2.76],.172);
 rod(model,roadCarGrille,[-.34,2.50,.29],[-.34,height,.29],.51);
 rod(model,body,[.36,2.49,-.08],[.36,2.56,-.08],.41);
 for(const side of [-1,1]){
  const x=side*(width/2-.14);
  box(model,body,x,1.37,.015,.28,.139,4.43);
  box(model,roadCarRoof,side*.52,1.69,1.60,.53,.062,.974);
  for(const z of [1.285,1.44,1.59,1.74,1.89]){
   box(model,body,side*.52,1.729,z,.46,.019,.031);
  }
  oval(model,body,side*.60,1.71,-1.66,.60,.40,.82);
  oval(model,roadCarRoof,side*.893,1.565,-2.565,.21,.236,.195);
  oval(model,lamp,side*.893,1.58,-2.655,.133,.137,.066);
  model.userData.brakeLights.push(box(model,tail,side*.805,1.28,end-.052,.17,.09,.104));
 }
}

const SHARED_FORMULA={width:1.94,height:.84,length:2.54,wheelbase:CAR_WHEELBASE};
function makeFormulaCar(model,body,{width,height,length,wheelbase},fullSize){
 const x=width/2,z=length/2,h=height;
 const axleOffset=.085*z;
 const panel=(mat,cx,cy,cz,w,dy,d)=>box(model,mat,cx*x,cy*h,cz*z,w*x,dy*h,d*z);
 const worldPoint=([a,b,c])=>[a*x,b*h,c*z];
 // Longitudinal sections define the silhouette seen from above and from the side.
 function shell(sections,side=0,mat=body){
  const profile=[[-.65,0],[.65,0],[.93,.18],[1,.45],[.89,.73],[.65,.94],
   [0,1],[-.65,.94],[-.89,.73],[-1,.45],[-.93,.18]];
  const n=profile.length,indices=[];
  const positions=sections.flatMap(([at,center,w,base,top])=>profile.flatMap(([u,v])=>
   worldPoint([(side*center+w*u),T.MathUtils.lerp(base,top,v),at])));
  for(let i=1;i<sections.length;i++)for(let j=0;j<n;j++){
   const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
   indices.push(a,b,b+n,a,b+n,a+n);
  }
  const last=(sections.length-1)*n;
  for(let j=2;j<n;j++)indices.push(0,j,j-1,last,last+j-1,last+j);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  (model.userData.bodyGeometries??=[]).push(geometry);
  model.add(new T.Mesh(geometry,mat));
 }
 shell([[-.966,0,.101,.139,.207],[-.912,0,.111,.149,.247],[-.807,0,.123,.181,.322],
  [-.66,0,.142,.220,.402],[-.52,0,.174,.241,.471],[-.395,0,.218,.232,.532],
  [-.306,0,.249,.219,.577],[-.238,0,.266,.209,.573]]);
 // Side and overhead references put the intake close behind the cockpit.
 shell([[.126,0,.204,.192,.511],[.163,0,.249,.190,.641],[.207,0,.235,.208,.815],
  [.255,0,.225,.220,.916],[.337,0,.251,.226,.925],[.437,0,.245,.218,.857],
  [.562,0,.191,.199,.719],[.695,0,.133,.181,.546],[.822,0,.094,.17,.392],[.931,0,.088,.178,.308]]);
 shell([[.168,0,.108,.722,.855],[.183,0,.123,.732,.912],[.238,0,.128,.744,.941],
  [.307,0,.108,.774,.938],[.389,0,.076,.777,.877]]);
 oval(model,roadCarGrille,0,.813*h,.176*z,.185*x,.118*h,.046*z);
 panel(roadCarRoof,0,.978,.245,.146,.044,.096);
 for(const side of [-1,1]){
  shell([[-.254,.298,.085,.278,.445],[-.199,.401,.164,.307,.541],[-.124,.451,.229,.338,.616],
   [-.013,.467,.259,.304,.658],[.134,.45,.271,.230,.642],[.272,.406,.248,.164,.556],
   [.407,.342,.199,.144,.454],[.558,.254,.138,.143,.335],[.723,.161,.070,.161,.279]],side);
  shell([[-.303,.141,.102,.174,.415],[-.231,.220,.144,.169,.496],
   [-.085,.273,.179,.163,.558],[.139,.266,.146,.158,.486],[.45,.178,.114,.15,.332]],side);
  const inlet=oval(model,roadCarGrille,side*.418*x,.483*h,-.204*z,.338*x,.110*h,.049*z);
  inlet.rotation.y=side*.26;
  shell([[-.359,.515,.078,.098,.153],[-.239,.614,.138,.096,.169],[-.119,.642,.151,.099,.179],
   [.122,.661,.150,.100,.171],[.331,.63,.162,.105,.17],[.54,.52,.147,.107,.164],[.696,.421,.110,.114,.149]],side,roadCarRoof);
  for(const axle of [axleOffset-wheelbase/2,axleOffset+wheelbase/2]){
   rod(model,roadCarGrille,[side*.16*x,.39*h,axle+.13*z],[side*.80*x,.34*h,axle],.030);
   rod(model,roadCarGrille,[side*.18*x,.24*h,axle-.09*z],[side*.80*x,.30*h,axle],.027);
  }
 }
 // The floor, cockpit lining, and steering display are part of the same exterior model.
 panel(roadCarRoof,0,.158,.155,1.51,.076,1.16);
 panel(footwellTrim,0,.236,-.151,.62,.069,.55);
 panel(roadCarGrille,0,.331,-.231,.47,.212,.06);
 panel(cockpitTop,0,.365,.143,.49,.318,.085);
 for(const side of [-1,1]){
  panel(roadCarRoof,side*.305,.389,-.083,.083,.336,.476);
  panel(cockpitTrim,side*.305,.557,-.083,.08,.020,.476);
  const halo=[[side*.302,.548,.150],[side*.321,.837,.078],[side*.306,.873,-.024],
   [side*.224,.884,-.145],[0,.885,-.226]];
  for(let i=1;i<halo.length;i++){
   rod(model,roadCarRoof,worldPoint(halo[i-1]),worldPoint(halo[i]),.047);
  }
 }
 rod(model,roadCarRoof,[0,.885*h,-.226*z],[0,.572*h,-.265*z],.039);

 function wingElement(mat,span,y,at,chord,sweep,lift){
  const sections=[-1,-.86,-.53,-.25,0,.25,.53,.86,1].map(v=>{
   const wingZ=at+Math.abs(v)*sweep,wingY=y+v*v*lift;
   const d=chord*(.83+.17*(1-Math.abs(v)));
   return [worldPoint([v*span,wingY,wingZ]),worldPoint([v*span,wingY+.022,wingZ+d*.38]),
    worldPoint([v*span,wingY+.047,wingZ+d]),worldPoint([v*span,wingY+.026,wingZ+d]),
    worldPoint([v*span,wingY-.012,wingZ])];
  });
  const faces=[];
  for(let i=1;i<sections.length;i++)for(let j=0;j<sections[i].length;j++){
   const k=(j+1)%sections[i].length;
   faces.push([sections[i-1][j],sections[i-1][k],sections[i][k],sections[i][j]]);
  }
  addPanels(model,mat,faces);
 }
 function wingEndPlate(side,width,thickness,profile){
  const outer=profile.map(([y,at])=>worldPoint([side*width,y,at]));
  const inner=profile.map(([y,at])=>worldPoint([side*(width-thickness),y,at]));
  const faces=[];
  for(let i=2;i<profile.length;i++)faces.push([outer[0],outer[i],outer[i-1]],[inner[0],inner[i-1],inner[i]]);
  for(let i=0;i<profile.length;i++){
   const j=(i+1)%profile.length;
   faces.push([outer[i],outer[j],inner[j],inner[i]]);
  }
  addPanels(model,roadCarRoof,side===1?faces:faces.map(face=>face.reverse()));
 }
 wingElement(roadCarRoof,.98,.113,-1,.170,.027,.034);
 for(const row of [[.138,-.929,.115],[.177,-.890,.105],[.22,-.851,.093]]){
  wingElement(cockpitDark,.96,...row,.07,.067);
 }
 for(const side of [-1,1]){
  wingEndPlate(side,1,.044,[[.10,-.958],[.105,-.774],[.153,-.739],[.320,-.748],
   [.369,-.779],[.312,-.825],[.176,-.929]]);
  wingEndPlate(side,.578,.037,[[.522,.828],[.57,.933],[.738,.966],[.871,.943],[.909,.887],
   [.845,.790],[.743,.745],[.628,.77]]);
  panel(roadCarRoof,side*.459,.442,.818,.044,.39,.108).rotation.x=-.29;
 }
 wingElement(roadCarRoof,.566,.802,.782,.160,.008,.046);
 wingElement(body,.569,.863,.840,.108,.009,.045);
 wingElement(roadCarRoof,.514,.354,.842,.122,.014,.034);
 model.userData.brakeLights.push(panel(tail,0,.378,.979,.151,.101,.042));
 const wheel=new T.Group();
 wheel.position.set(0,(fullSize?.545:.594)*h,-(fullSize?.169:.206)*z);
 model.add(wheel);
 model.userData.cockpit={eye:new T.Vector3(0,.81*h,(fullSize?.047:.093)*z),wheel,leds:addFormulaWheel(wheel,fullSize?1:.81)};
 // The short body has less room behind the rear axle. Use that clearance for both axles.
 const radiusLimit=fullSize?Infinity:z-axleOffset-wheelbase/2;
 for(const side of [-1,1])for(const end of [-1,1]){
  const front=end<0,wheelDepth=fullSize?(front?.305:.405):(front?.215:.285);
  addCarWheel(model,side,x-wheelDepth/2-.024,axleOffset+end*wheelbase/2,front,fullSize?.36:.31,wheelDepth,radiusLimit);
 }
}

function makeRoadCarBody(model,body,style,{length,width,height,wheelbase},profile=ROAD_CAR_PROFILES[style]){
 const {stations,cabin,tire:[radius,tireWidth],track,frontOverhang,sill,lights,cargoWindow,roundedRoof}=profile;
 const end=length/2,half=width/2,sport=style==='sport';
 model.userData.tailMaterial=roadCarTaillight;
 const zAt=fraction=>fraction*length-end;
 const arches=[];
 for(const [index,trackWidth] of track.entries()){
  const front=index===0,z=frontOverhang-end+index*wheelbase;
  for(const side of [-1,1])addCarWheel(model,side,trackWidth/2,z,front,radius,tireWidth);
  const wheel=model.userData.wheels.at(-1);
  // Follow the selected tire size so large tires fit inside their fenders.
  arches.push({z,y:wheel.radius,radius:wheel.radius+.035});
 }
 const oversize=Math.max(0,...arches.map(arch=>arch.y-radius));
 const bodyLift=oversize>0?oversize*1.3+.018:0;
 model.userData.bodyLift=bodyLift;
 const bodyStart=model.children.length;
 for(const arch of arches)arch.y-=bodyLift;
 // Set the bumper skin slightly behind the light lenses and grille.
 const sampleZ=stations.map(([fraction])=>T.MathUtils.clamp(zAt(fraction),-end+.014,end-.014));
 for(const arch of arches){
  const addSample=z=>sampleZ.push(T.MathUtils.clamp(z,-end+.014,end-.014));
  for(let step=0;step<=16;step++)addSample(arch.z+arch.radius*Math.cos(Math.PI*step/16));
  if(sill>arch.y&&sill<arch.y+arch.radius){
   const edge=Math.sqrt(arch.radius**2-(sill-arch.y)**2);
   addSample(arch.z-edge);addSample(arch.z+edge);
  }
  if(sport){addSample(arch.z-arch.radius-.019);addSample(arch.z+arch.radius+.019);}
 }
 sampleZ.sort((a,b)=>a-b);
 function profileAt(z){
  const next=stations.findIndex(([fraction])=>zAt(fraction)>=z);
  const [a,wa,ha]=stations[Math.max(0,next-1)],[b,wb,hb]=stations[next];
  const t=a===b?0:(z-zAt(a))/(zAt(b)-zAt(a));
  return {x:half*T.MathUtils.lerp(wa,wb,t),top:T.MathUtils.lerp(ha,hb,t)};
 }
 const rings=sampleZ.map(z=>{
  const {x,top}=profileAt(z),fraction=(z+end)/length;
  let bottom=sill;
  if(sport)bottom+=Math.max(0,.17-fraction)*.62+Math.max(0,fraction-.87)*.66;
  for(const arch of arches){
   const dx=(z-arch.z)/arch.radius;
   if(Math.abs(dx)>1)continue;
   bottom=Math.max(bottom,arch.y+arch.radius*Math.sqrt(1-dx*dx));
  }
  bottom=Math.min(bottom,top-.049);
  const shoulder=Math.max(bottom+.014,top-.085);
  if(sport){
   const lower=x-.10,crease=x-.035,creaseY=bottom+(shoulder-bottom)*.32;
   const ridge=x*.82;
   const hoodDrop=Math.max(0,1-Math.abs(fraction-.205)/.18)*.054;
   return [[-lower,bottom,z],[lower,bottom,z],[crease,creaseY,z],[x,shoulder,z],
    [ridge,top,z],[0,top+.014-hoodDrop,z],[-ridge,top,z],[-x,shoulder,z],[-crease,creaseY,z]];
  }
  const lowerWidth=x-.028;
  return [[-lowerWidth,bottom,z],[lowerWidth,bottom,z],[x,shoulder,z],[x-.055,top,z],[-x+.055,top,z],[-x,shoulder,z]];
 });
 const outer=[],under=[];
 for(let i=1;i<rings.length;i++){
  for(let j=0;j<rings[i].length;j++){
   const k=(j+1)%rings[i].length;
   (j===0?under:outer).push([rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]]);
  }
 }
 for(const [ring,reverse] of [[rings[0],true],[rings.at(-1),false]]){
  const cap=reverse?[...ring].reverse():ring;
  for(let i=2;i<cap.length;i++)outer.push([cap[0],cap[i-1],cap[i]]);
 }
 addPanels(model,body,outer);
 addPanels(model,roadCarGrille,under);

 const [frontBase,rearBase,frontY,frontRoof,rearRoof,baseWidth,roofWidth,rearY]=cabin;
 const lower=[[-half*baseWidth,frontY,zAt(frontBase)],[-half*baseWidth,rearY,zAt(rearBase)],[half*baseWidth,rearY,zAt(rearBase)],[half*baseWidth,frontY,zAt(frontBase)]];
 const roofEdgeY=height-(roundedRoof?.072:.028);
 const roof=[[-half*roofWidth,roofEdgeY,zAt(frontRoof)],[-half*roofWidth,roofEdgeY,zAt(rearRoof)],
  [half*roofWidth,roofEdgeY,zAt(rearRoof)],[half*roofWidth,roofEdgeY,zAt(frontRoof)]];
 const roofCenter=(zAt(frontRoof)+zAt(rearRoof))/2;
 const roofTop=roof.map(([x,y,z])=>[x*(roundedRoof?.83:.97),height,
  roundedRoof?roofCenter+(z-roofCenter)*.94:zAt(.5)+(z-zAt(.5))*.985]);
 const roofShoulder=roundedRoof?roof.map(([x,y,z])=>[x*.956,height-.024,roofCenter+(z-roofCenter)*.984]):roofTop;
 const metal=[],windows=[],softTop=[];
 const interpolate=(a,b,t)=>a.map((v,i)=>T.MathUtils.lerp(v,b[i],t));
 for(let i=0;i<4;i++){
  const j=(i+1)%4,side=i%2===0;
  const face=[lower[i],lower[j],roof[j],roof[i]];
  const window=(u,v)=>interpolate(interpolate(face[0],face[1],u),interpolate(face[3],face[2],u),v);
  const pane=sport
   ?[window(side&&i===2?.34:.10,.13),window(side&&i===0?.66:.90,.13),window(.90,.93),window(.10,.93)]
   :[window(.066,.105),window(.934,.105),window(.934,.94),window(.066,.94)];
  for(let k=0;k<4;k++)(sport&&k!==0&&i!==3?softTop:metal).push([face[k],face[(k+1)%4],pane[(k+1)%4],pane[k]]);
  if(side&&cargoWindow){
   const edges=i===0?[.066,.403,.437,.705,.74,.934]:[.066,.26,.295,.563,.597,.934];
   for(let k=0;k<edges.length-1;k++){
    const a=edges[k],b=edges[k+1];
    (k%2===0?windows:metal).push([window(a,.105),window(b,.105),window(b,.94),window(a,.94)]);
   }
  }else if(side&&!sport){
   windows.push([pane[0],window(.489,.105),window(.489,.94),pane[3]],[window(.528,.105),pane[1],pane[2],window(.528,.94)]);
   metal.push([window(.489,.105),window(.528,.105),window(.528,.94),window(.489,.94)]);
  }else windows.push(pane);
  const roofPanels=sport?softTop:metal;
  roofPanels.push([roof[i],roof[j],roofShoulder[j],roofShoulder[i]]);
  if(roundedRoof)roofPanels.push([roofShoulder[i],roofShoulder[j],roofTop[j],roofTop[i]]);
 }
 addPanels(model,body,metal);
 addPanels(model,roadCarGlass,windows);
 addPanels(model,sport?roadCarRoof:body,[...softTop,roofTop]);

 if(style==='pickup'){
  const bedFront=zAt(.688),tailgate=end-.045,depth=tailgate-bedFront,bedZ=(bedFront+tailgate)/2;
  box(model,roadCarGrille,0,1.067,bedZ,width-.26,.024,depth);
  for(const side of [-1,1])box(model,body,side*(half-.092),1.173,bedZ,.13,.244,depth);
  box(model,body,0,1.16,tailgate,width-.07,.265,.09);
  for(const x of [-.52,-.35,-.175,0,.175,.35,.52])box(model,roadCarRoof,x,1.087,bedZ,.035,.021,depth-.04);
 }
 const [frontLampY,rearLampY,lampOffset,lampWidth,lampHeight,kick]=lights;
 const grilleWidth=width*(style==='pickup'?.57:sport?.49:.48);
 const grilleHeight=style==='pickup'?.239:sport?.17:.15;
 const grilleY=frontLampY-(style==='pickup'?.07:.14);
 const faceZ=-end;
 const frontFace=(mat,points,depth=0)=>addPanels(model,mat,[points.map(([x,y])=>[x,y,faceZ+depth])]);
 frontFace(roadCarGrille,[[-grilleWidth*.48,grilleY-grilleHeight/2],[-grilleWidth/2,grilleY+grilleHeight/2],[grilleWidth/2,grilleY+grilleHeight/2],[grilleWidth*.48,grilleY-grilleHeight/2]],.004);
 if(style==='pickup')for(const y of [grilleY-.046,grilleY+.042])box(model,hub,0,y,faceZ+.001,.86,.024,.002);
 for(const side of [-1,1]){
  const x=width*lampOffset,inner=x-lampWidth/2,outer=x+lampWidth/2;
  const front=[[inner,frontLampY-lampHeight/2],[inner,frontLampY+lampHeight/2],[outer,frontLampY+lampHeight/2+kick],[outer,frontLampY-lampHeight/2+kick*.56]].map(([x,y])=>[side*x,y]);
  frontFace(roadCarHeadlight,side>0?front:front.reverse());
  if(sport){
   // Follow the rising nose so the main lamps are visible from the side as well.
   const lens=(fraction,t)=>{
    const z=zAt(fraction),{x,top}=profileAt(z);
    return [side*x*t,top-(t-.82)*(.085/.18)+.014,z];
   };
   const swept=[lens(.035,.79),lens(.047,.91),lens(.122,.937),lens(.107,.852)];
   addPanels(model,roadCarHeadlight,[side>0?swept.reverse():swept]);
   const mirrorZ=zAt(.472),mirrorX=half-.081;
   box(model,roadCarRoof,side*(mirrorX-.05),.865,mirrorZ,.09,.044,.097);
   const mirror=box(model,body,side*mirrorX,.889,mirrorZ,.141,.067,.103);
   mirror.rotation.y=side*.13;
  }
  const tailWidth=style==='pickup'?.102:sport?.238:lampWidth;
  const tailHeight=style==='pickup'?.175:lampHeight;
  if(sport){
   const lens=new T.Mesh(roadsterTailLens,roadCarTaillight);
   lens.position.set(side*(x+.074),rearLampY,end);
   model.add(lens);
   model.userData.brakeLights.push(lens,box(model,roadCarTaillight,side*x,rearLampY,end-.008,tailWidth,tailHeight,.012));
  }else model.userData.brakeLights.push(box(model,roadCarTaillight,side*(style==='pickup'?half-.137:x),rearLampY,end-.007,tailWidth,tailHeight,.014));
  const doorZ=zAt(sport?.62:.51),doorY=style==='pickup'?1.14:sport?.733:.865;
  box(model,roadCarGrille,side*(half-.039),doorY,doorZ,.066,.026,.103);
 }
 if(bodyLift)for(const child of model.children.slice(bodyStart))child.position.y+=bodyLift;
}

function makeFullSizeBody(model,body,style,dimensions){
 if(style==='tank'){
  makeShermanBody(model,body,dimensions);
  return;
 }
 if(style==='tiger2'){
  makeTigerBody(model,body,dimensions);
  return;
 }
 if(ROAD_CAR_PROFILES[style]){
  makeRoadCarBody(model,body,style,dimensions);
  return;
 }
 const {width:w,height:h,length,wheelbase}=dimensions,l=length/2;
 const tracked=model.userData.tracked;
 const panel=box.bind(null,model);
 let lamps=.49,rear=.49;
 if(tracked){
  panel(body,0,1.125,.26,w*.70,.67,length-1.05);
  addFullSizeTracks(model,body,style,dimensions);
  // D61EX: low sloping hood, broad blade and rear cab.
  panel(body,0,1.54,-.68,1.37,.52,1.71);
  panel(body,0,1.74,-.72,1.36,.27,1.67).rotation.x=-.23;
  panel(roadCarGrille,0,1.52,-1.55,1.13,.4,.06);
  panel(body,0,1.43,1.57,1.94,.45,.69);
  panel(body,0,1.87,.73,1.55,.54,1.56);
  panel(roadCarGlass,0,2.59,.73,1.43,1.30,1.43);
  panel(body,0,h-.077,.73,1.60,.154,1.63);
  for(const side of [-1,1]){
   for(const z of [.037,1.423])panel(roadCarGrille,side*.697,2.58,z,.079,1.3,.087);
   panel(roadCarGrille,side*.725,2.50,.79,.042,1.04,.072);
   panel(roadCarRoof,side*.91,1.38,.98,.25,.10,.89);
   rod(model,hub,[side*.96,1.24,-.57],[side*1.24,.66,-2.51],.14);
   panel(lamp,side*.42,3.08,-.048,.175,.13,.075);
  }
  for(const [y,z,t,h] of [[.26,-l+.13,.23,.36],[.61,-l+.235,.235,.39],[.935,-l+.177,.27,.31]]){
   panel(body,0,y,z,w,h,t);
  }
  panel(hub,0,.107,-l+.068,w,.123,.136);
  rear=1.2;
 }else if(style==='truck'){
  // Giga proportions with a high cab-over-engine nose and a ribbed cargo box.
  panel(body,0,.85,0,1.7,.28,length-.18);
  panel(roadCarGrille,0,.62,0,1.66,.18,length-.22);
  panel(body,0,1.39,-l+1.02,w-.12,1.16,1.99);
  panel(body,0,2.20,-l+1.10,w-.12,.89,1.76);
  panel(roadCarGlass,0,2.252,-l+.116,w-.27,.66,.079).rotation.x=.15;
  panel(body,0,2.76,-l+1.04,w-.055,.255,1.94);
  panel(body,0,h-1.1,1.02,w-.035,2.2,length-2.17);
  panel(trim,0,2.34,l-.059,w-.22,1.9,.042);
  for(const side of [-1,1]){
   panel(roadCarGlass,side*(w/2-.056),2.21,-l+.72,.025,.53,.89);
   rod(model,roadCarGrille,[side*(w/2-.14),2.16,-l+.24],[side*(w/2-.037),2.16,-l+.075],.051);
   panel(roadCarGrille,side*(w/2-.045),2.25,-l+.071,.09,.27,.095);
   for(const y of [1.73,2.02,2.31,2.60,2.89,3.18])panel(roadCarGlass,side*(w/2-.015),y,1.03,.03,.014,length-2.30);
   panel(hub,side*.34,2.32,l-.031,.037,1.75,.018);
   panel(trim,side*(w/2-.09),.67,.46,.14,.14,1.7);
   panel(roadCarGrille,side*(w/2-.18),.922,-l+.72,.258,.097,.62);
   panel(lamp,side*(w/2-.245),1.02,-l+.02,.27,.115,.037);
  }
  panel(roadCarGrille,0,1.40,-l+.08,1.78,.48,.149);
  for(const [y,barWidth] of [[1.265,1.41],[1.40,1.53],[1.525,1.65]])panel(hub,0,y,-l+.024,barWidth,.042,.048);
  lamps=.84;rear=.72;

 }

 // The bumpers and end plates define the dimensions of the car, separate from small fittings.
 if(style==='truck')panel(trim,0,lamps,-l+.198,w*.87,.12,.396);
 panel(trim,0,rear,l-.05,w*(tracked?.63:.88),.14,.1);
 for(const side of [-1,1]){
  if(style==='truck')panel(lamp,side*w*.29,lamps,-l+.009,.24,.087,.018);
  model.userData.brakeLights.push(panel(tail,side*w*.30,rear,l-.009,.22,.085,.018));
  if(tracked)continue;
  const radius=style==='truck'?.51:.32;
  const width=style==='truck'?.31:.20;
  const x=w/2-width/2-.04;
  for(const end of [-1,1])addCarWheel(model,side,x,end*wheelbase/2,end<0,radius,width);
  if(style==='truck')addCarWheel(model,side,x,wheelbase/2+.85,false,radius,width);
 }
}

export function makeCarModel(appearance=DEFAULT_CAR_APPEARANCE,{rider=false}={}){
 const model=buildCarModel(appearance,rider);
 convertAxlesToTracks(model,appearance);
 return model;
}

function kartWheel(parent,y,z,r){
 const rim=new T.Mesh(steeringRing,tire);rim.scale.setScalar(r);rim.position.set(0,y,z);parent.add(rim);
 box(parent,hub,0,y,z,r*1.86,.032,.03);box(parent,hub,0,y-r*.42,z,.033,r*.9,.03);
 oval(parent,roadCarGrille,0,y,z,.086,.086,.05);
}
function buildKart(model,body,rider,full){
 const s=full?1:1.18;
 const frame=new T.Group();
 box(model,body,0,.19*s,0,1.25*s,.11*s,1.78*s);
 model.add(frame);frame.scale.setScalar(s);
 box(frame,roadCarGrille,0,.125,0,1.15,.055,1.8);
 for(const side of [-1,1]){
  for(const front of [true,false]){
   const z=front?-.64:.64;
   const axle=addCarWheel(model,side,.56*s,z*s,front,(front?.19:.225)*s,(front?.18:.24)*s);
   rod(frame,hub,[0,.17,z],[side*.56,axle.position.y/s,z],.06);
  }
  box(frame,body,side*.62,.28,0,.24,.22,.65);
  box(frame,riderAccent,side*.739,.30,0,.002,.037,.49);
  rod(frame,hub,[side*.46,.2,-.85],[side*.46,.21,-.35],.035);
  box(frame,body,side*.48,.24,-.94,.32,.15,.14).rotation.y=side*.2;
  model.userData.brakeLights.push(box(frame,tail,side*.45,.29,.992,.2,.07,.026));
 }
 box(frame,body,0,.226,-.97,1.04,.15,.16);
 box(frame,tire,0,.214,.99,1.32,.115,.12);
 box(frame,body,0,.35,-.66,.39,.13,.64).rotation.x=-.42;
 box(frame,riderAccent,0,.427,-.66,.085,.024,.59).rotation.x=-.42;
 box(frame,tire,0,.308,.22,.54,.13,.57);
 box(frame,tire,0,.56,.45,.51,.54,.1).rotation.x=.22;
 oval(frame,tire,0,.78,.50,.51,.12,.14);
 box(frame,cockpitTrim,.3,.41,.72,.37,.33,.34);
 for(let i=0;i<5;i++)box(frame,tire,.3,.32+i*.052,.72,.41,.023,.38);
 rod(frame,hub,[-.51,.40,.77],[.02,.40,.77],.14);
 rod(frame,tire,[-.39,.4,.76],[-.39,.4,.96],.068);
 rod(frame,hub,[0,.22,-.48],[0,.59,-.22],.05);
 kartWheel(frame,.59,-.22,.165);
 if(!rider)return;
 oval(frame,riderJacket,0,.59,.21,.46,.56,.39).rotation.x=-.15;
 oval(frame,riderAccent,0,.977,.145,.43,.44,.44);
 oval(frame,riderVisor,0,.965,.027,.407,.204,.27);
 oval(frame,body,0,1.17,.145,.18,.065,.22);
 for(const side of [-1,1]){
  const x=.19*side;
  rod(frame,riderJacket,[x,.735,.16],[side*.255,.53,.02],.13);
  rod(frame,riderLeather,[side*.255,.53,.02],[side*.16,.61,-.22],.105);
  oval(frame,tire,side*.16,.61,-.22,.13,.132,.12);
  rod(frame,riderLeather,[x*.66,.4,.175],[x,.43,-.24],.157);
  rod(frame,riderLeather,[x,.43,-.24],[x,.29,-.58],.131);
  oval(frame,tire,x,.31,-.61,.16,.16,.26);
 }
}
function buildCarModel(appearance,rider){
 const {body:style,paint}=appearance;
 const model=new T.Group(),wheeledTank=usesTankWheels(appearance),tracked=isTrackedCarBody(style)&&!wheeledTank;
 Object.assign(model.userData,{tracked,wheels:[],trackRollers:[],brakeLights:[]});
 if(!paints.has(paint))paints.set(paint,Object.hasOwn(METALLIC_CAR_PAINTS,paint)?
  new T.MeshStandardMaterial({color:paint,roughness:.32,metalness:.25}):material(paint));
 const body=paints.get(paint);
 const dimensions=carDimensions(appearance);
 if(!tracked){
  const front=carTireAppearance(appearance,'front'),rear=carTireAppearance(appearance,'rear');
  if([front,rear].some(tire=>tire.size!=='regular'||tire.style!=='street'||tire.spokeWidth!=='regular'||
    tire.wheelFaceColor!==DEFAULT_WHEEL_COLOR||tire.wheelRimColor!==DEFAULT_WHEEL_COLOR||tire.wheelRecess!=='dark')){
   const lastRearAxle=style==='truck'&&dimensions?dimensions.wheelbase/2+.85:0;
   model.userData.tires={front,rear,length:dimensions?.length??2.54,lastRearAxle};
  }
 }
 if(style==='bike'){
  const mini=appearance.size!=='vehicle';
  (mini?makeMiniBike:makeNakedBike)(model,body,dimensions);
  if(rider)addBikeRider(model,dimensions,mini);
  return model;
 }
 if(style==='kart'){buildKart(model,body,rider,!!dimensions);return model;}
 if(style==='formula'){
  makeFormulaCar(model,body,dimensions??SHARED_FORMULA,!!dimensions);
  return model;
 }
 if(style==='carrier'){
  makeCarrierBody(model,body,dimensions??SHARED_CARRIER,!!dimensions);
  return model;
 }
 if(style==='compact'&&(appearance.compactRear!==undefined||appearance.compactRoof==='tall'||
  (!dimensions&&[model.userData.tires?.front,model.userData.tires?.rear].some(tire=>tire?.size==='large')))){
  makeCompactCarBody(model,body,appearance,dimensions);
  return model;
 }
 if(dimensions){
  makeFullSizeBody(model,body,style,dimensions);
  return model;
 }
 let lampHeight=.58,tailHeight=.6;
 if(style==='truck'){
  box(model,body,0,.51,0,1.66,.31,2.45);
  box(model,trim,0,.37,0,1.7,.15,2.44);
  box(model,body,0,.92,-.82,1.63,.7,.78);
  box(model,glass,0,1.11,-.821,1.65,.29,.8);
  box(model,body,0,1.31,-.82,1.67,.12,.83);
  box(model,body,0,1.05,.42,1.68,1.03,1.6);
  box(model,trim,0,1.05,1.227,1.48,.85,.04);
  box(model,hub,0,1.02,1.254,.025,.8,.025);
  lampHeight=.65;tailHeight=.47;
 }else if(tracked||wheeledTank){
  box(model,body,0,.57,0,1.44,.48,2.45);
  for(const side of [-1,1]){
   if(tracked){
    box(model,tire,side*.82,.64,0,.29,.12,2.22);
    box(model,tire,side*.82,.09,0,.29,.12,2.22);
    box(model,tire,side*.82,.365,-1.05,.29,.46,.28).rotation.x=-.35;
    box(model,tire,side*.82,.365,1.05,.29,.46,.28).rotation.x=.35;
    for(const z of [-.285,-.095,.095,.285])addTrackRoller(model,side,.85,.26,z);
   }
   box(model,body,side*.84,.72,.04,.31,.12,2.12);
  }
  if(wheeledTank)addTankWheels(model,1.94,CAR_WHEELBASE,.22,.24,.33);
  if(style==='bulldozer'){
   box(model,body,0,.82,-.45,1.18,.26,.8);
   box(model,glass,0,1.03,.38,1.08,.58,.8);
   box(model,body,0,1.34,.38,1.19,.12,.88);
   box(model,body,0,.4,-1.33,1.94,.49,.15).rotation.x=-.14;
   box(model,hub,0,.17,-1.379,1.94,.09,.16);
   for(const side of [-1,1])box(model,trim,side*.67,.42,-.87,.11,.12,.79);
  }else if(style==='tiger2'){
   addTigerTurret(model,body,1.94,1.38,2.38,.77);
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
  if(!wheeledTank)for(const end of [-1,1])addCarWheel(model,side,.83,end*CAR_WHEELBASE/2,end<0&&!tracked);
 }
 return model;
}

export function updateCarModel(model,car,braking=false){
 for(const {wheel,steering,front,radius} of model.userData.wheels){
  steering.rotation.y=front?-car.steering:0;
  wheel.rotation.y=car.wheelAngle*.36/radius;
 }
 for(const {roller,radius} of model.userData.trackRollers)roller.rotation.x=car.wheelAngle*.36/radius;
 if(model.userData.convertedTracks&&model.userData.trackTravel!==car.wheelAngle){
  model.userData.trackTravel=car.wheelAngle;
  for(const track of model.userData.convertedTracks)updateTrackCleats(track,car.wheelAngle*.36);
 }
 if(model.userData.handlebars){
  model.userData.handlebars.rotation.y=-car.steering;
  updateBikeRider(model,car.steering);
 }
 const cockpit=model.userData.cockpit;
 if(cockpit){
  cockpit.wheel.rotation.z=car.steering;
  const speed=car.tuning?Math.min(1,Math.abs(car.speed)/car.tuning.maxSpeed):0;
  cockpit.leds.forEach((led,index)=>led.visible=speed>index*.19+.10);
 }
 for(const light of model.userData.brakeLights)light.material=braking?brakeLamp:model.userData.tailMaterial??tail;
}

const cockpitDark=material(0x242a35),cockpitTop=material(0x394655),cockpitTrim=material(0x6b7b88);
const headliner=material(0x505867);
const gaugeInk=new T.MeshBasicMaterial({color:0x15222b}),gaugeMarks=new T.MeshBasicMaterial({color:0xc2dbde});
const gaugeNeedle=new T.MeshBasicMaterial({color:0xfa7464});
const formulaLeds=[0x4bdc9b,0x4bdc9b,0xa0e76b,0xfac658,0xff7b65].map(color=>new T.MeshBasicMaterial({color}));
const steeringRing=new T.TorusGeometry(1,.145,8,32);
const bikeSteeringAxis=new T.Vector3(0,.925,.38).normalize();
const DRIVER_SEATS={
 kart:[0,1.16,.065,1],
 compact:[.30,.86,.10,1.47],sport:[.31,.83,.115,1.20],pickup:[.34,.91,-.042,1.81],
 truck:[.56,.76,-.322,2.72],carrier:[.44,.84,-.27,1.23],bike:[0,1.20,.083,1.12],
 bulldozer:[0,.80,.128,1.44],tank:[-.37,.60,-.28,1.24],tiger2:[-.43,.59,-.28,1.38],
};

function addFormulaWheel(wheel,scale){
 wheel.scale.setScalar(scale);
 for(const side of [-1,1]){
  box(wheel,cockpitDark,side*.155,0,0,.075,.185,.061);
  box(wheel,gaugeNeedle,side*.114,-.034,.036,.032,.027,.009);
 }
 box(wheel,cockpitDark,0,0,0,.29,.14,.045);
 box(wheel,gaugeInk,0,.02,.026,.14,.048,.01);
 const leds=formulaLeds.map((material,i)=>box(wheel,material,(i-2)*.034,.062,.034,.024,.012,.007));
 for(const led of leds)led.visible=false;
 return leds;
}

function cockpitDial(parent,x,y,z,r,hasNeedle){
 rod(parent,cockpitTrim,[x,y,z-.035],[x,y,z],r*2);
 rod(parent,gaugeInk,[x,y,z],[x,y,z+.009],r*1.84);
 for(let i=0;i<9;i++){
  const angle=-2.1+i*.525;
  box(parent,gaugeMarks,x+Math.sin(angle)*r*.76,y+Math.cos(angle)*r*.76,z+.013,
   r*.065,r*.15,.004).rotation.z=-angle;
 }
 if(!hasNeedle)return null;
 const needle=new T.Group();needle.position.set(x,y,z+.016);parent.add(needle);
 box(needle,gaugeNeedle,0,r*.34,0,r*.065,r*.83,.004);
 return needle;
}

function enclosedCab(model,center,halfWidth,topY,lowerY,z,rake,pillarWidth){
 const roofFront=z+rake,roofBack=.79;
 for(const side of [-1,1]){
  const x=side*halfWidth;
  rod(model,cockpitDark,[center+x,lowerY,z],[center+x*.86,topY,roofFront],pillarWidth);
  rod(model,cockpitDark,[center+x*.86,topY,roofFront],[center+x*.91,topY,roofBack],.089);
  rod(model,cockpitDark,[center+x*.91,topY,roofBack],[center+x,lowerY-.10,roofBack+.17],.10);
  box(model,cockpitTop,center+x,lowerY-.145,(z+roofBack)/2,.099,.23,roofBack-z);
 }
 box(model,headliner,center,topY+.045,(roofFront+roofBack)/2,halfWidth*1.79,.099,roofBack-roofFront+.045);
 box(model,cockpitDark,center,topY,roofFront,halfWidth*1.79,.075,.095);
}

const footwellTrim=material(0x333740),seatTrim=material(0x39424d);
function roadCabInterior(model,{center,half,dashY,truck,sport}){
 const floorY=truck?-1.20:-.98;
 const sillY=dashY-.18;
 const consoleX=center-.025;
 // Cover the front and bottom of the footwell. Door cards meet the floor and the dash ends.
 box(model,footwellTrim,center,floorY,-.12,half*2,.11,2.09);
 box(model,cockpitDark,center,(dashY+floorY)/2,-1.01,half*2,dashY-floorY,.22);
 const lowerDash=box(model,cockpitTop,center,dashY-.17,-.79,half*1.95,.19,.25);
 lowerDash.rotation.x=-.11;
 box(model,cockpitDark,center,dashY-.084,-.685,half*1.90,.027,.025);
 for(const side of [-1,1]){
  const edge=center+side*half;
  const lowerTop=sillY+.10;
  box(model,footwellTrim,edge,(floorY+lowerTop)/2,-.09,.12,lowerTop-floorY,1.94);
  box(model,cockpitTop,edge-side*.042,sillY-.014,-.29,.145,.185,1.42);
  box(model,cockpitDark,edge-side*.089,sillY-.057,-.305,.135,.052,.96);
  box(model,cockpitTrim,edge-side*.12,sillY+.082,-.47,.073,.032,.19);
  box(model,gaugeInk,edge-side*.12,sillY-.167,-.51,.033,.112,.336);
 }
 // A low console separates the two seats and sits below the forward view.
 const consoleY=truck?-.85:sport?-.66:-.73;
 box(model,cockpitDark,consoleX,(consoleY+floorY)/2,-.19,.284,consoleY-floorY,1.20);
 box(model,cockpitTop,consoleX,consoleY,-.32,.30,.047,.86);
 rod(model,cockpitTrim,[consoleX,consoleY,-.43],[consoleX,consoleY+.116,-.43],.027);
 oval(model,cockpitDark,consoleX,consoleY+.124,-.43,.074,.052,.063);
 const seatX=center-half*.53;
 box(model,seatTrim,seatX,floorY+.285,.33,.457,.24,.78);
 box(model,cockpitTop,seatX,floorY+.405,.287,.403,.055,.68);
 const back=box(model,seatTrim,seatX,floorY+.635,.68,.455,.57,.17);
 back.rotation.x=.12;
 box(model,cockpitDark,seatX,floorY+.994,.728,.235,.177,.155);
 if(!truck)box(model,footwellTrim,center,floorY+.21,.883,half*1.98,.42,.19);
 const columnY=truck?-.37:-.38;
 rod(model,cockpitDark,[0,columnY,-.62],[0,columnY-.13,-.95],.09);
 for(const [x,w] of [[-.075,.073],[.08,.05]]){
  const pedal=box(model,cockpitTrim,x,floorY+.19,-.835,w,.101,.027);
  pedal.rotation.x=-.44;
 }
 const displayY=dashY-.012;
 box(model,cockpitDark,consoleX,displayY,-.788,.279,.154,.054);
 box(model,gaugeInk,consoleX,displayY+.003,-.756,.203,.102,.017);
 for(const offset of [-.055,0,.055])box(model,cockpitTrim,consoleX+offset,displayY-.067,-.754,.029,.012,.012);
}

function trackedDriverCab(model,body,center,angular){
 // A forward driver's compartment, looking out over the nose instead of above the turret.
 const z=-.78,deckY=-.41;
 if(angular){
  box(model,body,center,deckY-.125,-1.24,1.77,.25,1.06).rotation.x=.13;
 }else oval(model,body,center,deckY-.17,-1.27,1.87,.35,1.14);
 box(model,headliner,0,.37,-.12,1.61,.17,1.35);
 box(model,cockpitDark,0,.279,z,1.64,.16,.128);
 box(model,cockpitTop,0,-.357,z,1.61,.14,.162);
 box(model,cockpitDark,0,-.53,-.51,1.61,.24,.56);
 for(const side of [-1,1]){
  box(model,cockpitDark,side*.746,-.02,-.39,.173,.63,.96);
  rod(model,cockpitTrim,[side*.28,-.60,-.29],[side*.28,-.40,-.36],.043);
 }
}

export function makeDriverView(appearance=DEFAULT_CAR_APPEARANCE,{bodyLift=0}={}){
 const {body:style,paint}=appearance;
 const dimensions=carDimensions(appearance),bike=style==='bike';
 const miniBike=bike&&appearance.size!=='vehicle';
 const truck=style==='truck'||style==='carrier',sport=style==='sport',pickup=style==='pickup',dozer=style==='bulldozer',tank=isTankBody(style);
 const [seatX,heightRatio,seatZ,sharedHeight]=DRIVER_SEATS[style];
 const compact=style==='compact',tallRoof=compact&&appearance.compactRoof==='tall';
 const seatHeight=compact?(dimensions?COMPACT_STOCK.height:sharedHeight):dimensions?.height??sharedHeight;
 const seatDepth=compact&&dimensions?seatZ*COMPACT_STOCK.length-(dimensions.length-COMPACT_STOCK.length)/2:
  seatZ*(dimensions?.length??2.54);
 const eye=new T.Vector3(dimensions?seatX:seatX*.85,(miniBike?1.34:seatHeight*heightRatio)+bodyLift,miniBike?-.04:seatDepth);
 const model=new T.Group(),wheel=new T.Group(),center=-eye.x;
 const body=paints.get(paint)??material(paint);
 if(!paints.has(paint))paints.set(paint,body);
 model.add(wheel);
 Object.assign(model.userData,{eye,wheel,bike,steeringScale:dozer||tank?0:1.85,
  turnLimit:tank?.60:1.05,lookDownLimit:bike||tank||dozer?.51:.66});
 if(style==='kart'){
  wheel.position.set(0,-.31,-.52);
  kartWheel(wheel,0,0,.167);
  box(model,body,0,-.55,-.84,.4,.13,.63).rotation.x=-.42;
  box(model,body,0,-.69,-1.1,1.17,.15,.16);
  for(const side of [-1,1]){
   oval(model,tire,side*.55,-.65,-.81,.21,.39,.39);
   rod(model,hub,[0,-.7,-.79],[side*.56,-.65,-.81],.055);
  }
 }else if(bike){
  wheel.position.set(0,miniBike?-.45:-.39,miniBike?-.50:-.83);
  rod(wheel,cockpitTrim,[-.31,-.025,.02],[-.10,0,-.05],.031);
  rod(wheel,cockpitTrim,[-.10,0,-.05],[.10,0,-.05],.031);
  rod(wheel,cockpitTrim,[.10,0,-.05],[.31,-.025,.02],.031);
  for(const side of [-1,1]){
   rod(wheel,cockpitDark,[side*.24,-.025,.02],[side*.36,-.025,.04],.052);
   oval(wheel,cockpitDark,side*.348,.13,-.018,.119,.074,.032);
   oval(wheel,cockpitTrim,side*.348,.13,-.004,.101,.058,.022);
   rod(wheel,cockpitTrim,[side*.289,-.034,.019],[side*.348,.13,-.018],.016);
  }
  if(miniBike){
   oval(model,body,0,-.65,-.23,.36,.23,.49);
   model.userData.needle=cockpitDial(wheel,0,.018,-.109,.079,true);
  }else{
   oval(model,body,0,-.56,-.48,.49,.29,.96);
   box(model,cockpitTop,0,-.43,-.84,.36,.075,.12);
   model.userData.needle=cockpitDial(model,-.105,-.333,-.942,.084,true);
   cockpitDial(model,.105,-.333,-.942,.084,false);
  }
 }else if(tank){
  trackedDriverCab(model,body,center,style==='tiger2');
 }else{
  const half=dozer?.68:truck?1.03:pickup?.93:.84;
  const dashY=truck?-.40:dozer?-.45:sport?-.29:pickup?-.32:-.30;
  const z=truck?-1.02:-1.15;
  const headerY=truck?.43:dozer?.42:sport?.25:pickup?.32:.29+(tallRoof?COMPACT_TALL_ROOF_RISE:0);
  const rake=truck||dozer?.20:sport?.43:pickup?.29:.36;
  enclosedCab(model,center,half,headerY,dashY,z,rake,truck||dozer?.076:sport?.13:.113);
  box(model,cockpitDark,center,dashY-.11,-.89,half*2,.22,.54);
  box(model,cockpitTop,center,dashY+.025,-1.015,half*2,.078,.345);
  box(model,cockpitDark,0,dashY+.046,-.90,.39,.114,.153);
  model.userData.needle=cockpitDial(model,-.090,dashY+.044,-.819,.060,true);
  cockpitDial(model,.09,dashY+.044,-.819,.056,false);
  if(dozer){
   box(model,body,0,-.71,-1.72,.85,.21,1.23);
   box(model,body,0,-1.06,-2.62,1.45,.20,.13);
   for(const side of [-1,1])rod(model,cockpitDark,[side*.37,-.86,-.49],[side*.37,-.46,-.49],.06);
  }else{
   roadCabInterior(model,{center,half,dashY,truck,sport});
   if(pickup){
    box(model,body,center,-.61,-1.74,1.53,.16,1.03);
    for(const side of [-1,1])oval(model,body,center+side*.57,-.555,-1.71,.31,.18,1.02);
   }else if(!truck){
    oval(model,body,center,sport?-.58:-.64,-1.71,half*1.94,.21,1.39);
    if(sport)for(const side of [-1,1])oval(model,body,center+side*.56,-.54,-1.79,.37,.18,1.23);
   }
   wheel.position.set(0,truck?-.37:-.38,-.625);
   const rim=new T.Mesh(steeringRing,cockpitDark);
   rim.scale.setScalar(truck?.198:sport?.153:.162);wheel.add(rim);
   box(wheel,cockpitTrim,0,-.025,0,truck?.328:.27,.047,.044);
   box(wheel,cockpitDark,0,0,.023,.125,.09,.046);
  }
 }
 return model;
}

export function updateDriverView(model,car){
 const {wheel,bike,steeringScale,needle}=model.userData;
 if(bike)wheel.quaternion.setFromAxisAngle(bikeSteeringAxis,-car.steering*.86);
 else wheel.rotation.z=car.steering*steeringScale;
 const speed=Math.min(1,Math.abs(car.speed)/car.tuning.maxSpeed);
 if(needle)needle.rotation.z=2.10-speed*4.20;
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
  camera.near=fit;camera.far=fit*8;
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
   if(model){scene.remove(model);disposeCarModel(model);}
   lastAppearance=appearance;
   model=makeCarModel(appearance,{rider:true});scene.add(model);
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
 const endpoint=typeof number==='string';
 let texture=gateNumbers.get(number);
 if(!texture){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle=number==='スタート'?'#18715b':number==='ゴール'||number==='みちのおわり'?'#a43445':'#334160';ctx.beginPath();ctx.roundRect(6,5,116,54,18);ctx.fill();
  ctx.fillStyle='#fff';ctx.font=`bold ${endpoint?30:42}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(number),64,34,108);
  texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;gateNumbers.set(number,texture);
 }
 if(model.userData.number){model.userData.number.material.map=texture;return;}
 const sign=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false}));sign.position.y=endpoint?3.38:3.31;sign.scale.set(number==='スタート／ゴール'?4.6:endpoint?3:1.48,endpoint?.9:.74,1);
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
   markerGates=laps&&!laps.explicit?laps.markers.map((marker,index)=>addGate(marker,index+2)):[];
  }
  if(!laps)return;
  const started=laps.startedAt!==null;
  if(startGate)updateRaceGateModel(startGate,racing&&(!started||laps.nextMarker===markerGates.length),!racing);
  markerGates.forEach((gate,index)=>
   updateRaceGateModel(gate,racing&&started&&index===laps.nextMarker,started&&index<laps.nextMarker));
 };
}
