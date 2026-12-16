export const FLOOR_PRESETS={floor:'ふつうの床・１マス',floorHalf:'ハーフの床・半マス',floorQuarter:'小さな正方形の床・４分の１マス'};
export const floorPresetKey=o=>o.floorQuarter?'floorQuarter':o.floorHalf?'floorHalf':'floor';
export const narrowWall=o=>o.wallHalf==='halfVertical'||o.wallHalf==='quarterWall';
export const shortWall=o=>o.wallHalf==='halfHorizontal'||o.wallHalf==='quarterWall';
export const ROOF_SHELL_RATIO=1/12;
export const ROOF_PRESETS={roof:'小さな三角屋根・１マス',roofSlope:'ななめの屋根',gableLeft:'屋根の三角かべ・左がひくい',gableRight:'屋根の三角かべ・右がひくい'};
export const RAMP_PRESETS={ramp:'まっすぐのスロープ',inner:'角のスロープ・うちがわ',outer:'角のスロープ・そとがわ'};
export const STAIR_STEPS=10;

export function stairHeightAt(o,x,z){
 const angle=(o.rotation||0)*Math.PI/180,depth=(o.rotation||0)%180===90?o.w:o.d;
 const along=Math.sin(angle)*(x-o.x)+Math.cos(angle)*(z-o.z);
 const index=Math.max(0,Math.min(STAIR_STEPS-1,Math.floor((.5-along/depth)*STAIR_STEPS)));
 return o.y+(index+1)*o.h/STAIR_STEPS;
}

