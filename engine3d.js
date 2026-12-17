import {performanceFor,validRide} from './vehicle3d.js';
import {validRacePlay,readyLaunch,draftBoost,raceItems} from './race-play3d.js?v=20261218d';
import {createRoadNetwork} from './road-network3d.js?v=20261216l';
import {SAND_HEIGHT,terrainHasWater,terrainHeight,validTerrain,WATER_LEVEL} from './terrain3d.js?v=20261216c';
import {courseStart,createRoadBarrierQuery,createRoadFootprintQuery,createRoadSurfaceQuery,ROAD_DECK_DEPTH,validRoads} from './road3d.js?v=20261216l';
import {carDimensions,carMotion,createCarRun,raceEndpoint,raceGateHeading,RACE_ENDPOINT_LABELS,DEFAULT_SIGNAL_GREEN,RACE_LAP_OPTIONS,SIGNAL_GREEN_TIMES,updateRaceGates,upgradeCarTuning,validCarAppearance,validCarTuning,validGateFit} from './race3d.js?v=20261218d';
import {configureTownPart,upgradeTownDriveway,validTownPart,townSolids,townRoadEntrances,validRivals} from './town3d.js?v=20261216l';
import {createRaceGrid,createTownTraffic,launchRace,raceCarContact,stepRaceRivals,stepTownTraffic} from './town-traffic3d.js?v=20261218d';
import {canTextureBlock,validBlockTexture,validGroundTexture} from './block-textures3d.js?v=20261216l';
import {validAssemblies} from './assembly3d.js?v=20261216l';
import {validSupplyFlight,createSupplyFlight,updateSupplyFlight} from './supply3d.js?v=20261216l';
import {isFurniture,validFurniture,furnitureSolids} from './furniture3d.js?v=20261119d';
import {FALL_DEFAULTS,validFallDamage,updatePlayerFall,resetPlayerFall} from './fall-damage3d.js?v=20261119d';
import {validArchitecture,fenceSolids,isDiagonal,diagonalContains,diagonalInterval,stairSolids} from './architecture3d.js?v=20261216j';
import {initializeCharacterDefaults,synchronizeCharacterDefaults,sharedKeys} from './character-defaults3d.js?v=20261216l';
import {companionsAt,updatePlates,validCharacterSettings} from './actor3d.js?v=20261216l';
import {stepAllies} from './ally3d.js?v=20261216l';
import {validEnemyLoot} from './enemy-loot3d.js?v=20261216l';
import {validPatrolRoute,validWaypoints} from './patrol-route3d.js?v=20261119d';
import {validLibrary} from './assets3d.js?v=20261216l';
import {moveEnemy,canEnemyEnter,validEnemyMovement} from './enemy-ai3d.js?v=20261216l';
import {worldMoveRange,validMoveRange,validAttackRange,inAttackRange,enemyYaw,defaultEnemyRanges} from './enemy-range3d.js?v=20261216l';
import {enemyGunMuzzle,playerGunMuzzle,finitePoint} from './muzzle3d.js?v=20261216g';
import {doorSolids,doorCanOpen,doorInteraction,prepareDoorPanels,setDoorPanelOpen,doorFrameSolids,validDoor,nearbyDoor,doorwayOccupied,animateDoors} from './doors3d.js?v=20261119d';
import {nearbyObjects} from './spatial3d.js?v=20261210d';
import {COURSE_PART_TYPES,MAX_PARTS,MAX_CAR_ELEVATION,partHeightLimit} from './limits3d.js?v=20261216c';
import {DASH_PAD_SECONDS,RACE_ITEM_NAMES,collectRaceItem,dashPadCrossed,expireRaceSlicks,hitRaceSlick,raceSlickAmount,roadPartOffset,roadPartSpan,useRaceItem} from './road-part3d.js?v=20261218b';
import {worldSize,worldHalf,coordinateLimit,WORLD_SIZES} from './world3d.js?v=20261119d';
import {settleLoot} from './loot3d.js?v=20261216l';
import {validEvents,actionsFor,fireEvents} from './events3d.js?v=20261216l';
import {upgradeTool,safeShot,DESTRUCTIBLE_TYPES,LIMITS} from './weapons3d.js?v=20261216j';
import {shootVolley,updateCombat,resolveShotOrigin} from './combat3d.js?v=20261216l';
import {BUILD_TYPES,constructionPart,topAt,bottomAt,defaultLoadout,validTool,placeStructure,giveBlock,placeBlock} from './building3d.js?v=20261216l';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const ENEMY_SCALES=Array.from({length:19},(_,i)=>1+i/2);
export const PARTS={town:'まちのパーツ',trafficSignal:'しんごうき',raceGate:'ゲート',actor:'役者キャラクター',plate:'床スイッチ',ally:'味方ロボット',weapon:'銃アイテム',ramp:'スロープ',stairs:'階段',wall:'壁',floor:'床',roof:'屋根',box:'ブロック',platform:'足場',ladder:'はしご',moving:'動く足場',bounce:'ジャンプ台',dashPad:'ダッシュ床',itemBox:'アイテムボックス',enemy:'敵ロボット',star:'星',key:'カギ',door:'ドア',heal:'回復',checkpoint:'セーブポイント',hazard:'ダメージ床',goal:'ゴール'};
export const BEHAVIORS={chase:'プレイヤーを追いかける',patrol:'行ったり来たり',search:'歩き回って探す'};
export const ENEMY_PRESETS={chase:{name:'追いかける敵',program:[{action:'chase',speed:2}]},patrol:{name:'行ったり来たり',program:[{action:'patrol',speed:2}]},search:{name:'歩き回って探す',program:[{action:'search',speed:2}]},still:{name:'動かない',program:[]}};
export const WEAPON_PRESETS={standard:{name:'ふつうのブラスター',speed:24,interval:.25,damage:1,spread:1,projectile:'ball',impact:'damage',size:.2,spreadAngle:20,blastRadius:3,range:60,recoil:1,aimJitter:1,pattern:'fan'},rapid:{name:'マシンガンのヒント',speed:40,interval:.08,damage:2,spread:1,projectile:'ball',impact:'damage',size:.15,spreadAngle:10,blastRadius:3,range:30,recoil:4,aimJitter:5,pattern:'fan'},spread:{name:'ひろがる弾のヒント',speed:22,interval:.5,damage:2,spread:5,projectile:'ball',impact:'damage',size:.2,spreadAngle:35,blastRadius:3,range:15,recoil:.6,aimJitter:.7,pattern:'cone'},power:{name:'パワーブラスター',speed:18,interval:.8,damage:10,spread:1,projectile:'ball',impact:'damage',size:.5,spreadAngle:20,blastRadius:3,range:40,recoil:.2,aimJitter:.3,pattern:'fan'},rocket:{name:'ロケットランチャーのヒント',speed:18,interval:.8,damage:20,spread:1,projectile:'rocket',impact:'explode',size:.5,spreadAngle:0,blastRadius:4,range:45,recoil:.2,aimJitter:.3,pattern:'fan'}};
export const CONDITION_NAMES={allies:'仲間を連れてきたら',unset:'クリア条件をえらぶ',touch:'そのまま',stars:'星を集めたら',keys:'カギを集めたら',enemies:'敵を全員たおしたら'};
const solidTypes=new Set(['box','platform','moving','door','wall','floor','roof','ramp']);
export function settingsFor(type){return {axis:'x',distance:3,speed:2,value:type==='bounce'?11:type==='star'?5:1,condition:type==='goal'?'unset':type==='door'?'keys':'touch',required:1};}
export function part(type,x=0,z=-5){if(type==='dashPad')return {...part('bounce',x,z),type,w:2.2,d:2.6};if(type==='itemBox')return {...part('bounce',x,z),type,w:1.85,h:1.5,d:1.85};if(type==='town')return configureTownPart({id:crypto.randomUUID(),type,x,y:0,z,hp:3,program:[],settings:settingsFor(type)});if(type==='ladder')return {id:crypto.randomUUID(),type,x,y:0,z,w:1.15,h:3,d:.5,hp:3,rotation:0,program:[],settings:settingsFor(type)};if(type==='trafficSignal')return {id:crypto.randomUUID(),type,x,y:0,z,w:.55,h:3.4,d:.55,hp:3,rotation:0,program:[],settings:settingsFor(type)};if(type==='raceGate')return {id:crypto.randomUUID(),type,x,y:0,z,w:4,h:3,d:.6,hp:3,rotation:0,gateOrder:1,program:[],settings:settingsFor(type)};if(Object.hasOwn(BUILD_TYPES,type))return constructionPart(type,x,z);return {id:crypto.randomUUID(),type,x,y:['platform','moving'].includes(type)?1:0,z,w:['box','platform','moving'].includes(type)?4:type==='door'?3:2,h:type==='box'?3:['platform','moving'].includes(type)?.5:['bounce','hazard'].includes(type)?.2:type==='door'?3:2,d:type==='door'?.6:['box','platform','moving'].includes(type)?4:2,hp:DESTRUCTIBLE_TYPES.has(type)?20:3,...(DESTRUCTIBLE_TYPES.has(type)?{destructible:true,destroyEvents:[{type:'dropSelf'}]}:{}),program:[],settings:settingsFor(type),...(type==='weapon'?{weaponId:'@random'}:{}),...(type==='enemy'?{attackEnabled:true,attackSpeed:3,program:[{action:'search',speed:2}],routine:{idle:'wait',notice:'near',lost:'return'},dropHeldWeapon:true,enemyDrops:[{type:'star'}],...defaultEnemyRanges({x,z})}:{})};}
export function fresh3D(template){const weapon={speed:24,interval:.25,damage:1,spread:1};return {version:1,kind:'game-lab-3d',worldSize:template==='car'?240:60,playerHitsAlly:true,title:template==='car'?'わたしのくるまコース':'わたしの3Dワールド',...(template==='car'?{template:'car'}:{}),spawn:{x:0,y:0,z:8},weapon,loadout:defaultLoadout(weapon),objects:[]};}
export function validate3D(data,skipShared=false){
  const p=structuredClone(data),number=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  if(p?.worldSize!==undefined&&!WORLD_SIZES.includes(p.worldSize))throw Error('マップのひろさを確認してください');
  const limit=coordinateLimit(p);if(p)p.worldSize=worldSize(p);
  if(!p||p.kind!=='game-lab-3d'||p.version!==1||typeof p.title!=='string'||p.title.length>40||!p.spawn||!['x','z'].every(k=>number(p.spawn[k],-limit,limit))||p.spawn.y!==0||!Array.isArray(p.objects)||p.objects.length>MAX_PARTS)throw Error('3D作品の形式がちがいます');
  if(!validGroundTexture(p.groundTexture))throw Error('じめんのもようをたしかめてね');
  if(p.playerRules!==undefined&&(!p.playerRules||!Number.isInteger(p.playerRules.hp)||!number(p.playerRules.hp,1,100)||!number(p.playerRules.speed,1,12)||!number(p.playerRules.jumpHeight,.5,8)||!validFallDamage(p.playerRules.fallDamage)))throw Error('プレイヤーの設定を確認してください');
  if(!p.weapon||!number(p.weapon.speed,5,60)||!number(p.weapon.interval,.1,2)||!Number.isInteger(p.weapon.damage)||!number(p.weapon.damage,1,10)||![1,3,5].includes(p.weapon.spread))throw Error('武器の設定を確認してください');
  if(p.loadout===undefined)p.loadout=defaultLoadout(p.weapon);
  if(Array.isArray(p.loadout))p.loadout.forEach(upgradeTool);
  if(!Array.isArray(p.loadout)||!p.loadout.length||p.loadout.length>8||!p.loadout.every(validTool)||new Set(p.loadout.map(t=>t.id)).size!==p.loadout.length)throw Error('持ちものの設定を確認してください');
  if(p.template!==undefined&&p.template!=='car')throw Error('さくひんの種類をたしかめてね');
  if(p.racePlay!==undefined&&(p.template!=='car'||!validRacePlay(p.racePlay)))throw Error('レースのあそびかたをたしかめてね');
  if(p.raceLaps!==undefined&&(p.template!=='car'||!RACE_LAP_OPTIONS.includes(p.raceLaps)))throw Error('レースのしゅうかいをたしかめてね');
  if(p.signalGreen!==undefined&&(p.template!=='car'||!SIGNAL_GREEN_TIMES.includes(p.signalGreen)))throw Error('青しんごうのながさをたしかめてね');
  if((p.handling!==undefined&&!['arcade','classic'].includes(p.handling))||
     (p.cameraStyle!==undefined&&!['chase','steady'].includes(p.cameraStyle)))throw Error('はしりかたをたしかめてね');
  if(p.rivals!==undefined&&(p.template!=='car'||!validRivals(p.rivals)||p.rivals.some(r=>r.ride!==undefined&&!validRide(r.ride))))throw Error('レースのあいてをたしかめてね');
  if(p.template==='car'&&p.carTuning&&typeof p.carTuning==='object')p.carTuning=upgradeCarTuning(p.carTuning);
  if(p.carTuning!==undefined&&(p.template!=='car'||!validCarTuning(p.carTuning)))throw Error('くるまのせっていをたしかめてね');
  if(p.carAppearance!==undefined&&(p.template!=='car'||!validCarAppearance(p.carAppearance)))throw Error('くるまのみためをたしかめてね');
  const start=p.carStart;
  if(start!==undefined&&(p.template!=='car'||!start||!number(start.x,-limit,limit)||!number(start.z,-limit,limit)||
   !number(start.y,-3,MAX_CAR_ELEVATION)||!Number.isFinite(start.heading)||
   (start.roadId!==undefined&&(typeof start.roadId!=='string'||start.roadId.length>80))))throw Error('くるまのスタートをたしかめてね');
  if((p.roads!==undefined&&p.template!=='car')||!validRoads(p.roads,p))throw Error('どうろのせっていをたしかめてね');
  if(p.terrain!==undefined&&(p.template!=='car'||!validTerrain(p.terrain,p)))throw Error('地形のせっていをたしかめてね');
  if(p.water!==undefined&&(!p.terrain||!validTerrain(p.water,p,[1])))throw Error('水のせっていをたしかめてね');
  if(!validSupplyFlight(p.supplyFlight,p))throw Error('そらからアイテムをとどけるせっていをたしかめてね');
  if(!validAssemblies(p.assemblies))throw Error('自分のパーツを確認してください');
  for(const asset of p.assemblies||[]){
   validate3D({...p,worldSize:960,objects:asset.parts,assemblies:undefined,supplyFlight:undefined,roads:undefined,characterDefaults:undefined},true);
   if(p.template==='car')asset.parts=asset.parts.filter(object=>object.type!=='trafficSignal');
  }
  if(!validLibrary(p.library))throw Error('作品の素材を確認してください');
  const ids=new Set(),endpointRoles=new Set();for(const o of p.objects){
    if(!validWaypoints(o.waypoints,limit)||(o.routeEnd!==undefined&&!['loop','reverse','stop'].includes(o.routeEnd))||!validPatrolRoute(o.patrolRoute,limit)||!validEnemyMovement(o)||!validMoveRange(o.moveRange)||!validAttackRange(o.searchRange))throw Error('敵の移動・探すはんいを確認してください');
    if(o.attackRange!==undefined&&(o.type!=='enemy'||!validAttackRange(o.attackRange)))throw Error('敵の射撃はんいを確認してください');
    if(Array.isArray(o.enemyDrops))for(const drop of o.enemyDrops)if(drop?.type==='experience')drop.type='star';
    if(o.type==='ally'&&((o.allyRangeCells!==undefined&&(!Number.isInteger(o.allyRangeCells)||!number(o.allyRangeCells,1,15)))||(o.playerHitsAlly!==undefined&&typeof o.playerHitsAlly!=='boolean')))throw Error('味方の射程と当たり方を確認してください');
    if(!validEnemyLoot(o))throw Error('敵が落とすアイテムを確認してください');
    if(o.type==='ally'&&((o.allyAttack!==undefined&&!['auto','assist'].includes(o.allyAttack))||(o.allyGun!==undefined&&typeof o.allyGun!=='string')))throw Error('味方の設定を確認してください');
    if(o.movementSpeed!==undefined&&(o.type!=='enemy'||!number(o.movementSpeed,.5,8)))throw Error('敵の速さを確認してください');
    if(o.enemyScale!==undefined&&(o.type!=='enemy'||!ENEMY_SCALES.includes(o.enemyScale)))throw Error('敵の大きさを確認してください');
    if(!validCharacterSettings(o))throw Error('役者・スイッチ・回復の設定を確認してください');
    if(!validFurniture(o)||!validDoor(o)||!validArchitecture(o))throw Error('ドアの設定を確認してください');
    if(o.type==='raceGate'&&(!Number.isInteger(o.gateOrder)||!number(o.gateOrder,1,MAX_PARTS)||!validGateFit(o)))throw Error('ゲートの順ばんをたしかめてね');
    if(o.gateRole!==undefined){
     if(p.template!=='car'||o.type!=='raceGate'||!Object.hasOwn(RACE_ENDPOINT_LABELS,o.gateRole)||endpointRoles.has(o.gateRole))throw Error('スタートとゴールをたしかめてね');
     endpointRoles.add(o.gateRole);
    }
    if(o.type==='town'){
     if(p.template!=='car'||!validTownPart(o))throw Error('まちのパーツをたしかめてね');
     upgradeTownDriveway(o,p.roads);
    }
    if(!validEvents(o))throw Error('イベントの設定を確認してください');
    if(o.texture!==undefined&&(!canTextureBlock(o)||!validBlockTexture(o.texture)))throw Error('ブロックのもようをたしかめてね');
    if(o.type==='stairs'&&(p.template==='car'||o.h!==3))throw Error('かいだんのせっていをたしかめてね');
    if(['dashPad','itemBox'].includes(o.type)&&p.template!=='car')throw Error(PARTS[o.type]+'はくるま版で使おう');
    const sizeLimit=o.type==='town'?16:o.type==='enemy'?Math.max(10,2*(o.enemyScale||1)):o.type==='raceGate'&&o.gateWidth!==undefined?Math.max(13,o.gateWidth+1):10;
    const sizes=['w','h','d'].every(k=>number(o[k],['wall','floor','roof','ramp','bounce','dashPad','hazard','door'].includes(o.type)?.2:.5,sizeLimit));
    if(o.rotation!==undefined&&!(['ramp','stairs'].includes(o.type)||o.type==='door'||o.type==='ladder'||o.type==='trafficSignal'||o.furnitureKind||o.wallHalf||o.roofStyle==='slope'?[0,90,180,270]:[0,90]).includes(o.rotation))throw Error('部品の向きを確認してください');
    if(o.roadSlope!==undefined&&(p.template!=='car'||!COURSE_PART_TYPES.includes(o.type)||o.type==='ramp'||
     !o.roadSlope||!number(o.roadSlope.x,-2.3,2.3)||!number(o.roadSlope.z,-2.3,2.3)||
     Math.hypot(o.roadSlope.x,o.roadSlope.z)>2.3))throw Error('パーツのかたむきをたしかめてね');
    if(!Object.hasOwn(PARTS,o.type)||typeof o.id!=='string'||ids.has(o.id)||!['x','z'].every(k=>number(o[k],-limit,limit))||!number(o.y,0,partHeightLimit(o.type,p))||!sizes||!Number.isInteger(o.hp)||!number(o.hp,1,o.type==='enemy'?500:DESTRUCTIBLE_TYPES.has(o.type)?200:20)||!Array.isArray(o.program)||o.program.length>8)throw Error('パーツの設定を確認してください');ids.add(o.id);if(DESTRUCTIBLE_TYPES.has(o.type)){if(o.destructible===undefined)o.destructible=true;if(typeof o.destructible!=='boolean')throw Error('ブロックの体力設定を確認してください');}
    for(const b of o.program)if((!Object.hasOwn(BEHAVIORS,b.action)&&b.action!=='shoot')||!number(b.speed,.5,8))throw Error('うごきの設定を確認してください');
    if(o.type==='enemy'){if(o.facing!==undefined&&![0,90,180,270].includes(o.facing))throw Error('敵の向きを確認してください');if(o.attackEnabled!==undefined&&typeof o.attackEnabled!=='boolean'||o.attackSpeed!==undefined&&!number(o.attackSpeed,.5,8)||o.enemyWeaponId!==undefined&&typeof o.enemyWeaponId!=='string')throw Error('敵の攻撃設定を確認してください');upgradeEnemy(o);}
    if(o.settings===undefined)o.settings=settingsFor(o.type);
    const s=o.settings;if(!s||!['x','y','z'].includes(s.axis)||!number(s.distance,.5,8)||!number(s.speed,.5,5)||!Number.isInteger(s.value)||!number(s.value,1,20)||!Object.hasOwn(CONDITION_NAMES,s.condition)||!Number.isInteger(s.required)||!number(s.required,1,20))throw Error('しかけの設定を確認してください');
  }
  if(p.template==='car'){
   p.objects=p.objects.filter(object=>object.type!=='trafficSignal');
   if(p.assemblies)p.assemblies=p.assemblies.filter(asset=>asset.parts.length);
  }
  if(p.playerHitsAlly!==undefined&&typeof p.playerHitsAlly!=='boolean')throw Error('作品のルールを確認してください');
  const allies=p.objects.filter(o=>o.type==='ally');
  p.playerHitsAlly??=allies.length>0&&allies.every(a=>a.playerHitsAlly===true);
  for(const ally of allies)delete ally.playerHitsAlly;
  if(p.characterDefaults!==undefined&&!skipShared){
    if(!p.characterDefaults||typeof p.characterDefaults!=='object')throw Error('ぜんたい設定を確認してください');
    for(const type of ['enemy','ally',...(p.characterDefaults.block!==undefined?['block']:[])]){
      const base=p.characterDefaults[type];
      if(!base||typeof base!=='object'||Object.keys(base).some(key=>!sharedKeys(type).includes(key)))throw Error('ぜんたい設定を確認してください');
      const template={...part(type==='block'?'box':type,0,0),...structuredClone(base)};
      if(template.enemyScale)template.w=template.h=template.d=2*template.enemyScale;
      validate3D({...p,objects:[template],assemblies:undefined,roads:undefined,characterDefaults:undefined},true);
    }
    for(const object of p.objects)if(object.characterOverrides!==undefined&&(!Array.isArray(object.characterOverrides)||object.characterOverrides.some(key=>!sharedKeys(object.type).includes(key))))throw Error('個別設定を確認してください');
    initializeCharacterDefaults(p,part);
  }
  return p;
}
function tiltedSolids(o,parts){
 if(!o.roadSlope)return parts;
 return parts.map(part=>{
  const shift=roadPartOffset(o.roadSlope,part.x-o.x,part.y-o.y,part.z-o.z);
  return {...part,x:o.x+shift.x,y:o.y+shift.y,z:o.z+shift.z};
 });
}
export const solids=objects=>objects.flatMap(o=>o.type==='town'?townSolids(o):o.type==='stairs'?stairSolids(o):isFurniture(o)?tiltedSolids(o,furnitureSolids(o)):o.type==='door'?doorSolids(o):o.wallStyle&&!isDiagonal(o)?tiltedSolids(o,fenceSolids(o)):solidTypes.has(o.type)&&!o.open?[o]:[]);
const bodyRadius=p=>p.collisionRadius??(p.type==='enemy'?.55*(p.enemyScale||1):.35);
const bodyExtent=(p,axis)=>p.collisionExtents?.[axis]??bodyRadius(p);
const bodyHeight=p=>p.collisionExtents?.height??1.7*(p.enemyScale||1);
function roadPartContact(p,o){
 return roadPartSpan(o,p.x,p.z)??roadPartSpan(o,p.x,p.z,bodyExtent(p,'x'),bodyExtent(p,'z'));
}
function overlaps(p,o){
 if(o.roadSlope){
  const span=roadPartSpan(o,p.x,p.z,bodyExtent(p,'x'),bodyExtent(p,'z'));
  return !!span&&p.y<span.top-.001&&p.y+bodyHeight(p)>span.bottom+.001;
 }
 return (!isDiagonal(o)||diagonalContains(o,p.x,p.z,bodyRadius(p)))&&Math.abs(p.x-o.x)<o.w/2+bodyExtent(p,'x')-.00001&&Math.abs(p.z-o.z)<o.d/2+bodyExtent(p,'z')-.00001&&p.y<topAt(o,p.x,p.z)-.001&&p.y+bodyHeight(p)>bottomAt(o,p.x,p.z)+.001;
}

