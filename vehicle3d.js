import {DEFAULT_CAR_APPEARANCE,DEFAULT_CAR_TUNING,carTireAppearance,isTrackedCarBody,usesTankWheels,validCarAppearance,validCarTuning} from './race3d.js?v=20261218d';

export const families={
 'まちのくるま':['compact','sport','pickup'],
 'カート・レース・バイク':['kart','formula','bike'],
 'はたらくくるま':['truck','bulldozer','tank']
};
// Top speed, acceleration, steering, mass. Colours and wheels are cosmetic.
const specs={
 compact:[1,1,1,1],kart:[.93,1.32,1.23,.76],sport:[1.05,1.06,1.06,.92],
 formula:[1.12,.98,1.04,.86],bike:[.98,1.26,1.14,.72],pickup:[1,.97,.95,1.12],
 truck:[1.05,.86,.89,1.28],carrier:[1,.93,.94,1.2],bulldozer:[.88,.95,.96,1.25],
 tank:[.93,.97,1,1.27],tiger2:[.96,.94,.96,1.32]
};
export function validRide(ride){
 return !!ride&&validCarAppearance(ride.carAppearance)&&validCarTuning(ride.carTuning)&&
  ['arcade','classic'].includes(ride.handling)&&['chase','steady'].includes(ride.cameraStyle);
}
export function rideOf(p){
 return structuredClone({carAppearance:p.carAppearance??DEFAULT_CAR_APPEARANCE,
  carTuning:{...DEFAULT_CAR_TUNING,...p.carTuning},handling:p.handling??'classic',cameraStyle:p.cameraStyle??'chase'});
}
export function performanceFor(p){
 const {carAppearance:a,carTuning:t,handling}=rideOf(p);
 if(handling!=='arcade')return {tuning:t,dirt:0,resistance:1};
 let [top,accel,turn,mass]=specs[a.body],dirt=0;
 for(const axle of ['front','rear']){
  const {size,style}=isTrackedCarBody(a.body)&&!usesTankWheels(a)?{style:'track'}:carTireAppearance(a,axle);
  const sign=size==='large'?1:size==='small'?-1:0;
  top+=sign*.025;accel-=sign*.06;turn-=sign*(axle==='front'?.06:.02);
  if(style==='trail'){dirt+=.13;top-=.024;}
  if(style==='track'){dirt+=.17;mass+=.08;top-=.045;}
  if(style==='slick'){top+=.024;t.grip*=1.04;}
  if(style==='whitewall')t.driftChargeSeconds*=.86;
 }
 t.maxSpeed*=top;t.acceleration*=accel*1.2;t.mass*=mass;t.steering*=turn*1.15;t.highSpeedSteering*=turn;
 return {tuning:t,dirt,resistance:mass};
}

// Camera smoothing uses game time, so a paused view stays still.
export function chaseFrame(game,manual,now=performance.now()/1000){
 const {time,player,car,race}=game;
 const state=car.chase??={last:time,turn:0,boost:0,pace:0,lift:0,grounded:player.grounded};
 const dt=Math.max(0,time-state.last);state.last=time;
 const approach=(key,to,k)=>state[key]+=(to-state[key])*(1-Math.exp(-k*dt));
 const pace=approach('pace',Math.min(1,Math.abs(car.speed)/Math.max(14,car.tuning.maxSpeed)),4);
 const boost=approach('boost',car.dashPadTime>0||car.turboTime>0?1:0,9);
 const turn=approach('turn',manual?0:car.steering*Math.min(1,Math.abs(car.speed)/9)*(car.drifting?1.05:.42),7);
 const lift=approach('lift',player.grounded?0:1,5);
 if(!state.grounded&&player.grounded)state.landed=time;
 state.grounded=player.grounded;
 const landing=Math.exp(-9*(time-(state.landed??-10)));
 const intro=!manual&&race?.startedAt===null?Math.max(0,1-time/2.4)**2:0;
 if(race?.playerFinishedAt!=null)state.finishAt??=now;
 const finish=!manual&&state.finishAt!=null?1-Math.exp(-1.4*(now-state.finishAt)):0;
 const size=car.dimensions;
 const scale=size?Math.max(.8,size.length/3.9,size.width/1.95,size.height/1.85):1;
 return {fov:65+pace*6+boost*9,angle:turn+intro*1.55-finish*1.2,
  targetHeight:size?Math.max(1.16,size.height*.88):1.22,
  distance:scale*(4.65+pace*.45+boost*.55-intro*.35),
  rise:scale*(1.48+pace*.18+intro-.55*lift-.22*landing),
  focus:scale*(2+pace*.85),ahead:-turn*.65};
}
