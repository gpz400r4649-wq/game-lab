export function roadPartNormal({x,z}){
 const scale=1/Math.hypot(x,1,z);
 return {x:-x*scale,y:scale,z:-z*scale};
}

function roadPartAxes(slope){
 const {x,y,z}=roadPartNormal(slope),k=1/(1+y);
 return [[1-x*x*k,-x,-x*z*k],[x,y,z],[-x*z*k,-z,1-z*z*k]];
}

export function roadPartOffset(slope,x,y,z){
 const [right,up,back]=roadPartAxes(slope);
 return {
  x:right[0]*x+up[0]*y+back[0]*z,
  y:right[1]*x+up[1]*y+back[1]*z,
  z:right[2]*x+up[2]*y+back[2]*z
 };
}

export function roadPartSpan(part,x,z,padX=0,padZ=0){
 const axes=roadPartAxes(part.roadSlope),dx=x-part.x,dz=z-part.z;
 const bounds=[[-part.w/2,part.w/2],[0,part.h],[-part.d/2,part.d/2]];
 if(part.type==='wall'&&part.wallStyle==='diagonal'){
  const [right,,back]=axes,length=Math.hypot(part.w,part.d),c=part.w/length;
  const s=(part.rotation===90?-1:1)*part.d/length;
  axes[0]=right.map((value,i)=>value*c+back[i]*s);
  axes[2]=right.map((value,i)=>back[i]*c-value*s);
  bounds[0]=[-length/2,length/2];
  const halfThickness=.125*Math.max(part.w,part.d)/4;
  bounds[2]=[-halfThickness,halfThickness];
 }
 let bottom=-Infinity,top=Infinity;
 for(const [i,[ax,ay,az]] of axes.entries()){
  const offset=ax*dx+az*dz,pad=Math.abs(ax)*padX+Math.abs(az)*padZ;
  const low=bounds[i][0]-pad-offset,high=bounds[i][1]+pad-offset;
  if(Math.abs(ay)<1e-8){
   if(low>0||high<0)return null;
   continue;
  }
  bottom=Math.max(bottom,(ay>0?low:high)/ay);
  top=Math.min(top,(ay>0?high:low)/ay);
  if(top<=bottom)return null;
 }
 return {bottom:part.y+bottom,top:part.y+top};
}

export const DASH_PAD_SECONDS=1;
export const DASH_PAD_ACCELERATION=15;
export const dashPadBonus=maxSpeed=>Math.min(7,maxSpeed*.25);

export function dashPadCrossed(pad,before,after){
 return crossesRoadPart(pad,before,after,0,.38);
}

export function itemBoxCrossed(box,before,after){
 if(Math.hypot(after.x-before.x,after.y-before.y,after.z-before.z)<.0001)return false;
 return crossesRoadPart(box,before,after,.35,.72,true);
}

function crossesRoadPart(pad,before,after,center,height,allowInside=false){
 const slope=pad.roadSlope??{x:0,z:0};
 const offset=point=>{
  const x=point.x-pad.x,z=point.z-pad.z;
  return [x,z,point.y-pad.y-x*slope.x-z*slope.z-center];
 };
 const from=offset(before),to=offset(after),extent=[pad.w/2,pad.d/2,height];
 if(!allowInside&&from.every((value,i)=>Math.abs(value)<=extent[i]))return false;
 let enter=0,exit=1;
 for(const [i,half] of extent.entries()){
  const delta=to[i]-from[i];
  if(Math.abs(delta)<1e-8){
   if(Math.abs(from[i])>half)return false;
   continue;
  }
  const first=(-half-from[i])/delta,last=(half-from[i])/delta;
  enter=Math.max(enter,Math.min(first,last));
  exit=Math.min(exit,Math.max(first,last));
  if(enter>exit)return false;
 }
 return true;
}

const ITEM_BOX_RESPAWN_SECONDS=3;

export function itemBoxReady(game,box,time=game.time){
 return (game.itemBoxReadyAt.get(box.id)??0)<=time;
}

export function collectDashItem(game,racer,box,before,after,time){
 if(racer.heldItem||!itemBoxReady(game,box,time)||!itemBoxCrossed(box,before,after))return false;
 racer.heldItem='dash';
 racer.itemPickedAt=time;
 game.itemBoxReadyAt.set(box.id,time+ITEM_BOX_RESPAWN_SECONDS);
 return true;
}

export function useDashItem(racer){
 if(racer.heldItem!=='dash')return;
 racer.heldItem=null;
 racer.dashPadTime=DASH_PAD_SECONDS;
}