function carCollisionExtents({width,length,height},heading){
 const sine=Math.abs(Math.sin(heading)),cosine=Math.abs(Math.cos(heading));
 return {x:(width*cosine+length*sine)/2,z:(width*sine+length*cosine)/2,height};
}
const ladderFacing=ladder=>({x:Math.sin((ladder.rotation||0)*Math.PI/180),z:Math.cos((ladder.rotation||0)*Math.PI/180)});
function ladderContact(player,ladder){
 const n=ladderFacing(ladder),dx=player.x-ladder.x,dz=player.z-ladder.z;
 const front=dx*n.x+dz*n.z,across=Math.abs(dx*n.z-dz*n.x),width=(ladder.rotation||0)%180===90?ladder.d:ladder.w;
 return across<=width/2+.3&&front>=-.95&&front<=1.05?front:null;
}
function climbLadder(player,terrain,input,dx,dz,dt){
 const ladders=terrain.filter(o=>o.type==='ladder'&&!o.hidden&&o.hp>0);
 let ladder=ladders.find(o=>o.id===player.climbing);
 if(player.climbing&&!ladder)player.climbing=null;
 const sideways=Math.abs(input.x)>.3&&Math.abs(input.x)>Math.abs(input.z);
 if(sideways||input.jump){
  if(ladder){player.climbing=null;player.ignoredLadder=ladder.id;if(input.jump)player.vy=(player.jumpSpeed??7)*.65;}
  return false;
 }
 if(!ladder){
  const ignored=ladders.find(o=>o.id===player.ignoredLadder);
  if(!ignored||ladderContact(player,ignored)===null||player.grounded)player.ignoredLadder=null;
  if(Math.abs(input.z)<.1)return false;
  ladder=ladders.find(o=>{
   if(o.id===player.ignoredLadder)return false;
   const front=ladderContact(player,o),top=o.y+o.h,n=ladderFacing(o),toward=dx*n.x+dz*n.z;
   if(front===null||player.y<o.y-.25||player.y>top+.42)return false;
   if(player.y>=top-.22)return toward>.0001;
   return input.z<0&&front>=0&&toward<-.0001;
  });
  if(!ladder)return false;
  player.ladderForwardDown=input.z<0&&player.y>=ladder.y+ladder.h-.22;
 }
 const n=ladderFacing(ladder),walls=solids(terrain),top=ladder.y+ladder.h;
 const vertical=player.ladderForwardDown?input.z:-input.z;
 const pose={...player,x:ladder.x+n.x*.46,z:ladder.z+n.z*.46,y:clamp(player.y+vertical*2.6*dt,ladder.y,top+.4)};
 if(walls.some(o=>overlaps(pose,o)))return !!player.climbing;
 Object.assign(player,{x:pose.x,y:pose.y,z:pose.z,vy:0,climbing:ladder.id,grounded:false,supportId:null});
 if(vertical>0&&player.y>=top||vertical<0&&player.y<=ladder.y){
  const edge=vertical>0?top:ladder.y;
  const next=ladders.find(o=>o!==ladder&&(o.rotation||0)===(ladder.rotation||0)&&Math.hypot(o.x-ladder.x,o.z-ladder.z)<.08&&
   Math.abs((vertical>0?o.y:o.y+o.h)-edge)<.04);
  if(next){player.y=edge;player.climbing=next.id;return true;}
 }
 if(vertical<0&&player.y<=ladder.y){player.climbing=null;player.grounded=player.y===0;return true;}
 if(vertical>0&&player.y>=top-.25){
  for(const inset of [.45,.8,1.15]){
   const x=ladder.x-n.x*inset,z=ladder.z-n.z*inset;
   for(const o of walls){
    if(Math.abs(x-o.x)>=o.w/2||Math.abs(z-o.z)>=o.d/2||isDiagonal(o)&&!diagonalContains(o,x,z))continue;
    const y=topAt(o,x,z);
    if(y<top-.25||y>top+.4||player.y<y-.015)continue;
    const clear=[.33,.66,1].every(t=>!walls.some(wall=>overlaps({...pose,x:player.x+(x-player.x)*t,z:player.z+(z-player.z)*t,y},wall)));
    if(clear){Object.assign(player,{x,y,z,climbing:null,grounded:true,supportId:o.id});return true;}
   }
  }
 }
 return true;
}
const CHAIR_REACH=1.8;
const usableChair=o=>o.furnitureKind==='chair'&&!o.hidden&&!o.collected&&o.hp>0;
const chairYaw=chair=>(chair.rotation||0)*Math.PI/180;
function chairTerrain(game){
 const {x,z}=game.player,reach=CHAIR_REACH+1;
 return nearbyObjects(game,x-reach,z-reach,x+reach,z+reach).filter(o=>!o.hidden&&!o.collected&&o.hp>0);
}
function clearChairPath(start,end,walls){
 for(let i=0;i<=8;i++){
  const t=i/8,body={x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,z:start.z+(end.z-start.z)*t};
  if(walls.some(wall=>overlaps(body,wall)))return false;
 }
 return true;
}
export function nearbyChair(game,yaw=0){
 const player=game.player;
 if(game.car||game.state!=='playing'||!player.grounded||player.seated)return null;
 const terrain=chairTerrain(game);
 let closest=null,best=CHAIR_REACH;
 for(const chair of terrain){
  if(!usableChair(chair)||Math.abs(chair.y-player.y)>.35)continue;
  const dx=chair.x-player.x,dz=chair.z-player.z,distance=Math.hypot(dx,dz);
  if(distance>=best||(distance>.7&&-Math.sin(yaw)*dx-Math.cos(yaw)*dz<distance*.15))continue;
  if(!clearChairPath(player,chair,solids(terrain.filter(o=>o!==chair))))continue;
  closest=chair;best=distance;
 }
 return closest;
}
function updateChair(game,useSeat,yaw,tell){
 const player=game.player,seat=player.seated;
 if(!seat){
  const chair=useSeat&&nearbyChair(game,yaw);
  if(chair){
   player.seated={chair,yaw:chairYaw(chair),entry:{x:player.x,y:player.y,z:player.z}};
   Object.assign(player,{x:chair.x,y:chair.y,z:chair.z,vy:0,supportId:null});
  }
  return;
 }
 if(!usableChair(seat.chair)||!game.objects.includes(seat.chair)){
  player.seated=null;
  return;
 }
 if(!useSeat)return;
 const terrain=chairTerrain(game),walls=solids(terrain.filter(o=>o!==seat.chair));
 const sin=Math.sin(seat.yaw),cos=Math.cos(seat.yaw);
 const exits=[seat.entry,...[[0,-1.15],[1.15,0],[-1.15,0],[0,1.15]].map(([x,z])=>({
  x:player.x+x*cos+z*sin,y:player.y,z:player.z-x*sin+z*cos
 }))];
 const limit=worldHalf(game)-1,chairSolids=furnitureSolids(seat.chair);
 const exit=exits.find(point=>Math.abs(point.x)<=limit&&Math.abs(point.z)<=limit&&
  !chairSolids.some(wall=>overlaps(point,wall))&&clearChairPath(player,point,walls));
 if(!exit){tell('いすのまわりをあけると立てるよ');return;}
 Object.assign(player,{...exit,seated:null,vy:0,grounded:false,supportId:null});
}
export function movePlayer(p,objects,dx,dz,dt,jump,world=60){
 const support=p.grounded?objects.find(o=>o.id===p.supportId):null,onSlope=!!support&&(support.roadSlope||['roof','ramp'].includes(support.type)),walls=solids(objects);let steppedOntoOther=false;
 const canStep=(o,top,rampRise)=>{
  const landing=onSlope&&o.type==='floor'&&o.h<=.4&&Math.abs(o.y-support.y-support.h)<=.3&&topAt(support,p.x,p.z)>support.y+support.h-.8;
  // Include the capsule radius on a slope, and legacy floor-thickness offsets.
  const height=(landing ? .95 : .4)+rampRise;
  return (['floor','roof','ramp'].includes(o.type)||onSlope||['wall','floor'].includes(support?.type))&&p.grounded&&top-p.y<height&&!walls.some(ceiling=>ceiling!==o&&bottomAt(ceiling,p.x,p.z)>=p.y+bodyHeight(p)-.02&&overlaps({...p,y:top},ceiling));
 };
 function moveAxis(axis,amount){
  if(!amount)return;const start=p[axis],margin=Math.max(1,p.collisionExtents?.[axis]||0);p[axis]=clamp(start+amount,-worldHalf(world)+margin,worldHalf(world)-margin);
  for(const o of walls){if(!overlaps(p,o))continue;const top=o.roadSlope?roadPartContact(p,o).top:topAt(o,p.x,p.z);
   const rampRise=world.car&&p===world.player&&o.type==='ramp'?
    Math.max(0,top-topAt(o,axis==='x'?start:p.x,axis==='z'?start:p.z)):0;
   if(canStep(o,top,rampRise)){p.y=top;if(!['roof','ramp'].includes(o.type))steppedOntoOther=true;continue;}
   if(o.roadSlope){
    let free=start,hit=p[axis];
    for(let i=0;i<8;i++){
     p[axis]=(free+hit)/2;
     if(overlaps(p,o))hit=p[axis];else free=p[axis];
    }
    p[axis]=free;continue;
   }
   const extent=(axis==='x'?o.w:o.d)/2+bodyExtent(p,axis),[lo,hi]=isDiagonal(o)?diagonalInterval(o,axis,p[axis==='x'?'z':'x'],bodyRadius(p)):[o[axis]-extent,o[axis]+extent];
   // Resolve only the crossed face. A corner overlap must never send the
   // player to the opposite end of a long wall.
   if(amount>0&&start<=lo+.00001)p[axis]=Math.min(p[axis],lo);
   else if(amount<0&&start>=hi-.00001)p[axis]=Math.max(p[axis],hi);
   else {const exiting=amount>0?hi-start<start-lo:start-lo<hi-start;if(!exiting)p[axis]=start;}
  }
 }
 moveAxis('x',dx);moveAxis('z',dz);
 if(!steppedOntoOther&&onSlope){
  const top=support.roadSlope?roadPartContact(p,support)?.top:
   Math.abs(p.x-support.x)<=support.w/2&&Math.abs(p.z-support.z)<=support.d/2?topAt(support,p.x,p.z):undefined;
  if(top!==undefined&&Math.abs(top-p.y)<.4)p.y=top;
 }
 if(jump&&p.grounded){p.vy=p.jumpSpeed??7;p.grounded=false;}const before=p.y;p.vy-=19*dt;p.y+=p.vy*dt;p.grounded=false;p.supportId=null;
 let landing=null;
 for(const o of walls){
  let top,bottom;
  if(o.roadSlope){
   const span=roadPartContact(p,o);if(!span)continue;
   ({top,bottom}=span);
  }else{
   if(isDiagonal(o)&&!diagonalContains(o,p.x,p.z,bodyRadius(p)))continue;
   if(Math.abs(p.x-o.x)>=o.w/2+bodyExtent(p,'x')||Math.abs(p.z-o.z)>=o.d/2+bodyExtent(p,'z'))continue;
   top=topAt(o,p.x,p.z);bottom=bottomAt(o,p.x,p.z);
  }
  if(p.vy<=0&&before>=top-.02&&p.y<=top&&(!landing||top>landing.top))landing={o,top};
  else if(p.vy>0&&before+bodyHeight(p)<=bottom+.02&&p.y+bodyHeight(p)>=bottom){p.y=bottom-bodyHeight(p);p.vy=0;}
 }
 if(landing){p.y=landing.top;p.vy=0;p.grounded=true;p.supportId=landing.o.id;}
 const ground=world.landHeight?.(p.x,p.z)??0;
 if(p.y<=ground){p.y=ground;p.vy=0;p.grounded=true;p.supportId=null;}
}

