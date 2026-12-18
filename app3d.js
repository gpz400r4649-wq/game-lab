import {installGarage,vehiclePicker} from './garage3d.js?v=20261218f';
import {chaseFrame,performanceFor,families} from './vehicle3d.js?v=20261218g';
import {installCollection} from './collection-ui3d.js?v=20261218d';
import {courseInfo} from './grand-prix3d.js?v=20261218d';
import {createTrialGhost} from './trial-ghost3d.js?v=20261218d';
import {raceOptions,bestRun} from './race-play3d.js?v=20261218d';
import {paintTerrain,sculptTerrain,legacyTerrainWater,terrainHasWater,terrainHeight} from './terrain3d.js?v=20261216c';
import {createCarTemplate,riverTownBridgeState} from './car-templates3d.js?v=20261216l';
import {createRoadNetwork} from './road-network3d.js?v=20261216l';
import {createTerrainView} from './terrain-view3d.js?v=20261216l';
import {createCarAudio} from './car-audio3d.js?v=20261119g';
import {alignRoadEndpoints,courseStart,nearestRoad,roadTerrainConflicts} from './road3d.js?v=20261216l';
import {createRoadView} from './road-model3d.js?v=20261216l';
import {createRoadEditor} from './road-ui3d.js?v=20261216l';
import {createCarPreview,createLapGateView,disposeCarModel,makeCarModel,makeDriverView,updateCarModel,updateDriverView,makeRaceGateModel,updateRaceGateModel,updateRaceGateNumber,makeTrafficSignal,updateTrafficSignal} from './race-model3d.js?v=20261218d';
import {CAR_BODY_REFERENCES,SHARED_BIKE_REFERENCE,CAR_BODY_STYLES,COMPACT_REAR_STYLES,CAR_PAINTS,CAR_WHEEL_COLORS,WHEEL_RECESS_LEVELS,CAR_TIRE_SIZES,CAR_TIRE_STYLES,CAR_SPOKE_WIDTHS,CAR_TUNING,DEFAULT_CAR_APPEARANCE,DEFAULT_CAR_TUNING,carDimensions,carSpokeLayout,carTireAppearance,carTurnRadius,isTrackedCarBody,usesTankWheels,RACE_LAP_OPTIONS,RACE_ENDPOINT_LABELS,fitRaceGate,lapCircuit,orderedRaceGates,raceEndpoint,raceGateHeading,reverseLapGate,turnRaceGate,updateRoadGateWidths} from './race3d.js?v=20261218d';
import {assemblyCandidate,assemblyCopies,saveAssembly,temporarySpawn} from './assembly3d.js?v=20261216l';
import {createSupplyUI,createSupplyView} from './supply-ui3d.js?v=20261216l';
import {FURNITURE_PRESETS,configureFurniture,isFurniture} from './furniture3d.js?v=20261119d';
import {furnitureGeometry,makeFurnitureModel} from './furniture-model3d.js?v=20261119d';
import {stringifyStoredProject,parseStoredProject} from './project-storage3d.js?v=20261216c';
import {halfFloorMask,isDiagonal} from './architecture3d.js?v=20261216j';
import {prepareEnemyDropWeapon} from './enemy-loot3d.js?v=20261216l';
import {createPlayerRulesUI} from './player-rules-ui3d.js?v=20261201k';
import {fencePresetKey,floorPresetKey,FLOOR_PRESETS,configureBuildingPart,FENCE_PRESETS,RAMP_PRESETS,ROOF_PRESETS} from './architecture3d.js?v=20261216j';
import {makeHalfFloorGeometries,makeDiagonalWallGeometry,makeCornerRampGeometry,makeFenceModel,fenceGeometry,makeRoofSlopeGeometry,makeGableGeometry,makeStairsGeometry} from './architecture-model3d.js?v=20261216j';
import {createChoiceControl,enhanceChoiceControl} from './choices3d.js?v=20261201k';
import {groupSteps,groupCandidate,commitGroup,copyGroupNearby,matchingTextureParts,applyGroupTexture} from './group-edit3d.js?v=20261216l';
import {initializeCharacterDefaults,synchronizeCharacterDefaults,inheritNewCharacter} from './character-defaults3d.js?v=20261216l';
import {nearbyActor,trade,companionsAt} from './actor3d.js?v=20261216l';
import {giveAllyGun,giftableGun,recruitTarget,allyAttackDistance} from './ally3d.js?v=20261216l';
import {createEditHistory} from './history3d.js?v=20261216c';
import {makeDoorModel,updateDoorModel} from './door-model3d.js?v=20261119d';
import {enemyEditHeight,createFloorRangeView} from './floor-edit3d.js?v=20261119d';
import {createPatrolOverlay} from './patrol-ui3d.js?v=20261216l';
import {stageRangePointer} from './stage-range3d.js?v=20261216l';
import {createEnemyMessages} from './enemy-messages3d.js?v=20261216l';
import {createPlayRanges} from './play-ranges3d.js?v=20261216l';
import {closeLiveRangeEditor,isLiveRangeEditing} from './enemy-range-ui3d.js?v=20261216l';
import {dragCandidate} from './editor-drag3d.js?v=20261216l';
import {rangeWorldCells,enemyYaw,defaultEnemyRanges,MOVE_MAX_CELLS} from './enemy-range3d.js?v=20261216l';
import {ROBOT_BARREL,TPS_GUN_MOUNT} from './muzzle3d.js?v=20261216g';
import {DOOR_PRESETS,configureDoor,doorInteraction,isSlidingDoor,nearbyDoor} from './doors3d.js?v=20261119d';
import {appearanceFor,scopeZoomFor} from './appearance3d.js?v=20261216g';
import {makeGunModel,applyFPSGunPose,worldGunMuzzle} from './gun-model3d.js?v=20261216g';
import {CITY_TOP_PITCH,CITY_ANGLE_PITCH,DEFAULT_PLAY_PITCH,cityRouteView,cityZoomLimit,recenterCarCamera,editorViewFromPlay,moveEditorCamera,createEditorNavigation} from './editor-camera3d.js?v=20261216c';
import {blockTexture,blockTextureGeometry,blockTextureMap,canTextureBlock,groundTextureMap,openTexturePicker,setBlockTexture,tileGroundTexture} from './block-textures3d.js?v=20261216l';
import {createStructureRenderer,isBatchedStructure} from './structure-render3d.js?v=20261216l';
import {COURSE_PART_TYPES,MAX_PARTS,MAX_PROJECT_BYTES,MAX_BUILD_Y,MAX_CAR_ELEVATION} from './limits3d.js?v=20261216c';
import {DASH_PAD_SECONDS,RACE_ITEM_NAMES,itemBoxReady,roadPartNormal} from './road-part3d.js?v=20261218b';
import {worldSize,worldHalf,coordinateLimit} from './world3d.js?v=20261119d';
import {createWorldUI} from './world-ui3d.js?v=20261216n';
import {configureNumericInput} from './numeric3d.js?v=20261119d';
import {setReadingText,applyReadings,kanaText} from './readings3d.js?v=20261201k';
import {installGameTouchGuard,bindHeldButton,bindGameAction,createCarControls,createGamePageMode} from './input3d.js?v=20261209h';
import {actionsFor} from './events3d.js?v=20261216l';
import {LIMITS,DESTRUCTIBLE_TYPES} from './weapons3d.js?v=20261216j';
import {rotatePiece,BUILD_TYPES,placement,GRID_PARTS,snapEditorPiece,topAt,editorPlacementReason,editorPlacementBlocker,blockPlacement,facingBuildRotation} from './building3d.js?v=20261216l';
import {createToolsUI} from './tools3d.js?v=20261216l';
import * as T from './vendor/three.module.min.js';
import {enemyWeapon,PARTS,BEHAVIORS,clamp,part,fresh3D,validate3D,create3D,step3D,solids,conditionMet,nearbyChair} from './engine3d.js?v=20261218d';
import {TOWN_PARTS,addTownStroke,configureTownPart,fitTownPart,isTownLotKind,refitTownParts,townLots,townPlacementReason,townRoadEntrances} from './town3d.js?v=20261216l';
import {createTownView,makeTownModel} from './town-model3d.js?v=20261218d';
import {advanceTownPreview,createCourseHeadingQuery,planRaceRoadRepairs,refreshTownPreview,raceRoadBreak,raceStandings,townRaceRank} from './town-traffic3d.js?v=20261218d';
import {createTownTrafficMap} from './town-traffic-map3d.js?v=20261216l';
import {installTownUI,renderRivalSettings} from './town-ui3d.js?v=20261218a';
import {createWorkshop,confirmReplace} from './workshop3d.js?v=20261216n';
document.querySelectorAll('.setting-choices').forEach(enhanceChoiceControl);
const $=s=>document.querySelector(s),view=$('#viewport');
const seatButton=$('#use-seat3');
let seatPressed=false;
const launchParams=new URLSearchParams(location.search),loadingScreen=$('#loading');
const carTemplate=launchParams.get('template')==='car';
const checkCarStartup=carTemplate&&launchParams.get('check3d')==='1';
loadingScreen.dataset.phase='ページの準備';
const KEY=carTemplate?'tsukuru-lab-3d-car-v1':'tsukuru-lab-3d-v1';
if(carTemplate){
 document.documentElement.classList.add('car-workshop');document.title='つくるラボ — 3Dくるまづくり';
 $('#edition3').textContent='3Dくるまづくり';
 const link=$('#template-link3');link.href='3d.html';link.textContent='3D版へ';
}
let enemyRangeView='attackRange';
let terrainTool='hill',terrainStroke=null,terrainRadius=0,terrainStrength=6;
let courseHeadingForPlacement=null;
let cupDraft=null,collection;
let project=fresh3D(carTemplate?'car':undefined),selected=null,tool='select',doorPreset='key',raceGateRole='',placementTexture='plain',piecePresets={box:'box',floor:'floor',wall:'wall',ramp:'ramp',roof:'roof'},weaponPresetId='@random',mode='edit',perspective='tps',game=null,yaw=0,pitch=DEFAULT_PLAY_PITCH,editYaw=.55,editPitch=.7,editDistance=30,editTarget=new T.Vector3(0,0,0),stick={x:0,z:0},keys=new Set(),fireHeld=false,firePressed=false,jumpPressed=false,doorPressed=false,look=null,saveTimer,toastTimer,lastTime=0;
if(checkCarStartup)project.title='動作確認用のくるまコース';
const carControls=carTemplate?createCarControls({
 stick:$('#car-stick3'),thumb:$('#car-stick3 .edit-stick-thumb'),accelerator:$('#car-accelerator3'),
 brake:$('#car-brake3'),reverse:$('#car-reverse3')
}):null;
let carCameraReturning=false;
let townObserving=false,followedTownCar=null;
let townPreview=null,townRate=0,townPreviewKey=null,townPreviewDirty=true;
let townTrafficMapEnabled=true;
let driftHeld=false;
let raceItemPressed=false;
const raceItemButton=$('#car-item3');
const raceItemLabel=raceItemButton.querySelector('span');
bindGameAction(raceItemButton,()=>{raceItemPressed=true;});
const driftButton=$('#car-drift3');
const resetDrift=carTemplate?bindHeldButton(driftButton,()=>{driftHeld=true;},event=>{
 driftHeld=false;
 if(event?.type!=='pointerup'&&game?.car)game.car.driftCharge=game.car.driftGrace=0;
}):()=>{};
if(carTemplate){
 $('#fps3').textContent='うんてんせき';
 $('#tps3').textContent='うしろから';
}
let commonPreview=null,commonCamera=null,stageExtra=null,testSpawn=null;
const carSoundButton=$('#car-sound3');
const carSoundLabel=carSoundButton.querySelector('b');
function showCarSound(enabled){
 carSoundButton.setAttribute('aria-pressed',String(enabled));
 carSoundLabel.textContent=enabled?'オン':'オフ';
}
const carAudio=createCarAudio(loadFailed=>{
 showCarSound(false);
 if(loadFailed)toast('エンジンのおとをならせませんでした');
});
carSoundButton.addEventListener('click',()=>{
 if(mode!=='play'||!game?.car||game.state!=='playing'||document.hidden)return;
 if(carAudio.enabled)carAudio.stop();
 else if(carAudio.start())showCarSound(true);
 else toast('エンジンのおとをならせませんでした');
});
carSoundButton.addEventListener('keydown',event=>{
 if(event.key===' ')event.stopPropagation();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)carAudio.stop();});
window.addEventListener('pagehide',()=>carAudio.stop());
let multiSelect=false,groupMoving=false;const groupIds=new Set();
function editedObject(){return commonPreview||project.objects.find(o=>o.id===selected);}
function toast(s){setReadingText($('#toast3'),s);$('#toast3').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast3').classList.remove('show'),3200);}
function upgradeRoadConnections(p){
 const roads=alignRoadEndpoints(p.roads,p);
 if(roads===p.roads)return p;
 const objects=refitTownParts(updateRoadGateWidths(p.objects,p.roads,roads),roads,p);
 return {...p,roads,objects};
}
loadingScreen.dataset.phase='作品の読み込み';
try{const value=checkCarStartup?null:localStorage.getItem(KEY);if(value){const saved=validate3D(parseStoredProject(value));if((saved.template==='car')!==carTemplate)throw Error('さくひんの種類がちがいます');project=upgradeRoadConnections(saved);}}catch{toast('自動保存した3D作品を読み込めませんでした。ファイルからも読み込めます。');}
initializeCharacterDefaults(project,part);
const editHistory=createEditHistory(project);let restoringHistory=false;
loadingScreen.dataset.phase='スタート位置の準備';
$('#title3').value=project.title;{const start=courseStart(project);editTarget.set(start.x,start.y,start.z);}
loadingScreen.dataset.phase='3D表示の準備';
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor('#c9dce9');renderer.outputColorSpace=T.SRGBColorSpace;renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3Dステージ。編集時はマスや部品の面をタップして配置。プレイ時はドラッグで視点操作。');view.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#c9dce9');scene.fog=new T.Fog('#c9dce9',45,105);const camera=new T.PerspectiveCamera(65,1,.05,180);scene.add(new T.HemisphereLight(0xeaf7ff,0x748b9d,2.2));const sunlight=new T.DirectionalLight(0xffefda,2.5);sunlight.position.set(-12,22,12);scene.add(sunlight);
const syncLapGates=createLapGateView(scene);
const lapArrow=new T.Group(),lapEndMark=new T.Group();
lapArrow.add(new T.ArrowHelper(new T.Vector3(0,0,-1),new T.Vector3(0,0,-2),5,0x23a879,2,2.5));
const lapArrowHit=new T.Mesh(new T.BoxGeometry(3,1.5,5),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
lapArrowHit.position.z=-4.5;lapArrow.add(lapArrowHit);
lapArrow.visible=lapEndMark.visible=false;scene.add(lapArrow,lapEndMark);
let lapSetup=null;
const raceGapGuide=$('#race-gap-guide3'),raceGapJump=$('#race-gap-jump3');
const raceGapConnect=$('#race-gap-connect3');
let raceGapCache=null;
const roadView=carTemplate?createRoadView(scene):null;
const townView=carTemplate?createTownView(scene):null;
let roadEditor=null,townUI=null,townPreset='house';
let lotKind=null,lotSlots=[],lotsDirty=true;
const ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.MeshStandardMaterial({color:'#e2e8ed',roughness:.95}));ground.rotation.x=-Math.PI/2;scene.add(ground);const grid=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xc7d2dc}));grid.position.y=.008;scene.add(grid);const floorRangeView=createFloorRangeView(renderer,grid);
const terrainView=carTemplate?createTerrainView(scene):null;
const groundMeshes=()=>terrainView?.land.visible?[terrainView.land]:[ground];
let groundSize=0;
function updateWorld(){
 const size=worldSize(project),map=groundTextureMap(project.groundTexture);
 const raised=terrainView?.sync(project.terrain,project.roads,size/2,project.water,project.groundTexture);
 if(ground.material.map!==map){
  ground.material.map=map;ground.material.color.set(map?'white':'#e2e8ed');ground.material.needsUpdate=true;
 }
 ground.visible=!raised;grid.visible=!raised&&(!map||mode==='edit');
 if(size===groundSize)return;
 groundSize=size;ground.scale.set(size/60,size/60,1);groundOutline.scale.set(size/60,1,size/60);
 tileGroundTexture(ground.geometry,size,'y');
 const half=size/2,lines=[];
 for(let v=Math.ceil((-half-2)/4)*4+2;v<=half;v+=4)lines.push(v,0,-half,v,0,half,-half,0,v,half,0,v);
 grid.geometry.dispose();grid.geometry=new T.BufferGeometry();grid.geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3));
}

