import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {GUN_SHAPES,appearanceFor,gunLayout,gunPreviewSVG,scopeZoomFor} from '../appearance3d.js';
import {makeGunModel,applyFPSGunPose,FPS_FRAMING} from '../gun-model3d.js';
import {fresh3D,validate3D} from '../engine3d.js';
test('全１０種類とサプレッサーを保存でき、旧形式の銃も読み込める',()=>{assert.equal(Object.keys(GUN_SHAPES).length,10);for(const shape of Object.keys(GUN_SHAPES))for(const suppressor of [false,true]){const p=fresh3D();p.loadout[0].appearance={shape,color:'#7d62dd',accent:'#ee91a5',barrel:1.8,suppressor};assert.deepEqual(validate3D(p),p);}const p=fresh3D();p.loadout[0].appearance={shape:'launcher',color:'#7d62dd',accent:'#ee91a5',barrel:1};assert.deepEqual(validate3D(p),p);assert.equal(appearanceFor(p.loadout[0]).suppressor,false);p.loadout[0].appearance.suppressor='yes';assert.throws(()=>validate3D(p));});
test('ランチャーは銃身を伸ばしても付け根を固定し、前方の出口だけが伸びる',()=>{for(const shape of ['launcher','powerLauncher']){const short=gunLayout({appearance:{shape,barrel:1}}),long=gunLayout({appearance:{shape,barrel:1.8}}),a=short.parts.find(p=>p.role==='barrel'),b=long.parts.find(p=>p.role==='barrel');assert.ok(Math.abs(a.z+a.length/2-b.z-b.length/2)<.00001);assert.ok(long.muzzle.z<short.muzzle.z);const model=makeGunModel({appearance:{shape}}),muzzle=model.children.find(m=>m.userData.role==='barrelMuzzle'),rear=model.children.find(m=>m.userData.role==='barrelRear');assert.ok(muzzle.position.z<rear.position.z);assert.ok(new T.Vector3(0,0,1).applyQuaternion(muzzle.quaternion).z<-.99);}});
test('全形状・最短最長・サプレッサーのプレビューと3Dに欠落や不正な寸法がない',()=>{for(const shape of Object.keys(GUN_SHAPES))for(const barrel of [1,1.8])for(const suppressor of [false,true]){const tool={appearance:{shape,barrel,suppressor}},layout=gunLayout(tool),model=makeGunModel(tool),svg=gunPreviewSVG(tool);assert.ok(layout.parts.length>=3);assert.ok(!/NaN|undefined|Infinity|<path/.test(svg));assert.ok(svg.includes('viewBox="0 0 360 170"'));for(const p of layout.parts){for(const key of ['x','y','z'])assert.ok(Number.isFinite(p[key]));if(p.type==='box')assert.ok(p.w>0&&p.h>0&&p.d>0);else assert.ok(p.radius>0&&p.length>0);}assert.equal(model.children.filter(m=>m.userData.role&& !/Muzzle|Rear/.test(m.userData.role)).length,layout.parts.length);const box=new T.Box3().setFromObject(model);assert.ok(Number.isFinite(box.min.z));assert.ok(box.max.z>box.min.z);if(suppressor){const front=layout.parts.find(p=>p.role==='suppressor'),main=layout.parts.find(p=>p.role==='barrel');assert.ok(front.z-front.length/2<main.z-(main.length??main.d)/2);assert.ok(Math.abs(layout.muzzle.z-front.z+front.length/2)<.000001);}}});
test('形とアクセサリーの変更は銃の性能を変えず、不正な見た目でSVGへ文字列を注入しない',()=>{const p=fresh3D(),tool=p.loadout[0],before=structuredClone(tool);for(const shape of Object.keys(GUN_SHAPES))gunPreviewSVG({...tool,appearance:{shape,suppressor:true}});assert.deepEqual(tool,before);const svg=gunPreviewSVG({appearance:{shape:'<script>',color:'" onload="bad',barrel:Infinity,suppressor:'true'}});assert.ok(!svg.includes('<script>'));assert.ok(!svg.includes('onload'));assert.ok(!svg.includes('Infinity'));});

test('以前の1未満の銃身は読み込み時に1へそろえ、銃のほかの設定は維持する',()=>{const p=fresh3D();p.loadout[0].appearance={shape:'launcher',color:'#7d62dd',accent:'#ee91a5',barrel:.5,suppressor:true};const restored=validate3D(p);assert.equal(restored.loadout[0].appearance.barrel,1);assert.equal(restored.loadout[0].appearance.suppressor,true);assert.equal(restored.loadout[0].damage,p.loadout[0].damage);assert.equal(p.loadout[0].appearance.barrel,.5);});