function launchFromRamp(player,before,ramp,surfaces,land,dt){
 if(!ramp||dt<=0)return false;
 const dx=player.x-before.x,dz=player.z-before.z,travel=Math.hypot(dx,dz);
 if(travel/dt<3)return false;
 let edge=1;
 for(const [axis,delta,size] of [['x',dx,ramp.w],['z',dz,ramp.d]]){
  const offset=before[axis]-ramp[axis],half=size/2;
  if(Math.abs(offset)>half+.001)return false;
  if(delta)edge=Math.min(edge,(Math.sign(delta)*half-offset)/delta);
 }
 if(edge>=1)return false;
 const x=before.x+edge*dx,z=before.z+edge*dz,lip=topAt(ramp,x,z);
 if(lip<ramp.y+ramp.h-.08)return false;
 const aheadOfRamp=player.grounded&&player.supportId!==ramp.id&&player.y>=lip-.22;
 if(aheadOfRamp||Math.abs(land-lip)<=.22||surfaces.some(surface=>Math.abs(surface.y-lip)<=.22))return false;
 const approach=topAt(ramp,x-dx/travel*.12,z-dz/travel*.12);
 const riseSpeed=(lip-approach)/.12*travel/dt;
 if(riseSpeed<1)return false;
 const launchSpeed=Math.min(9,riseSpeed*.78),airTime=dt*(1-Math.max(0,edge));
 player.y=lip+launchSpeed*airTime-9.5*airTime**2;
 player.vy=launchSpeed-19*airTime;
 player.grounded=false;player.supportId=null;player.roadSurface=null;player.rampAirborne=true;
 return true;
}