const groundOutline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(60,.1,60)),new T.LineBasicMaterial({color:0x9aaec4}));groundOutline.position.y=-.05;scene.add(groundOutline);
const spawnMark=new T.Mesh(new T.RingGeometry(.7,1,32),new T.MeshBasicMaterial({color:0x8a72d4,side:T.DoubleSide}));spawnMark.rotation.x=-Math.PI/2;spawnMark.position.set(project.spawn.x,.015,project.spawn.z);scene.add(spawnMark);
const objectsGroup=new T.Group(),bulletGroup=new T.Group();scene.add(objectsGroup,bulletGroup);const materials={box:new T.MeshStandardMaterial({color:'#91acbf',roughness:.8}),platform:new T.MeshStandardMaterial({color:'#b3a2d9',roughness:.65}),enemy:new T.MeshStandardMaterial({color:'#ef91a5',roughness:.6}),player:new T.MeshStandardMaterial({color:'#6ec3c0',roughness:.6}),dark:new T.MeshStandardMaterial({color:'#3f506b'}),white:new T.MeshStandardMaterial({color:'#f4f7ff'}),star:new T.MeshStandardMaterial({color:'#ffda72',emissive:'#a16e08',emissiveIntensity:.25}),bullet:new T.MeshBasicMaterial({color:'#f8e6a6'}),enemyBullet:new T.MeshBasicMaterial({color:'#f57c98'})};
const unitBox=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.09,7,5),starGeometry=new T.OctahedronGeometry(.45);
function box(parent,mat,x,y,z,w,h,d){const m=new T.Mesh(unitBox,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
function robot(material,armed=true){const group=new T.Group();box(group,material,0,1,0,.66,.72,.4);box(group,material,0,1.57,0,.6,.48,.48);box(group,materials.dark,0,1.59,-.25,.44,.17,.035);box(group,materials.white,-.12,1.6,-.275,.07,.07,.02);box(group,materials.white,.12,1.6,-.275,.07,.07,.02);const left=box(group,material,-.45,.94,0,.19,.65,.21),right=box(group,material,.45,.94,0,.19,.65,.21),leg1=box(group,material,-.19,.34,0,.23,.67,.28),leg2=box(group,material,.19,.34,0,.23,.67,.28);if(armed){const b=ROBOT_BARREL;box(group,materials.dark,b.x,b.y,b.z,b.width,b.height,b.length);}group.userData.limbs=[left,right,leg1,leg2];return group;}
const syncTrialGhost=createTrialGhost(scene);
let carLook=project.carAppearance,carMesh=makeCarModel(carLook,{rider:true});carMesh.visible=false;scene.add(carMesh);
let driverView=null,driverLook=null;
const driverTarget=new T.Vector3();
const startArrow=carTemplate?new T.ArrowHelper(new T.Vector3(0,0,-1),new T.Vector3(),2.9,0x6946ce,.85,.62):null;
if(startArrow){startArrow.visible=false;scene.add(startArrow);}
const playerMesh=robot(materials.player,false);scene.add(playerMesh);const gun=new T.Group(),carriedGun=new T.Group();carriedGun.position.set(TPS_GUN_MOUNT.x,TPS_GUN_MOUNT.y,TPS_GUN_MOUNT.z);carriedGun.scale.setScalar(TPS_GUN_MOUNT.scale);playerMesh.add(carriedGun);camera.add(gun);scene.add(camera);let gunLookStamp='',gunPoseStamp='';function syncHeldGun(){const tool=project.loadout[mode==='play'?game?.equipped:0],stamp=tool?JSON.stringify(appearanceFor(tool)):'none';if(stamp!==gunLookStamp){gunLookStamp=stamp;gun.clear();carriedGun.clear();if(tool){gun.add(makeGunModel(tool));carriedGun.add(makeGunModel(tool));}}const poseStamp=stamp+':'+camera.aspect+':'+camera.fov;if(tool&&poseStamp!==gunPoseStamp){gunPoseStamp=poseStamp;applyFPSGunPose(gun,tool,camera.aspect,camera.fov);}carriedGun.visible=!!tool;return !!tool;}
const rangeOverlay=new T.InstancedMesh(new T.PlaneGeometry(3.85,3.85).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xed7890,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}),MOVE_MAX_CELLS);rangeOverlay.layers.set(2);rangeOverlay.frustumCulled=false;scene.add(rangeOverlay);rangeOverlay.visible=false;
// Yellow cell borders remain visible around the red attack cells.
const visionCell=new T.Shape();visionCell.moveTo(-1.98,-1.98);visionCell.lineTo(1.98,-1.98);visionCell.lineTo(1.98,1.98);visionCell.lineTo(-1.98,1.98);visionCell.closePath();
const visionHole=new T.Path();visionHole.moveTo(-1.68,-1.68);visionHole.lineTo(-1.68,1.68);visionHole.lineTo(1.68,1.68);visionHole.lineTo(1.68,-1.68);visionHole.closePath();visionCell.holes.push(visionHole);
const visionOverlay=new T.InstancedMesh(new T.ShapeGeometry(visionCell).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xe6b523,transparent:true,opacity:.85,depthWrite:false,depthTest:false,side:T.DoubleSide}),MOVE_MAX_CELLS);
visionOverlay.layers.set(2);visionOverlay.frustumCulled=false;visionOverlay.renderOrder=3;visionOverlay.visible=false;scene.add(visionOverlay);
let visionStamp='';
function updateAttackContext(active){
 const enemy=editedObject();
 visionOverlay.visible=active&&enemyRangeView==='attackRange'&&!!enemy?.searchRange;
 if(!visionOverlay.visible){visionStamp='';return;}
 const stamp=JSON.stringify([enemy.id,enemy.x,enemy.y,enemy.z,enemy.facing,enemy.searchRange,worldSize(project)]);
 if(stamp===visionStamp)return;visionStamp=stamp;
 const cells=rangeWorldCells(enemy.searchRange,enemy),matrix=new T.Matrix4(),half=worldSize(project)/2;
 visionOverlay.count=cells.length;
 cells.forEach(([x,z],i)=>{
  const left=Math.max(-half,x*4-1.98),right=Math.min(half,x*4+1.98),front=Math.max(-half,z*4-1.98),back=Math.min(half,z*4+1.98);
  matrix.makeScale(Math.max(0,right-left)/3.96,1,Math.max(0,back-front)/3.96).setPosition((left+right)/2,(enemy.y||0)+.06,(front+back)/2);visionOverlay.setMatrixAt(i,matrix);
 });visionOverlay.instanceMatrix.needsUpdate=true;
}
const allyRing=new T.Mesh(new T.RingGeometry(.982,1,96),new T.MeshBasicMaterial({color:0x258558,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));
allyRing.rotation.x=-Math.PI/2;allyRing.visible=false;scene.add(allyRing);
const allyRangeMarker=new T.Mesh(new T.RingGeometry(.8,1,32),allyRing.material);allyRangeMarker.rotation.x=-Math.PI/2;allyRangeMarker.visible=false;scene.add(allyRangeMarker);
function showAllyRange(ally){
 allyRing.visible=allyRangeMarker.visible=!!ally;
 if(!ally)return;
 allyRing.position.set(ally.x,ally.y+.06,ally.z);allyRangeMarker.position.set(ally.x,ally.y+.08,ally.z);
 allyRing.scale.setScalar(allyAttackDistance(ally,project.loadout));
}
const groupOutline=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x805ed4,depthTest:false}));groupOutline.renderOrder=8;groupOutline.visible=false;scene.add(groupOutline);
const groupGhostMaterial=new T.LineBasicMaterial({color:0x53d9b4,depthTest:false});
const selectionBox=new T.BoxHelper(new T.Mesh(unitBox),0x9670e5);scene.add(selectionBox);selectionBox.visible=false;const meshes=new Map();let solidMeshes=[];
Object.assign(materials,Object.fromEntries(Object.entries({moving:'#80b7db',bounce:'#72d5bb',door:'#dcb36e',heal:'#73c4ab',checkpoint:'#86bccc',hazard:'#e8949a',goal:'#a192dd',ready:'#66c4a8'}).map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.7})])));
Object.assign(materials,{furniture:new T.MeshStandardMaterial({color:'white',vertexColors:true,roughness:.8}),glass:new T.MeshStandardMaterial({color:'#b5e2ef',transparent:true,opacity:.4,roughness:.15,depthWrite:false}),wall:new T.MeshStandardMaterial({color:'#d8b587',roughness:.9}),floor:new T.MeshStandardMaterial({color:'#c99d6c',roughness:.9}),roof:new T.MeshStandardMaterial({color:'#a98168',roughness:.9}),ramp:new T.MeshStandardMaterial({color:'#80b5ad',roughness:.8}),stairs:new T.MeshStandardMaterial({color:'#a7a4af',roughness:.9}),hitFlash:new T.MeshBasicMaterial({color:'#fff6dd'}),rocket:new T.MeshBasicMaterial({color:'#ff9f60'})});
const roofShape=new T.Shape();roofShape.moveTo(-.5,0);roofShape.lineTo(.5,0);roofShape.lineTo(0,1);roofShape.closePath();const roofGeometry=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false});roofGeometry.translate(0,0,-.5);
const rampShape=new T.Shape();rampShape.moveTo(-.5,0);rampShape.lineTo(.5,0);rampShape.lineTo(-.5,1);rampShape.closePath();const rampGeometry=new T.ExtrudeGeometry(rampShape,{depth:1,bevelEnabled:false});rampGeometry.translate(0,0,-.5);rampGeometry.rotateY(-Math.PI/2);const rocketGeometry=new T.ConeGeometry(1,2,6);
const roofSlopeGeometry=makeRoofSlopeGeometry(),gableGeometries={gableLeft:makeGableGeometry('gableLeft'),gableRight:makeGableGeometry('gableRight')};
const halfFloorGeometries=makeHalfFloorGeometries();
const diagonalWallGeometry=makeDiagonalWallGeometry(),stairsGeometry=makeStairsGeometry();
const cornerRampGeometries={inner:makeCornerRampGeometry('inner'),outer:makeCornerRampGeometry('outer')};
const blockMaterials=new Map(),blockGhostMaterials=new Map();
function blockMaterial(o,ghost=false){
 const texture=blockTexture(o);
 if(texture==='plain')return materials[o.type];
 const cache=ghost?blockGhostMaterials:blockMaterials;
 if(!cache.has(texture))cache.set(texture,new T.MeshStandardMaterial({map:blockTextureMap(texture),roughness:.9,transparent:ghost||texture==='glass',opacity:ghost ? .72 : 1,depthWrite:!ghost&&texture!=='glass'}));
 return cache.get(texture);
}
function structureModel(o,override){if(o.wallStyle&&!isDiagonal(o))return makeFenceModel(o,override||materials.wall);const g=new T.Group(),turned=(o.rotation||0)%180===90,w=turned?o.d:o.w,d=turned?o.w:o.d,mat=override||blockMaterial(o);g.rotation.y=(o.rotation||0)*Math.PI/180;if(isDiagonal(o)||o.type==='roof'||o.type==='ramp'||o.type==='stairs'||o.wallGable){const m=new T.Mesh(isDiagonal(o)?diagonalWallGeometry:o.type==='stairs'?stairsGeometry:o.type==='ramp'?(cornerRampGeometries[o.rampStyle]||rampGeometry):o.wallGable?gableGeometries[o.wallGable]:o.roofStyle==='slope'?roofSlopeGeometry:roofGeometry,mat);if(mat.map)m.geometry=blockTextureGeometry(m.geometry);m.scale.set(w,o.h,d);g.add(m);}else {const shape=box(g,mat,0,o.h/2,0,w,o.h,d);if(o.floorHalf&&override){const mask=halfFloorMask(o,mode==='play'?game?.objects||[]:project.objects);shape.geometry=mask===1?halfFloorGeometries['floor:halfLow']:mask===2?halfFloorGeometries['floor:halfHigh']:shape.geometry;shape.visible=mask!==0;}}return g;}
const structureRenderer=createStructureRenderer(scene,materials,{...halfFloorGeometries,'furniture:schoolDesk':furnitureGeometry('schoolDesk'),'furniture:longTable':furnitureGeometry('longTable'),'furniture:chair':furnitureGeometry('chair'),box:unitBox,stairs:stairsGeometry,'wall:diagonal':diagonalWallGeometry,roof:roofGeometry,ramp:rampGeometry,'ramp:inner':cornerRampGeometries.inner,'ramp:outer':cornerRampGeometries.outer,'wall:fence':fenceGeometry(3),'wall:fenceHalf':fenceGeometry(1.5),'wall:fenceHalfWidth':fenceGeometry(3,2),'wall:fenceHalfWidthLow':fenceGeometry(1.5,2),'roof:slope':roofSlopeGeometry,'wall:gableLeft':gableGeometries.gableLeft,'wall:gableRight':gableGeometries.gableRight});camera.layers.enable(2);
const dragPreview=new T.Group();scene.add(dragPreview);
const ghost=new T.Group(),ghostMaterial=new T.MeshBasicMaterial({color:0x67d8bd,transparent:true,opacity:.42,depthWrite:false});scene.add(ghost);let ghostShape='',buildCount=-1,editorPointer=null;
const portalGeometry=new T.TorusGeometry(.9,.12,8,24),keyGeometry=new T.TorusGeometry(.23,.08,6,16);
const cyclingPickups=new Set();
let lastPickupFrame=-1;
function displayPickupGun(holder,tool){
  holder.clear();
  if(!tool)return;
  const model=makeGunModel(tool);
  model.rotation.y=Math.PI/2;
  holder.add(model);
}
function animatePickupGuns(time){
  const frame=Math.floor(time/900);
  if(frame===lastPickupFrame)return;
  lastPickupFrame=frame;
  const pool=project.loadout;
  for(const holder of cyclingPickups){
    if(!holder.parent?.parent){cyclingPickups.delete(holder);continue;}
    const tool=pool[frame%pool.length];
    if(holder.userData.shown===tool?.id)continue;
    displayPickupGun(holder,tool);
    holder.userData.shown=tool?.id;
  }
}
const pointedHat=new T.ConeGeometry(.35,.65,12);
const schoolHatCrown=new T.SphereGeometry(1,24,10,0,Math.PI*2,0,Math.PI/2);
const schoolHatBrim=new T.CylinderGeometry(.43,.44,.045,32);
const schoolHatBand=new T.CylinderGeometry(.349,.352,.04,24);
const schoolHatFelt=new T.MeshStandardMaterial({color:0xffcf39,roughness:.9});
const schoolHatRibbon=new T.MeshStandardMaterial({color:0xbc8426,roughness:.85});
const strawMat=new T.MeshStandardMaterial({color:0xdfb872,roughness:1});
const strawRibbon=new T.MeshStandardMaterial({color:0x9f4939,roughness:.9});
function addActorHat(mesh,hat='yellow'){
  if(hat==='none')return;
  if(hat==='straw'){
    const brim=new T.Mesh(schoolHatBrim,strawMat);brim.position.y=1.83;brim.scale.set(1.55,.7,1.24);
    const crown=new T.Mesh(schoolHatCrown,strawMat);crown.position.y=1.84;crown.scale.set(.36,.32,.30);
    const band=new T.Mesh(schoolHatBand,strawRibbon);band.position.y=1.88;band.scale.set(1.035,1.6,.87);
    mesh.add(brim,crown,band);
  }else if(hat==='cap'){
    box(mesh,materials.player,0,1.92,0,.63,.22,.51);
    box(mesh,materials.player,0,1.84,-.32,.60,.06,.23);
  }else if(hat==='chef'){
    box(mesh,materials.white,0,1.93,0,.57,.24,.46);
    box(mesh,materials.white,0,2.12,0,.74,.23,.59);
  }else if(hat==='witch'){
    box(mesh,materials.dark,0,1.84,0,.84,.06,.72);
    const cone=new T.Mesh(pointedHat,materials.goal);cone.position.y=2.19;mesh.add(cone);
  }else{
    const brim=new T.Mesh(schoolHatBrim,schoolHatFelt);
    brim.scale.z=.87;brim.position.y=1.825;
    const crown=new T.Mesh(schoolHatCrown,schoolHatFelt);
    crown.scale.set(.35,.26,.30);crown.position.y=1.846;
    const band=new T.Mesh(schoolHatBand,schoolHatRibbon);
    band.scale.z=.86;band.position.y=1.867;
    mesh.add(brim,crown,band);
  }
}
const ladderPickMaterial=new T.MeshBasicMaterial({visible:false});
function ladderModel(o,preview=null){
 const mesh=new T.Group(),width=(o.rotation||0)%180===90?o.d:o.w;
 const rail=preview||materials.dark,rung=preview||materials.star;
 for(const side of [-1,1])box(mesh,rail,side*(width-.11)/2,o.h/2,0,.11,o.h,.15);
 const count=Math.max(2,Math.round(o.h/.37));
 for(let i=0;i<count;i++)box(mesh,rung,0,o.h*(i+.48)/count,.035,width-.12,.075,.105);
 if(!preview)box(mesh,ladderPickMaterial,0,o.h/2,0,width,o.h,.5);
 mesh.rotation.y=(o.rotation||0)*Math.PI/180;
 return mesh;
}
const dashPadBase=new T.MeshStandardMaterial({color:0x167a9c,roughness:.55});
const dashPadStripe=new T.MeshBasicMaterial({color:0xa7f9ff});
const itemBoxShell=new T.MeshStandardMaterial({color:0xef9a29,roughness:.38});
const itemBoxPanel=new T.MeshStandardMaterial({color:0x58264c,roughness:.62});
const itemBoxBolt=new T.MeshBasicMaterial({color:0xffef9c,side:T.DoubleSide});
const slickGeometry=new T.CircleGeometry(.5,32).rotateX(-Math.PI/2);
const slickEdge=new T.MeshBasicMaterial({color:0xf7aeff});
const slickFill=new T.MeshStandardMaterial({color:0x462668,roughness:.24,emissive:0x391c56,emissiveIntensity:.3});
const slickShine=new T.MeshBasicMaterial({color:0xcf8aeb});
const raceSlickMeshes=new Map();
function syncRaceSlicks(slicks){
 for(const [slick,mesh] of raceSlickMeshes){
  if(slicks.includes(slick))continue;
  scene.remove(mesh);
  raceSlickMeshes.delete(slick);
 }
 for(const slick of slicks){
  if(raceSlickMeshes.has(slick))continue;
  const mesh=new T.Group();
  mesh.name='race-slick';
  const rim=new T.Mesh(slickGeometry,slickEdge),pool=new T.Mesh(slickGeometry,slickFill);
  rim.scale.set(slick.w,1,slick.d);
  pool.scale.set(slick.w*.92,1,slick.d*.92);
  pool.position.y=.006;
  mesh.add(rim,pool);
  for(const x of [-.14,.13]){
   const glint=new T.Mesh(slickGeometry,slickShine);
   glint.position.set(x,.012,-.14+x);
   glint.scale.set(.11,1,.51);
   glint.rotation.y=-.41;
   mesh.add(glint);
  }
  mesh.position.set(slick.x,slick.y+.045,slick.z);
  mesh.rotation.y=slick.heading;
  mesh.quaternion.premultiply(coursePartTilt(slick));
  raceSlickMeshes.set(slick,mesh);
  scene.add(mesh);
 }
}
const boltGeometry=new T.ShapeGeometry(new T.Shape([
 [-.04,.43],[.26,.43],[.09,.07],[.33,.07],[-.19,-.45],[-.05,-.08],[-.30,-.08]
].map(([x,y])=>new T.Vector2(x,y))));
function itemBoxModel(mesh,o){
 box(mesh,itemBoxPanel,0,.045,0,o.w,.09,o.d);
 const holder=new T.Group();
 holder.position.y=o.h*.54;
 mesh.add(holder);
 box(holder,itemBoxShell,0,0,0,o.w*.76,o.h*.82,o.d*.76);
 for(let i=0;i<4;i++){
  const face=new T.Group(),size=i%2?o.d:o.w,depth=(i%2?o.w:o.d)*.38;
  face.rotation.y=i*Math.PI/2;
  box(face,itemBoxPanel,0,0,depth,size*.58,o.h*.65,.02);
  const bolt=new T.Mesh(boltGeometry,itemBoxBolt);
  bolt.scale.set(size*.68,o.h*.64,1);
  bolt.position.z=depth+.014;
  face.add(bolt);
  holder.add(face);
 }
 mesh.userData.itemBox=holder;
}
function partModel(o){let mesh=new T.Group();
  if(o.type==='town')mesh=makeTownModel(o);
  else if(o.type==='ladder')mesh=ladderModel(o);
  else if(o.type==='raceGate')mesh=makeRaceGateModel(o);
  else if(o.type==='trafficSignal')mesh=makeTrafficSignal(o);
  else if(o.type==='dashPad'){
   box(mesh,dashPadBase,0,o.h/2,0,o.w,o.h,o.d);
   for(const z of [-.28,0,.28])box(mesh,dashPadStripe,0,o.h+.006,z*o.d,o.w*.8,.012,o.d*.1);
  }
  else if(o.type==='itemBox')itemBoxModel(mesh,o);
  else if(isFurniture(o)){mesh=makeFurnitureModel(o,materials.furniture);}
  else if(Object.hasOwn(BUILD_TYPES,o.type)){mesh=structureModel(o);}
  else if(['box','platform'].includes(o.type)){box(mesh,blockMaterial(o),0,o.h/2,0,o.w,o.h,o.d);}
  else if(o.type==='moving'){
   box(mesh,blockMaterial(o),0,o.h/2,0,o.w,o.h,o.d);box(mesh,o.type==='box'?materials.white:materials.player,0,o.h+.015,0,o.w*.92,.03,o.d*.92);
   if(o.type==='moving'){box(mesh,materials.white,0,o.h+.04,0,.7,.04,.18);box(mesh,materials.white,-.27,o.h+.04,0,.12,.04,.4);box(mesh,materials.white,.27,o.h+.04,0,.12,.04,.4);}
  }else if(o.type==='weapon'){const holder=new T.Group();holder.position.y=.65;holder.scale.setScalar(.9);mesh.add(holder);
   const random=o.weaponId==='@random';
   const tool=random?project.loadout[0]:project.loadout.find(t=>t.id===(actionsFor(o).find(a=>a.type==='giveTool')?.target||o.weaponId));
   displayPickupGun(holder,tool);holder.userData.shown=tool?.id;
   if(random)cyclingPickups.add(holder);
   const ring=new T.Mesh(portalGeometry,materials.star);ring.rotation.x=Math.PI/2;ring.scale.setScalar(.55);ring.position.y=.08;mesh.add(ring);
  }else if(o.type==='blockItem'){
   const t=o.blockTemplate,mini=isFurniture(t)?makeFurnitureModel(t,materials.furniture):Object.hasOwn(BUILD_TYPES,t.type)?structureModel(t):new T.Group();if(!isFurniture(t)&&!Object.hasOwn(BUILD_TYPES,t.type))box(mini,blockMaterial(t)||materials.box,0,t.h/2,0,t.w,t.h,t.d);mini.scale.setScalar(.2);mini.position.y=.12;mesh.add(mini);const ring=new T.Mesh(portalGeometry,materials.star);ring.rotation.x=Math.PI/2;ring.scale.setScalar(.5);ring.position.y=.06;mesh.add(ring);
  }else if(o.type==='actor'){mesh=robot(materials.goal,false);addActorHat(mesh,o.hat);
  }else if(o.type==='plate'){box(mesh,materials.dark,0,.04,0,o.w,.08,o.d);const pad=box(mesh,materials.ready,0,.13,0,o.w*.85,.12,o.d*.85);mesh.userData.pad=pad;
  }else if(o.type==='enemy'||o.type==='ally'){const ally=o.type==='ally',weapon=ally?project.loadout.find(t=>t.id===o.allyGun&&t.effect==='shoot'):enemyWeapon(o,project.loadout);mesh=robot(ally?materials.heal:materials.enemy,!weapon);if(!ally)mesh.scale.setScalar(o.enemyScale||1);mesh.rotation.y=(o.facing||0)*Math.PI/180;if(weapon){const held=makeGunModel(weapon);held.position.set(TPS_GUN_MOUNT.x,TPS_GUN_MOUNT.y,TPS_GUN_MOUNT.z);held.scale.setScalar(TPS_GUN_MOUNT.scale);mesh.add(held);}}
  else if(o.type==='star'){const m=new T.Mesh(starGeometry,materials.star);m.position.y=.85;mesh.add(m);}
  else if(o.type==='door'){
   mesh=makeDoorModel(o,materials);
  }else if(o.type==='goal'){
   const m=new T.Mesh(portalGeometry,materials.goal);m.position.y=1.3;mesh.add(m);box(mesh,materials.goal,0,.12,0,2.4,.24,1.2);mesh.userData.portal=m;
  }else if(o.type==='key'){
   const m=new T.Mesh(keyGeometry,materials.star);m.position.set(-.22,1,0);mesh.add(m);box(mesh,materials.star,.18,1,0,.55,.12,.12);box(mesh,materials.star,.39,.87,0,.12,.26,.12);
  }else if(o.type==='heal'){
   box(mesh,materials.white,0,.5,0,.8,.8,.6);box(mesh,materials.heal,0,.5,-.31,.5,.16,.03);box(mesh,materials.heal,0,.5,-.32,.16,.5,.03);
  }else if(o.type==='checkpoint'){
   box(mesh,materials.checkpoint,0,.08,0,1.6,.16,1.6);box(mesh,materials.dark,-.3,.8,0,.08,1.6,.08);mesh.userData.flag=box(mesh,materials.checkpoint,.08,1.4,0,.7,.4,.08);
  }else if(o.type==='hazard'){
   box(mesh,materials.hazard,0,o.h/2,0,o.w,o.h,o.d);for(let i=-1;i<=1;i++)box(mesh,materials.star,i*o.w/4,o.h+.02,0,o.w/9,.04,o.d*.85);
  }else if(o.type==='bounce'){
   box(mesh,materials.dark,0,.06,0,o.w,.12,o.d);box(mesh,materials.bounce,0,.2,0,o.w*.9,.14,o.d*.9);box(mesh,materials.white,0,.29,0,.16,.04,.8);box(mesh,materials.white,0,.29,-.3,.6,.04,.16);
  }
if(o.roadSlope)mesh.quaternion.premultiply(coursePartTilt(o));
if(isBatchedStructure(o))structureRenderer.mark(mesh);return mesh;}
function rebuild(){courseHeadingForPlacement=null;lotsDirty=true;synchronizeCharacterDefaults(project);updateWorld();roadView?.sync(project.roads,worldHalf(project),townRoadEntrances(project.objects,project.roads),project.terrain,project.water);if(mode==='edit')roadView?.updateSignals(townPreview?.time??0,project.signalGreen);roadEditor?.refresh();townUI?.refresh();const start=courseStart(project);spawnMark.position.set(start.x,start.y+(project.roads?.length ? .065 : .015),start.z);
 cyclingPickups.clear();objectsGroup.clear();meshes.clear();const objects=mode==='play'?[...game.objects,...game.drops]:commonPreview?[commonPreview]:project.objects;
 const usesLapLine=project.raceLaps&&raceEndpoint(objects,'lap');
 for(const o of objects){
  const mesh=partModel(o);
  const gateVisible=!o.gateRole||(project.raceLaps?o.gateRole==='lap'||o.gateRole==='start'&&!usesLapLine:o.gateRole!=='lap');
  mesh.position.set(o.x,o.y,o.z);mesh.visible=gateVisible&&(mode!=='play'||!o.hidden&&!o.collected);
  mesh.userData.id=o.id;objectsGroup.add(mesh);meshes.set(o.id,mesh);
 }
 if(carTemplate)orderedRaceGates(objects).forEach((gate,index)=>updateRaceGateNumber(meshes.get(gate.id),RACE_ENDPOINT_LABELS[gate.gateRole]||index+1));
 syncLapEditor();
 structureRenderer.sync(objects,meshes);solidMeshes=[...new Set(solids(objects).map(o=>meshes.get(o.sourceDoorId||o.sourceBlockId||o.id)).filter(Boolean))];updateSelection();
 if(carTemplate){syncRiverTownGuide();syncRaceGapGuide();}
}
function syncRaceGapGuide(){
 raceGapGuide.hidden=true;
 if(mode!=='edit'||project.raceLaps)return;
 const start=raceEndpoint(project.objects,'start'),finish=raceEndpoint(project.objects,'finish');
 if(!start||!finish)return;
 const key=JSON.stringify([project.worldSize,...[start,finish].map(gate=>[gate.x,gate.y,gate.z,gate.gateRoadId])]);
 if(raceGapCache?.roads!==project.roads||raceGapCache?.key!==key)
  raceGapCache={key,roads:project.roads,result:raceRoadBreak(project)};
 const gap=raceGapCache.result;
 if(!gap)return;
 const notes={
  break:'スタートとゴールの あいだの みちが とぎれているよ',
  direction:'みちは つながっているよ。一方通行の むきを たしかめよう',
  start:'スタートが みちから はなれているよ',
  finish:'ゴールが みちから はなれているよ'
 };
 const label=gap.kind==='start'?'スタートの場所へ':gap.kind==='finish'?'ゴールの場所へ':'とぎれた場所へ';
 const note=$('#race-gap-note3');
 if(note.dataset.kind!==gap.kind){note.dataset.kind=gap.kind;setReadingText(note,notes[gap.kind]);}
 if(raceGapJump.dataset.label!==label){raceGapJump.dataset.label=label;setReadingText(raceGapJump,label);}
 raceGapJump.hidden=!gap.ends?.length&&!gap.point;
 raceGapConnect.hidden=!gap.pairs?.length;
 raceGapGuide.hidden=false;
}
raceGapConnect.onclick=()=>{
 if(raceGapGuide.hidden||raceGapConnect.hidden||!roadEditor)return;
 const plan=planRaceRoadRepairs(project);
 if(plan.reason){toast(plan.reason);return;}
 const leveled=plan.terrain!==project.terrain;
 roadEditor.applyRaceRepairs(plan.roads,plan.terrain);
 toast(leveled?'みちの下を ならして つないだよ。レースを ためそう！':
  plan.count>1?plan.count+'かしょ つないだよ。レースを ためそう！':'みちを つないだよ。レースを ためそう！');
};
raceGapJump.onclick=()=>{
 const gap=raceGapCache?.result;
 if(raceGapGuide.hidden||!gap)return;
 const points=gap.ends?.length?gap.ends.map(end=>end.point):[gap.point].filter(Boolean);
 if(!points.length)return;
 if(gap.kind==='break')roadEditor?.repairGap(gap.ends);
 else closeLiveRangeEditor();
 focusRoadBreak(points);
};
function focusRoadBreak(points){
 const focus=cityRouteView(points,camera.aspect,camera.fov,project);
 editTarget.set(focus.x,focus.y,focus.z);editDistance=focus.distance*1.1;editYaw=0;editPitch=CITY_TOP_PITCH;
}
function tryCourse(){
 if(carTemplate&&!raceGapGuide.hidden){
  toast($('#race-gap-note3').textContent);
  const action=!raceGapConnect.hidden?raceGapConnect:!raceGapJump.hidden?raceGapJump:null;
  action?.focus({preventScroll:true});
  return;
 }
 setMode('play');
}
function syncLapEditor(){
 const gate=mode==='edit'&&project.raceLaps&&raceEndpoint(project.objects,'lap');
 lapArrow.visible=!!gate;lapEndMark.visible=false;lapSetup=null;
 const guide=$('#lap-guide3');guide.hidden=true;
 if(!gate)return;
 lapArrow.position.set(gate.x,gate.y+1.1,gate.z);lapArrow.rotation.y=raceGateHeading(gate);
 lapSetup=lapCircuit(gate,createRoadNetwork(project.roads));
 if(lapSetup.path)return;
 guide.hidden=false;
 setReadingText(guide,lapSetup.openEnd?'みちのおわりを つないで ひとまわりにしよう':'みちのつながりと はしるむきを たしかめよう');
 if(lapSetup.openEnd){
  const {x,y,z}=lapSetup.openEnd;
  updateRaceGateNumber(lapEndMark,'みちのおわり');
  lapEndMark.position.set(x,y,z);lapEndMark.visible=true;
 }
}
function reverseLapDirection(){
 const gate=raceEndpoint(project.objects,'lap');
 if(!gate)return;
 reverseLapGate(gate);save();rebuild();toast('はしるむきを かえたよ');
}
function syncRiverTownGuide(){
 const guide=$('#river-town-guide3');
 const connected=mode==='play'&&!townObserving?null:riverTownBridgeState(project.roads);
 guide.hidden=connected===null;
 if(guide.hidden)return;
 const hint=connected
  ?townObserving?'くるまが はしをわたるところを みてみよう。':'はしがつながったよ。「まちをみる」で くるまのうごきをみよう。'
  :townObserving?'「つくる」にもどって、かわのりょうがわの みちをつなごう。':'「道をひく」で、かわのりょうがわの みちのはしを まっすぐつなごう。';
 if(guide.dataset.text!==hint){guide.dataset.text=hint;setReadingText(guide,hint);}
}
const patrolOverlay=createPatrolOverlay(scene);
const playRanges=createPlayRanges(scene),enemyMessages=createEnemyMessages();
function updateSelection(){const o=editedObject(),mesh=meshes.get(o?.id);showAllyRange(mode==='edit'&&o?.type==='ally'?o:null);if(mode==='edit'&&o?.type==='enemy'&&mesh){mesh.position.set(o.x,o.y,o.z);mesh.rotation.y=(o.facing||0)*Math.PI/180;}selectionBox.visible=!!mesh&&mode==='edit';if(mesh)selectionBox.setFromObject(mesh);patrolOverlay.show(mode==='edit'&&o?.type==='enemy'&&['patrolRoute','waypoints'].includes(enemyRangeView)?o[enemyRangeView]:null,o?.y||0,enemyRangeView==='waypoints'&&(o?.routeEnd||'loop')==='loop');rangeOverlay.visible=mode==='edit'&&o?.type==='enemy'&&!!o[enemyRangeView]?.cells;if(rangeOverlay.visible){const m=new T.Matrix4(),range=o[enemyRangeView];rangeOverlay.material.color.set({attackRange:0xed7890,moveRange:0x469edf,searchRange:0xdcb52b}[enemyRangeView]);rangeOverlay.count=range.cells.length;const half=worldSize(project)/2;rangeWorldCells(range,o).forEach(([x,z],i)=>{const wx=x*4,wz=z*4,left=Math.max(-half,wx-1.925),right=Math.min(half,wx+1.925),front=Math.max(-half,wz-1.925),back=Math.min(half,wz+1.925);m.makeScale(Math.max(0,right-left)/3.85,1,Math.max(0,back-front)/3.85).setPosition((left+right)/2,enemyEditHeight(o)+.025,(front+back)/2);rangeOverlay.setMatrixAt(i,m);});rangeOverlay.instanceMatrix.needsUpdate=true;}updateGroupSelection();syncSelectedPartActions();}
function flushSave(){
 if(cupDraft)return;
 if(!saveTimer)return;
 clearTimeout(saveTimer);saveTimer=null;
 try{localStorage.setItem(KEY,stringifyStoredProject(project));setReadingText($('#saved3'),'✓ このブラウザに保存しました');}
 catch{setReadingText($('#saved3'),'保存できません。ファイルに保存してください');}
}
function save(){if(cupDraft)return;townPreviewDirty=true;synchronizeCharacterDefaults(project);if(!restoringHistory)editHistory.record(project);syncHistoryButtons();if(checkCarStartup)return;clearTimeout(saveTimer);setReadingText($('#saved3'),'保存中…');saveTimer=setTimeout(flushSave,250);}
window.addEventListener('pagehide',flushSave);
function field(parent,name,value,min,max,step,fn){
 const l=document.createElement('label');l.className='field';const s=document.createElement('span');setReadingText(s,name);const input=document.createElement('input');input.setAttribute('aria-label',name);
 const toggleSign=configureNumericInput(input,{value,min,max,step,onValue:n=>{const result=fn(n);save();rebuild();return result;},onCommit:()=>{save();rebuild();}});
 l.append(s);if(min<0){const entry=document.createElement('span'),sign=document.createElement('button');entry.className='number-entry';sign.type='button';sign.textContent='＋/−';sign.setAttribute('aria-label',name+'のプラスとマイナスを切り替える');sign.onclick=toggleSign;entry.append(input,sign);l.append(entry);}else l.append(input);parent.append(l);return l;
}
const allyHitRule=$('#ally-hit-rule3'),playerRulesUI=createPlayerRulesUI({root:$('#player-rules3'),getProject:()=>project,field,save,friendlyFire:allyHitRule.closest('.field')});
$('#rules-open3').onclick=()=>{renderPlayerRules();allyHitRule.value=project.playerHitsAlly?'on':'off';$('#project-rules3').showModal();};
$('#rules-close3').onclick=()=>$('#project-rules3').close();
allyHitRule.onchange=()=>{project.playerHitsAlly=allyHitRule.value==='on';save();};
function objectList(){renderPlayerRules();allyHitRule.value=project.playerHitsAlly?'on':'off';}

