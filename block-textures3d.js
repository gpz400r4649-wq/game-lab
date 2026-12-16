import * as T from './vendor/three.module.min.js';
import {setReadingText} from './readings3d.js?v=20261201k';

export const GROUND_TEXTURES=Object.freeze({
 plain:'むじ',dirt:'つち',sand:'すな',grass:'くさ',stone:'いし',wood:'きのいた',brick:'れんが'
});
export const BLOCK_TEXTURES=Object.freeze({...GROUND_TEXTURES,glass:'ガラス'});
const texturedTypes=new Set(['box','wall','floor','roof','ramp','stairs','platform','moving']);
const SIZE=32;
const palette={
 plain:[255,255,255],glass:[173,219,238],dirt:[161,111,73],sand:[218,192,142],grass:[103,157,77],
 stone:[158,168,178],wood:[197,152,97],brick:[175,94,77]
};

export const canTextureBlock=piece=>texturedTypes.has(piece.type)&&!piece.furnitureKind&&
 (!piece.wallStyle||piece.wallStyle==='diagonal');
const validTexture=(value,choices)=>value===undefined||(typeof value==='string'&&Object.hasOwn(choices,value));
export const validBlockTexture=value=>validTexture(value,BLOCK_TEXTURES);
export const validGroundTexture=value=>validTexture(value,GROUND_TEXTURES);
export const blockTexture=piece=>canTextureBlock(piece)&&validBlockTexture(piece.texture)?piece.texture||'plain':'plain';
export function setBlockTexture(piece,texture){
 if(canTextureBlock(piece)&&validBlockTexture(texture)&&texture&&texture!=='plain')piece.texture=texture;
 else delete piece.texture;
 return piece;
}

function grain(x,y,seed){
 let bits=Math.imul(x+31,1597334677)^Math.imul(y+19,747796405)^seed;
 bits=Math.imul(bits^(bits>>>16),2246822519);
 return ((bits^(bits>>>13))>>>0)%256/255;
}

export function blockTexturePixels(kind,edge=true){
 const base=palette[kind]??palette.plain;
 const data=new Uint8Array(SIZE*SIZE*4);
 for(let row=0;row<SIZE;row++)for(let x=0;x<SIZE;x++){
  const y=SIZE-1-row,r=grain(x,y,8),n=grain(x>>2,y>>2,11);
  let brightness=0,color=base,alpha=255;
  if(kind==='glass'){
   const rim=Math.min(x,y,SIZE-1-x,SIZE-1-y);
   alpha=rim===0?218:rim===1?140:42;
   if(rim>2&&(x+y===20||x+y===23)){alpha=102;color=[233,249,255];}
  }
  if(kind==='dirt')brightness=(n-.5)*30+(r-.5)*21+(r>.93?18:0);
  if(kind==='sand')brightness=(n-.5)*10+(r-.5)*22+(r>.94?16:r<.07?-12:0);
  if(kind==='grass'){
   brightness=(n-.5)*28+(r-.5)*15;
   if(r>.85&&grain(x,y>>1,5)>.58)color=[152,184,86];
   else if(r<.08)color=[63,116,65];
  }
  if(kind==='stone')brightness=(n-.5)*32+(r-.5)*16-(r<.045?19:0);
  if(kind==='wood'){
   const plank=Math.floor(y/8),seam=y%8;
   brightness=(grain(plank,0,44)-.5)*36+(grain(x>>3,y,21)-.5)*16;
   if(seam===0)brightness-=27;
   else if(seam===7)brightness+=12;
  }
  if(kind==='brick'){
   const course=y>>3,brickX=(x+course%2*8)%16;
   if(y%8===0||brickX===0)color=[217,190,164];
   else brightness=(grain((x+course%2*8)>>4,course,31)-.5)*35+(r-.5)*15;
  }
  // A shaded edge separates adjacent pieces even when their finishes match.
  if(edge){
   if(x===0||y===0)brightness-=kind==='plain'?29:24;
   else if(x===SIZE-1||y===SIZE-1)brightness+=kind==='plain'?0:12;
  }
  const index=(row*SIZE+x)*4;
  for(let channel=0;channel<3;channel++)data[index+channel]=Math.max(0,Math.min(255,color[channel]+brightness));
  data[index+3]=alpha;
 }
 return data;
}