const CAR_RECOVERY_DROP=5;

function carPavementAt(game,{x,y,z}){
 return game.carPavement?.(x,z).find(surface=>Math.abs(surface.y-y)<=.25);
}

function carSurfaceSpeed(game){
 const p=game.player;
 if(game.race?.startedAt==null||!game.carPavement||!p.grounded||p.supportId||carPavementAt(game,p))return 1;
 return (p.y<SAND_HEIGHT ? .42 : .60)+(game.car.dirt||0);
}

function updateCarRecovery(game,before){
 if(!game.carPavement)return false;
 const {car,player:p}=game;
 const surface=p.grounded&&carPavementAt(game,p);
 if(surface){
  // Keep the nose of the car clear of the end or edge of the road on recovery.
  const reach=Math.max(1.5,(car.dimensions?.length??4)/2);
  const dx=-Math.sin(car.heading)*reach,dz=-Math.cos(car.heading)*reach;
  if(carPavementAt(game,{x:p.x+dx,z:p.z+dz,y:surface.y+surface.slopeX*dx+surface.slopeZ*dz}))
   car.safeRoad={x:p.x,y:p.y,z:p.z,heading:car.heading};
 }
 // Compare to the start of the fall so a long downhill drive on grass is safe.
 const fallStart=car.fallStartY??before.y;
 car.fallStartY=p.grounded?null:fallStart;
 const inWater=p.y<WATER_LEVEL+.07&&game.isWater?.(p.x,p.z);
 if(!car.safeRoad||surface||(!p.grounded&&!inWater)||fallStart-p.y<CAR_RECOVERY_DROP)return false;
 const {x,y,z,heading}=car.safeRoad;
 Object.assign(p,{x,y,z,vy:0,grounded:true,supportId:null,rampAirborne:false,roadSurface:game.roadSurfaces(x,z).find(road=>Math.abs(road.y-y)<=.25)??null});
 if(car.dimensions)p.collisionExtents=carCollisionExtents(car.dimensions,heading);
 Object.assign(car,{heading,speed:0,steering:0,brakePressure:0,slip:0,drifting:false,driftCharge:0,driftGrace:0,
  turboTime:0,dashPadTime:0,slickUntil:0,raceBump:null,fallStartY:null});
 return true;
}