if(carTemplate){
 const opener=$('#car-settings-open3'),dialog=$('#car-settings3'),panel=$('#car-tuning3');
 const reset=$('#car-tuning-reset3'),note=$('#car-speed-note3'),controls={};
 const pages=enhanceChoiceControl($('#car-settings-tabs3'));
 const appearancePanel=$('#car-appearance3'),preview=$('#car-preview3');
 const drawCarPreview=createCarPreview(renderer,preview,()=>renderer.render(scene,camera));
 const lookControls={paint:enhanceChoiceControl($('#car-paint3')),size:enhanceChoiceControl($('#car-size3'))};
 const compactOptions=$('#car-compact-options3');
 const compactRear=enhanceChoiceControl($('#car-compact-rear3'));
 for(const [id,label] of Object.entries(COMPACT_REAR_STYLES))compactRear.add(new Option(label,id));
 compactRear.onchange=()=>updateCarLook('compactRear',compactRear.value);
 const tankOptions=$('#car-tank-options3'),tankStyles=enhanceChoiceControl($('#car-tank-style3'));
 const tankLabels={tank:'シャーマン',tiger2:CAR_BODY_STYLES.tiger2};
 for(const [id,label] of Object.entries(tankLabels))tankStyles.add(new Option(label,id));
 tankStyles.value='tank';
 tankStyles.onchange=()=>updateCarLook('body',tankStyles.value);
 const tankRunningGear=enhanceChoiceControl($('#car-tank-running-gear3'));
 tankRunningGear.add(new Option('キャタピラ','tracks'));
 tankRunningGear.add(new Option('タイヤ８りん','wheels'));
 tankRunningGear.onchange=()=>updateCarLook('tankRunningGear',tankRunningGear.value);
 const tireAxle=enhanceChoiceControl($('#car-tire-axle3'));
 const wheelColors=$('#car-wheel-colors3');
 const tireControls={
  size:enhanceChoiceControl($('#car-tire-size3')),
  style:enhanceChoiceControl($('#car-tire-style3')),
  spokeWidth:enhanceChoiceControl($('#car-spoke-width3')),
  wheelFaceColor:enhanceChoiceControl($('#car-wheel-face-color3')),
  wheelRimColor:enhanceChoiceControl($('#car-wheel-rim-color3')),
  wheelRecess:enhanceChoiceControl($('#car-wheel-recess3'))
 };
 for(const [value,label] of [['both','ぜんぶ'],['front','まえ'],['rear','うしろ']])tireAxle.add(new Option(label,value));
 tireAxle.value='both';tireAxle.onchange=syncAppearance;
 for(const [key,setting,options] of [
  ['size','tireSize',CAR_TIRE_SIZES],['style','tireStyle',CAR_TIRE_STYLES],['spokeWidth','spokeWidth',CAR_SPOKE_WIDTHS],
  ['wheelFaceColor','wheelFaceColor',CAR_WHEEL_COLORS],['wheelRimColor','wheelRimColor',CAR_WHEEL_COLORS],
  ['wheelRecess','wheelRecess',WHEEL_RECESS_LEVELS]
 ]){
  const choice=tireControls[key];
  const suffix=setting[0].toUpperCase()+setting.slice(1);
  for(const [value,label] of Object.entries(options))choice.add(new Option(label,value));
  choice.onchange=()=>{
   const look={...DEFAULT_CAR_APPEARANCE,...project.carAppearance};
   if(tireAxle.value==='both'){
    look[setting]=choice.value;
    delete look['front'+suffix];delete look['rear'+suffix];
   }else look[tireAxle.value+suffix]=choice.value;
   project.carAppearance=look;
   save();syncAppearance();
  };
 }
 const sizeNote=$('#car-size-note3'),referenceNote=$('#car-reference-note3');
 for(const button of tireControls.spokeWidth.options){
  const icon=document.createElement('canvas');
  icon.width=icon.height=64;icon.setAttribute('aria-hidden','true');
  const ctx=icon.getContext('2d');
  ctx.translate(32,32);ctx.scale(40,-40);
  ctx.fillStyle='#38475b';ctx.beginPath();ctx.arc(0,0,.76,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=ctx.fillStyle='#c3d3e6';ctx.lineWidth=.08;
  ctx.beginPath();ctx.arc(0,0,.65,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,.22,0,Math.PI*2);ctx.fill();
  for(const [[x,y],...points] of carSpokeLayout(button.value)){
   ctx.beginPath();ctx.moveTo(x,y);
   for(const [px,py] of points)ctx.lineTo(px,py);
   ctx.fill();
  }
  button.prepend(icon);
 }
 const bodyGroups=Object.entries(families).map(([label,ids])=>{
  const title=document.createElement('h4'),group=createChoiceControl();
  title.textContent=label;
  group.setAttribute('aria-label',label);
  for(const id of ids)group.add(new Option(CAR_BODY_STYLES[id],id));
  group.onchange=()=>updateCarLook('body',group.value==='tank'?tankStyles.value:group.value);
  $('#car-body3').append(title,group);
  return group;
 });
 for(const [key,options] of [['paint',CAR_PAINTS],['size',{shared:'おなじおおきさ',vehicle:'ほんものにちかい'}]]){
  const choice=lookControls[key];
  for(const [value,name] of Object.entries(options))choice.add(new Option(name,value));
  choice.onchange=()=>updateCarLook(key,choice.value);
 }
 function updateCarLook(key,value){
  project.carAppearance={...DEFAULT_CAR_APPEARANCE,...project.carAppearance,[key]:value};
  save();syncAppearance();
 }
 function syncAppearance(){
  const look=project.carAppearance??DEFAULT_CAR_APPEARANCE;
  const {tuning,dirt}=performanceFor(project);
  $('#ride-stats3').textContent=project.handling==='arcade'?
   'はやさ '+Math.round(tuning.maxSpeed*3.6)+' km/h　かそく '+(tuning.acceleration/tuning.mass).toFixed(1)+
   '　まがり '+tuning.steering.toFixed(1)+'　あくろ +'+Math.round(dirt*100)+'%':'';
  const compact=look.body==='compact';
  compactOptions.hidden=!compact;
  compactRear.value=look.compactRear??'hatchback';
  const isTank=Object.hasOwn(tankLabels,look.body);
  const wheeledTank=usesTankWheels(look);
  tankOptions.hidden=!isTank;
  if(isTank){
   tankStyles.value=look.body;
   tankRunningGear.value=wheeledTank?'wheels':'tracks';
  }
  for(const group of bodyGroups)group.value=isTank?'tank':look.body;
  lookControls.paint.value=look.paint;
  lookControls.size.value=look.size??'shared';
  const front=carTireAppearance(look,'front'),rear=carTireAppearance(look,'rear');
  for(const [key,control] of Object.entries(tireControls)){
   control.value=tireAxle.value==='front'?front[key]:tireAxle.value==='rear'?rear[key]:front[key]===rear[key]?front[key]:'';
  }
  const tracksOnly=tireAxle.value==='front'?front.style==='track':
   tireAxle.value==='rear'?rear.style==='track':front.style==='track'&&rear.style==='track';
  tireControls.spokeWidth.disabled=tireControls.wheelFaceColor.disabled=tireControls.wheelRimColor.disabled=
   tireControls.wheelRecess.disabled=tracksOnly;
  tireControls.style.options.find(button=>button.value==='track').hidden=isTank;
  wheelColors.hidden=$('#car-tire-options3').hidden=isTrackedCarBody(look.body)&&!wheeledTank;
  const dimensions=carDimensions(look);
  sizeNote.hidden=!dimensions;
  if(dimensions)sizeNote.textContent=`ながさ ${dimensions.length} m ・ はば ${dimensions.width} m ・ たかさ ${dimensions.height} m`;
  const customCompact=compact&&(compactRear.value!=='hatchback'||look.compactRoof==='tall');
  const reference=look.body==='bike'&&look.size!=='vehicle'?SHARED_BIKE_REFERENCE:
   look.size==='vehicle'&&!customCompact?CAR_BODY_REFERENCES[look.body]:null;
  referenceNote.hidden=!reference;
  referenceNote.textContent=reference?'モデルのさんこう　'+reference:'';
  preview.setAttribute('aria-label',CAR_PAINTS[look.paint]+'の'+(compact?COMPACT_REAR_STYLES[compactRear.value]:
   tankLabels[look.body]??CAR_BODY_STYLES[look.body]));
  drawCarPreview(look);
 }
 function syncPage(){
  const appearance=pages.value==='appearance';
  appearancePanel.hidden=!appearance;
  $('#car-driving3').hidden=reset.hidden=appearance;
  if(appearance)syncAppearance();
  else sync();
 }
 pages.onchange=syncPage;
 const speedExamples=['bulldozer','tank','truck','compact','sport','formula'].map(style=>CAR_BODY_STYLES[style]);
 const rows=[
  ['maxSpeed','いちばん速いスピード',CAR_TUNING.maxSpeed.map(speed=>Math.round(speed*3.6)+' km/h'),speedExamples],
  ['acceleration','スピードの上がり方',['ゆっくり','ふつう','すばやい']],
  ['steering','ハンドルのききかた',['ゆるやか','ふつう','よくまがる'],null,'まちのかどなど、ゆっくりはしるときのまがりかたをきめるよ。'],
  ['highSpeedSteering','こうそくでのまがりやすさ',['ひかえめ','ふつう','よくまがる'],null,'60 km/hくらいからききはじめるよ。スピードをだしてカーブをまがるときにためしてね。'],
  ['braking','ブレーキのきき方',['よわい','ふつう','つよい']],
  ['mass','くるまのおもさ',['かるい','ふつう','おもい'],null,'おもいと、走り出しや上り坂でゆっくり加速するよ。'],
  ['grip','タイヤのグリップ',['よわい','ふつう','つよい'],null,'つよいと、カーブでタイヤが道をつかみやすいよ。']
 ];
 const driftRows=[
  ['driftChargeSeconds','ためるじかん',CAR_TUNING.driftChargeSeconds.map(seconds=>seconds+'びょう')],
  ['driftTurboPower','ダッシュのつよさ',['なし','よわい','ふつう','つよい','とてもつよい']],
  ['driftTurboSeconds','ダッシュのながさ',CAR_TUNING.driftTurboSeconds.map(seconds=>seconds+'びょう')]
 ];
 const handling=enhanceChoiceControl($('#handling3')),chase=enhanceChoiceControl($('#chase3'));
 const classes=createChoiceControl(),speeds=document.createElement('details'),more=document.createElement('summary');
 classes.id='speed-classes3';
 classes.setAttribute('aria-label','スピードのクラス');
 for(const [cc,pace,kmh] of [[50,'ゆっくり',45],[100,'ふつう',65],[150,'はやい',120]]){
  classes.add(new Option(cc+'cc',String(kmh/3.6)));
  const label=document.createElement('small');
  label.textContent=pace;
  classes.lastElementChild.append(label);
 }
 classes.onchange=()=>{
  controls.maxSpeed.value=classes.value;
  controls.maxSpeed.onchange();
 };
 handling.onchange=()=>{project.handling=handling.value;save();sync();};
 chase.onchange=()=>{project.cameraStyle=chase.value;save();};
 const sync=()=>{
  handling.value=project.handling??'classic';
  chase.value=project.cameraStyle??'chase';
  const base={...DEFAULT_CAR_TUNING,...project.carTuning};
  const {tuning}=performanceFor(project);
  $('#handling-note3').textContent='いまのくるまの さいこうそくは 約'+Math.round(tuning.maxSpeed*3.6)+' km/h だよ。'+
   (handling.value==='arcade'?' タイヤを ちいさくすると、スタートで すぐに スピードが あがるよ。':'');
  for(const [key,control] of Object.entries(controls))control.value=base[key];
  classes.value=base.maxSpeed;
  const custom=!classes.options.some(button=>button.value===classes.value);
  more.textContent=(custom?'✓ こまかいせってい':'こまかくえらぶ')+'（'+Math.round(base.maxSpeed*3.6)+' km/h）';
  reset.disabled=Object.keys(controls).every(key=>base[key]===DEFAULT_CAR_TUNING[key]);
  note.hidden=tuning.maxSpeed<=CAR_TUNING.maxSpeed[2];
  if(!note.hidden){
   const length=Math.ceil(tuning.maxSpeed**2*tuning.mass/(2*tuning.acceleration)/10)*10;
   const dimensions=carDimensions(project.carAppearance);
   const radius=Math.ceil(carTurnRadius(tuning.maxSpeed,tuning,dimensions)/5)*5;
   const cornerSpeed=120/3.6;
   const entry=tuning.maxSpeed>cornerSpeed?` 120 km/hなら約 ${Math.ceil(carTurnRadius(cornerSpeed,tuning,dimensions)/5)*5} m。`:'';
   setReadingText(note,`この速さまで出すには、平らな直線が約 ${length} m いるよ。ハンドルをいっぱいに切ると、曲がる半径は約 ${radius} m。${entry}`);
  }
 };
 for(const [key,label,options,examples,description] of [...rows,...driftRows]){
  const card=document.createElement('section'),title=document.createElement('h3'),choice=createChoiceControl();
  title.id='car-setting-'+key;
  setReadingText(title,label);
  choice.setAttribute('aria-labelledby',title.id);
  options.forEach((name,index)=>{
   choice.add(new Option(name,String(CAR_TUNING[key][index])));
   if(examples){
    const example=document.createElement('span');
    example.className='car-speed-example';
    example.textContent=examples[index];
    choice.lastElementChild.append(example);
   }
  });
  choice.onchange=()=>{
   project.carTuning={...DEFAULT_CAR_TUNING,...project.carTuning,[key]:Number(choice.value)};
   save();
   sync();
  };
  controls[key]=choice;
  if(key==='maxSpeed'){
   title.textContent='スピードのクラス';
   speeds.append(more,choice);
   card.append(title,classes,speeds);
  }else card.append(title,choice);
  if(description){
   const hint=document.createElement('p');
   hint.className='car-setting-note';
   setReadingText(hint,description);
   card.append(hint);
  }
  (key.startsWith('drift')?$('#car-drift-tuning3'):panel).append(card);
 }
 opener.hidden=false;

 opener.onclick=()=>{dialog.showModal();syncPage();};
 installGarage(()=>project,ride=>{
  Object.assign(project,ride);save();syncPage();
 },createCarPreview(renderer,$('#garage-preview3'),()=>renderer.render(scene,camera)));
 reset.onclick=()=>{delete project.carTuning;save();sync();};
 $('#car-tuning-try3').onclick=()=>{dialog.close();tryCourse();};

 const raceOpener=$('#race-rules-open3'),raceDialog=$('#race-rules3');
 const lapChoices=enhanceChoiceControl($('#race-lap-choices3'));
 lapChoices.setAttribute('aria-labelledby','race-laps-title3');
 for(const count of RACE_LAP_OPTIONS)lapChoices.add(new Option(count?`${count}しゅう`:'いっぽんみち',count));
 function syncRaceRules(){
  const count=project.raceLaps||0;
  lapChoices.value=count;
  const guide=count?
   '「コースのパーツ」から「スタート／ゴール」を ひとまわりつながった みちに おこう。やじるしをおすと、はしるむきが かわるよ。':
   '「コースのパーツ」から「スタート」と「ゴール」をえらんで、つながったどうろにおこう。';
  const {length,ready}=courseInfo(project);
  const note=$('#race-rules-guide3');
  note.dataset.ready=String(ready);
  note.textContent=ready?'✓ みちがつながったよ！ '+(count?'1しゅう ':'ゴールまで ')+Math.round(length)+' m':
   !count&&raceEndpoint(project.objects,'start')&&raceEndpoint(project.objects,'finish')?
   'みちの とぎれや いっぽうつうこうの むきを たしかめよう。':guide;
  $('#race-try3').hidden=!ready;
  const options=project.racePlay??{},trial=options.mode==='trial';
  const panel=$('#race-play3');
  panel.replaceChildren();
  for(const [key,[title,choices]] of Object.entries(raceOptions)){
   if(trial&&(key==='items'||key==='draft'))continue;
   const group=document.createElement('div');
   group.setAttribute('role','group');
   group.setAttribute('aria-label',title);
   const label=document.createElement('strong');
   label.textContent=title;
   group.append(label);
   for(const [value,name] of Object.entries(choices)){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.setAttribute('aria-pressed',String((options[key]??Object.keys(choices)[0])===value));
    button.onclick=()=>{
     project.racePlay={...options,[key]:value};
     save();syncRaceRules();
    };
    group.append(button);
   }
   panel.append(group);
  }
  const tips=document.createElement('p');
  tips.textContent=[
   trial?'あいてと はこは おやすみ。もういちど はしると、このがめんで いちばん はやかった じぶんのくるまが みえるよ。':
    options.items==='off'?'おいた はこは はしるときだけ きえるよ。':'はこは「コースのパーツ」から どうろに おこう。',
   !trial&&options.items==='mix'?'バリアは 6びょうのあいだ 1かい すべるのをふせぐよ。':'',
   options.launch==='on'?'「1」でアクセルを おしはじめて、そのままスタート！':'',
   !trial&&options.draft==='on'?'あいての すぐうしろを 1びょう はしると ダッシュ！':''
  ].filter(Boolean).join(' ');
  panel.append(tips);
  $('#race-rivals3').hidden=trial;
  if(!trial){
   const panel=$('#race-rivals3');
   renderRivalSettings(panel,project,save,syncRaceRules);
   panel.querySelectorAll('.town-rival').forEach((card,i)=>{
    const rival=project.rivals[i];
    const field=vehiclePicker('くるま',rival.ride?CAR_BODY_STYLES[rival.ride.carAppearance.body]+'（せってい中）':'おまかせ',ride=>{
     if(ride)rival.ride=ride;else delete rival.ride;
     save();syncRaceRules();
    });
    if(rival.ride){
     const clear=document.createElement('button');clear.textContent='はずす';
     clear.onclick=()=>{delete rival.ride;save();syncRaceRules();};field.append(clear);
    }
    card.append(field);
   });
  }
 }
 raceOpener.hidden=false;
 $('#race-try3').onclick=()=>{raceDialog.close();tryCourse();};
 raceOpener.onclick=()=>{syncRaceRules();raceDialog.showModal();};
 lapChoices.onchange=()=>{
  const count=Number(lapChoices.value);
  if(count)project.raceLaps=count;
  else delete project.raceLaps;
  if(tool==='raceGate')$('[data-editor-tool][data-part=select]').click();
  workshop.palette();rebuild();save();syncRaceRules();
 };
}
function advancedInspector(){const el=$('#inspector3');el.replaceChildren();const o=editedObject();if(!o){el.innerHTML='<p class="empty">何もない場所から、はじめよう。<br>敵も足場も、自分でついかできるよ。</p>';return;}const title=document.createElement('div');title.className='inspector-heading';setReadingText(title,PARTS[o.type]);el.append(title);const pos=document.createElement('div');pos.className='position-fields';for(const [k,label,min,max] of [['x','横 X',-coordinateLimit(project),coordinateLimit(project)],['y','高さ Y',0,MAX_BUILD_Y],['z','奥行 Z',-coordinateLimit(project),coordinateLimit(project)]])field(pos,label,o[k],min,max,.5,n=>o[k]=n);el.append(pos);if(o.type==='box'||o.type==='platform'){for(const [k,label] of [['w','はば'],['h','たかさ'],['d','おくゆき']])field(el,label,o[k],.5,10,.5,n=>o[k]=n);}
if(o.type==='enemy'){field(el,'体力',o.hp,1,500,1,n=>o.hp=Math.round(n));const loop=document.createElement('div');loop.className='loop';setReadingText(loop,'⚑ ゲーム開始 → ずっとくり返す');o.program.forEach((b,i)=>{const block=document.createElement('div');block.className='block';const select=createChoiceControl();select.setAttribute('aria-label',`3Dの${i+1}番目のうごき`);Object.entries(BEHAVIORS).forEach(([k,v])=>select.add(new Option(kanaText(v),k)));select.value=b.action;select.onchange=()=>{b.action=select.value;save();rebuild();inspector();};block.append(select);field(block,'速さ',b.speed,.5,8,.5,n=>b.speed=n);const row=document.createElement('div');row.className='block-controls';for(const [name,disabled,fn] of [['↑',i===0,()=>[o.program[i-1],o.program[i]]=[o.program[i],o.program[i-1]]],['↓',i===o.program.length-1,()=>[o.program[i+1],o.program[i]]=[o.program[i],o.program[i+1]]],['×',false,()=>o.program.splice(i,1)]]){const btn=document.createElement('button');setReadingText(btn,name);btn.disabled=disabled;btn.setAttribute('aria-label',name==='×'?'3Dブロックを削除':name==='↑'?'3Dブロックを上へ':'3Dブロックを下へ');btn.onclick=()=>{fn();save();inspector();};row.append(btn);}block.append(row);loop.append(block);});const add=document.createElement('button');setReadingText(add,'＋ うごきを追加');add.disabled=o.program.length>=8;add.onclick=()=>{o.program.push({action:'patrol',speed:2});save();inspector();};loop.append(add);el.append(loop);}
}
function advancedWeaponFields(){const el=$('#weapon3');el.replaceChildren();field(el,'弾の速さ',project.weapon.speed,5,60,1,n=>project.weapon.speed=n);field(el,'発射の間かく（秒）',project.weapon.interval,.1,2,.05,n=>project.weapon.interval=n);field(el,'弾のつよさ',project.weapon.damage,1,10,1,n=>project.weapon.damage=Math.round(n));const l=document.createElement('label');l.className='field';setReadingText(l,'同時に出る弾');const s=createChoiceControl();[1,3,5].forEach(n=>s.add(new Option(n+' 発',n)));s.value=project.weapon.spread;s.onchange=()=>{project.weapon.spread=Number(s.value);save();};l.append(s);el.append(l);}
// The workshop builds the component library and its beginner controls.
$('#title3').oninput=()=>{project.title=$('#title3').value;save();};
const setGamePageMode=createGamePageMode(document);let joystickPointer=null;const resetTouchGuard=installGameTouchGuard(view,()=>mode==='play');let resetFire=()=>{},resetEditorNavigation=()=>{};
function resetInput(){scopeToolId=null;cancelEditorGestures();finishTerrainStroke(false);carCameraReturning=false;finishTownStroke(false);if(look?.drag)finishEditorDrag(false);resetEditorNavigation();resetTouchGuard();resetFire();carControls?.reset();resetDrift();raceItemPressed=false;joystickPointer=null;keys.clear();stick={x:0,z:0};fireHeld=false;firePressed=false;jumpPressed=false;doorPressed=false;seatPressed=false;seatButton.hidden=true;look=null;$('#stick3 .edit-stick-thumb').style.transform='';}
function setMode(next,{resumeHere=true,spawn=null,observe=false}={}){
 if(cupDraft&&next==='edit'){collection.stop();return;}
 carAudio.stop();syncRaceSlicks([]);townUI?.clear();townView?.sync([]);closeStageExtra();placementContact.visible=placementBlocker.visible=false;testSpawn=next==='play'?spawn:null;const resume=resumeHere&&!townObserving&&mode==='play'&&next==='edit'?editorViewFromPlay(game?.player,game?.car?.heading??yaw,pitch,project):null;closeLiveRangeEditor();if(resume){editTarget.set(resume.target.x,resume.target.y,resume.target.z);editYaw=resume.yaw;editPitch=resume.pitch;editDistance=resume.distance;}if(next==='play')resetGroupSelection();mode=next;townObserving=carTemplate&&mode==='play'&&observe;followTownCar(null);syncTownWatch();$('.stage-toolbar').classList.toggle('is-playing',mode==='play');$('#editor-tools3').hidden=mode==='play';$('#retry3').hidden=mode!=='play';$('#talk3').hidden=$('#escort-count3').hidden=true;$('#ally-range-toggle3').hidden=true;allyCommand=null;giftButton.hidden=allyButton.hidden=formationButton.hidden=true;syncHistoryButtons();setGamePageMode(mode==='play');resetInput();$('#edit3').classList.toggle('active',mode==='edit');$('#play3').classList.toggle('active',mode==='play'&&!townObserving);for(const id of ['#play-hud','#controls3','#crosshair','#hotbar3'])$(id).hidden=mode!=='play';$('#controls3').hidden=mode!=='play'||project.template==='car';$('#car-controls3').hidden=townObserving||mode!=='play'||project.template!=='car';$('#use-door3').hidden=true;$('#stats3').hidden=mode==='play';$('#car-lap-hud3').hidden=$('#race-start-banner3').hidden=$('#car-rank3').hidden=$('#car-race-results3').hidden=true;$('#speedometer3').hidden=carSoundButton.hidden=townObserving||mode!=='play'||project.template!=='car';carSoundButton.disabled=false;$('#score3').hidden=townObserving;$('#editor-nav3').hidden=$('#orbit-pad').hidden=mode==='play'&&!townObserving;$('#lost3').hidden=true;setReadingText($('#mode3'),townObserving?'まちをみる':mode==='play'?(perspective==='fps'?'自分の目で見る世界':'うしろから見る世界'):'つくるモード');$('aside').inert=mode==='play';$('#title3').disabled=mode==='play';editorPointer=null;if(mode==='play'){game=create3D(project,{testSpawn,observe:townObserving});startAllyRanges();playRanges.start(game.objects,selected);enemyMessages.reset();toolsUI.reset();buildCount=-1;lastMessageId=0;yaw=0;pitch=DEFAULT_PLAY_PITCH;setReadingText($('#hint3'),townObserving?'カメラをうごかそう · 車をおすとあとをおえるよ':project.template==='car'?'ハンドルでまがる · ドリフトはスピードを出して、まがりながらおす / PC: Shift':'左で移動 · 景色をドラッグで見わたす · 右でジャンプと発射 / PC: WASD・Space・F');}else setReadingText($('#hint3'),'左下のスティックでカメラを移動 · ドラッグで見わたす / PC: WASD・矢印、Eで上、Qで下');toolsUI.renderHotbar();syncPlacementUI();rebuild();renderer.domElement.focus({preventScroll:true});
}
function syncHistoryButtons(){$('#edit-history3').hidden=mode!=='edit';$('#undo3').disabled=!editHistory.canUndo;$('#redo3').disabled=!editHistory.canRedo;}
function restoreHistory(direction){
 if(mode!=='edit')return;
 resetInput();
 editHistory.record(project);
 const next=direction==='undo'?editHistory.undo():editHistory.redo();
 if(!next)return;
 project=next;
 if(stageExtra?.carStart)syncCarStartActions();
 if(!project.objects.some(o=>o.id===selected))selected=null;
 editorPointer=null;
 $('#title3').value=project.title;
 spawnMark.position.set(project.spawn.x,.015,project.spawn.z);
 restoringHistory=true;
 try{save();}finally{restoringHistory=false;}
 workshop.palette();rebuild();objectList();
 inspector({keepLiveEditor:roadEditor?.restoreDrawing()});
 weaponFields();
 toast(direction==='undo'?'ひとつ前にもどしたよ':'もどした編集をやりなおしたよ');
}
$('#undo3').onclick=()=>restoreHistory('undo');$('#redo3').onclick=()=>restoreHistory('redo');syncHistoryButtons();
$('#edit3').onclick=()=>setMode('edit');$('#play3').onclick=tryCourse;$('#retry3').onclick=()=>{if(townObserving)startTownPreview();setMode('play',{spawn:testSpawn,observe:townObserving});};function setPerspective(value){scopeToolId=null;perspective=value;$('#tps3').classList.toggle('active',value==='tps');$('#fps3').classList.toggle('active',value==='fps');if(mode==='play')setReadingText($('#mode3'),value==='fps'?'自分の目で見る世界':'うしろから見る世界');}$('#tps3').onclick=()=>setPerspective('tps');$('#fps3').onclick=()=>setPerspective('fps');$('#reset-camera').onclick=()=>{if(mode==='play'&&!townObserving){yaw=0;pitch=DEFAULT_PLAY_PITCH;}else if(commonPreview){editYaw=0;editPitch=1.4;editDistance=38;editTarget.set(commonPreview.x,commonPreview.y,commonPreview.z);}else{const start=courseStart(project);editYaw=.55;editPitch=.7;editDistance=30;editTarget.set(start.x,start.y,start.z);}};
const ray=new T.Raycaster(),pointer=new T.Vector2();ray.layers.enable(1);function hits(event,objects){const r=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(objects,true);}function objectId(object){while(object&&!object.userData.id)object=object.parent;return object?.userData.id;}
const surface=renderer.domElement;
const stageToolbar=$('.stage-toolbar');
const stageLayout=new ResizeObserver(()=>{
 const overlap=Math.max(0,stageToolbar.getBoundingClientRect().bottom-view.getBoundingClientRect().top);
 view.style.setProperty('--stage-toolbar-overlap',overlap+'px');
});
stageLayout.observe(view);
stageLayout.observe(stageToolbar);
stageLayout.observe(view.parentElement);
const partsMenu=$('#parts-menu3'),settingsButton=$('#game-settings3');
const headerMenuButton=$('#header-menu3'),headerMenuContent=$('#header-menu-content3');
const cityToolsButton=$('#city-tools-menu3'),cityToolsPanel=$('#city-tools-panel3');
cityToolsButton.onclick=()=>cityToolsButton.setAttribute('aria-expanded',String(cityToolsButton.getAttribute('aria-expanded')!=='true'));
function showHeaderMenu(open){
 headerMenuButton.setAttribute('aria-expanded',String(open));
}
headerMenuButton.onclick=()=>showHeaderMenu(headerMenuButton.getAttribute('aria-expanded')!=='true');
headerMenuContent.addEventListener('click',event=>{
 if(event.target.closest('a,button'))showHeaderMenu(false);
});
headerMenuContent.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&headerMenuButton.getAttribute('aria-expanded')==='true'){
  showHeaderMenu(false);
  headerMenuButton.focus();
 }
});
const partCategories=[...partsMenu.querySelectorAll('[data-part-category]')];
for(const button of partCategories)button.onclick=()=>{
 for(const option of partCategories){
  const active=option===button;
  option.setAttribute('aria-pressed',String(active));
  $('#'+option.dataset.partCategory).hidden=!active;
 }
};
document.addEventListener('pointerdown',event=>{
 if(partsMenu.open&&!partsMenu.contains(event.target))partsMenu.open=false;
 if(!headerMenuButton.contains(event.target)&&!headerMenuContent.contains(event.target))showHeaderMenu(false);
 if(!cityToolsButton.contains(event.target)&&!cityToolsPanel.contains(event.target))cityToolsButton.setAttribute('aria-expanded','false');
});
function showMobileSettings(open){
 $('main').classList.toggle('show-mobile-settings',open);
 settingsButton.setAttribute('aria-expanded',String(open));
}
settingsButton.onclick=()=>showMobileSettings(settingsButton.getAttribute('aria-expanded')!=='true');
$('#game-settings-close3').onclick=()=>{showMobileSettings(false);settingsButton.focus();};
let placementLook=false,placementErase=false,placementUIStamp='';
function hasPlacementTool(){
 return mode==='edit'&&!stageExtra&&!commonPreview&&!isLiveRangeEditing()&&tool!=='select'&&tool!=='erase'&&!townLotTool();
}
function usesPlacementDrag(){return hasPlacementTool()&&!placementErase;}
function syncPlacementUI(){
 const enabled=hasPlacementTool(),canChooseTexture=!carTemplate&&canTextureBlock({type:tool,
  furnitureKind:tool==='box'&&piecePresets.box!=='box'?piecePresets.box:null,
  wallStyle:tool==='wall'&&piecePresets.wall.startsWith('fence')?'fence':null});
 const stamp=[enabled,placementLook,placementErase,canChooseTexture].join(':');
 if(stamp===placementUIStamp)return;
 placementUIStamp=stamp;$('#editor-place-tools3').hidden=!enabled;$('#place-texture3').hidden=!canChooseTexture;
 for(const [id,active] of [['#place-drag3',!placementLook&&!placementErase],['#place-look3',placementLook],['#place-erase3',placementErase]]){
  $(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active));
 }
}
function setPlacementAction(action){
 placementLook=action==='look';placementErase=action==='erase';editorPointer=null;syncPlacementUI();
}
$('#place-drag3').onclick=()=>setPlacementAction('place');
$('#place-look3').onclick=()=>setPlacementAction('look');
$('#place-erase3').onclick=()=>setPlacementAction('erase');
$('#place-texture3').onclick=()=>openTexturePicker(placementTexture,texture=>{placementTexture=texture;setPlacementAction('place');});
function eraseEditorPart(id){
 if(!id)return;
 project.objects=project.objects.filter(o=>o.id!==id);
 if(selected===id)selected=null;
 save();rebuild();objectList();inspector();
}
function withinSurface(e){const r=surface.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}