export function stairSolids(o){
 const angle=(o.rotation||0)*Math.PI/180,sine=Math.round(Math.sin(angle)),cosine=Math.round(Math.cos(angle));
 const depth=(sine?o.w:o.d)/STAIR_STEPS;
 return Array.from({length:STAIR_STEPS},(_,i)=>{
  const along=(STAIR_STEPS/2-i-.5)*depth;
  return {id:o.id+':step:'+i,type:'floor',sourceBlockId:o.id,x:o.x+sine*along,z:o.z+cosine*along,
   y:o.y,w:sine?depth:o.w,d:sine?o.d:depth,h:(i+1)*o.h/STAIR_STEPS};
 });
}
export const FENCE_PRESETS={wall:'ふつうのかべ',diagonal:'ななめのかべ・１マス',halfVertical:'たてハーフ・はばが半分',halfHorizontal:'よこハーフ・高さが半分',quarterWall:'小さなかべ・はばも高さも半分',fence:'さく・かべと同じ高さ',fenceHalf:'さく・半分の高さ',fenceHalfWidth:'ハーフのさく・はばが半分',fenceHalfWidthLow:'ひくいハーフのさく・はばが半分'};
export function configureBuildingPart(o,key){
 if(o.type==='floor'){
  const half=key==='floorHalf',quarter=key==='floorQuarter',turned=(o.rotation||0)%180===90;
  if(half)o.floorHalf=true;else delete o.floorHalf;
  if(quarter)o.floorQuarter=true;else delete o.floorQuarter;
  o.w=quarter||half&&!turned?2:4;o.d=quarter||half&&turned?2:4;
 }
 if(o.type==='ramp'){if(key==='inner'||key==='outer')o.rampStyle=key;else delete o.rampStyle;}
 if(o.type==='roof'){if(key==='roofSlope'){o.roofStyle='slope';o.h=3;}else delete o.roofStyle;}
 if(o.type==='wall'){delete o.wallStyle;delete o.wallHalf;delete o.wallGable;const turned=(o.rotation||0)%180===90,width=['halfVertical','quarterWall','fenceHalfWidth','fenceHalfWidthLow'].includes(key)?2:4;o.w=turned?.25:width;o.d=turned?width:.25;o.h=['fenceHalf','halfHorizontal','quarterWall','fenceHalfWidthLow'].includes(key)?1.5:3;
  if(key==='fenceHalfWidth'||key==='fenceHalfWidthLow'){o.wallStyle=key==='fenceHalfWidthLow'?'fenceHalf':'fence';o.wallHalf='halfVertical';}if(key==='diagonal'){o.wallStyle='diagonal';o.w=o.d=4;}if(key==='fence'||key==='fenceHalf')o.wallStyle=key;if(['halfVertical','halfHorizontal','quarterWall'].includes(key))o.wallHalf=key;if(['gableLeft','gableRight'].includes(key))o.wallGable=key;
 }return o;
}
export function validArchitecture(o){return (o.floorQuarter===undefined||o.floorQuarter===true&&o.type==='floor'&&!o.floorHalf&&o.w===2&&o.d===2)&&(o.floorHalf===undefined||o.type==='floor'&&o.floorHalf===true&&Math.abs(o.w-((o.rotation||0)%180===90?4:2))<.001&&Math.abs(o.d-((o.rotation||0)%180===90?2:4))<.001)&&(o.rampStyle===undefined||o.type==='ramp'&&['inner','outer'].includes(o.rampStyle))&&(o.wallStyle===undefined||o.type==='wall'&&['fence','fenceHalf','diagonal'].includes(o.wallStyle)&&!(o.wallStyle==='diagonal'&&(o.wallHalf!==undefined||o.wallGable!==undefined||Math.abs(o.w-4)>.001||Math.abs(o.d-4)>.001)))&&(o.roofStyle===undefined||o.type==='roof'&&o.roofStyle==='slope')&&(o.wallGable===undefined||o.type==='wall'&&['gableLeft','gableRight'].includes(o.wallGable)&&o.wallStyle===undefined&&o.wallHalf===undefined)&&(o.wallHalf===undefined||o.type==='wall'&&['halfVertical','halfHorizontal','quarterWall'].includes(o.wallHalf)&&(o.wallStyle===undefined||o.wallHalf==='halfVertical'&&['fence','fenceHalf'].includes(o.wallStyle)));}
export function architectureIcon(key){
 let shape='';
 if(key==='floor'||key==='floorHalf')shape=key==='floor'?'<path d="M8 40L42 18L76 40L42 62Z" fill="#c99d6c"/><path d="M8 40V46L42 68L76 46V40M42 62V68"/>':'<path d="M8 40L42 18L76 40L42 62Z" stroke-dasharray="4 3" stroke="#b9af9f"/><path d="M8 40L25 29L59 51L42 62Z" fill="#c99d6c"/><path d="M8 40V46L42 68L59 57V51M42 62V68"/>';
 else if(key==='floorQuarter')shape='<path d="M8 40L42 18L76 40L42 62Z" stroke-dasharray="4 3" stroke="#b9af9f"/><path d="M25 51L42 40L59 51L42 62Z" fill="#c99d6c"/><path d="M25 51V57L42 68L59 57V51M42 62V68"/>';
 else if(key==='quarterWall')shape='<rect x="10" y="12" width="64" height="44" stroke-dasharray="4 3" stroke="#b9af9f"/><rect x="10" y="34" width="32" height="22" fill="#d8b587"/>';
 else if(key==='roofSlope')shape='<path d="M10 48L59 12L75 23L26 59Z" fill="#ac8270"/><path d="M10 48V54L26 64V59M26 64L75 28V23"/>';
 else if(key==='roof')shape='<path d="M10 48L42 12L74 48Z" fill="#ac8270"/>';
 else if(key==='gableLeft'||key==='gableRight')shape=key==='gableLeft'?'<path d="M10 58L74 12V58Z" fill="#d8b587"/>':'<path d="M10 12L74 58H10Z" fill="#d8b587"/>';
 else if(key==='diagonal')shape='<path d="M12 52L64 12L72 17L20 57Z" fill="#d8b587"/><path d="M12 52V25L64 0V12M20 57V30L72 5V17"/><path d="M12 25L20 30L72 5L64 0Z" fill="#eed5ae"/>';
 else if(key==='wall')shape='<rect x="10" y="12" width="64" height="44" fill="#d8b587"/><path d="M10 27H74M10 42H74M30 12V27M54 27V42M30 42V56"/>';
 else if(key==='halfVertical'||key==='halfHorizontal')shape=`<rect x="10" y="12" width="64" height="44" stroke-dasharray="4 3" stroke="#b9af9f"/><rect x="10" y="${key==='halfHorizontal'?34:12}" width="${key==='halfVertical'?32:64}" height="${key==='halfHorizontal'?22:44}" fill="#d8b587"/>`;
 else if(key==='stairs')shape='<path d="M14 56H66V17H56V26H46V36H35V46H25V54H14Z" fill="#a7a4af"/>';
 else if(['ramp','inner','outer'].includes(key))shape=key==='ramp'?'<path d="M14 56L68 18V56Z" fill="#8dc5bc"/>':key==='outer'?'<path d="M12 56L40 14L72 56Z" fill="#8dc5bc"/><path d="M40 14V56"/>':'<path d="M12 16L40 38L72 16V56H12Z" fill="#8dc5bc"/><path d="M40 38V56"/>';
 else if(key==='fenceHalfWidth'||key==='fenceHalfWidthLow')shape=`<rect x="10" y="12" width="64" height="44" stroke-dasharray="4 3" stroke="#b9af9f"/><g transform="translate(0 ${key==='fenceHalfWidthLow'?24:0}) scale(1 ${key==='fenceHalfWidthLow'?.6:1})"><path d="M14 14V58M21 14V58M28 14V58M35 14V58M42 14V58M10 26H46M10 46H46" stroke-width="4"/></g>`;
 else if(key.startsWith('fence'))shape=`<g transform="translate(0 ${key==='fenceHalf'?24:0}) scale(1 ${key==='fenceHalf'?.6:1})"><path d="M14 14V58M28 14V58M42 14V58M56 14V58M70 14V58M10 26H74M10 46H74" stroke-width="5"/></g>`;
 else {const window=key.startsWith('window'),glass=key.startsWith('glass'),single=['key','swing','frame','glassSwing'].includes(key),wide=['fusuma','glassFusuma'].includes(key),frame=key==='frame'||key==='windowFrame';shape=`<rect x="${wide?4:12}" y="10" width="${wide?76:60}" height="48" fill="#e1c59e" stroke-width="4"/><rect x="${wide?9:single?16:18}" y="${window?21:15}" width="${wide?66:single?24:48}" height="${window?26:40}" fill="${frame?'#eef4fa':window||glass?'#b6dfef':key==='fusuma'?'#fff9e9':'#b58b66'}"/>${!frame&&!single?(wide?'<path d="M25 16V54M42 16V54M59 16V54"/>':'<path d="M42 16V54"/>'):''}${['doubleSlide','fusuma','slide','keyslide','glassSlide','glassFusuma'].includes(key)?'<path d="M18 34H32m15 0h15M28 30l4 4-4 4m30-8 4 4-4 4"/>':['double','windowSwing','glassDouble'].includes(key)?'<path d="M34 29l-7 5 7 5m16-10 7 5-7 5"/>':''}`;}
 return `<svg viewBox="0 0 84 68" aria-hidden="true"><g stroke="#756654" stroke-width="2" stroke-linejoin="round" fill="none">${shape}</g></svg>`;
}