function advanceCarOnTerrain(game,terrain,dx,dz,dt){
 const p=game.player;
 const before={x:p.x,y:p.y,z:p.z,vy:p.vy,grounded:p.grounded,supportId:p.supportId,roadSurface:p.roadSurface,rampAirborne:p.rampAirborne};
 movePlayer(p,terrain,dx,dz,dt,false,game);
 const rise=Math.hypot(p.x-before.x,p.z-before.z)*1.5+.07;
 const land=game.landHeight?.(p.x,p.z)??0;
 let support=null;
 const surfaces=game.roadSurfaces(p.x,p.z);
 const ramp=before.grounded&&before.supportId&&terrain.find(o=>o.id===before.supportId&&o.type==='ramp');
 if(launchFromRamp(p,before,ramp,surfaces,land,dt))return;
 for(const surface of surfaces){
  const height=surface.y;
  if(height+.035<land)continue;
  if(before.grounded&&height>before.y+rise&&height-ROAD_DECK_DEPTH<before.y+(game.car.dimensions?.height??1.25)){
   // The deck is too low to drive under and too high to drive onto.
   Object.assign(p,before);return;
  }
  const follows=before.grounded&&Math.abs(height-before.y)<=rise;
  const lands=before.y>=height-.025&&p.y<=height+.025&&p.vy<=0;
  if((follows||lands)&&(!p.supportId||height>=p.y-.001)&&(!support||height>support.y))support=surface;
 }
 if(support&&solids(terrain).some(o=>overlaps({...p,y:support.y},o))){
  if(support.y>p.y+.025){Object.assign(p,before);return;}
  support=null;
 }
 p.roadSurface=support;
 if(support)Object.assign(p,{y:support.y,vy:0,grounded:true,supportId:null});
 else if(game.landHeight&&!p.supportId&&before.grounded&&!before.supportId&&Math.abs(land-before.y)<=rise)
  Object.assign(p,{y:land,vy:0,grounded:true});
 if(!support&&!p.supportId&&game.isWater?.(p.x,p.z)&&
  (before.grounded||p.y<WATER_LEVEL+.07)){
  const fellIntoWater=game.car.safeRoad&&!before.grounded&&
   (game.car.fallStartY??before.y)-p.y>=CAR_RECOVERY_DROP;
  if(!fellIntoWater)Object.assign(p,before);
 }
 if(p.grounded)p.rampAirborne=false;
}