let terrainHover=null,terrainBrushAim=null;
function canEditTerrain(){
 return terrainView&&mode==='edit'&&!$('#city-land3').hidden&&!isLiveRangeEditing()&&!stageExtra&&!commonPreview;
}
function pickTerrainPoint(event){
 if(!withinSurface(event))return null;
 camera.updateMatrixWorld();
 const surfaces=terrainView.water.visible?[terrainView.water,...groundMeshes()]:groundMeshes();
 return hits(event,surfaces)[0]?.point??null;
}
function updateTerrainBrush(){
 if(!terrainView)return;
 const brush=terrainStroke?.brush,tool=brush?.tool??terrainTool;
 const cursor=terrainStroke?terrainStroke.cursor:terrainHover;
 if(!cursor||!canEditTerrain()||tool==='water'||tool==='drain'){
  terrainBrushAim=null;terrainView.showBrush(null);return;
 }
 const terrain=terrainStroke?terrainStroke.terrain:project.terrain,half=worldHalf(project);
 const target=[cursor.clientX,cursor.clientY,half,terrain,terrainStroke?.water??project.water,...editorCameraPose(),camera.aspect];
 if(terrainBrushAim?.target.every((value,i)=>value===target[i])!==true)
  terrainBrushAim={target,point:pickTerrainPoint(cursor)};
 terrainView.showBrush(terrainBrushAim.point,terrain,half,brush?.radius??terrainRadius,tool);
}

function selectTerrainTool(tool){
 terrainTool=tool;
 for(const button of document.querySelectorAll('[data-land-tool]'))button.setAttribute('aria-pressed',String(button.dataset.landTool===tool));
 $('#land-parameters3').hidden=tool==='water'||tool==='drain';
 $('#land-level-hint3').hidden=tool!=='level';
 const strengthVisible=tool==='hill'||tool==='dig';
 for(const node of document.querySelectorAll('[data-land-strength],[data-land-strength-label]'))node.hidden=!strengthVisible;
 for(const button of document.querySelectorAll('[data-land-radius]'))button.setAttribute('aria-pressed',String(Number(button.dataset.landRadius)===terrainRadius));
 for(const button of document.querySelectorAll('[data-land-strength]'))button.setAttribute('aria-pressed',String(Number(button.dataset.landStrength)===terrainStrength));
}
function finishTerrainStroke(commit){
 const stroke=terrainStroke;
 if(!stroke)return;
 terrainStroke=null;
 if(commit&&stroke.changed){
  const {terrain,water}=stroke,draft={...project,terrain,water};
  const covered=stroke.conflicts?.length;
  const submerged=project.objects.some(part=>part.type==='town'&&townPlacementReason(part,[],draft)&&
   !townPlacementReason(part,[],project));
  roadView.showTerrainConflicts();
  if(covered||submerged){updateWorld();toast('道や建物のまわりをよけて、地形をつくろう');return;}
  if(Object.keys(terrain).length){project.terrain=terrain;project.water=water;}
  else {delete project.terrain;delete project.water;}
  if((stroke.brush.tool==='hill'||stroke.brush.tool==='level')&&stroke.brush.visited.size){
   let highest=terrainHeight(terrain,camera.position.x,camera.position.z);
   for(const key of stroke.brush.visited.keys())highest=Math.max(highest,terrain[key]||0);
   const clearance=camera.position.y-highest;
   if(clearance<Math.max(8,stroke.brush.strength*.7)){
    const lift=Math.max(12,stroke.brush.strength+5)-clearance;
    editTarget.y=Math.min(MAX_CAR_ELEVATION+10,editTarget.y+lift);
   }
  }
  save();rebuild();
 }else {
  roadView.showTerrainConflicts();updateWorld();
  if(commit&&stroke.brush.tool==='water'&&stroke.previous)toast('先に地面をほってから、水を入れよう');
 }
}
function terrainPointer(action,event){
 if(action==='start'){
  if(!canEditTerrain())return false;
  if(terrainStroke)return true;
  const preview=event.pointerType==='touch'&&terrainTool!=='water'&&terrainTool!=='drain'?
   {clientX:event.clientX,clientY:event.clientY,pose:editorCameraPose()}:null;
  terrainStroke={id:event.pointerId,terrain:{...project.terrain},water:{...(project.water??legacyTerrainWater(project.terrain))},previous:null,changed:false,
   preview,brush:{tool:terrainTool,radius:terrainRadius,strength:terrainStrength,visited:new Map()}};
  event.preventDefault();surface.setPointerCapture(event.pointerId);
 }
 const stroke=terrainStroke;
 if(!stroke||stroke.id!==event.pointerId)return false;
 if(action==='cancel'){finishTerrainStroke(false);return true;}
 if(!stroke.preview&&stroke.cursor?.clientX===event.clientX&&stroke.cursor?.clientY===event.clientY){
  if(action==='end')finishTerrainStroke(true);
  return true;
 }
 stroke.cursor={clientX:event.clientX,clientY:event.clientY};
 if(stroke.yaw!==editYaw||stroke.pitch!==editPitch)stroke.previous=null;
 stroke.yaw=editYaw;stroke.pitch=editPitch;
 const point=pickTerrainPoint(event);
 if(stroke.preview&&action!=='end'&&Math.hypot(stroke.preview.clientX-event.clientX,stroke.preview.clientY-event.clientY)<4){
  stroke.previous=point;
  return true;
 }
 if(stroke.preview&&(action==='end'||editorCameraPose().some((value,i)=>value!==stroke.preview.pose[i])))stroke.previous=null;
 stroke.preview=null;
 if(point){
  const from=stroke.previous||point;
  let {terrain,water}=stroke,changed=false;
  const brush=stroke.brush;
  if(brush.tool==='water'||brush.tool==='drain'){
   water={...water};
   changed=paintTerrain(water,from,point,Number(brush.tool==='water'),project,key=>brush.tool==='drain'||terrain[key]<0);
  }else{
   terrain={...terrain};water={...water};
   brush.level??=terrainHeight(terrain,point.x,point.z);
   changed=sculptTerrain(terrain,from,point,project,brush);
   for(const key of brush.visited.keys())if(water[key]&&!(terrain[key]<0)){delete water[key];changed=true;}
  }
  if(changed){
   Object.assign(stroke,{terrain,water,changed:true});
   const roads=project.roads||[];
   stroke.conflicts=roadTerrainConflicts(roads,{...project,terrain},roads,project.terrain);
   roadView.showTerrainConflicts(stroke.conflicts);
   const raised=terrainView.sync(terrain,project.roads,worldHalf(project),water,project.groundTexture);
   ground.visible=grid.visible=!raised;
  }
  stroke.previous=point;
 }
 if(action==='end')finishTerrainStroke(true);
 return true;
}
if(carTemplate){
 for(const button of document.querySelectorAll('[data-land-tool]'))button.onclick=()=>selectTerrainTool(button.dataset.landTool);
 for(const button of document.querySelectorAll('[data-land-radius]'))button.onclick=()=>{terrainRadius=Number(button.dataset.landRadius);selectTerrainTool(terrainTool);};
 for(const button of document.querySelectorAll('[data-land-strength]'))button.onclick=()=>{terrainStrength=Number(button.dataset.landStrength);selectTerrainTool(terrainTool);};
 selectTerrainTool(terrainTool);
 for(const button of document.querySelectorAll('[data-car-land]'))button.onclick=async()=>{
  $('#car-land-start3').close();
  if((project.roads?.length||project.objects.length||project.terrain)&&
   !await confirmReplace('今の作品を新しいステージに置き換えますか？ 必要なら先にファイルに保存してください。'))return;
  const next=createCarTemplate(button.dataset.carLand);
  loadProject(next);
  if(next.roads?.length){
   const focus=cityRouteView(next.roads.flatMap(road=>road.points),camera.aspect,camera.fov,next);
   editTarget.set(focus.x,focus.y,focus.z);
   editYaw=.35;editPitch=CITY_ANGLE_PITCH;editDistance=focus.distance*1.12;
  }else if(next.terrain)editDistance=65;
 };
}

for(const id of ['#editor-nav3','#orbit-pad'])$(id).addEventListener('pointerdown',()=>{if(isLiveRangeEditing())surface.focus({preventScroll:true});});
function roadEditorPointer(event){const point=pointOnDragPlane(event,enemyEditHeight(editedObject()));return point?Object.assign(point,{pointerEvent:event}):project.template==='car'?{pointerEvent:event}:null;}
function pointOnDragPlane(event,height){hits(event,[]);return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3());}