const maps=new Map(),groundMaps=new Map(),projections=new WeakMap();
function createTextureMap(kind,edge){
 const map=new T.DataTexture(blockTexturePixels(kind,edge),SIZE,SIZE);
 map.name=kind;
 map.colorSpace=T.SRGBColorSpace;
 map.magFilter=T.NearestFilter;
 map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;
 map.needsUpdate=true;
 return map;
}
export function blockTextureMap(kind){
 if(!maps.has(kind))maps.set(kind,createTextureMap(kind,true));
 return maps.get(kind);
}
export function groundTextureMap(kind){
 if(!kind||kind==='plain'||!validGroundTexture(kind))return null;
 if(!groundMaps.has(kind)){
  const map=createTextureMap(kind,false);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  groundMaps.set(kind,map);
 }
 return groundMaps.get(kind);
}
export function tileGroundTexture(geometry,worldSize,verticalAxis='z'){
 const uv=geometry.getAttribute('uv'),position=geometry.getAttribute('position');
 const length=geometry.parameters.width,scale=worldSize/length/4;
 const along=verticalAxis==='z'?i=>-position.getZ(i):i=>position.getY(i);
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)*scale,along(i)*scale);
 uv.needsUpdate=true;
}
export const groundTextureColor=kind=>!kind||kind==='plain'?'#e2e8ed':`rgb(${palette[kind].join(',')})`;

export function blockTextureGeometry(source){
 if(source.type==='BoxGeometry')return source;
 if(projections.has(source))return projections.get(source);
 const geometry=source.clone();
 geometry.computeBoundingBox();
 const {min,max}=geometry.boundingBox,position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
 const uv=new Float32Array(position.count*2);
 const coordinate=(axis,i)=>{
  const index=axis==='x'?0:axis==='y'?1:2;
  return (position.getComponent(i,index)-min[axis])/Math.max(.0001,max[axis]-min[axis]);
 };
 for(let i=0;i<position.count;i++){
  const x=Math.abs(normal.getX(i)),y=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i));
  const [u,v]=y>=x&&y>=z?['x','z']:x>z?['z','y']:['x','y'];
  uv[i*2]=coordinate(u,i);uv[i*2+1]=coordinate(v,i);
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 projections.set(source,geometry);
 return geometry;
}

export function textureChoices(current,change,bind=(button,action)=>{button.onclick=action;},labelText='ブロックのもよう',choices=BLOCK_TEXTURES){
 const field=document.createElement('fieldset'),legend=document.createElement('legend'),options=document.createElement('div');
 field.className='block-texture-field';options.className='block-texture-options';
 setReadingText(legend,labelText);field.append(legend,options);
 for(const [kind,name] of Object.entries(choices)){
  const button=document.createElement('button'),image=document.createElement('canvas'),label=document.createElement('span');
  button.type='button';button.dataset.texture=kind;button.setAttribute('aria-pressed',String(kind===current));
  image.width=image.height=SIZE;image.setAttribute('aria-hidden','true');
  image.style.backgroundColor=`rgb(${palette[kind].join(',')})`;
  const context=image.getContext?.('2d');
  if(context){
   const pixels=context.createImageData(SIZE,SIZE);
   pixels.data.set(blockTexturePixels(kind));
   context.putImageData(pixels,0,0);
  }
  setReadingText(label,name);button.append(image,label);options.append(button);
  bind(button,()=>{
   for(const choice of options.children)choice.setAttribute('aria-pressed',String(choice===button));
   change(kind);
  });
 }
 return field;
}

export function openTexturePicker(current,change){
 const dialog=document.createElement('dialog'),close=document.createElement('button');
 close.type='button';setReadingText(close,'とじる');
 dialog.setAttribute('aria-label','ブロックのもよう');
 dialog.append(textureChoices(current,value=>{dialog.close();change(value);}),close);
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove());
 document.body.append(dialog);dialog.showModal();
}