function moveCarWithRoad(game,terrain,dx,dz,dt){
 const p=game.player,car=game.car,heading=car.heading;
 let opponent=null;
 for(let attempt=0;attempt<3;attempt++){
  const before={x:p.x,y:p.y,z:p.z,vy:p.vy,grounded:p.grounded,supportId:p.supportId,roadSurface:p.roadSurface,rampAirborne:p.rampAirborne};
  advanceCarOnTerrain(game,terrain,dx,dz,dt);
  if(p.x===before.x&&p.z===before.z)break;
  const barrier=game.roadBarrierContact(before,p,heading),rival=raceCarContact(game,before,p,heading);
  const hit=rival&&(!barrier||rival.time<barrier.time)?rival:barrier;
  if(!hit)break;
  const movedX=p.x-before.x,movedZ=p.z-before.z;
  Object.assign(p,before);
  const travel=Math.max(0,hit.time-.001);
  if(travel>0){
   advanceCarOnTerrain(game,terrain,movedX*travel,movedZ*travel,dt*travel);
   if(game.roadBarrierContact(before,p,heading)||raceCarContact(game,before,p,heading))Object.assign(p,before);
  }
  const into=Math.min(0,movedX*hit.nx+movedZ*hit.nz),remaining=1-travel;
  if(hit===rival&&into<0){
   opponent=hit.rival;
   const opposingVelocity=-opponent.speed*(Math.sin(opponent.heading)*hit.nx+Math.cos(opponent.heading)*hit.nz);
   const closing=opposingVelocity-into/dt;
   if(closing>.65&&game.time-(car.raceBump?.time??-Infinity)>=.28){
    const rebound=Math.min(3.5,1.15+closing*.14)/(car.resistance||1);
    car.raceBump={x:hit.nx*rebound,z:hit.nz*rebound,time:game.time};
    car.speed*=1-Math.min(.28,.02+closing*.012);
   }
  }
  dx=(movedX-into*hit.nx)*remaining;dz=(movedZ-into*hit.nz)*remaining;dt*=remaining;
  if(Math.hypot(dx,dz)<.00001)break;
 }
 return opponent;
}

function carGroundSlope(player,objects,landHeight){
 if(player.roadSurface)return player.roadSurface;
 if(!player.supportId&&landHeight){
  const {x,z}=player;
  return {slopeX:(landHeight(x+.05,z)-landHeight(x-.05,z))*10,slopeZ:(landHeight(x,z+.05)-landHeight(x,z-.05))*10};
 }
 const ramp=objects.find(o=>o.id===player.supportId);
 if(ramp?.roadSlope)return {slopeX:ramp.roadSlope.x,slopeZ:ramp.roadSlope.z};
 if(!ramp||!['ramp','roof'].includes(ramp.type))return null;
 const {x,z}=player;
 return {slopeX:(topAt(ramp,x+.05,z)-topAt(ramp,x-.05,z))*10,
  slopeZ:(topAt(ramp,x,z+.05)-topAt(ramp,x,z-.05))*10};
}