function townLotTool(){
 return mode==='edit'&&tool==='town'&&isTownLotKind(townPreset)&&!stageExtra&&!commonPreview&&!isLiveRangeEditing()?townPreset:null;
}
function townLotHint(){
 if(!project.roads?.length)return 'まず道をひこう';
 return lotSlots.length?'道路ぞいの色がついたマスをなぞろう':'空いている場所に道をひくと、まちのパーツをおけるよ';
}
function refreshTownLots(){
 if(!townView)return;
 const kind=townLotTool();
 if(kind===lotKind&&(!kind||!lotsDirty))return;
 lotKind=kind;lotsDirty=false;
 lotSlots=kind?townLots(project,kind):[];
 townView.showLots(lotSlots,kind);
}
function townLotPoint(event){
 if(!withinSurface(event)||!townView?.lotSurface.visible)return null;
 const hit=hits(event,[townView.lotSurface])[0];
 return hit?{x:hit.point.x,y:hit.point.y-.05,z:hit.point.z}:null;
}
function paintTownLots(event,start=false){
 const point=townLotPoint(event);
 if(start){
  if(!point)return false;
  look.townStroke={parts:new Map(),last:point};
 }
 const stroke=look.townStroke;
 if(!stroke)return false;
 const end=point||(withinSurface(event)?pointOnDragPlane(event,stroke.last.y):null);
 if(end){
  addTownStroke(lotSlots,stroke.parts,stroke.last,end,project);
  stroke.last=end;
  townView.showLotPreviews(stroke.parts);
 }
 return true;
}
function finishTownStroke(commit){
 const stroke=look?.townStroke;
 if(!stroke)return;
 look.townStroke=null;
 townView.showLotPreviews(new Map());
 if(commit&&stroke.parts.size){
  const parts=[...stroke.parts.values()].map(({id,...lot})=>({...part('town'),...lot}));
  project.objects.push(...parts);selected=parts.at(-1).id;
  save();rebuild();objectList();inspector();
  toast(TOWN_PARTS[parts[0].townKind].name+'を'+parts.length+'こ おいたよ');
 }
}
function beginEditorDrag(drag){if(drag.started)return;drag.started=true;const source=meshes.get(drag.original.id),copy=source.clone(true);copy.position.set(0,0,0);copy.visible=true;copy.traverse(child=>{child.layers.set(0);if(child.isMesh)child.material=ghostMaterial;});dragPreview.clear();dragPreview.add(copy);source.visible=false;structureRenderer.sync(project.objects.map(o=>o.id===drag.original.id?{...o,hidden:true}:o),meshes);surface.classList.add('is-object-dragging');}
function updateEditorDrag(event,drag){if(drag.group){updateGroupDrag(event,drag);return;}const point=pointOnDragPlane(event,drag.height),candidate=dragCandidate(drag.original,drag.grab,point,project.objects,project.spawn,project);if(!candidate)return;drag.candidate=candidate;beginEditorDrag(drag);
 if(candidate.piece.type==='raceGate'){
  const gate=candidate.piece,shape=[gate.w,gate.d,gate.gateYaw,gate.rotation].join(':');
  if(shape!==drag.gateShape){const model=makeRaceGateModel(gate);model.traverse(child=>{if(child.isMesh)child.material=ghostMaterial;});dragPreview.clear();dragPreview.add(model);drag.gateShape=shape;}
 }
 if(candidate.piece.type==='town'){
  const piece=candidate.piece,shape=[piece.w,piece.townHeading,piece.townDriveway,piece.townGrade].join(':');
  if(shape!==drag.townShape){dragPreview.clear();dragPreview.add(makeTownModel(piece,ghostMaterial));drag.townShape=shape;}
 }
 dragPreview.position.set(candidate.piece.x,candidate.piece.y,candidate.piece.z);ghostMaterial.color.set(candidate.reason?0xee8592:0x53d9b4);dragPreview.visible=true;dragPreview.updateMatrixWorld(true);selectionBox.setFromObject(dragPreview);if(drag.original.type==='enemy'){if(drag.original[enemyRangeView]?.space!=='world')rangeOverlay.position.set(candidate.piece.x-drag.original.x,0,candidate.piece.z-drag.original.z);}}