export function fenceSolids(o){
 const turned=(o.rotation||0)%180===90,width=turned?o.d:o.w,depth=turned?o.w:o.d,parts=[];
 const add=(x,y,w,h)=>parts.push({...o,type:'box',id:o.id+':bar:'+parts.length,sourceBlockId:o.id,wallStyle:undefined,open:false,x:o.x+Math.round(Math.cos((o.rotation||0)*Math.PI/180))*x,z:o.z-Math.round(Math.sin((o.rotation||0)*Math.PI/180))*x,y:o.y+y,w:turned?depth:w,d:turned?w:depth,h});
 const count=Math.max(1,Math.round(width/.5));for(let i=0;i<=count;i++)add(-width/2+.1+(width-.2)*i/count,0,.16,o.h);for(const y of [.25,.75])add(0,o.h*y-.07,width,.14);return parts;
}

export const DIAGONAL_THICKNESS=.25;
export const isDiagonal=o=>o?.type==='wall'&&o.wallStyle==='diagonal';
export function diagonalPolygon(o){
 const t=DIAGONAL_THICKNESS/Math.SQRT2/4,points=[[-.5,-.5],[-.5,-.5+t],[.5-t,.5],[.5,.5],[.5,.5-t],[-.5+t,-.5]],turned=(o.rotation||0)%180===90;
 return points.map(([x,z])=>[o.x+(turned?z:x)*o.w,o.z+(turned?-x:z)*o.d]);
}
export function diagonalInterval(o,axis,other,radius=0){
 const sign=(o.rotation||0)%180===90?-1:1,otherKey=axis==='x'?'z':'x',center=o[axis]+sign*(other-o[otherKey]),band=DIAGONAL_THICKNESS/Math.SQRT2+Math.SQRT2*radius;
 if(Math.abs(other-o[otherKey])>(otherKey==='x'?o.w:o.d)/2+radius)return [Infinity,-Infinity];
 const half=(axis==='x'?o.w:o.d)/2+radius;return [Math.max(o[axis]-half,center-band),Math.min(o[axis]+half,center+band)];
}
export function diagonalContains(o,x,z,radius=0){const [lo,hi]=diagonalInterval(o,'x',z,radius);return x>=lo&&x<=hi;}
export function diagonalDistance(o,point){
 if(diagonalContains(o,point.x,point.z))return 0;const polygon=diagonalPolygon(o);let best=Infinity;
 for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((point.x-a[0])*dx+(point.z-a[1])*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(point.x-a[0]-t*dx,point.z-a[1]-t*dz));}return best;
}
export function footprintsIntersect(a,b,margin=.015){
 const polygon=o=>isDiagonal(o)?diagonalPolygon(o):[[o.x-o.w/2,o.z-o.d/2],[o.x+o.w/2,o.z-o.d/2],[o.x+o.w/2,o.z+o.d/2],[o.x-o.w/2,o.z+o.d/2]],pa=polygon(a),pb=polygon(b);
 for(const p of [pa,pb])for(let i=0;i<p.length;i++){const next=p[(i+1)%p.length],dx=next[0]-p[i][0],dz=next[1]-p[i][1],len=Math.hypot(dx,dz),project=q=>(q[0]*dz-q[1]*dx)/len,aa=pa.map(project),bb=pb.map(project);if(Math.min(...aa)>=Math.max(...bb)-margin||Math.min(...bb)>=Math.max(...aa)-margin)return false;}return true;
}