// Convert the former shooting behavior without changing saved movement or range.
export function upgradeEnemy(o){if(o.type!=='enemy')return o;if(o.moveRange)o.moveRange=worldMoveRange(o.moveRange,o);const shot=o.program.find(b=>b.action==='shoot');o.attackEnabled??=!!shot;o.attackSpeed??=shot?.speed??3;o.program=o.program.filter(b=>b.action!=='shoot');return o;}
export function enemyWeapon(o,catalog=[]){return catalog.find(t=>t.id===o.enemyWeaponId&&t.effect==='shoot')||null;}
export function create3D(p,{testSpawn,observe=false,itemRandom=Math.random}={}){synchronizeCharacterDefaults(p);const gate=!observe&&!testSpawn&&p.template==='car'&&raceEndpoint(p.objects,p.raceLaps?'lap':'start');const start=testSpawn||(gate?{x:gate.x,y:gate.y,z:gate.z,heading:raceGateHeading(gate)}:courseStart(p));const inventory=(p.loadout||[]).filter(t=>!t.pickupOnly).map(t=>t.id);const game={playerHitsAlly:p.playerHitsAlly===true,inventoryCounts:Object.fromEntries(inventory.map(id=>[id,1])),buildSelection:{},worldSize:worldSize(p),inventory,toolCatalog:structuredClone(p.loadout||[]),drops:[],blockInventory:[],blockEquipped:null,supply:createSupplyFlight(p),player:{...start,vy:0,grounded:true,hp:p.playerRules?.hp??5,maxHp:p.playerRules?.hp??5,walkSpeed:p.playerRules?.speed??5,jumpSpeed:p.playerRules?Math.sqrt(38*p.playerRules.jumpHeight):7,invincible:0},objects:structuredClone(p.objects).map(upgradeEnemy).map(o=>({...o,heading:(o.facing||0)*Math.PI/180,routeTravel:false,patrolNext:0,waypointIndex:0,waypointFrom:0,waypointDirection:1,waypointFinished:false,lootDropped:false,foundPlayer:false,vy:0,grounded:false,supportId:null,chaseGraceRemaining:0,navigation:null,roamTarget:null,previousRoamCell:null,roamStep:0,maxHp:o.hp,settings:o.settings||settingsFor(o.type),origin:{x:o.x,y:o.y,z:o.z},hidden:o.type==='enemy'&&o.startsHidden===true})),bullets:[],effects:[],hitInfo:null,buildings:[],recoilPitch:0,equipped:p.loadout?p.loadout.findIndex(t=>inventory.includes(t.id)):0,time:0,cooldown:0,score:0,stars:0,keys:0,checkpoint:null,message:'',messageId:0,state:'playing'};game.allies=game.objects.filter(o=>o.type==='ally');for(const ally of game.allies){ally.recruited=false;ally.following=false;ally.nextShot=0;}game.actors=game.objects.filter(o=>o.type==='actor');game.plates=game.objects.filter(o=>o.type==='plate');const controlled=new Set(game.plates.map(o=>o.doorId));game.plateDoors=game.objects.filter(o=>o.type==='door'&&controlled.has(o.id));for(const door of game.plateDoors)door.plateControlled=true;game.formation='line';
 if(p.template==='car'){
  game.itemMode=raceItems(p);
  game.itemBoxReadyAt=new Map();
  game.itemRandom=itemRandom;
  game.raceSlicks=[];
  game.signalGreen=p.signalGreen??DEFAULT_SIGNAL_GREEN;
  const network=createRoadNetwork(p.roads);
  game.car=createCarRun(game.objects,start.heading,start,p.carTuning,p.raceLaps,p.roads,network);
  if(p.handling==='arcade')Object.assign(game.car,performanceFor(p));
  const dimensions=game.car.dimensions=carDimensions(p.carAppearance);
  game.player.collisionRadius=dimensions?dimensions.width/2:.9;
  if(dimensions)game.player.collisionExtents=carCollisionExtents(dimensions,start.heading);
  if(p.terrain){
   game.landHeight=(x,z)=>terrainHeight(p.terrain,x,z);
   game.isWater=(x,z)=>terrainHasWater(p.terrain,p.water,x,z);
  }
  game.roadSurfaces=createRoadSurfaceQuery(p.roads,p);
  if(p.roads?.length)game.carPavement=createRoadFootprintQuery(p.roads,worldHalf(p),{sidewalks:false});
  const entrances=[...townRoadEntrances(p.objects,p.roads),...network.barrierEntrances];
  game.roadBarrierContact=createRoadBarrierQuery(p.roads,p,entrances,dimensions);
  game.town=createTownTraffic(p,network);
  if(!testSpawn&&!observe){
   game.race=createRaceGrid(p,network,game.car);
   if(game.race){
    Object.assign(game.player,game.race.player);
    game.town.rivals=game.race.rivals;game.car.heading=game.race.player.heading;
    if(dimensions)game.player.collisionExtents=carCollisionExtents(dimensions,game.car.heading);
   }
  }
  if(carPavementAt(game,game.player)){
   const {x,y,z}=game.player;
   game.car.safeRoad={x,y,z,heading:game.car.heading};
  }
 }
 return game;
}
export function conditionMet(o,g){const s=o.settings||settingsFor(o.type);return (s.condition==='allies'&&companionsAt(o,g)>=s.required)||s.condition==='touch'||(s.condition==='stars'&&g.stars>=s.required)||(s.condition==='keys'&&g.keys>=s.required)||(s.condition==='enemies'&&!g.objects.some(x=>x.type==='enemy'&&x.hp>0));}
export function conditionHint(o,g){const s=o.settings||settingsFor(o.type);if(s.condition==='allies')return 'なかま '+companionsAt(o,g)+' / '+s.required;if(s.condition==='unset')return 'クリア条件が未設定';if(s.condition==='touch')return o.type==='door'?'いつでも':'ふれるだけ';if(s.condition==='enemies')return `のこりの敵 ${g.objects.filter(x=>x.type==='enemy'&&x.hp>0).length} 体`;return `${s.condition==='stars'?'星':'カギ'} ${s.condition==='stars'?g.stars:g.keys} / ${s.required}`;}
function inside(b,o,r=0){return Math.abs(b.x-o.x)<o.w/2+r&&Math.abs(b.z-o.z)<o.d/2+r&&b.y>o.y-r&&b.y<topAt(o,b.x,b.z)+r;}
export function step3D(g,p,input,dt){
  dt=clamp(dt,0,.033);
  if(g.state!=='playing'){
   if(g.state==='won'&&g.race?.playerFinishedAt!=null){
    for(let i=0;i<3&&g.town.rivals.some(rival=>rival.finishedAt===null);i++){
     g.time+=dt;stepRaceRivals(g,dt);
    }
   }
   return;
  }
  if(g.race?.startedAt===null){
   readyLaunch(g.race,input,g.time);
   const waiting=Math.min(dt,Math.max(0,g.race.startsAt-g.time));
   g.time+=waiting;dt-=waiting;stepTownTraffic(g,waiting);
   if(g.time<g.race.startsAt)return;
   launchRace(g);
   if(!dt)return;
  }
  const limit=coordinateLimit(g);g.time+=dt;g.cooldown-=dt;g.recoilPitch=Math.max(0,(g.recoilPitch||0)-8*Math.PI/180*dt);const player=g.player,tell=s=>{g.message=s;g.messageId++;};player.invincible=Math.max(0,player.invincible-dt);
  for(const o of g.objects){if(o.type==='moving'){
    const s=o.settings,before={x:o.x,y:o.y,z:o.z},axis=s.axis;o[axis]=clamp(o.origin[axis]+Math.sin(g.time*s.speed/s.distance)*s.distance,axis==='y'?0:-limit,axis==='y'?partHeightLimit(o.type,p):limit);
    if(player.grounded&&player.supportId===o.id){player.x+=o.x-before.x;player.y+=o.y-before.y;player.z+=o.z-before.z;}}}
  let onLadder=false;
  const yaw=input.yaw||0,beforeDrive={x:player.x,y:player.y,z:player.z},fallBefore={y:player.y,grounded:player.grounded};
  if(g.car){
    const beforeHeading=g.car.heading;
    const bump=g.car.raceBump,fade=bump?Math.max(0,1-(g.time-bump.time)/.24):0;
    const bumpX=fade?bump.x*fade*dt:0,bumpZ=fade?bump.z*fade*dt:0;
    const frameStart=g.time-dt;
    expireRaceSlicks(g,frameStart);
    if(g.race?.draft&&player.grounded&&!input.brake&&!raceSlickAmount(g.car,frameStart)){
     if(draftBoost(g.car,player,g.town.rivals,dt))tell('スリップストリーム！');
    }else g.car.draftTime=0;
    if(input.useItem&&g.car.heldItem==='shield'){
     useRaceItem(g,g.car,player,frameStart);
    }else if(input.useItem&&g.car.heldItem==='slick'){
     if(!player.grounded||!useRaceItem(g,g.car,player,frameStart))tell('ここには おけないよ');
    }else if(input.useItem&&player.grounded&&!input.brake&&(input.z||0)<=0&&g.car.speed>=0)
     useRaceItem(g,g.car,player,frameStart);
    const movement=carMotion(g.car,input,player.grounded,dt,carGroundSlope(player,g.objects,g.landHeight),
     carSurfaceSpeed(g),raceSlickAmount(g.car,frameStart));
    if(g.car.heading!==beforeHeading&&g.roadBarrierContact(beforeDrive,beforeDrive,g.car.heading)){
      g.car.heading=beforeHeading;
      movement.x=-Math.sin(beforeHeading+g.car.slip)*g.car.speed*dt;
      movement.z=-Math.cos(beforeHeading+g.car.slip)*g.car.speed*dt;
    }
    movement.x+=bumpX;movement.z+=bumpZ;
    const {x,z}=beforeDrive;
    const dims=g.car.dimensions,margin=dims?Math.hypot(dims.width,dims.length)/2+.25:2;
    const terrain=nearbyObjects(g,Math.min(x,x+movement.x)-margin,Math.min(z,z+movement.z)-margin,Math.max(x,x+movement.x)+margin,Math.max(z,z+movement.z)+margin);
    if(dims){
     const turned=carCollisionExtents(dims,g.car.heading);
     if(g.car.heading!==beforeHeading&&solids(terrain).some(o=>overlaps({...player,collisionExtents:turned},o)&&!overlaps(player,o))){
      g.car.heading=beforeHeading;
      movement.x=-Math.sin(beforeHeading+g.car.slip)*g.car.speed*dt+bumpX;
      movement.z=-Math.cos(beforeHeading+g.car.slip)*g.car.speed*dt+bumpZ;
     }else player.collisionExtents=turned;
    }
    // Sample collisions and gate entry between rendered frames at high speed.
    const distance=Math.hypot(movement.x,movement.z);
    const steps=Math.max(1,Math.ceil(distance/.6)),stepTime=dt/steps;
    let elapsed=0,previous=beforeDrive,opponent=null,recovered=false;
    for(let i=0;i<steps;i++){
      opponent=moveCarWithRoad(g,terrain,movement.x/steps,movement.z/steps,stepTime)??opponent;
      if(updateCarRecovery(g,previous)){
       recovered=true;elapsed=dt;
       tell('コースにもどったよ');
       break;
      }
      if(player.grounded&&movement.x**2+movement.z**2>0&&!input.brake&&(input.z||0)<=0&&g.car.speed>0&&
       terrain.some(part=>part.type==='dashPad'&&dashPadCrossed(part,previous,player)))g.car.dashPadTime=DASH_PAD_SECONDS;
      elapsed+=stepTime;
      const time=frameStart+elapsed;
      if(!g.car.heldItem&&terrain.some(part=>part.type==='itemBox'&&collectRaceItem(g,g.car,part,previous,player,time)))
       tell(RACE_ITEM_NAMES[g.car.heldItem]+'をひろったよ');
      if(hitRaceSlick(g,g.car,previous,player,time))tell('すべった！');
      else if(g.car.blockedAt===time)tell('バリアでふせいだ！');
      updateRaceGates(g,previous,tell,time);
      if(g.state==='won'&&g.race)g.race.playerFinishedAt=g.time-dt+elapsed;
      if(g.state!=='playing')break;
      previous={x:player.x,y:player.y,z:player.z};
    }
    const travelled=recovered?0:Math.hypot(player.x-beforeDrive.x,player.z-beforeDrive.z);
    if(!recovered&&g.state==='playing'&&distance>.001&&travelled<distance*.35){
      if(opponent){
       const direction=Math.sign(g.car.speed);
       const ahead=Math.max(0,opponent.speed*direction*Math.cos(g.car.heading-opponent.heading));
       g.car.speed=direction*Math.min(Math.abs(g.car.speed),ahead+1.5);
      }else g.car.speed*=.45;
    }
    g.car.actualSpeed=elapsed>0?travelled/elapsed:0;
    g.car.peakSpeed=Math.max(g.car.peakSpeed,g.car.actualSpeed);
    stepTownTraffic(g,elapsed);
    stepRaceRivals(g,elapsed,g.time-dt+elapsed);
  }else{
    updateChair(g,input.useSeat,yaw,tell);
    if(!player.seated){
      let x=input.x||0,z=input.z||0,len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
      const terrain=nearbyObjects(g,player.x-1.7,player.z-1.7,player.x+1.7,player.z+1.7);
      const dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*player.walkSpeed*dt,dz=(-x*Math.sin(yaw)+z*Math.cos(yaw))*player.walkSpeed*dt;
      onLadder=climbLadder(player,terrain,{x,z,jump:input.jump},dx,dz,dt);
      if(!onLadder)movePlayer(player,terrain,dx,dz,dt,input.jump,g);
    }
  }
  const fallRule=g.car?{...FALL_DEFAULTS,enabled:false}:p.playerRules?.fallDamage??FALL_DEFAULTS;
  const cushioned=fallRule.enabled&&player.grounded&&(player.fallAirborne||!fallBefore.grounded)&&nearbyObjects(g,player.x-1,player.z-1,player.x+1,player.z+1).some(o=>o.type==='bounce'&&Math.abs(player.x-o.x)<o.w/2+.25&&Math.abs(player.z-o.z)<o.d/2+.25&&player.y<o.y+1.8&&player.y+1.7>o.y&&player.y>=o.y-.1&&player.y<=o.y+o.h+.2);
  if(onLadder)resetPlayerFall(player);
  const fallDamage=onLadder?0:updatePlayerFall(player,fallBefore,fallRule,cushioned);if(fallDamage)tell('落下ダメージ！ 体力が'+fallDamage+'へった');
  if(input.useDoor){const door=nearbyDoor(g,input.yaw||0);if(door){const action=doorInteraction(door,player);prepareDoorPanels(door);if(action.open){if(doorwayOccupied(door,player,action.index))tell('ドアから少しはなれよう');else{setDoorPanelOpen(door,action.index,false);tell('ドアをしめた');}}else if(!conditionMet(door,g))tell('まだあけられません。'+conditionHint(door,g));else if(!door.triggered){fireEvents(g,p,door,tell);if(door.open)setDoorPanelOpen(door,action.index,true);}else if(actionsFor(door).some(a=>a.type==='openDoor'&&a.target===door.id)){setDoorPanelOpen(door,action.index,true);tell('ドアをあけた');}}}
  const tool=p.loadout?p.loadout[g.equipped]:p.weapon;
  if(!g.car&&(tool||g.blockEquipped)&&input.fire&&g.cooldown<=0){
    if(g.blockEquipped){placeBlock(g,input);g.cooldown=.35;}
    else
    if(tool.effect&&tool.effect!=='shoot'){placeStructure(g,p,input);g.cooldown=.35;}
    else {const shot=safeShot(tool),eye={x:player.x,y:player.y+1.35,z:player.z},candidate=typeof input.getShotOrigin==='function'?input.getShotOrigin(player):null,muzzle=finitePoint(candidate)&&Math.hypot(candidate.x-eye.x,candidate.y-eye.y,candidate.z-eye.z)<=3?candidate:playerGunMuzzle(player,tool,yaw),origin=resolveShotOrigin(g,eye,muzzle,shot.radius),direction=finitePoint(input.aimTarget)?{x:input.aimTarget.x-origin.x,y:input.aimTarget.y-origin.y,z:input.aimTarget.z-origin.z}:input.aim||{x:-Math.sin(yaw)*Math.cos(g.recoilPitch),y:Math.sin(g.recoilPitch),z:-Math.cos(yaw)*Math.cos(g.recoilPitch)},count=shootVolley(g,origin,direction,tool);if(count)g.recoilPitch=Math.min(12*Math.PI/180,g.recoilPitch+shot.recoil*Math.PI/180);g.cooldown=shot.interval;}
  }
  for(const o of g.objects)if(o.type==='enemy'&&!o.hidden){o.debugBlocked='';const reach=Math.max(2,.55*(o.enemyScale||1)+1);const terrain=nearbyObjects(g,o.x-reach,o.z-reach,o.x+reach,o.z+reach).filter(w=>w.id!==o.id&&!w.hidden);o.vy??=0;o.grounded??=false;
    o.cooldown=Math.max(0,(o.cooldown||0)-dt);
    const tryMove=(mx,mz)=>{const beforeX=o.x,beforeZ=o.z;
      const dx=canEnemyEnter(o,{x:o.x+mx,z:o.z})?mx:0,dz=canEnemyEnter(o,{x:o.x+dx,z:o.z+mz})?mz:0;
      movePlayer(o,terrain,dx,dz,0,false,g);
      if(Math.hypot(o.x-beforeX,o.z-beforeZ)>.000001)o.heading=Math.atan2(-(o.x-beforeX),-(o.z-beforeZ));else if(Math.hypot(mx,mz)>.000001)o.debugBlocked='obstacle';};
    movePlayer(o,terrain,0,0,dt,false,g);
    for(const b of o.program)moveEnemy(o,{...b,speed:o.movementSpeed??b.speed},player,dt,g.time,tryMove);
    if(o.attackEnabled&&inAttackRange(o,player)){
      if(o.cooldown<=0){const weapon=enemyWeapon(o,p.loadout),shot=weapon?safeShot(weapon):null,start={x:o.x,y:o.y+1.1*(o.enemyScale||1),z:o.z},yaw=enemyYaw(o,player),origin=resolveShotOrigin(g,start,enemyGunMuzzle(o,weapon,yaw),shot?.radius??.1,o.id);shootVolley(g,origin,{x:player.x-origin.x,y:player.y+.9-origin.y,z:player.z-origin.z},weapon||{speed:o.attackSpeed+5,damage:1,spread:1},true);o.cooldown=shot?.interval??1.4;}
      if(Math.hypot(o.x-player.x,o.z-player.z)<.35+.65*(o.enemyScale||1)&&player.y<o.y+1.7*(o.enemyScale||1)&&player.y+1.7>o.y&&player.invincible<=0){player.hp--;player.invincible=1;}
    }}
  stepAllies(g,p,input,dt,movePlayer);
  updateCombat(g,dt);settleLoot(g,dt);
  updateSupplyFlight(g,dt,(x,z)=>solids(nearbyObjects(g,x-.1,z-.1,x+.1,z+.1).filter(o=>!o.hidden&&o.hp>0)));
  // Collect before evaluating goals, independent of editor placement order.
  const nearby=o=>o.type==='bounce'&&o.roadSlope?overlaps({...player,y:player.y-.02},o):
   (['bounce','hazard'].includes(o.type)?Math.abs(o.x-player.x)<o.w/2+.25&&Math.abs(o.z-player.z)<o.d/2+.25:Math.hypot(o.x-player.x,o.z-player.z)<1.15)&&player.y<o.y+1.8&&player.y+1.7>o.y;
  for(const o of [...g.objects,...g.drops])if(!o.collected&&(nearby(o)||o.type==='heal'&&o.who&&o.who!=='player')&&g.time>=(o.pickupAt||0)){
    if(o.type==='weapon'&&o.weaponId==='@random'){
      const guns=p.loadout;
      if(!guns.length)continue;
      o.weaponId=guns[Math.floor(Math.random()*guns.length)].id;
    }
    if(o.type==='blockItem'){if(giveBlock(g,o.blockTemplate)){o.collected=true;tell('ブロックを拾った！ 持ちものから置けるよ');}else if(g.time>(g.fullLootMessageAt||0)){tell('ブロックは８種類・それぞれ99個まで持てます');g.fullLootMessageAt=g.time+2;}continue;}
    if(['weapon','star','key','heal'].includes(o.type)){
      if(o.type==='weapon'&&!p.loadout.some(t=>t.id===o.weaponId))continue;
      const actions=actionsFor(o);
      let recipient=player;
      if(o.type==='heal'){
        const usable=body=>body.hp<(body.maxHp||5)||!actions.length||actions.some(a=>a.type!=='heal');
        if(o.who==='ally'||!nearby(o)||!usable(player)){
          recipient=o.who&&o.who!=='player'&&g.allies.find(a=>a.recruited&&usable(a)&&Math.hypot(a.x-o.x,a.z-o.z)<1.15&&a.y<o.y+1.8&&a.y+1.7>o.y);
          if(!recipient)continue;
        }
      }
      if(o.type==='weapon'&&actions.length>0&&actions.every(a=>a.type==='giveTool'&&(g.inventoryCounts?.[a.target]||0)>=99)){tell('同じ銃は99こまで持てます');continue;}
      o.collected=true;fireEvents(g,p,o,tell,recipient);
    }
    if(o.type==='bounce'&&!player.seated&&player.vy<=0){
     const span=o.roadSlope?roadPartContact(player,o):{bottom:o.y,top:o.y+o.h};
     if(span&&player.y>=span.bottom-.1&&player.y<=span.top+.2){
      player.y=span.top+.02;player.vy=o.settings.value;player.grounded=false;player.supportId=null;
     }
    }
    if(o.type==='hazard'&&player.y<=o.y+o.h+.1&&player.invincible<=0){player.hp-=o.settings.value;player.invincible=1;}}
  g.drops=g.drops.filter(o=>!o.collected);
  // Items are collected before testing conditions. Each source fires once per test play.
  for(const o of g.objects)if(!o.triggered&&((o.type==='door'&&doorCanOpen(o)&&!o.plateControlled&&!o.doorMode&&conditionMet(o,g))||(o.type==='checkpoint'&&nearby(o))||(o.type==='goal'&&nearby(o)&&conditionMet(o,g)&&player.hp>0)))fireEvents(g,p,o,tell);
  updatePlates(g);animateDoors(g,dt);
  if(player.hp<=0){if(g.checkpoint){Object.assign(player,{x:g.checkpoint.x,y:g.checkpoint.y,z:g.checkpoint.z,vy:0,hp:player.maxHp,invincible:2,grounded:false,supportId:null,seated:null,climbing:null,ignoredLadder:null});resetPlayerFall(player);g.bullets=[];tell('セーブポイントからもう一度！');}else g.state='lost';}
}