function finishEditorDrag(commit){const drag=look?.drag;if(!drag)return;if(drag.group){finishGroupDrag(drag,commit);return;}const result=drag.candidate,o=project.objects.find(o=>o.id===drag.original.id);if(commit&&drag.started&&result&&!result.reason&&o){if(o.type==='raceGate'||o.type==='town')Object.assign(o,result.piece);else{o.x=result.piece.x;o.z=result.piece.z;}save();}else if(commit&&result?.reason)toast(result.reason);const source=meshes.get(drag.original.id);if(source){source.visible=true;if(o)source.position.set(o.x,o.y,o.z);}dragPreview.clear();dragPreview.visible=false;rangeOverlay.position.set(0,0,0);surface.classList.remove('is-object-dragging');structureRenderer.sync(project.objects,meshes);if(look)look.drag=null;updateSelection();if(commit&&drag.started){rebuild();objectList();inspector();}}
function canRotateSelectedPart(){
 const piece=editedObject();return mode==='edit'&&!multiSelect&&!commonPreview&&!isLiveRangeEditing()&&!!piece&&piece.gateRole!=='lap'&&(['wall','floor','roof','ramp','stairs','door','raceGate','trafficSignal','ladder'].includes(piece.type)||isFurniture(piece));
}
function syncSelectedPartActions(){
 $('#rotate-selected3').hidden=!canRotateSelectedPart();
 const available=mode==='edit'&&!multiSelect&&!commonPreview&&!isLiveRangeEditing()&&!!editedObject()&&(!editedObject().gateRole||meshes.get(selected)?.visible!==false);
 $('#part-open3').hidden=!available||editedObject()?.type==='town';
 $('#placement-open3').hidden=!available;
 $('#selected-part-hint3').hidden=available;
 $('#lap-direction3').hidden=!available||!project.raceLaps||editedObject()?.gateRole!=='lap';
 if(project.template==='car')townUI?.syncSelected(available?editedObject():null);
 if(!available)closePlacementPanel();
}
function closePlacementPanel(){$('#placement-panel3').hidden=true;$('#placement-open3').setAttribute('aria-expanded','false');}
function positionPlacementPanel(){
 const panel=$('#placement-panel3');if(panel.hidden)return;const anchor=$('#part-launch-row3').getBoundingClientRect(),box=panel.getBoundingClientRect(),gap=12;
 panel.style.left=Math.max(gap,Math.min(window.innerWidth-box.width-gap,$('aside').getBoundingClientRect().left-box.width-gap))+'px';
 panel.style.top=Math.max(gap,Math.min(anchor.top,window.innerHeight-box.height-gap))+'px';
}
$('#placement-open3').onclick=()=>{const panel=$('#placement-panel3');if(!panel.hidden){closePlacementPanel();return;}panel.hidden=false;$('#placement-open3').setAttribute('aria-expanded','true');positionPlacementPanel();};
$('#placement-close3').onclick=closePlacementPanel;
$('#placement-panel3').addEventListener('toggle',positionPlacementPanel,true);window.addEventListener('resize',positionPlacementPanel);
function rotateSelectedPart(){
 if(!canRotateSelectedPart())return;resetInput();const piece=editedObject(),candidate=structuredClone(piece);if(candidate.type==='raceGate')turnRaceGate(candidate);
 else if(candidate.type==='trafficSignal')candidate.rotation=((candidate.rotation||0)+90)%360;
 else rotatePiece(candidate,project);
 const reason=editorPlacementReason(candidate,project.objects.filter(object=>object.id!==piece.id),project.spawn,project);
 if(reason){toast(reason);return;}Object.assign(piece,candidate);save();rebuild();inspector();
}
$('#rotate-selected3').onclick=rotateSelectedPart;
function resetGroupSelection(){cancelGroupDrag();multiSelect=false;groupMoving=false;groupIds.clear();groupOutline.visible=false;syncGroupUI();}
function cancelGroupDrag(){if(look?.drag?.group){finishEditorDrag(false);look=null;}}
function syncGroupUI(){
 const active=mode==='edit'&&!commonPreview&&!isLiveRangeEditing(),count=groupIds.size;
 $('#multi-select3').hidden=!active;$('#multi-select3').setAttribute('aria-pressed',String(multiSelect));$('#multi-select3').classList.toggle('active',multiSelect);
 setReadingText($('#multi-select3'),multiSelect?'▣ まとめて：オン':'▣ まとめてえらぶ');
 $('main').classList.toggle('group-editing',active&&multiSelect);$('#group-tools3').hidden=!active||!multiSelect;setReadingText($('#group-count3'),count+'こ えらんだ');
 for(const id of ['#group-copy3','#group-delete3','#group-clear3','#group-move3'])$(id).disabled=!count;
 const hasTexturedParts=project.objects.some(o=>groupIds.has(o.id)&&canTextureBlock(o));
 $('#group-texture3').disabled=$('#group-match-texture3').disabled=!hasTexturedParts;
 $('#group-moves3').hidden=!groupMoving||!count;if(!groupMoving)$('#group-nudge3').open=false;
 for(const [id,on]of [['#group-pick3',!groupMoving],['#group-move3',groupMoving]]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}
}
function updateGroupSelection(){
 const live=new Set(project.objects.map(o=>o.id));for(const id of groupIds)if(!live.has(id))groupIds.delete(id);
 if(!groupIds.size)groupMoving=false;syncGroupUI();
 groupOutline.visible=mode==='edit'&&multiSelect&&groupIds.size>0&&!commonPreview&&!isLiveRangeEditing()&&!look?.drag?.group;
 if(!groupOutline.visible)return;
 const positions=[],edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
 for(const id of groupIds){const mesh=meshes.get(id);if(!mesh)continue;mesh.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(mesh);if(box.isEmpty())continue;box.expandByScalar(.04);const a=box.min,b=box.max,points=[[a.x,a.y,a.z],[b.x,a.y,a.z],[b.x,a.y,b.z],[a.x,a.y,b.z],[a.x,b.y,a.z],[b.x,b.y,a.z],[b.x,b.y,b.z],[a.x,b.y,b.z]];for(const edge of edges)for(const n of edge)positions.push(...points[n]);}
 groupOutline.geometry.dispose();groupOutline.geometry=new T.BufferGeometry();groupOutline.geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
}
function setMultiSelect(on){
 closeStageExtra(); if(mode!=='edit'||commonPreview||isLiveRangeEditing())return;resetInput();multiSelect=on;groupMoving=false;groupIds.clear();selected=null;tool='select';if(on)$('aside').scrollTop=0;placementLook=false;
 document.querySelectorAll('[data-part]').forEach(button=>{const active=button.dataset.part==='select';button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
 syncPlacementUI();updateSelection();objectList();inspector();
}
function refreshGroupEdit(){save();rebuild();objectList();inspector();}
$('#multi-select3').onclick=()=>setMultiSelect(!multiSelect);$('#group-done3').onclick=()=>setMultiSelect(false);
$('#group-pick3').onclick=()=>{cancelGroupDrag();groupMoving=false;syncGroupUI();};$('#group-move3').onclick=()=>{cancelGroupDrag();groupMoving=true;syncGroupUI();};
$('#group-clear3').onclick=()=>{cancelGroupDrag();groupIds.clear();groupMoving=false;updateSelection();};
$('#group-copy3').onclick=()=>{cancelGroupDrag();try{const ids=copyGroupNearby(project,[...groupIds]);groupIds.clear();ids.forEach(id=>groupIds.add(id));refreshGroupEdit();}catch(error){toast(error.message);}};
$('#group-delete3').onclick=()=>{cancelGroupDrag();if(!groupIds.size)return;project.objects=project.objects.filter(o=>!groupIds.has(o.id));groupIds.clear();groupMoving=false;refreshGroupEdit();};
$('#group-match-texture3').onclick=()=>{
 cancelGroupDrag();groupMoving=false;
 for(const o of matchingTextureParts(project.objects,groupIds))groupIds.add(o.id);
 updateSelection();
};
$('#group-texture3').onclick=()=>{
 cancelGroupDrag();
 const parts=project.objects.filter(o=>groupIds.has(o.id)&&canTextureBlock(o));
 if(!parts.length)return;
 const current=blockTexture(parts[0]),ids=new Set(parts.map(o=>o.id));
 openTexturePicker(parts.every(o=>blockTexture(o)===current)?current:null,texture=>{
  if(mode!=='edit'||!multiSelect)return;
  const changed=applyGroupTexture(project.objects,ids,texture);
  if(changed){refreshGroupEdit();toast(changed+'このパーツのもようをそろえたよ');}
 });
};
document.querySelectorAll('[data-group-axis]').forEach(button=>button.onclick=()=>{cancelGroupDrag();const pieces=project.objects.filter(o=>groupIds.has(o.id)),steps=groupSteps(pieces),axis=button.dataset.groupAxis,delta={x:0,y:0,z:0};delta[axis]=Number(button.dataset.groupSign)*steps[axis];try{commitGroup(project,[...groupIds],delta);refreshGroupEdit();}catch(error){toast(error.message);}});
function updateGroupDrag(event,drag){
 const point=pointOnDragPlane(event,drag.height);if(!point)return;
 const result=groupCandidate(project,drag.group,{x:point.x-drag.grab.x,y:0,z:point.z-drag.grab.z});drag.candidate=result;
 if(!drag.started){drag.started=true;const wire=new T.LineSegments(groupOutline.geometry.clone(),groupGhostMaterial);dragPreview.clear();dragPreview.add(wire);groupOutline.visible=false;surface.classList.add('is-object-dragging');}
 dragPreview.position.set(result.delta?.x||0,0,result.delta?.z||0);groupGhostMaterial.color.set(result.reason?0xee8592:0x53d9b4);dragPreview.visible=true;
}
function finishGroupDrag(drag,commit){
 if(commit&&drag.started&&drag.candidate){try{commitGroup(project,drag.group,drag.candidate.delta);save();}catch(error){toast(error.message);}}
 for(const child of dragPreview.children)child.geometry?.dispose();dragPreview.clear();dragPreview.visible=false;surface.classList.remove('is-object-dragging');if(look)look.drag=null;rebuild();objectList();inspector();
}
function showTappedCharacterRange(event){
 if(mode!=='play'||!game)return false;
 positionCamera();const hit=hits(event,[objectsGroup]).find(visibleHit);
 if(!hit)return false;
 const character=game.objects.find(object=>object.id===objectId(hit.object));
 if(!character||character.hidden||character.hp<=0)return false;
 if(character.type==='enemy')return playRanges.showTarget(character.id,{toggle:true});
 if(character.type==='ally'){
  const turnOff=allyRangeTarget.value===character.id&&allyRangeEnabled.checked;allyRangeTarget.value=character.id;allyRangeEnabled.checked=!turnOff;allyRangeEnabled.onchange();allyRangePanel.open=false;return true;
 }
 return false;
}
let editorPress=null,editorOrbitPointer=null;
function editorCameraPose(){
 return [editTarget.x,editTarget.y,editTarget.z,editYaw,editPitch,editDistance];
}
function cancelEditorGestures(){
 if(editorPress?.action==='range')stageRangePointer('end',editorPress.event.pointerId,null,true);
 editorPress=editorOrbitPointer=null;
}
function beginEditorOrbit(event,target,source){
 if((mode!=='edit'&&!townObserving)||editorOrbitPointer)return false;
 editorOrbitPointer={pointerId:event.pointerId,x:event.clientX,y:event.clientY,source};
 target.setPointerCapture(event.pointerId);
 event.preventDefault();
 return true;
}
function editorGesture(action,event){
 if(editorOrbitPointer?.pointerId===event.pointerId){
  if(action==='move'){
   editYaw-=(event.clientX-editorOrbitPointer.x)*.006;
   editPitch=clamp(editPitch+(event.clientY-editorOrbitPointer.y)*.004,.18,carTemplate?CITY_TOP_PITCH:1.4);
   editorOrbitPointer.x=event.clientX;editorOrbitPointer.y=event.clientY;
  }
  if(action==='end'||action==='cancel')editorOrbitPointer=null;
  event.preventDefault();
  return true;
 }
 if(mode!=='edit')return false;
 const same=editorPress?.event.pointerId===event.pointerId;
 if(action==='start'){
  if(editorPress){
   const editing=editorPress.action!=='stage'||look?.placing||look?.drag||look?.townStroke||stageExtra;
   if(!same&&editing&&!editorOrbitPointer&&event.pointerType==='touch'){
    beginEditorOrbit(event,surface,'stage');
   }
   event.preventDefault();return true;
  }
  if(editorOrbitPointer?.source==='stage')return true;
  editorPress={event,action:'stage',pose:editorCameraPose()};
  return false;
 }
 if(editorPress&&!same)return true;
 if(same&&action==='move'){
  const pose=editorCameraPose();
  if(pose.some((value,i)=>value!==editorPress.pose[i]))positionCamera();
  editorPress.event=event;editorPress.pose=pose;
 }
 if(same&&action==='end'){editorPress.event=event;positionCamera();refreshEditorPress(true);editorPress=null;}
 if(same&&action==='cancel')editorPress=null;
 return false;
}
function refreshEditorPress(finishing=false){
 const press=editorPress;
 if(mode!=='edit'||!press)return;
 const pose=editorCameraPose();
 if(pose.every((value,i)=>value===press.pose[i]))return;
 press.pose=pose;
 const {clientX,clientY,pointerId}=press.event;
 const event={clientX,clientY,pointerId,cameraMoved:true};
 if(press.action==='range')stageRangePointer('move',pointerId,roadEditorPointer(event));
 else if(look?.townStroke)paintTownLots(event);
 else if(look?.drag){look.moved=true;if(!finishing)updateEditorDrag(event,look.drag);}
}
surface.onpointerdown=e=>{if(e.button===2&&scopeZoomFor(equippedScopeTool()))return;terrainHover=e.pointerType==='touch'?null:{clientX:e.clientX,clientY:e.clientY};if(editorGesture('start',e))return;if(terrainPointer('start',e)){editorPress.action='terrain';return;}if(mode==='edit'&&stageRangePointer('start',e.pointerId,roadEditorPointer(e))){editorPress.action='range';e.preventDefault();surface.setPointerCapture(e.pointerId);surface.focus({preventScroll:true});return;}if(mode==='edit'&&(!look||look.id===e.pointerId))editorPointer={clientX:e.clientX,clientY:e.clientY};e.preventDefault();if(look)return;surface.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,placing:usesPlacementDrag()&&!placementLook,viewOnly:usesPlacementDrag()&&placementLook,erasing:placementErase&&hasPlacementTool()};if(townObserving){look.vehicle=townCarAt(e);return;}if(mode==='edit'&&tool==='town'&&townLotTool()){refreshTownLots();if(paintTownLots(e,true))return;}if(mode==='edit'&&!isLiveRangeEditing()&&multiSelect&&groupMoving){const hit=hits(e,[objectsGroup]).find(visibleHit);if(hit&&groupIds.has(objectId(hit.object)))look.drag={group:[...groupIds],grab:{x:hit.point.x,z:hit.point.z},height:hit.point.y,started:false,candidate:null};}if(mode==='edit'&&!stageExtra&&!isLiveRangeEditing()&&!multiSelect&&tool==='select'&&selected){const hit=hits(e,[objectsGroup]).find(visibleHit);if(hit&&objectId(hit.object)===selected){const original=editedObject();look.drag={original:{...original},grab:{x:hit.point.x,z:hit.point.z},height:hit.point.y,started:false,candidate:null};}}};
surface.onpointermove=e=>{terrainHover=e.pointerType==='touch'?null:{clientX:e.clientX,clientY:e.clientY};if(editorGesture('move',e)||terrainPointer('move',e))return;if(mode==='edit'&&stageRangePointer('move',e.pointerId,roadEditorPointer(e)))return;if(mode==='edit'&&(!look||look.id===e.pointerId))editorPointer={clientX:e.clientX,clientY:e.clientY};if(!look||look.id!==e.pointerId)return;if(look.townStroke){paintTownLots(e);return;}const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;if(Math.hypot(e.clientX-look.startX,e.clientY-look.startY)>6)look.moved=true;if(look.placing){updateEditorGhost();return;}if(mode==='edit'&&look.drag){if(look.moved)updateEditorDrag(e,look.drag);return;}if(mode==='play'&&!townObserving){yaw-=dx*.005/camera.zoom;pitch=clamp(pitch-dy*.004/camera.zoom,-1.2,1.15);}else{editYaw-=dx*.006;editPitch=clamp(editPitch+dy*.004,.18,1.4);}};
surface.onpointerup=e=>{if(editorGesture('end',e)||terrainPointer('end',e))return;if(stageRangePointer('end',e.pointerId,isLiveRangeEditing()?roadEditorPointer(e):null))return;if(!look||look.id!==e.pointerId)return;if(look.townStroke){paintTownLots(e);finishTownStroke(true);look=null;return;}if(look.drag&&look.moved){updateEditorDrag(e,look.drag);finishEditorDrag(true);look=null;return;}const click=!look.viewOnly&&(look.placing||!look.moved)&&withinSurface(e)&&(mode!=='play'||Math.hypot(e.clientX-look.startX,e.clientY-look.startY)<=6);const {vehicle,erasing}=look;look=null;if(mode==='play'){if(click){if(townObserving){if(vehicle)followTownCar(vehicle===followedTownCar?null:vehicle);}else showTappedCharacterRange(e);}return;}if(mode!=='edit'||!click||commonPreview)return;if(isLiveRangeEditing()&&!(tool==='select'&&project.template==='car'&&roadEditor?.finishSelection()))return;if(stageExtra&&handleStageExtra(e))return;if(!multiSelect&&project.raceLaps&&lapArrow.visible&&(tool==='select'||tool==='raceGate'&&raceGateRole==='lap')&&hits(e,[lapArrowHit]).length){reverseLapDirection();return;}if(tool==='town'&&townLotTool()){toast(townLotHint());return;}const intersect=hits(e,[objectsGroup]);if(erasing){const hit=intersect.find(visibleHit);eraseEditorPart(hit&&objectId(hit.object));return;}if(multiSelect){const hit=intersect.find(visibleHit),id=hit&&objectId(hit.object);if(id&&!groupMoving){if(groupIds.has(id))groupIds.delete(id);else groupIds.add(id);updateSelection();}return;}if(tool==='select'||tool==='erase'){if(tool==='select'&&project.template==='car'&&roadEditor?.editAt(e,intersect.find(visibleHit)?.distance))return;const id=intersect.length?objectId(intersect[0].object):null;if(tool==='erase'&&id){eraseEditorPart(id);}else {selected=id;if(tool==='select'&&project.template==='car')townUI?.showSourceRoute(editedObject());}updateSelection();objectList();inspector();}else{const candidate=editorCandidate(e);if(!candidate){toast('ステージの面をタップしよう');return;}if(candidate.reason){toast(candidate.reason);return;}const o=inheritNewCharacter(project,candidate.piece);prepareEnemyDropWeapon(project,o);
const existing=o.gateRole&&raceEndpoint(project.objects,o.gateRole);
if(existing)Object.assign(existing,o);else project.objects.push(o);
if(o.gateRole==='lap'&&!project.raceLaps){project.raceLaps=1;workshop.palette();}
selected=o.id;save();rebuild();objectList();inspector();toast(o.gateRole?RACE_ENDPOINT_LABELS[o.gateRole]+(existing?'をうごかしたよ':'をおいたよ'):(FURNITURE_PRESETS[o.furnitureKind]||DOOR_PRESETS[o.doorVariant]?.name||(o.type==='floor'?FLOOR_PRESETS[floorPresetKey(o)]:null)||ROOF_PRESETS[o.wallGable]||ROOF_PRESETS[o.roofStyle==='slope'?'roofSlope':'']||FENCE_PRESETS[fencePresetKey(o)]||RAMP_PRESETS[o.rampStyle]||(o.type==='town'?TOWN_PARTS[o.townKind].name:PARTS[tool]))+'を追加したよ！');}};
surface.onpointerleave=()=>{terrainHover=null;if(!look)editorPointer=null;};surface.onpointercancel=surface.onlostpointercapture=e=>{if(editorGesture('cancel',e)||terrainPointer('cancel',e))return;if(stageRangePointer('end',e.pointerId,null,true))return;if(look?.id===e.pointerId){if(look.townStroke)finishTownStroke(false);finishEditorDrag(false);look=null;editorPointer=null;ghost.visible=false;}};surface.onwheel=e=>{if(mode==='edit'||townObserving){e.preventDefault();zoomEditor(e.deltaY*.025);}};surface.addEventListener('wheel',e=>e.preventDefault(),{passive:false});

function zoomEditor(delta){
 editDistance=clamp(editDistance+delta*(carTemplate?Math.max(1,editDistance/45):1),5,carTemplate?cityZoomLimit(project):65);
}
document.querySelectorAll('[data-orbit]').forEach(button=>button.onclick=()=>zoomEditor(button.dataset.orbit==='in'?-4:4));
const orbit=$('#editor-orbit3');
function dragEditorOrbit(action,event){
 if(editorOrbitPointer?.source==='button'&&editorOrbitPointer.pointerId===event.pointerId)editorGesture(action,event);
}
orbit.onpointerdown=event=>beginEditorOrbit(event,orbit,'button');
orbit.onpointermove=event=>dragEditorOrbit('move',event);
orbit.onpointerup=event=>dragEditorOrbit('end',event);
orbit.onpointercancel=orbit.onlostpointercapture=event=>dragEditorOrbit('cancel',event);
orbit.onkeydown=event=>{
 const delta={ArrowLeft:[.22,0],ArrowRight:[-.22,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]}[event.key];
 if(!delta)return;
 event.preventDefault();event.stopPropagation();
 editYaw+=delta[0];editPitch=clamp(editPitch+delta[1],.18,carTemplate?CITY_TOP_PITCH:1.4);
};
const cityCameraButtons=[...document.querySelectorAll('[data-city-camera]')];
if(carTemplate)for(const button of cityCameraButtons)button.onclick=()=>{
 const top=button.dataset.cityCamera==='top';
 editPitch=top?CITY_TOP_PITCH:CITY_ANGLE_PITCH;
 if(top)editYaw=0;
};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&terrainStroke){e.preventDefault();cancelEditorGestures();finishTerrainStroke(false);return;}if(e.key==='Escape'&&look?.townStroke){e.preventDefault();cancelEditorGestures();finishTownStroke(false);look=null;return;}if(e.key==='Escape'&&look?.drag){e.preventDefault();cancelEditorGestures();finishEditorDrag(false);look=null;return;}if(e.key==='Escape'&&look?.placing){cancelEditorGestures();look=null;editorPointer=null;ghost.visible=false;return;}if(e.key==='Escape'&&isLiveRangeEditing()){e.preventDefault();cancelEditorGestures();closeLiveRangeEditor();return;}if(e.key==='Escape'&&stageExtra&&!document.querySelector('dialog[open]')){e.preventDefault();closeStageExtra();return;}if(e.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();const key=e.key.toLowerCase();keys.add(key);if(!e.repeat&&scopeZoomFor(equippedScopeTool())&&(key==='q'||key==='escape'&&scopeToolId!==null)){e.preventDefault();toggleScope();return;}if(mode==='play'&&game?.car&&!townObserving&&key==='x'&&!e.repeat){e.preventDefault();raceItemPressed=true;}if(e.key===' '&&!e.repeat)jumpPressed=true;if(mode==='play'&&e.key.toLowerCase()==='e'&&!e.repeat){e.preventDefault();if(seatButton.hidden)doorPressed=true;else seatPressed=true;}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',resetInput);
let allyCommand=null;
const allyButton=$('#ally-order3'),formationButton=$('#formation3');
const giftButton=$('#ally-gift3');
bindGameAction(giftButton,()=>{
 if(mode==='play'&&giveAllyGun(game,project.loadout,giftButton.dataset.target,yaw)){
  rebuild();toolsUI.renderHotbar();giftButton.hidden=true;
 }
});
bindGameAction(allyButton,()=>allyCommand=allyButton.dataset.target);
const allyRangePanel=$('#ally-range-toggle3'),allyRangeEnabled=$('#ally-range-enabled3'),allyRangeTarget=$('#ally-range-target3');
allyRangeEnabled.onchange=()=>{const summary=allyRangePanel.querySelector('summary');setReadingText(summary,allyRangeEnabled.checked?'味方のはんい：オン':'味方のはんい');summary.classList.toggle('range-is-on',allyRangeEnabled.checked);};
function startAllyRanges(){const current=allyRangeTarget.value;allyRangeTarget.replaceChildren();allyRangeTarget.add(new Option('自動でえらぶ',''));game.allies.forEach((ally,i)=>allyRangeTarget.add(new Option('みかた '+(i+1),ally.id)));allyRangeTarget.value=game.allies.some(a=>a.id===current)?current:'';allyRangePanel.open=false;allyRangeEnabled.onchange();}
for(const panel of document.querySelectorAll('.range-view-menu')){panel.querySelector('[data-range-close]').onclick=()=>panel.open=false;panel.querySelector('summary').onclick=()=>{if(!panel.open)document.querySelectorAll('.range-view-menu').forEach(other=>{if(other!==panel)other.open=false;});};}
document.addEventListener('click',event=>{document.querySelectorAll('.range-view-menu').forEach(panel=>{if(!panel.contains(event.target))panel.open=false;});});
formationButton.onclick=()=>{if(game)game.formation=game.formation==='spread'?'line':'spread';};
const talkDialog=$('#talk-dialog3'),talkButton=$('#talk3');
function talkTo(actor){
 const title=talkDialog.querySelector('h2'),speech=talkDialog.querySelector('p'),offers=talkDialog.querySelector('div');
 title.textContent=actor.actorName||'役者キャラクター';speech.textContent=actor.speech||'こんにちは！';offers.replaceChildren();
 for(const offer of actor.offers||[]){
  const gun=project.loadout.find(t=>t.id===offer.gun);if(!gun)continue;
  const button=document.createElement('button'),need=offer.price-game.stars,full=(game.inventoryCounts[gun.id]||0)>=99;
  setReadingText(button,gun.name+'　★'+offer.price+'こで交換'+(need>0?'（あと★'+need+'こ）':full?'（いっぱい）':''));button.disabled=need>0||full;
  button.onclick=()=>{if(trade(game,project,actor,offer)){talkTo(actor);speech.textContent=gun.name+'をもらったよ！';}};offers.append(button);
 }
 if(!talkDialog.open){resetInput();talkDialog.showModal();}
}
bindGameAction(talkButton,()=>{const actor=nearbyActor(game,yaw);if(actor)talkTo(actor);});
$('#bye3').onclick=()=>talkDialog.close();
function showAllyCommands(){
 talkButton.hidden=game.state!=='playing'||!nearbyActor(game,yaw);
 const goal=game.objects.find(o=>o.type==='goal'&&o.settings.condition==='allies'&&Math.abs(o.y-game.player.y)<2&&Math.hypot(o.x-game.player.x,o.z-game.player.z)<4);
 const count=$('#escort-count3');count.hidden=!goal||game.state!=='playing';if(goal)count.textContent='なかま '+companionsAt(goal,game)+' / '+goal.settings.required;

 const toggle=$('#ally-range-toggle3');toggle.hidden=!game.allies.length;
 const target=game.state==='playing'&&recruitTarget(game,yaw);
 const rangeAlly=allyRangeTarget.value?game.allies.find(a=>a.id===allyRangeTarget.value):(target||game.allies.find(a=>a.id===selected)||game.allies.find(a=>a.following)||game.allies[0]);
 showAllyRange(allyRangeEnabled.checked&&rangeAlly?.hp>0?rangeAlly:null);
 const rangeNote=allyRangePanel.querySelector('p'),rangeText=!rangeAlly||rangeAlly.hp<=0?'この味方は、今はステージにいないよ。':!allyRangeEnabled.checked?'「はんいを表示する」をオンにしよう。':'味方 '+(game.allies.indexOf(rangeAlly)+1)+'を表示中。緑の円の中なら銃がとどくよ。壁の向こうはねらえないよ。';
 if(rangeNote.dataset.text!==rangeText){rangeNote.dataset.text=rangeText;setReadingText(rangeNote,rangeText);}
 giftButton.hidden=true;allyButton.hidden=true;
 if(target){const pos=new T.Vector3(target.x,target.y+2.6,target.z).project(camera);
 if(pos.z>=-1&&pos.z<=1&&Math.abs(pos.x)<.9&&Math.abs(pos.y)<.9){allyButton.hidden=false;allyButton.dataset.target=target.id;allyButton.style.left=(50+pos.x*50)+'%';allyButton.style.top=(50-pos.y*50)+'%';allyButton.textContent='♥ '+target.hp+'/'+target.maxHp+'　'+(target.following?'ここでまって':'ついてきて');
 const gun=giftableGun(game,target,project.loadout);
 if(gun){giftButton.hidden=false;giftButton.dataset.target=target.id;giftButton.style.left=allyButton.style.left;giftButton.style.top=allyButton.style.top;giftButton.textContent=gun.name+'をあげる';}
}}
 formationButton.hidden=!game.allies.some(a=>a.following);
 formationButton.textContent=game.formation==='spread'?'ならび：さゆうにひろがる':'ならび：いちれつ';
}
bindGameAction($('#use-door3'),()=>doorPressed=true);
bindGameAction(seatButton,()=>seatPressed=true);
const editorNavigation=createEditorNavigation($('#editor-nav3'),()=>surface.focus({preventScroll:true}));resetEditorNavigation=()=>editorNavigation.reset();
let cameraPace='normal';
const cameraSpeedButtons=[...$('#editor-speed3').querySelectorAll('button')];
for(const button of cameraSpeedButtons)button.onclick=()=>{
 cameraPace=button.dataset.cameraSpeed;
 for(const choice of cameraSpeedButtons)choice.setAttribute('aria-pressed',String(choice===button));
};
const joystick=$('#stick3');function joystickMove(e){const r=joystick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/36,z=(e.clientY-r.top-r.height/2)/36,l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}stick={x,z};$('#stick3 .edit-stick-thumb').style.transform=`translate(${x*24}px,${z*24}px)`;}joystick.onpointerdown=e=>{e.preventDefault();if(joystickPointer!==null)return;joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);joystickMove(e);};joystick.onpointermove=e=>{if(joystickPointer===e.pointerId)joystickMove(e);};joystick.onpointerup=joystick.onpointercancel=joystick.onlostpointercapture=e=>{if(joystickPointer!==e.pointerId)return;joystickPointer=null;stick={x:0,z:0};$('#stick3 .edit-stick-thumb').style.transform='';};resetFire=bindHeldButton($('#fire3'),()=>{fireHeld=true;firePressed=true;},()=>fireHeld=false);$('#jump3').onpointerdown=e=>{e.preventDefault();jumpPressed=true;};
function openDialog(id){if(mode==='play')setMode('edit');$(id).showModal();}$('#help3').onclick=()=>openDialog(carTemplate?'#car-help-dialog3':'#help-dialog3');$('#files3').onclick=()=>openDialog('#files-dialog3');document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('#export3').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(project,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=(project.title.replace(/[<>:"/\\|?*]/g,'_')||'3Dゲーム')+'.3d.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('3D作品を保存しました');};
if(carTemplate)collection=installCollection({
 current:()=>project,edit:loadProject,confirmReplace,
 play:course=>{
  if(!cupDraft){flushSave();cupDraft=project;}
  project=structuredClone(course);
  $('#title3').value=project.title;
  setMode('play');
 },
 leave:()=>{
  project=cupDraft;cupDraft=null;
  $('#title3').value=project.title;
  setMode('edit',{resumeHere:false});
 }
});
function loadProject(p){townPreview=null;townRate=0;resetGroupSelection();initializeCharacterDefaults(p,part);project=upgradeRoadConnections(p);workshop.palette();selected=null;$('#title3').value=p.title;const start=courseStart(project);editTarget.set(start.x,start.y,start.z);editDistance=30;spawnMark.position.set(start.x,start.y+(project.roads?.length ? .065 : .015),start.z);save();setMode('edit',{resumeHere:false});objectList();inspector();weaponFields();}
$('#import3').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>MAX_PROJECT_BYTES)throw Error('ファイルが大きすぎます');const p=validate3D(JSON.parse(await f.text()));if((p.template==='car')!==carTemplate)throw Error(p.template==='car'?'くるまのさくひんは、くるま版でよみこもう':'ひとのさくひんは、ひとのゲームでよみこもう');if(await confirmReplace('今の3D作品を、読み込んだ作品に置き換えます。')){loadProject(p);$('#files-dialog3').close();toast('3D作品を読み込みました');}}catch(err){toast(err instanceof SyntaxError?'作品を読み込めませんでした':err.message);}finally{e.target.value='';}};$('#new3').onclick=async()=>{if(carTemplate){$('#car-land-start3').showModal();return;}if(await confirmReplace('今の3D作品をまっさらなステージに置き換えますか？ 必要なら先にファイルに保存してください。'))loadProject(fresh3D(carTemplate?'car':undefined));};
function setCarFov(degrees){
 if(Math.abs(camera.fov-degrees)>.001){camera.fov=degrees;camera.updateProjectionMatrix();}
}
function positionCarCamera(){
 if(mode!=='play'||townObserving||perspective==='fps'||project.cameraStyle==='steady')setCarFov(65);
 if(!game||townObserving||mode!=='play')syncTrialGhost(null,project);
 if(townObserving){
  carMesh.visible=playerMesh.visible=gun.visible=startArrow.visible=false;
  if(driverView)driverView.visible=false;
  return;
 }
 const car=mode==='play'?game.car:null,position=car?game.player:courseStart(project);
 if(project.carAppearance!==carLook){
  carLook=project.carAppearance;
  scene.remove(carMesh);disposeCarModel(carMesh);carMesh=makeCarModel(carLook,{rider:true});scene.add(carMesh);
 }
 const firstPerson=!!car&&perspective==='fps',bike=carLook?.body==='bike';
 const cockpit=carMesh.userData.cockpit;
 carMesh.visible=!commonPreview&&(!firstPerson||!!cockpit);playerMesh.visible=gun.visible=false;
 if(startArrow){
  startArrow.visible=!car&&!!project.carStart;
  if(startArrow.visible){
   startArrow.position.set(position.x,position.y+.22,position.z);
   startArrow.setDirection(new T.Vector3(-Math.sin(position.heading),0,-Math.cos(position.heading)));
  }
 }
 if(driverView)driverView.visible=firstPerson&&!cockpit;
 carMesh.position.set(position.x,position.y,position.z);
 carMesh.rotation.order='YXZ';carMesh.rotation.y=car?.heading??position.heading??0;
 const support=car&&game.objects.find(part=>part.id===position.supportId);
 const forward=new T.Vector3(-Math.sin(car?.heading||0),0,-Math.cos(car?.heading||0));
 const roadSurface=car&&position.roadSurface;
 carMesh.rotation.x=car&&position.rampAirborne?clamp(Math.atan2(position.vy,Math.max(4,Math.abs(car.speed))),-.5,.55):roadSurface?Math.atan(roadSurface.slopeX*forward.x+roadSurface.slopeZ*forward.z):support&&['ramp','roof'].includes(support.type)?Math.atan2(topAt(support,position.x+forward.x*.5,position.z+forward.z*.5)-topAt(support,position.x-forward.x*.5,position.z-forward.z*.5),1):0;
 const braking=!!car&&(carControls.brakeHeld()||keys.has(' '));
 updateCarModel(carMesh,car||{steering:0,wheelAngle:0},braking);
 carMesh.rotation.z=bike&&car?-car.steering*Math.min(1,Math.abs(car.speed)/7)*.84:0;
 if(car)syncTrialGhost(game,project,carMesh);
 if(!car)return;
 if(firstPerson){
  let eye,turnLimit,lookDownLimit;
  if(cockpit){
   ({eye}=cockpit);turnLimit=.83;lookDownLimit=.66;
  }else{
   if(!driverView||driverLook!==carLook){
    if(driverView){scene.remove(driverView);disposeCarModel(driverView);}
    driverView=makeDriverView(carLook,{bodyLift:carMesh.userData.bodyLift});driverLook=carLook;scene.add(driverView);
   }
   ({eye,turnLimit,lookDownLimit}=driverView.userData);
   driverView.position.copy(eye).applyQuaternion(carMesh.quaternion).add(carMesh.position);
   driverView.quaternion.copy(carMesh.quaternion);
   updateDriverView(driverView,car);
  }
  camera.position.copy(eye).applyQuaternion(carMesh.quaternion).add(carMesh.position);
  yaw=clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-turnLimit,turnLimit);
  pitch=clamp(pitch,DEFAULT_PLAY_PITCH-lookDownLimit,DEFAULT_PLAY_PITCH+.43);
  const tilt=pitch-DEFAULT_PLAY_PITCH;
  driverTarget.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt))
   .applyQuaternion(carMesh.quaternion).add(camera.position);
  camera.lookAt(driverTarget);
  return;
 }
 const height=car.dimensions?Math.max(1.4,car.dimensions.height+.3):1.4;
 const zoom=car.dimensions?Math.max(1,car.dimensions.length/4):1;
 const chase=project.cameraStyle==='steady'?null:chaseFrame(game,!!look||Math.abs(yaw)>.15);
 if(chase)setCarFov(chase.fov);
 const target=new T.Vector3(position.x,position.y+(chase?.targetHeight??height),position.z),viewHeading=car.heading+yaw+(chase?.angle??0);
 const behind=new T.Vector3(Math.sin(viewHeading)*6,2.5+clamp(-pitch,-.85,1.2)*1.5,Math.cos(viewHeading)*6).multiplyScalar(zoom);
 if(chase){
  const tilt=clamp(DEFAULT_PLAY_PITCH-pitch,-.85,1.2);
  behind.set(Math.sin(viewHeading)*chase.distance,Math.max(.18,chase.rise+tilt*1.5),Math.cos(viewHeading)*chase.distance);
  forward.applyAxisAngle(new T.Vector3(0,1,0),chase.ahead);
 }
 const distance=behind.length();ray.set(target,behind.normalize());
 const obstacle=ray.intersectObjects(solidMeshes,true).find(hit=>hit.distance<distance);
 camera.position.copy(target).addScaledVector(behind,obstacle?Math.max(.25,obstacle.distance-.2):distance);
 camera.lookAt(target.addScaledVector(forward,chase?.focus??2.7));
 townView.clearDriverSight(camera.position,position);
}
const shins=[-.19,.19].map(x=>box(playerMesh,materials.player,x,.32,-.53,.22,.55,.24));
function posePlayer(seated,moving=false){
 for(const [index,limb] of playerMesh.userData.limbs.entries()){
  const leg=index>=2;
  limb.rotation.x=seated?(leg?Math.PI/2:0):moving?Math.sin(game.time*10)*(index%2?1:-1)*.45:0;
  if(leg){limb.position.y=seated?.68:.34;limb.position.z=seated?-.24:0;}
 }
 for(const shin of shins)shin.visible=seated;
}
function updateSeatButton(){
 const seated=game.player.seated;
 seatButton.hidden=game.state!=='playing'||(!seated&&!nearbyChair(game,yaw));
 const label=seated?'たつ':'すわる';
 if(seatButton.textContent!==label)seatButton.textContent=label;
}
let scopeToolId=null;
const scopeButton=$('#scope-toggle3'),scopeView=$('#scope-view3'),scopeMagnification=scopeView.querySelector('span');
function equippedScopeTool(){
 if(carTemplate||mode!=='play'||game?.state!=='playing'||game.blockEquipped||talkDialog.open)return null;
 return project.loadout[game.equipped];
}
function toggleScope(){
 const tool=equippedScopeTool();
 if(scopeZoomFor(tool))scopeToolId=scopeToolId===tool.id?null:tool.id;
}
bindGameAction(scopeButton,toggleScope);
surface.oncontextmenu=e=>{if(scopeZoomFor(equippedScopeTool())){e.preventDefault();toggleScope();}};
function syncScopeCamera(){
 const tool=equippedScopeTool(),magnification=scopeZoomFor(tool);
 if(!magnification||tool.id!==scopeToolId)scopeToolId=null;
 const zoom=scopeToolId===null?1:magnification;
 if(scopeButton.hidden!==!magnification)scopeButton.hidden=!magnification;
 if(camera.zoom===zoom)return;
 const active=zoom>1;
 camera.zoom=zoom;camera.updateProjectionMatrix();
 scopeButton.setAttribute('aria-pressed',String(active));
 scopeMagnification.textContent=active?`${zoom}×`:'';
 scopeView.hidden=!active;
 view.classList.toggle('is-scoped',active);
}
function positionCamera(){
 if(carTemplate){
  positionCarCamera();
  const wide=(mode==='edit'||townObserving)&&editDistance>65?editDistance:0;
  const far=Math.max(180,wide*2.4),near=Math.max(.05,wide*.012);
  if(camera.far!==far||camera.near!==near){
   camera.far=far;camera.near=near;camera.updateProjectionMatrix();
   scene.fog.near=Math.max(45,wide*1.55);scene.fog.far=Math.max(105,wide*2.2);
  }
  if(mode==='edit'||townObserving){
   const view=editPitch>=1.4?'top':'angle';
   for(const button of cityCameraButtons){
    const active=String(button.dataset.cityCamera===view);
    if(button.getAttribute('aria-pressed')!==active)button.setAttribute('aria-pressed',active);
   }
   camera.position.set(editTarget.x+Math.sin(editYaw)*Math.cos(editPitch)*editDistance,editTarget.y+Math.sin(editPitch)*editDistance,editTarget.z+Math.cos(editYaw)*Math.cos(editPitch)*editDistance);
   camera.lookAt(editTarget);
  }
  return;
 }
 syncScopeCamera();
 const hasGun=syncHeldGun();if(mode==='edit'){camera.position.set(editTarget.x+Math.sin(editYaw)*Math.cos(editPitch)*editDistance,editTarget.y+Math.sin(editPitch)*editDistance,editTarget.z+Math.cos(editYaw)*Math.cos(editPitch)*editDistance);camera.lookAt(editTarget);playerMesh.position.set(project.spawn.x,project.spawn.y,project.spawn.z);playerMesh.rotation.y=0;posePlayer(false);playerMesh.visible=!commonPreview;gun.visible=false;}else{const p=game.player,aimPitch=clamp(pitch+(game.recoilPitch||0),-1.2,1.35),forward=new T.Vector3(-Math.sin(yaw)*Math.cos(aimPitch),Math.sin(aimPitch),-Math.cos(yaw)*Math.cos(aimPitch)),eye=new T.Vector3(p.x,p.y+1.5,p.z);if(perspective==='fps'||camera.zoom>1){camera.position.copy(eye);camera.lookAt(eye.clone().add(forward));playerMesh.visible=false;gun.visible=hasGun&&camera.zoom===1;}else{const desired=eye.clone().addScaledVector(forward,-4.5).add(new T.Vector3(0,.6,0));const offset=desired.clone().sub(eye),distance=offset.length();ray.set(eye,offset.normalize());const obstruct=ray.intersectObjects(solidMeshes,true).find(h=>h.distance<distance);camera.position.copy(eye).addScaledVector(offset,obstruct?Math.max(.15,obstruct.distance-.2):distance);camera.position.y=Math.max(.3,camera.position.y);camera.lookAt(eye.clone().addScaledVector(forward,20));playerMesh.visible=obstruct?obstruct.distance>1:true;gun.visible=false;}playerMesh.position.set(p.x,p.y,p.z);playerMesh.rotation.y=p.seated?.yaw??yaw;const moving=Math.hypot(stick.x,stick.z)>0||['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys.has(k));posePlayer(!!p.seated,moving);playerMesh.visible&&=!(p.invincible>0&&Math.floor(p.invincible*10)%2===1);}}
let lastMessageId=0,inventoryStamp='',reticleStamp='';
const effectPool=[],bulletPool=[];function syncGameMeshes(){
 const equipped=project.loadout[game.equipped],jitter=equipped?.effect==='shoot'?(equipped.aimJitter||0):0,stampAim=jitter+':'+view.clientHeight;
 if(reticleStamp!==stampAim){reticleStamp=stampAim;$('#crosshair').style.setProperty('--aim-size',(view.clientHeight*Math.tan(jitter*Math.PI/180)/Math.tan(camera.fov*Math.PI/360))+'px');$('#crosshair').classList.toggle('has-jitter',jitter>0);}
 const visibleObjects=[...game.objects,...game.drops],live=new Set(visibleObjects.map(o=>o.id));for(const [id,mesh] of meshes)if(!live.has(id)){objectsGroup.remove(mesh);meshes.delete(id);}
 for(const o of visibleObjects){let mesh=meshes.get(o.id);if(!mesh){mesh=partModel(o);mesh.userData.id=o.id;objectsGroup.add(mesh);meshes.set(o.id,mesh);}if(!mesh)continue;mesh.position.set(o.x,o.y,o.z);mesh.visible=!o.collected&&!o.hidden;
  if(DESTRUCTIBLE_TYPES.has(o.type)||o.type==='enemy')mesh.traverse(child=>{if(child.isMesh){child.userData.baseMaterial??=child.material;child.material=o.hitUntil>game.time?materials.hitFlash:child.userData.baseMaterial;}});
  if(o.type==='enemy')mesh.rotation.y=enemyYaw(o,game.player);if(o.type==='ally')mesh.rotation.y=o.heading||0;if(o.type==='plate')mesh.userData.pad.position.y=o.pressed?.075:.13;
  if(['star','key','weapon','blockItem'].includes(o.type))mesh.rotation.y=game.time;
  if(o.type==='door')updateDoorModel(mesh,o);
  if(o.type==='trafficSignal')updateTrafficSignal(mesh,o.rotation,game.time,undefined,game.signalGreen);
  if(o.type==='itemBox'){
   if(game.itemMode==='off')mesh.visible=false;
   mesh.userData.itemBox.visible=itemBoxReady(game,o);
  }
  if(o.type==='raceGate'&&game.car){const index=game.car.gates.findIndex(gate=>gate.id===o.id);const {laps,nextGate}=game.car;const passed=laps?laps.startedAt!==null&&index>0&&(nextGate===0||index<nextGate):index<nextGate;const ready=!laps||laps.startedAt===null||laps.nextMarker>=laps.markers.length;updateRaceGateModel(mesh,game.state==='playing'&&ready&&index===nextGate,passed);}
 if(o.type==='goal')mesh.userData.portal.material=conditionMet(o,game)?materials.ready:materials.goal;
  if(o.type==='checkpoint')mesh.userData.flag.material=game.checkpoint?.id===o.id?materials.ready:materials.checkpoint;
 }
 structureRenderer.sync(visibleObjects,meshes,game.time);solidMeshes=[...new Set(solids(game.objects).map(o=>meshes.get(o.sourceDoorId||o.sourceBlockId||o.id)).filter(Boolean))];
 while(bulletPool.length<game.bullets.length&&bulletPool.length<LIMITS.bullets){const group=new T.Group(),ball=new T.Mesh(sphere,materials.bullet),rocket=new T.Mesh(rocketGeometry,materials.rocket);group.add(ball,rocket);group.userData.ball=ball;group.userData.rocket=rocket;bulletPool.push(group);bulletGroup.add(group);}
 bulletPool.forEach((m,i)=>{const b=game.bullets[i];m.visible=!!b;if(b){m.position.set(b.x,b.y,b.z);const r=b.radius||.1,isRocket=b.projectile==='rocket';m.userData.ball.visible=!isRocket;m.userData.rocket.visible=isRocket;m.userData.ball.scale.setScalar(r/.09);m.userData.ball.material=b.enemy?materials.enemyBullet:materials.bullet;m.userData.rocket.scale.set(r,r*2,r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(b.vx,b.vy,b.vz).normalize());}});
 while(effectPool.length<game.effects.length&&effectPool.length<LIMITS.effects){const m=new T.Mesh(starGeometry,new T.MeshBasicMaterial({color:'#ffb86e',transparent:true,opacity:.4,depthWrite:false}));effectPool.push(m);bulletGroup.add(m);}
 effectPool.forEach((m,i)=>{const e=game.effects[i];m.visible=!!e;if(e){const progress=1-e.life/e.maxLife;m.position.set(e.x,e.y,e.z);m.scale.setScalar(e.radius*(.3+.7*progress)/.45);m.material.color.set(e.kind==='blast'?'#ffb86e':'#fff5cd');m.material.opacity=(1-progress)*.45;}});
 const hit=game.hitInfo;$('#hit-info3').hidden=!(hit&&hit.until>game.time);if(hit&&hit.until>game.time)setReadingText($('#hit-info3'),hit.hp===0?hit.name+'をこわした！':hit.name+'　体力 '+hit.hp+' / '+hit.maxHp);
 const stamp=game.inventory.join(',')+':'+Object.entries(game.inventoryCounts||{}).map(([id,count])=>id+'='+count).join(',')+':'+game.equipped+':'+game.blockEquipped+':'+game.blockInventory.map(s=>s.id+'='+s.count).join(',');if(buildCount!==game.buildings.length||inventoryStamp!==stamp){buildCount=game.buildings.length;inventoryStamp=stamp;toolsUI.renderHotbar();}
 if(game.messageId!==lastMessageId){lastMessageId=game.messageId;toast(game.message);}
}
const coursePlacementRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,8);
const courseUp=new T.Vector3(0,1,0),courseNormal=new T.Vector3(),courseTilt=new T.Quaternion();
function coursePartTilt(piece){
 if(!piece.roadSlope)return courseTilt.identity();
 const normal=roadPartNormal(piece.roadSlope);
 return courseTilt.setFromUnitVectors(courseUp,courseNormal.set(normal.x,normal.y,normal.z));
}
function courseSurfaceAt(hit,x,z){
 coursePlacementRay.ray.origin.set(x,hit.point.y+4,z);
 let best=Infinity,match=null;
 for(const surface of coursePlacementRay.intersectObject(hit.object,false)){
  const gap=Math.abs(surface.point.y-hit.point.y);
  if(surface.face?.normal.y>.4&&gap<best){match=surface;best=gap;}
 }
 return match;
}
function editorCandidate(event){
 if(tool==='select'||tool==='erase')return null;
 const coursePart=carTemplate&&COURSE_PART_TYPES.includes(tool),courseRamp=coursePart&&tool==='ramp';
 const surfaces=coursePart||['raceGate','trafficSignal','town'].includes(tool)?roadView?.surfaces()||[]:[];
 const hit=hits(event,[objectsGroup,...groundMeshes(),...surfaces]).find(hit=>visibleHit(hit)&&
  !(coursePart&&hit.object.userData.roadSurface&&(!hit.face||hit.face.normal.y<.4))&&
  !(tool==='raceGate'&&raceGateRole&&project.objects.some(o=>o.type==='raceGate'&&o.id===objectId(hit.object))));
 if(!hit)return null;
 const target=project.objects.find(o=>o.id===objectId(hit.object))||null;
 const normal=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):null;
 const piece=snapEditorPiece(tool==='town'?configureTownPart(part(tool),townPreset):tool==='box'?configureFurniture(part(tool),piecePresets.box):tool==='door'?configureDoor(part(tool),doorPreset):tool==='weapon'?{...part(tool),weaponId:weaponPresetId}:configureBuildingPart(part(tool),piecePresets[tool]),hit.point,target,normal,project);
 setBlockTexture(piece,placementTexture);
 let objects=project.objects;
 if(piece.type==='town')fitTownPart(piece,project.roads||[],hit.point);
 if(piece.type==='enemy')Object.assign(piece,defaultEnemyRanges(piece));
 const roadId=hit.object.userData.roadSurface?hit.object.parent.userData.roadId:null;
 if(courseRamp){
  courseHeadingForPlacement??=createCourseHeadingQuery(project);
  piece.rotation=facingBuildRotation(courseHeadingForPlacement(hit.point,roadId));
 }
 if(coursePart&&roadId){
  if(['dashPad','itemBox'].includes(tool)){piece.x=hit.point.x;piece.z=hit.point.z;}
  let support=courseSurfaceAt(hit,piece.x,piece.z);
  if(!support){
   const limit=coordinateLimit(project),half=worldHalf(project);
   const xLimit=Math.min(limit,half-piece.w/2),zLimit=Math.min(limit,half-piece.d/2);
   piece.x=clamp(hit.point.x,-xLimit,xLimit);
   piece.z=clamp(hit.point.z,-zLimit,zLimit);
   support=hit;
  }
  if(courseRamp){
   const yaw=piece.rotation*Math.PI/180;
   support=courseSurfaceAt(hit,piece.x+Math.sin(yaw)*piece.w/2,piece.z+Math.cos(yaw)*piece.d/2)??support;
  }else{
   const face=support.face.normal.clone().transformDirection(support.object.matrixWorld);
   const x=-face.x/face.y,z=-face.z/face.y;
   if(Math.hypot(x,z)>1e-5)piece.roadSlope={x,z};
  }
  piece.y=Math.max(0,support.point.y-.025);
 }
 if(piece.type==='trafficSignal'&&hit.object.userData.roadSurface)piece.y=Math.max(0,hit.point.y-.025);
 if(piece.type==='raceGate'){
  if(raceGateRole){
   piece.gateRole=raceGateRole;
   const existing=raceEndpoint(objects,raceGateRole);
   if(existing){piece.id=existing.id;if(existing.lapReverse!==undefined)piece.lapReverse=existing.lapReverse;objects=objects.filter(o=>o.id!==piece.id);}
  }
  if(!raceGateRole||roadId)fitRaceGate(piece,roadId?project.roads.filter(road=>road.id===roadId):project.roads,hit.point);
  piece.gateOrder=raceGateRole==='start'||raceGateRole==='lap'?1:raceGateRole==='finish'?2:
   Math.min(MAX_PARTS,1+objects.reduce((max,part)=>part.type==='raceGate'?Math.max(max,part.gateOrder):max,0));
 }
 const reason=['dashPad','itemBox'].includes(piece.type)&&!roadId?PARTS[piece.type]+'はどうろの上におこう':
  editorPlacementReason(piece,objects,courseStart(project),project)||(piece.type==='town'?townPlacementReason(piece,objects,project):'');
 return {piece,reason,blocker:reason?editorPlacementBlocker(piece,objects):null};
}
function showGhost(o,valid){const textured=valid&&canTextureBlock(o)&&blockTexture(o)!=='plain',preview=textured?blockMaterial(o,true):ghostMaterial;const shape=[o.type,textured?o.texture:'',o.townKind,o.townHeading,o.townDriveway,o.townGrade,o.furnitureKind||'',o.roofStyle||'',o.wallGable||'',o.doorVariant||'',o.wallStyle||'',o.rampStyle||'',o.rotation||0,o.gateYaw??'',o.w,o.h,o.d,o.floorHalf?halfFloorMask(o,mode==='play'?game?.objects||[]:project.objects):3].join(':');if(shape!==ghostShape){ghost.clear();if(o.type==='town')ghost.add(makeTownModel(o,ghostMaterial));else if(o.type==='ladder')ghost.add(ladderModel(o,ghostMaterial));else if(isFurniture(o))ghost.add(makeFurnitureModel(o,ghostMaterial));else if(Object.hasOwn(BUILD_TYPES,o.type))ghost.add(structureModel(o,preview));else if(o.type==='trafficSignal')ghost.add(makeTrafficSignal(o,ghostMaterial));else if(o.type==='raceGate'){const gate=makeRaceGateModel(o);gate.traverse(child=>{if(child.isMesh)child.material=ghostMaterial;});ghost.add(gate);}else if(o.type==='door')ghost.add(makeDoorModel(o,{door:ghostMaterial,wall:ghostMaterial,dark:ghostMaterial,star:ghostMaterial,glass:ghostMaterial,white:ghostMaterial}));else box(ghost,preview,0,o.h/2,0,o.w,o.h,o.d);ghostShape=shape;}ghost.position.set(o.x,o.y,o.z);ghost.quaternion.copy(coursePartTilt(o));ghostMaterial.color.set(valid?0x53d9b4:0xee8592);ghost.visible=true;}
const placementContact=new T.LineLoop(new T.BufferGeometry().setFromPoints([
 new T.Vector3(-.5,0,-.5),new T.Vector3(.5,0,-.5),new T.Vector3(.5,0,.5),new T.Vector3(-.5,0,.5)
]),new T.LineBasicMaterial({color:0x248e79,depthTest:false}));
placementContact.renderOrder=4;
const placementBlocker=new T.Box3Helper(new T.Box3(),0xf09a56);
placementBlocker.material.depthTest=false;placementBlocker.renderOrder=5;
scene.add(placementContact,placementBlocker);
function updateEditorGhost(){
 syncPlacementUI();
 refreshTownLots();
 ghost.visible=placementContact.visible=placementBlocker.visible=false;
 if(!usesPlacementDrag()||placementLook||look?.drag||!editorPointer||!withinSurface(editorPointer))return;
 const candidate=editorCandidate(editorPointer);if(!candidate)return;
 const {piece,reason,blocker}=candidate;
 showGhost(piece,!reason);
 placementContact.position.set(piece.x,piece.y+.025,piece.z);
 placementContact.quaternion.copy(coursePartTilt(piece));
 placementContact.scale.set(piece.w,1,piece.d);
 placementContact.material.color.set(reason?0xee8592:0x248e79);
 placementContact.visible=true;
 if(blocker){
  const {x,y,z,w,h,d}=blocker;
  placementBlocker.box.min.set(x-w/2,y,z-d/2);
  placementBlocker.box.max.set(x+w/2,y+h,z+d/2);
  placementBlocker.visible=true;
 }
}
function visibleHit(hit){let o=hit.object;while(o){if(!o.visible)return false;o=o.parent;}return true;}
function buildTarget(){ray.setFromCamera(new T.Vector2(0,0),camera);const hit=ray.intersectObjects([...objectsGroup.children,ground],true).find(h=>h.point.distanceTo(new T.Vector3(game.player.x,game.player.y+1.35,game.player.z))<8&&visibleHit(h));if(hit){const p=hit.point.clone();if(hit.face)p.addScaledVector(hit.face.normal.clone().transformDirection(hit.object.matrixWorld),.03);const surface=game.objects.find(o=>o.id===objectId(hit.object))||null,normal=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):null;return {x:p.x,y:p.y,z:p.z,surface,normal};}const p=game.player;return {x:p.x-Math.sin(yaw)*6,y:Math.floor(p.y/3)*3,z:p.z-Math.cos(yaw)*6};}
function updateGhost(point){const tool=project.loadout[game.equipped],building=!!game.blockEquipped||(tool&&tool.effect!=='shoot');ghost.visible=!!building;if(!building)return;const result=game.blockEquipped?blockPlacement(game,point,toolsUI.getRotation(yaw),toolsUI.getLevel()):placement(game,tool,point,toolsUI.getRotation(yaw),toolsUI.getLevel()),o=result.piece;setReadingText($('#build-status3'),result.reason);$('#build-status3').classList.toggle('blocked',!result.valid);if(!o){ghost.visible=false;return;}showGhost(o,result.valid);}