// Each half floor covers two quarter-cell tiles. Earlier parts own shared faces.
export function halfFloorTiles(o){return [-1,1].map((side,index)=>({index,x:o.x+((o.rotation||0)%180===90?side:0),z:o.z+((o.rotation||0)%180===90?0:side)}));}
const floorTileKey=(o,t)=>[Math.round(t.x),Math.round(t.z),Math.round(o.y*1000),Math.round(o.h*1000)].join(':');
export function halfFloorMasks(objects){
 const occupied=new Set(),masks=new Map();
 for(const o of objects){if(!o.floorHalf||o.hidden||o.collected)continue;let mask=0;for(const tile of halfFloorTiles(o)){const key=floorTileKey(o,tile);if(!occupied.has(key))mask|=1<<tile.index;occupied.add(key);}masks.set(o.id,mask);}return masks;
}
export function halfFloorMask(o,objects){
 const index=objects.findIndex(p=>p.id===o.id),earlier=index<0?objects:objects.slice(0,index),occupied=new Set();
 for(const p of earlier)if(p.floorHalf&&!p.hidden&&!p.collected)for(const tile of halfFloorTiles(p))occupied.add(floorTileKey(p,tile));
 return halfFloorTiles(o).reduce((mask,tile)=>mask|(occupied.has(floorTileKey(o,tile))?0:1<<tile.index),0);
}

export function fencePresetKey(o){return o.wallHalf==='halfVertical'&&['fence','fenceHalf'].includes(o.wallStyle)?o.wallStyle==='fenceHalf'?'fenceHalfWidthLow':'fenceHalfWidth':o.wallHalf||o.wallStyle;}