test('グレネードランチャーの円柱は銃身と同じ前後方向を向く',()=>{const layout=gunLayout({appearance:{shape:'grenade'}}),cylinder=layout.parts.find(p=>p.role==='drum');assert.equal(cylinder.axis,'z');const model=makeGunModel({appearance:{shape:'grenade'}}),mesh=model.children.find(p=>p.userData.role==='drum'),axis=new T.Vector3(0,1,0).applyQuaternion(mesh.quaternion);assert.ok(Math.abs(axis.z)>.999);assert.ok(Math.abs(axis.x)<.001);});
test('ランチャー上の突起の底面は銃身の曲面に接していて浮かない',()=>{for(const shape of ['launcher','powerLauncher'])for(const barrel of [1,1.8]){const {parts}=gunLayout({appearance:{shape,barrel}}),tube=parts.find(p=>p.role==='barrel'),top=parts.find(p=>p.role===(shape==='launcher'?'sight':'brace')),surface=tube.y+Math.sqrt(tube.radius**2-(top.w/2)**2);assert.ok(top.y-top.h/2<=surface);assert.ok(top.z-top.d/2>=tube.z-tube.length/2);assert.ok(top.z+top.d/2<=tube.z+tube.length/2);}});
test('FPSの銃は右下の位置を保ち、全形状でプレイヤーの正面と平行になる',()=>{for(const shape of Object.keys(GUN_SHAPES))for(const barrel of [1,1.8])for(const aspect of [1,4/3,16/9,2]){const tool={appearance:{shape,barrel,suppressor:true}},group=makeGunModel(tool),camera=new T.PerspectiveCamera(65,aspect,.05,180);applyFPSGunPose(group,tool,aspect);const screen=group.position.clone().project(camera);assert.ok(screen.x>0&&screen.x<1);assert.ok(screen.y<0&&screen.y>-1);camera.add(group);camera.rotation.set(.2,.5,.05);camera.updateMatrixWorld(true);const gunForward=new T.Vector3(0,0,-1).transformDirection(group.matrixWorld),look=camera.getWorldDirection(new T.Vector3());assert.ok(gunForward.distanceTo(look)<.000001);assert.equal(group.quaternion.x,0);assert.equal(group.quaternion.y,0);assert.equal(group.quaternion.z,0);}});

test('ロボットブラスターの銃身は従来の敵の四角い銃と同じ寸法・位置になる',()=>{
 const layout=gunLayout({appearance:{shape:'robot',color:'#46516b'}}),barrel=layout.parts.find(p=>p.role==='barrel');assert.equal(GUN_SHAPES.robot,'ロボットブラスター');assert.equal(barrel.type,'box');assert.ok(Math.abs(barrel.w*.6-.15)<.000001);assert.ok(Math.abs(barrel.h*.6-.17)<.000001);assert.ok(Math.abs(barrel.d*.6-.65)<.000001);assert.ok(Math.abs(-.25+barrel.z*.6-(-.34))<.000001);assert.ok(Math.abs(-.25+layout.muzzle.z*.6-(-.665))<.000001);
});
test('スナイパーのスコープ設定を保存でき、倍率に合わせてモデルが変わる',()=>{
 const project=fresh3D(),tool=project.loadout[0];
 tool.appearance.shape='sniper';
 assert.equal(scopeZoomFor(tool),4);
 const sizes=[];
 for(const zoom of [0,2,4,8]){
  tool.appearance.scope=zoom;
  const saved=validate3D(JSON.parse(JSON.stringify(project))).loadout[0];
  assert.equal(scopeZoomFor(saved),zoom);
  assert.equal(scopeZoomFor({...saved,effect:'wall'}),0);
  const layout=gunLayout(saved),scope=layout.parts.find(part=>part.role==='scope');
  assert.equal(!!scope,zoom>0);
  if(scope)sizes.push(scope.length);
  assert.equal(makeGunModel(saved).children.some(mesh=>mesh.userData.role==='scope'),zoom>0);
 }
 assert.ok(sizes[0]<sizes[1]&&sizes[1]<sizes[2]);
 tool.appearance.scope=3;
 assert.throws(()=>validate3D(project));
});