function raceTime(seconds){
 if(seconds===null)return '—';
 const hundredths=Math.max(0,Math.floor(seconds*100));
 const minutes=Math.floor(hundredths/6000),rest=Math.floor(hundredths/100)%60;
 return `${minutes}:${String(rest).padStart(2,'0')}.${String(hundredths%100).padStart(2,'0')}`;
}
function updateRaceHud(){
 const {race,state,time}=game,rank=townRaceRank(game);
 const banner=$('#race-start-banner3'),badge=$('#car-rank3'),table=$('#car-race-results3');
 const startText=race?.startedAt===null?String(Math.max(1,Math.ceil(race.startsAt-time))):
  race&&time-race.startedAt<.8?(race.armed?'ダッシュ！':'スタート！'):'';
 banner.hidden=!startText;
 if(startText&&banner.textContent!==startText)banner.textContent=startText;
 const stats=[];
 if(cupDraft)stats.push(collection.progress());
 if(rank)stats.push('じゅんい '+rank.rank+' / '+rank.total);
 if(race?.startedAt!=null&&!game.car.laps)stats.push(raceTime(time-race.startedAt));
 if(game.car.shieldUntil>time)stats.push('バリア '+Math.ceil(game.car.shieldUntil-time));
 else if(game.car.draftTime>0)stats.push('おいかけ中');
 badge.hidden=!stats.length||state!=='playing';
 if(!badge.hidden)setReadingText(badge,stats.join('　'));
 table.hidden=!(state==='won'&&rank&&race.playerFinishedAt!==null);
 if(!table.hidden){
  const rows=raceStandings(game).map(({index,finishedAt},i)=>[
   finishedAt===null?'—':`${i+1}い`,index===0?'あなた':`あいて ${index}`,
   finishedAt===null?'はしっているよ':raceTime(finishedAt-race.startedAt)
  ]);
  const key=JSON.stringify(rows);
  if(table.dataset.rows!==key){
   table.dataset.rows=key;
   table.replaceChildren(...rows.map(([place,name,time])=>{
    const row=document.createElement('li');
    for(const text of [place,name,time]){
     const cell=document.createElement('span');cell.textContent=text;row.append(cell);
    }
    return row;
   }));
  }
 }
 return rank;
}
function driveFrame(dt){
 const controls=carControls.read();
 const throttle=controls.z+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 const brake=keys.has(' ')?1:controls.brake;
 if(look)carCameraReturning=false;
 else if(game.state==='playing'){
  if(throttle<-.001)carCameraReturning=true;
  if(carCameraReturning)({yaw,pitch,returning:carCameraReturning}=recenterCarCamera(yaw,pitch,dt));
 }
 if(game.state==='playing'||game.state==='won'&&game.race&&!game.race.scored)step3D(game,project,{
  x:controls.x+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),
  z:throttle,brake,drift:driftHeld||keys.has('shift'),useItem:raceItemPressed,coast:true,yaw:game.car.heading
 },dt);
 raceItemPressed=false;
 firePressed=false;syncGameMeshes();
 roadView.updateSignals(game.time,game.signalGreen);
 const car=game.car;
 const finished=game.race?.playerFinishedAt!=null;
 syncRaceSlicks(game.raceSlicks);
 raceItemButton.hidden=game.state!=='playing'||!car.heldItem;
 if(car.heldItem&&raceItemButton.dataset.item!==car.heldItem){
  raceItemButton.dataset.item=car.heldItem;
  setReadingText(raceItemLabel,RACE_ITEM_NAMES[car.heldItem]);
 }
 if(finished)$('#car-controls3').hidden=true;
 const drifting=String(car.drifting&&game.state==='playing');
 if(driftButton.getAttribute('aria-pressed')!==drifting)driftButton.setAttribute('aria-pressed',drifting);
 const turbo=$('#drift-turbo3'),padBoost=car.dashPadTime>0,boosting=padBoost||car.turboTime>0,ready=car.driftCharge===1;
 turbo.hidden=game.state!=='playing'||(!boosting&&!car.driftCharge);
 if(!turbo.hidden){
  const label=boosting?'ダッシュ！':ready?'はなすとダッシュ':'ためているよ';
  const note=$('#drift-turbo-note3');
  if(note.textContent!==label)setReadingText(note,label);
  turbo.dataset.state=boosting?'boost':ready?'ready':'charging';
  const progress=padBoost?car.dashPadTime/DASH_PAD_SECONDS:boosting?car.turboTime/car.tuning.driftTurboSeconds:car.driftCharge;
  $('#drift-turbo-bar3').style.transform=`scaleX(${progress})`;
 }
 townView.sync([...game.town.cars,...game.town.rivals]);
 const speedFraction=car.actualSpeed/car.tuning.maxSpeed;
 if(game.state==='playing')carAudio.update(speedFraction,brake?0:throttle);
 else{
  carAudio.stop();
  carSoundButton.disabled=true;
 }
 const speedNow=finished?'0':String(Math.round(car.actualSpeed*3.6));
 const speedPeak=String(Math.round(car.peakSpeed*3.6));
 const speedLabel=$('#speed-now3'),peakLabel=$('#speed-peak3');
 if(speedLabel.textContent!==speedNow)speedLabel.textContent=speedNow;
 if(peakLabel.textContent!==speedPeak)peakLabel.textContent=speedPeak;
 $('#speed-bar3').style.transform=`scaleX(${finished?0:Math.min(1,speedFraction)})`;
 const {laps}=car,gateScore=$('#score3'),rank=updateRaceHud();
 gateScore.hidden=!laps&&!car.pointToPoint&&!car.gates.length;
 if(laps){
  $('#car-lap-hud3').hidden=false;
  setReadingText($('#car-lap-progress3'),`${Math.min(laps.completed+1,laps.count)} / ${laps.count} しゅう`);
  const lapTime=laps.finishedAt!==null?laps.last:laps.lapStartedAt===null?null:game.time-laps.lapStartedAt;
  setReadingText($('#car-lap-time3'),raceTime(lapTime));
  setReadingText($('#car-lap-best3'),raceTime(laps.best));
  setReadingText(gateScore,laps.explicit?(!laps.circuitPath?'みちをつないで ひとまわりにしよう':laps.finishedAt!==null?'ゴール！':'ひとまわりして ラインにもどろう'):
   !car.gates.length?'スタートのゲートをおこう':laps.finishedAt!==null?'ゴール！':
   laps.startedAt===null?'スタート：ゲート 1':laps.nextMarker<laps.markers.length?`つぎは ゲート ${laps.nextMarker+2}`:
   car.nextGate===0?'ゲート 1 にもどろう':`つぎは ゲート ${car.nextGate+1}`);
 }else if(car.pointToPoint)setReadingText(gateScore,!car.hasStart?'スタートをおこう':!car.hasFinish?'ゴールをおこう':game.state==='won'?'ゴール！':'ゴールまではしろう');
 else if(car.gates.length)setReadingText(gateScore,`ゲート ${car.nextGate} / ${car.gates.length}`);
 $('#lost3').hidden=game.state==='playing';
 setReadingText($('#result-title3'),game.state==='won'?(rank?'ゴール！ '+rank.rank+'位 / '+rank.total+'だい':'ゴール！'):'もういちど');
 const race=game.race;
 if(cupDraft&&finished&&!race.scored&&(race.rivals.every(r=>r.finishedAt!==null)||game.time-race.playerFinishedAt>=9)){
  race.scored=true;
  collection.finish(raceStandings(game).map(r=>r.index));
 }
 if(finished&&race.record===undefined)race.record=bestRun(project,race.playerFinishedAt-race.startedAt);
 const record=race?.record;
 const personal=record?'　'+(record.improved?'きろくこうしん！ ':'じこベスト ')+raceTime(record.time):'';
 setReadingText($('#result-note3'),game.state==='won'?(laps?
  `ぜんぶで ${raceTime(laps.finishedAt-laps.startedAt)}　ベスト ${raceTime(laps.best)}`:
  game.race?.playerFinishedAt!=null?`タイム ${raceTime(game.race.playerFinishedAt-game.race.startedAt)}`:(car.pointToPoint?'ゴールについたよ！':'ゲートをぜんぶとおったよ！'))+personal:
  'ブレーキをつかって、もういちどはしってみよう');
}
function moveFreeCamera(dt){
 const typing=document.activeElement?.matches('input,select,textarea');
 if(typing||document.querySelector('dialog[open]')){editorNavigation.reset();return;}
 const nav=editorNavigation.read();
 moveEditorCamera(editTarget,{
  x:nav.x+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),
  z:nav.z+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup')),
  y:nav.y+Number(keys.has('e'))-Number(keys.has('q')),pace:cameraPace,fast:keys.has('shift')
 },editYaw,editDistance,dt,project,editPitch);
}
function followTownCar(vehicle){
 followedTownCar=vehicle;
 $('#town-watch-unfollow3').hidden=!vehicle;
 if(vehicle)editTarget.set(vehicle.x,vehicle.y,vehicle.z);
}
function syncTownWatch(){
 $('.stage-toolbar').classList.toggle('is-observing',townObserving);
 $('#town-watch3').classList.toggle('active',townObserving);
 const controls=$('#town-watch-controls3'),timeTools=$('#town-time3');
 controls.hidden=!townObserving;
 syncTownTrafficMap();
 $('#town-watch-info3').hidden=!townObserving&&!(mode==='edit'&&townPreview);
 timeTools.hidden=!carTemplate||mode==='play'&&!townObserving;
 if(townObserving){
  if(timeTools.parentElement!==controls)controls.prepend(timeTools);
 }else if(timeTools.parentElement!==cityToolsPanel)cityToolsPanel.append(timeTools);
 for(const button of timeTools.querySelectorAll('[data-town-rate]')){
  const active=Number(button.dataset.townRate)===townRate;
  button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
 }
 spawnMark.visible=!townObserving;
}
function syncTownTrafficMap(){
 const visible=townObserving&&townTrafficMapEnabled;
 $('#town-traffic-map3').setAttribute('aria-pressed',String(visible));
 $('#town-traffic-legend3').hidden=!visible;
 townView?.setTrafficMapVisible(visible);
 if(visible&&townPreview?.trafficMap)townView.showTrafficMap(townPreview.trafficMap);
}
function startTownPreview(){
 followTownCar(null);
 townPreview={time:0,town:null,signalGreen:project.signalGreen};
 townPreviewKey=null;townPreviewDirty=true;
}
function setTownRate(value){
 if(!townPreview)startTownPreview();
 townRate=value;syncTownWatch();
}
if(carTemplate){
 const watch=$('#town-watch3');
 watch.hidden=false;
 watch.onclick=()=>{
  if(townObserving)return;
  if(!townPreview)setTownRate(1);
  setMode('play',{observe:true});
 };
 $('#town-traffic-map3').onclick=()=>{
  townTrafficMapEnabled=!townTrafficMapEnabled;syncTownTrafficMap();
 };
 bindGameAction($('#town-watch-unfollow3'),()=>followTownCar(null));
 for(const button of document.querySelectorAll('[data-town-rate]'))button.onclick=()=>setTownRate(Number(button.dataset.townRate));
 syncTownWatch();
}
function townCarAt(event){
 const stage=[objectsGroup,...groundMeshes(),...roadView.surfaces()];
 for(const [x,y] of [[0,0],[7,0],[-7,0],[0,7],[0,-7]]){
  const point={clientX:event.clientX+x,clientY:event.clientY+y};
  const foreground=hits(point,stage).find(visibleHit);
  const vehicle=townView.vehicleAt(ray,foreground?.distance);
  if(vehicle)return vehicle;
 }
 return null;
}
function updateTownPreview(dt){
 if(!townPreview)return;
 let mapChanged=false;
 if(townPreviewDirty){
  townPreviewDirty=false;
  const parts=project.objects.filter(part=>part.type==='town');
  const key=JSON.stringify([project.roads,parts]);
  if(key!==townPreviewKey){
   refreshTownPreview(townPreview,{...project,objects:parts});
   townPreviewKey=key;
   const roadsKey=JSON.stringify(project.roads??[]);
   if(roadsKey!==townPreview.trafficRoadsKey){
    townPreview.trafficMap=createTownTrafficMap(project.roads);
    townPreview.trafficRoadsKey=roadsKey;
   }
   townPreview.trafficMap.setPlaces(parts);mapChanged=true;
   if(followedTownCar&&!townPreview.town.cars.includes(followedTownCar))followTownCar(null);
  }
  townPreview.signalGreen=project.signalGreen;
 }
 const {cars}=townPreview.town;
 const before=followedTownCar&&{x:followedTownCar.x,y:followedTownCar.y,z:followedTownCar.z};
 advanceTownPreview(townPreview,dt,townRate);
 const map=townPreview.trafficMap;
 const sampled=map.sample(townPreview.time,cars);
 if(townObserving&&townTrafficMapEnabled&&(mapChanged||sampled))townView.showTrafficMap(map);
 if(before){
  editTarget.x+=followedTownCar.x-before.x;
  editTarget.y+=followedTownCar.y-before.y;
  editTarget.z+=followedTownCar.z-before.z;
 }
 roadView.updateSignals(townPreview.time,townPreview.signalGreen);
 townView.sync(cars);
 const info=$('#town-watch-info3');
 const active=cars.filter(car=>car.phase==='out'||car.phase==='back').length;
 const followed=followedTownCar&&{
  queued:'もうすぐ出発',out:'行き先へむかっている',waiting:'行き先にとうちゃく',
  back:'出発した場所へもどっている',parked:followedTownCar.parkedAtSource?'出発した場所にとまっている':'行き先にとまっている'
 }[followedTownCar.phase];
 const time=Math.floor(townPreview.time)+'びょう';
 const text=time+' · '+(cars.length?(followed||'みちにいる車 '+active+'だい'):'出かける車がいないよ');
 setReadingText(info,text);
}
function frame(time){const dt=lastTime?Math.min((time-lastTime)/1000,.033):0;lastTime=time;const w=view.clientWidth,h=view.clientHeight;const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();scopeView.style.setProperty('--scope-size',Math.round(Math.min(w,h)*.8)+'px');}if(townObserving){updateTownPreview(dt);moveFreeCamera(dt);}else if(mode==='play'&&game.car){driveFrame(dt);}else if(mode==='play'){positionCamera();ray.setFromCamera(new T.Vector2(0,0),camera);const hit=ray.intersectObjects(objectsGroup.children,true).find(visibleHit),target=hit?hit.point:ray.ray.at(80,new T.Vector3()),origin=new T.Vector3(game.player.x,game.player.y+1.35,game.player.z),aim=target.clone().sub(origin).normalize(),buildPoint=buildTarget(),wasSeated=!!game.player.seated;if(!talkDialog.open)step3D(game,project,{x:stick.x+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),z:stick.z+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),allyCommand,yaw,aim,aimTarget:target,getShotOrigin:()=>{positionCamera();return worldGunMuzzle((perspective==='fps'||camera.zoom>1?gun:carriedGun).children[0]);},buildPoint,buildRotation:toolsUI.getRotation(yaw),buildLevel:toolsUI.getLevel(),jump:jumpPressed,useDoor:doorPressed,useSeat:seatPressed,fire:fireHeld||firePressed||keys.has('f')},dt);if(!wasSeated&&game.player.seated)yaw=game.player.seated.yaw;allyCommand=null;jumpPressed=false;doorPressed=false;seatPressed=false;firePressed=false;syncGameMeshes();updateSeatButton();showAllyCommands();const door=game.state==='playing'?nearbyDoor(game,yaw):null;$('#use-door3').hidden=!door;if(door)setReadingText($('#use-door3'),isSlidingDoor(door)?(doorInteraction(door,game.player).open?'近くのふすまをしめる':'近くのふすまをあける'):(door.open?'ドアをしめる':'ドアをあける'));updateGhost(buildPoint);setReadingText($('#hp3'),game.player.maxHp>10?'♥ '+Math.max(0,game.player.hp)+' / '+game.player.maxHp:'♥'.repeat(Math.max(0,game.player.hp))+'♡'.repeat(game.player.maxHp-Math.max(0,game.player.hp)));setReadingText($('#score3'),`✦ ${game.stars}　⚿ ${game.keys}　得点 ${game.score}`);$('#lost3').hidden=game.state==='playing';setReadingText($('#result-title3'),game.state==='won'?'ステージクリア！':'もう一度チャレンジ！');setReadingText($('#result-note3'),game.state==='won'?'自分のルールで、ちゃんとゲームになったね！':'セーブポイントを置くと、途中からやり直せるよ。');}else{updateTownPreview(dt);moveFreeCamera(dt);$('#hit-info3').hidden=true;positionCamera();refreshEditorPress();updateEditorGhost();effectPool.forEach(m=>m.visible=false);bulletPool.forEach(m=>m.visible=false);setReadingText($('#stats3'),`${worldSize(project)}m × ${worldSize(project)}m · ${project.objects.length} パーツ`);}const rangeEditing=mode==='edit'&&isLiveRangeEditing();updateAttackContext(rangeEditing);floorRangeView.update(rangeEditing,editedObject());rangeOverlay.material.depthTest=!rangeEditing;rangeOverlay.renderOrder=rangeEditing?1:0;playRanges.update(game,mode==='play',time);positionCamera();updateTerrainBrush();enemyMessages.update(game,mode==='play',playRanges.getTarget(),camera,time);animatePickupGuns(time);supplyView(mode==='play'?game?.supply:null);syncLapGates(mode==='play'&&!townObserving?game?.car?.laps:null,game?.state==='playing');renderer.render(scene,camera);requestAnimationFrame(frame);}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();carAudio.stop();$('#loading').hidden=false;setReadingText($('#loading'),'3Dの表示が中断されました。ページを再読み込みしてください。作品は自動保存されています。');});const toolsUI=createToolsUI({openBlockSettings:()=>$('#block-open3').click(),onCatalogChange:()=>{rebuild();inspector();renderPlayerRules();},onAppearanceChange:()=>rebuild(),$,getProject:()=>project,getGame:()=>game,getMode:()=>mode,field,save,refresh:()=>syncGameMeshes(),finishBuilding:count=>{selected=null;setMode('edit');objectList();inspector();toast(count+'個の建築を作品に残しました');}});
const workshop=createWorkshop({
 focusDuplicate:part=>{
  positionCamera();
  camera.updateMatrixWorld(true);
  const point=new T.Vector3(part.x,part.y+part.h/2,part.z).project(camera);
  if(point.z<-1||point.z>1||Math.abs(point.x)>.9||Math.abs(point.y)>.9)editTarget.set(part.x,part.y,part.z);
 },
 setCommonPreview:object=>{
 if(object&&!commonPreview)commonCamera={target:editTarget.clone(),yaw:editYaw,pitch:editPitch,distance:editDistance};
 if(object)resetGroupSelection();commonPreview=object;setReadingText($('#mode3'),object?'ぜんたい設定の見本ステージ':'つくるモード');
 $('main').classList.toggle('common-preview',!!object);$('#common-preview-actions3').hidden=!object;
 for(const id of ['#files3','#new3','#tools-open3','#rules-open3','#block-open3'])$(id).disabled=!!object;
 if(object){editTarget.set(object.x,object.y,object.z);editYaw=0;editPitch=1.4;editDistance=38;}
 else if(commonCamera){editTarget.copy(commonCamera.target);editYaw=commonCamera.yaw;editPitch=commonCamera.pitch;editDistance=commonCamera.distance;commonCamera=null;}
 rebuild();
},previewPatrol:route=>{const o=editedObject();patrolOverlay.show(route,o?.y||0,enemyRangeView==='waypoints'&&(o?.routeEnd||'loop')==='loop');},lookFromAbove:({facing=false}={})=>{const o=editedObject();if(o){editTarget.set(o.x,enemyEditHeight(o),o.z);editYaw=facing?(o.facing||0)*Math.PI/180:0;editPitch=1.4;editDistance=38;}},getToolSelection:()=>({type:tool,texture:placementTexture,preset:tool==='town'?townPreset:tool==='door'?doorPreset:tool==='raceGate'?raceGateRole:piecePresets[tool]}),getRangeView:()=>enemyRangeView,showRange:key=>{enemyRangeView=key;updateSelection();},refreshRange:updateSelection,renderLoadout:()=>toolsUI.renderLauncher(),$,getProject:()=>project,getSelected:()=>selected,select:id=>{resetGroupSelection();selected=id;},save,rebuild,field,advancedInspector,advancedWeaponFields,loadProject,toast,objectList,setTool:(id,preset,texture)=>{if(id==='erase'&&hasPlacementTool()){setPlacementAction('erase');return;}if(texture!==undefined)placementTexture=texture;closeStageExtra();resetGroupSelection();if(preset&&id==='town')townPreset=preset;if(preset&&id==='door')doorPreset=preset;if(preset&&id==='weapon')weaponPresetId=preset;if(preset&&['box','wall','floor','ramp','roof'].includes(id))piecePresets[id]=preset;if(mode==='play')setMode('edit');tool=id;raceGateRole=id==='raceGate'?preset:'';if(raceGateRole)toast(RACE_ENDPOINT_LABELS[raceGateRole]+'をおくどうろをえらぼう');refreshTownLots();if(townLotTool()){townUI?.clear();toast(townLotHint());}document.querySelectorAll('[data-town-kind]').forEach(button=>button.setAttribute('aria-pressed',String(id==='town'&&button.dataset.townKind===townPreset)));placementLook=placementErase=false;editorPointer=null;syncPlacementUI();document.querySelectorAll('[data-part]').forEach(x=>{const active=x.dataset.part===(['gableLeft','gableRight'].includes(preset)?'roof':id==='box'&&piecePresets.box!=='box'?'furniture':id==='door'&&DOOR_PRESETS[doorPreset]?.window?'wall':id)&&(id!=='raceGate'||(x.dataset.raceEndpoint||'')===raceGateRole);x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});}});
function inspector({keepLiveEditor=false}={}){if(!keepLiveEditor)closeLiveRangeEditor();workshop.inspect();positionPlacementPanel();}
$('#common-preview-back3').onclick=()=>workshop.resumeBasic();$('#common-preview-done3').onclick=()=>workshop.finishBasic();
function renderPlayerRules(){playerRulesUI.render();}
function weaponFields(){workshop.weapons();renderPlayerRules();}
loadingScreen.dataset.phase='編集の道具の準備';
if(carTemplate)roadEditor=createRoadEditor({$,getProject:()=>project,save,rebuild,view:roadView,toast,
 pickLand:event=>hits(event,groundMeshes())[0]?.point,
 pickRoad:event=>{
  const hit=hits(event,roadView.surfaces()).find(visibleHit);
  return hit?{id:hit.object.parent.userData.roadId,point:hit.point,distance:hit.distance}:null;
 },
 pickPart:event=>{
  const hit=hits(event,[objectsGroup]).find(candidate=>visibleHit(candidate)&&objectId(candidate.object));
  return hit?{id:objectId(hit.object),distance:hit.distance}:null;
 },
 erasePart:id=>{
  project.objects=project.objects.filter(part=>part.id!==id);
  if(selected===id)selected=null;
  save();rebuild();updateSelection();toast('パーツをこわしたよ');
 },
 pickHandle:event=>hits(event,roadView.handles())[0]?.object.userData.roadHandle??-1,
 pickStylePoint:event=>{
  const hit=hits(event,[roadView.styleMarkerSurface])[0];
  return hit?roadView.stylePointAt(hit.instanceId):null;
 },
 pointerAtHeight:pointOnDragPlane,
 isOnStage:withinSurface,
 focusHeight:height=>{if(Math.abs(height-editTarget.y)>24)editTarget.y=height;},
 focusRoad:()=>{
 closeStageExtra();resetGroupSelection();resetInput();selected=null;updateSelection();
}});
if(carTemplate)townUI=installTownUI({$,getProject:()=>project,getSelected:editedObject,save,view:townView,field,onClose:syncSelectedPartActions,toast,
 showRoadBreak:ends=>{roadEditor.repairGap(ends);focusRoadBreak(ends.map(end=>end.point));},
 pickTownPart:event=>{
  if(!withinSurface(event))return null;
  const markers=townView.routeCandidateSurface;
  const marker=markers.visible?hits(event,[markers])[0]:null;
  return marker?townView.routeCandidateId(marker.instanceId):objectId(hits(event,[objectsGroup]).find(visibleHit)?.object);
 }});
