import {courseStart,roadSegmentStyle,savedRoadPath} from './road3d.js?v=20261216l';
import {GROUND_TEXTURES,groundTextureColor,textureChoices} from './block-textures3d.js?v=20261216l';
import {createChoiceControl} from './choices3d.js?v=20261201k';
import {MAX_PARTS} from './limits3d.js?v=20261216c';
import {worldSize,coordinateLimit,WORLD_SIZES,resizeReason,spawnReason} from './world3d.js?v=20261202a';
import {setReadingText} from './readings3d.js?v=20261201k';
import {validTerrain,terrainHasWater,terrainHeight,TERRAIN_STEP} from './terrain3d.js?v=20261216c';
function drawMapTerrain(ctx,project,at,half,size){
 if(!project.terrain)return;
 const step=TERRAIN_STEP/2;
 for(let z=-half;z<half;z+=step)for(let x=-half;x<half;x+=step){
  const y=terrainHeight(project.terrain,x+step/2,z+step/2);
  if(Math.abs(y)<.1)continue;
  ctx.fillStyle=terrainHasWater(project.terrain,project.water,x+step/2,z+step/2)?'#63adc5':y<0?'#9cad98':'#a1c18f';
  ctx.fillRect(at(x),at(z),step/size*512+.35,step/size*512+.35);
 }
}
function drawMapRoads(ctx,roads,at,size){
 ctx.strokeStyle='#495571';
 for(const road of roads){
  const path=savedRoadPath(road,true);
  if(!path.length)continue;
  let width=roadSegmentStyle(road,path[1]?.incomingSegment).width;
  ctx.lineWidth=Math.max(2,width/size*512);
  ctx.beginPath();ctx.moveTo(at(path[0].x),at(path[0].z));
  for(let i=1;i<path.length;i++){
   const point=path[i],next=roadSegmentStyle(road,point.incomingSegment).width;
   if(next!==width){
    ctx.stroke();width=next;ctx.lineWidth=Math.max(2,width/size*512);
    ctx.beginPath();ctx.moveTo(at(path[i-1].x),at(path[i-1].z));
   }
   ctx.lineTo(at(point.x),at(point.z));
  }
  ctx.stroke();
 }
}
export function createWorldUI(api){
 const dialog=document.createElement('dialog');dialog.id='world-dialog3';
 const title=document.createElement('h2'),label=document.createElement('div'),sizes=createChoiceControl(),note=document.createElement('p'),canvas=document.createElement('canvas'),status=document.createElement('p'),actions=document.createElement('div'),groundOptions=document.createElement('div');
 const header=document.createElement('div'),tabs=document.createElement('div'),body=document.createElement('div');
 const mapView=document.createElement('section'),settings=document.createElement('section'),canvasFrame=document.createElement('div');
 const mapTab=document.createElement('button'),settingsTab=document.createElement('button');
 const resizeStatus=document.createElement('p');resizeStatus.setAttribute('role','status');resizeStatus.hidden=true;
 header.className='world-map-header';tabs.className='seg';body.className='world-map-body';
 mapView.className='world-map-view';settings.className='world-map-settings';canvasFrame.className='world-map-canvas';
 mapView.id='world-map-view3';settings.id='world-map-settings3';
 mapTab.type=settingsTab.type='button';mapTab.setAttribute('aria-controls',mapView.id);settingsTab.setAttribute('aria-controls',settings.id);
 setReadingText(mapTab,'場所をえらぶ');setReadingText(settingsTab,'ひろさ・もよう');
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','マップの画面');
 tabs.append(mapTab,settingsTab);header.append(title,tabs);
 setReadingText(title,'マップ');setReadingText(label,'ひろさ ');sizes.setAttribute('aria-label','マップのひろさ');WORLD_SIZES.forEach(n=>sizes.add(new Option(`${n}m × ${n}m`,n)));label.append(sizes);
 setReadingText(note,`部品は${MAX_PARTS}こまで。マップをひろげても部品の上限はおなじだよ。`);
 canvas.width=512;canvas.height=512;canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','マップ。タップまたは矢印キーで場所をえらぶ');
 canvasFrame.append(canvas);mapView.append(canvasFrame,status);settings.append(label,resizeStatus,groundOptions,note);body.append(mapView,settings);
 let point={x:0,z:0};
 function draw(){const p=api.getProject(),size=worldSize(p),half=size/2,ctx=canvas.getContext('2d'),at=v=>(v+half)/size*512;ctx.fillStyle=groundTextureColor(p.groundTexture);ctx.fillRect(0,0,512,512);drawMapTerrain(ctx,p,at,half,size);ctx.strokeStyle='#c7d2dc';const step=size<=60?4:size/12;for(let n=-half;n<=half;n+=step){ctx.beginPath();ctx.moveTo(at(n),0);ctx.lineTo(at(n),512);ctx.moveTo(0,at(n));ctx.lineTo(512,at(n));ctx.stroke();}drawMapRoads(ctx,p.roads||[],at,size);ctx.lineWidth=1;for(const o of p.objects){ctx.fillStyle=o.type==='enemy'?'#ce6870':'#758aab';ctx.fillRect(at(o.x-o.w/2),at(o.z-o.d/2),Math.max(3,o.w/size*512),Math.max(3,o.d/size*512));}ctx.fillStyle='#198b6e';ctx.beginPath();const start=courseStart(p);ctx.arc(at(start.x),at(start.z),6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e46c22';ctx.lineWidth=2;ctx.beginPath();ctx.arc(at(point.x),at(point.z),9,0,Math.PI*2);ctx.moveTo(at(point.x)-13,at(point.z));ctx.lineTo(at(point.x)+13,at(point.z));ctx.moveTo(at(point.x),at(point.z)-13);ctx.lineTo(at(point.x),at(point.z)+13);ctx.stroke();ctx.lineWidth=1;setReadingText(status,`えらんだ場所 X ${point.x} / Z ${point.z}　みどり：スタート${p.template==='car'&&!p.carStart&&p.roads?.length?'（さいしょのどうろ）':''}`);}
 function choose(x,z){const limit=Math.floor(coordinateLimit(api.getProject())/4)*4;point={x:Math.max(-limit,Math.min(limit,Math.round(x/4)*4)),z:Math.max(-limit,Math.min(limit,Math.round(z/4)*4))};draw();}
 canvas.onpointerdown=e=>{e.preventDefault();const r=canvas.getBoundingClientRect(),size=worldSize(api.getProject());choose((e.clientX-r.left)/r.width*size-size/2,(e.clientY-r.top)/r.height*size-size/2);};
 canvas.onkeydown=e=>{const d={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key];if(d){e.preventDefault();choose(point.x+d[0],point.z+d[1]);}};
 sizes.onchange=()=>{const p=api.getProject(),size=Number(sizes.value),reason=resizeReason(p,size)||(!validTerrain(p.terrain,size)||!validTerrain(p.water,size,[1])?'外にはみ出す地形を、さきに平らにもどそう。':'');resizeStatus.hidden=!reason;setReadingText(resizeStatus,reason);if(reason){sizes.value=worldSize(p);return;}api.resize(size);choose(point.x,point.z);};
 function button(text,action){const b=document.createElement('button');setReadingText(b,text);b.onclick=action;actions.append(b);return b;}
 const focusButton=button('この場所を見る',()=>{api.focus(point);dialog.close();});
 focusButton.className='primary';
 const spawnButton=button('ここをスタートにする',()=>{
  const project=api.getProject(),reason=spawnReason(project,point.x,point.z)||
   (terrainHasWater(project.terrain,project.water,point.x,point.z)?'水のない土地をえらぼう':'');
  if(reason){setReadingText(status,reason);return;}api.spawn(point);draw();
 });button('とじる',()=>dialog.close());actions.className='map-actions';
 function showMap(open){
  mapView.hidden=!open;settings.hidden=open;
  focusButton.hidden=!open;spawnButton.hidden=!open||(api.getProject().template==='car'&&!!api.getProject().roads?.length);
  mapTab.setAttribute('aria-pressed',String(open));settingsTab.setAttribute('aria-pressed',String(!open));
 }
 mapTab.onclick=()=>showMap(true);settingsTab.onclick=()=>showMap(false);
 dialog.append(header,body,actions);document.body.append(dialog);
 document.querySelector('#map3').onclick=()=>{api.beforeOpen();const project=api.getProject();groundOptions.replaceChildren(textureChoices(project.groundTexture||'plain',texture=>{api.changeGroundTexture(texture);draw();},undefined,'じめんのもよう',GROUND_TEXTURES));sizes.value=worldSize(project);resizeStatus.hidden=true;const current=api.center();choose(current.x,current.z);showMap(true);dialog.showModal();};
}