const supplyView=createSupplyView(scene);
createSupplyUI({$,getProject:()=>project,save,scene,toast,focusRoute:(route,index)=>{
 closeStageExtra();
 const span=Math.hypot(route[1].x-route[0].x,route[1].z-route[0].z);
 const focus=index!==undefined||span>100?route[index??0]:{x:(route[0].x+route[1].x)/2,z:(route[0].z+route[1].z)/2};
 editTarget.set(focus.x,0,focus.z);
 editYaw=0;editPitch=1.4;editDistance=index!==undefined||span>100?50:Math.max(48,span*.9);
}});
const assemblyDialog=$('#assembly-dialog3'),assemblyGhost=new T.Group();scene.add(assemblyGhost);
const assemblyGhostMaterial=new T.MeshBasicMaterial({color:0x53d9b4,transparent:true,opacity:.42,depthWrite:false});
let partsToSave=[];
function closeStageExtra(){
 stageExtra=null;assemblyGhost.clear();$('#stage-extra3').hidden=true;
}
function openStageExtra(action){
 if(action.carStart)closeLiveRangeEditor();
 closeStageExtra();setMultiSelect(false);
 stageExtra=action;$('#stage-extra3').hidden=false;
 $('#stage-extra-turn3').hidden=$('#stage-extra-place3').hidden=!action.asset;
 $('#car-start-turn3').hidden=$('#car-start-auto3').hidden=!action.carStart;
 syncCarStartActions();
 $('#stage-extra-place3').disabled=true;
 setReadingText($('#stage-extra-note3'),action.carStart?'スタートにしたい道や地面をタップ':action.asset?'置きたい場所をタップ':'地面や床をタップして、そこから始めよう');
}
function renderAssemblyList(){
 const list=$('#assembly-list3');list.replaceChildren();
 for(const asset of project.assemblies||[]){
  const button=document.createElement('button');button.textContent=asset.name;button.dataset.noFurigana='';
  button.onclick=()=>{assemblyDialog.close();openStageExtra({asset,turns:0});};list.append(button);
 }
 if(!list.childElementCount)setReadingText(list,'「まとめてえらぶ」から、組み合わせを保存できるよ。');
}
$('#assembly-open3').onclick=()=>{partsToSave=[];$('#assembly-name-row3').hidden=true;renderAssemblyList();assemblyDialog.showModal();};
$('#assembly-save-open3').onclick=()=>{
 cancelGroupDrag();partsToSave=project.objects.filter(part=>groupIds.has(part.id));
 if(!partsToSave.length||partsToSave.some(part=>!GRID_PARTS.has(part.type))){toast('まとめて保存する建築パーツをえらぼう');return;}
 $('#assembly-name-row3').hidden=false;$('#assembly-name3').value='';renderAssemblyList();assemblyDialog.showModal();
};
$('#assembly-save3').onclick=()=>{
 try{saveAssembly(project,partsToSave,$('#assembly-name3').value);save();partsToSave=[];$('#assembly-name-row3').hidden=true;renderAssemblyList();toast('自分のパーツに保存したよ');}
 catch(error){toast(error.message);}
};
$('#try-here3').onclick=()=>openStageExtra({tryHere:true});
const carStartButton=$('#set-car-start3');
$('#lap-direction3').onclick=reverseLapDirection;
carStartButton.hidden=!carTemplate;
carStartButton.onclick=()=>openStageExtra({carStart:true});
function syncCarStartActions(){
 $('#car-start-turn3').disabled=$('#car-start-auto3').disabled=!project.carStart;
}
function setCarStart(start){
 if(start)project.carStart=start;
 else delete project.carStart;
 syncCarStartActions();
 save();rebuild();
 $('#stage-extra-note3').textContent=start?'スタートをきめたよ。べつの場所もえらべるよ。':'さいしょの道からスタートするよ。';
}
$('#car-start-turn3').onclick=()=>{
 if(!project.carStart)return;
 const start=project.carStart;
 setCarStart({...start,heading:(start.heading+Math.PI)%(2*Math.PI)});
};
$('#car-start-auto3').onclick=()=>setCarStart(null);
$('#stage-extra-close3').onclick=closeStageExtra;
$('#stage-extra-turn3').onclick=()=>{if(!stageExtra?.asset)return;stageExtra.turns=(stageExtra.turns+1)%4;previewAssembly();};
$('#stage-extra-place3').onclick=()=>{
 if(!stageExtra?.asset||!stageExtra.point)return;
 const result=assemblyCandidate(project,stageExtra.asset,stageExtra.point,stageExtra.turns);
 if(result.reason){previewAssembly();return;}
 const candidate={...project,objects:[...project.objects,...assemblyCopies(result.parts)]};
 try{validate3D(candidate);project.objects=candidate.objects;refreshGroupEdit();toast('自分のパーツを置いたよ');}
 catch(error){toast(error.message);}
};
function previewAssembly(){
 if(!stageExtra?.point)return;
 const result=assemblyCandidate(project,stageExtra.asset,stageExtra.point,stageExtra.turns);
 assemblyGhost.clear();assemblyGhostMaterial.color.set(result.reason?0xee8592:0x53d9b4);
 for(const part of result.parts){
  const preview=partModel(part);preview.position.set(part.x,part.y,part.z);
  preview.traverse(child=>{if(child.isMesh)child.material=assemblyGhostMaterial;});assemblyGhost.add(preview);
 }
 $('#stage-extra-place3').disabled=!!result.reason;
 $('#stage-extra-note3').textContent=result.reason?kanaText(result.reason):stageExtra.asset.name;
}
function handleStageExtra(event){
 const roadSurfaces=stageExtra.tryHere||stageExtra.carStart?roadView?.surfaces()||[]:[];
 const hit=hits(event,[objectsGroup,...groundMeshes(),...roadSurfaces]).find(visibleHit);
 if(!hit)return true;
 const normal=hit.face?.normal.clone().transformDirection(hit.object.matrixWorld);
 if(hit.object===terrainView?.land&&terrainHasWater(project.terrain,project.water,hit.point.x,hit.point.z)){toast('水のないところをえらぼう');return true;}
 if(stageExtra.asset){
  if(!normal||normal.y<.45){toast('地面かパーツの上をえらぼう');return true;}
  stageExtra.point={x:hit.point.x,y:Math.max(0,Math.round(hit.point.y*4)/4),z:hit.point.z};previewAssembly();return true;
 }
 const onRoad=hit.object.userData.roadSurface&&normal?.y>.45;
 const road=onRoad&&nearestRoad(project.roads.filter(item=>item.id===hit.object.parent.userData.roadId),hit.point);
 if(stageExtra.carStart){
  const {x,z}=hit.point,limit=coordinateLimit(project);
  if(Math.abs(x)>limit||Math.abs(z)>limit){toast('マップの中をえらぼう');return true;}
  if(!road&&(normal?.y<.45||!groundMeshes().includes(hit.object))){toast('道か地面をえらぼう');return true;}
  const y=road?.y??terrainHeight(project.terrain,x,z);
  const heading=road?.heading??editYaw;
  const start={x,y,z,heading,...(road?{roadId:road.roadId}:{})};
  const size=carDimensions(project.carAppearance),radius=size?size.width/2:.9,clearance=size?.height??1.4;
  if(solids(project.objects).some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius&&y<o.y+o.h-.02&&y+clearance>o.y)){
   toast('くるまをおける、ひろい場所をえらぼう');return true;
  }
  setCarStart(start);return true;
 }
 const start=road?{x:hit.point.x,y:Math.max(0,hit.point.y-.025),z:hit.point.z,heading:road.heading}:
  normal?.y>.45&&(hit.object===terrainView?.land&&hit.point.y<0?{x:hit.point.x,y:hit.point.y,z:hit.point.z}:temporarySpawn(hit.point,solids(project.objects),project));
 if(start)setMode('play',{spawn:start});else toast('立てる地面や床をえらぼう');
 return true;
}
createWorldUI({getProject:()=>project,changeGroundTexture:texture=>{if(texture==='plain')delete project.groundTexture;else project.groundTexture=texture;updateWorld();save();},beforeOpen:()=>{if(mode==='play')setMode('edit');},center:()=>editTarget,resize:size=>{project.worldSize=size;rebuild();save();inspector();},focus:point=>{editTarget.set(point.x,terrainHeight(project.terrain,point.x,point.z),point.z);editDistance=30;},spawn:point=>{
 if(carTemplate)setCarStart({...point,y:terrainHeight(project.terrain,point.x,point.z),heading:project.carStart?.heading??0});
 else{project.spawn={...point,y:0};spawnMark.position.set(point.x,courseStart(project).y+.015,point.z);save();}
 toast('スタートを動かしました');
}});
loadingScreen.dataset.phase='道路とパーツの表示';
rebuild();
loadingScreen.dataset.phase='編集画面の表示';
objectList();inspector();weaponFields();applyReadings(document.body);loadingScreen.hidden=true;requestAnimationFrame(frame);
if(checkCarStartup)toast('動作確認用のステージです。編集は自動保存されません。');
