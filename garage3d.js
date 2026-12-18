import {rideOf,validRide,performanceFor} from './vehicle3d.js';
import {CAR_BODY_STYLES} from './race3d.js?v=20261218d';

const KEY='game-lab-garage-v1';
function entries(){
 const data=JSON.parse(localStorage.getItem(KEY)||'[]');
 if(!Array.isArray(data)||!data.every(e=>typeof e.name==='string'&&validRide(e.ride)))throw Error('garage');
 return data;
}
// Compare bodies and tyres at the same driving settings.
export function rideRatings(ride){
 const {tuning:t,dirt}=performanceFor({carAppearance:ride.carAppearance,handling:'arcade'});
 const {tuning:b}=performanceFor({carAppearance:{body:'compact'},handling:'arcade'});
 const stars=(value,steps)=>1+steps.filter(n=>value>=n).length;
 return [
  ['はやさ',stars(t.maxSpeed/b.maxSpeed,[.89,.97,1.04,1.10])],
  ['かそく',stars((t.acceleration/t.mass)/(b.acceleration/b.mass),[.74,.91,1.1,1.5])],
  ['まがりやすさ',stars(t.steering/b.steering,[.92,.98,1.035,1.13])],
  ['あくろにつよい',stars(dirt,[.1,.16,.24,.32])]
 ];
}
export function showRideStats(node,ride){
 const grid=document.createElement('span');
 grid.className='ride-stars';
 for(const [label,n] of rideRatings(ride)){
  const row=document.createElement('span'),rating=document.createElement('b');
  rating.textContent='★'.repeat(n)+'☆'.repeat(5-n);
  rating.setAttribute('aria-hidden','true');
  row.setAttribute('role','img');
  row.setAttribute('aria-label',label+' 星'+n+'つ、5つ満点');
  row.append(label,rating);
  grid.append(row);
 }
 const hint=document.createElement('span');
 hint.textContent='さいこうそく '+Math.round(performanceFor(ride).tuning.maxSpeed*3.6)+' km/h'+(ride.handling==='arcade'?'':' ・「はやさも かわる」で★のさがでるよ');
 node.replaceChildren(hint,grid);
}

export function vehiclePicker(label,initial,onchange){
 const field=document.createElement('label'),select=document.createElement('select');
 field.className='ride-field';
 field.append(label,select);
 select.add(new Option(initial,''));
 let cars=[];
 try{cars=entries();}catch{select.disabled=true;}
 for(const [i,{name,ride,favorite}] of cars.entries()){
  const body=CAR_BODY_STYLES[ride.carAppearance.body];
  select.add(new Option((favorite?'★ ':'')+name+(name===body?'':'・'+body),String(i)));
 }
 select.onchange=()=>onchange(structuredClone(cars[select.value]?.ride));
 return field;
}

export function installGarage(current,apply,draw){
 const modal=document.querySelector('#garage3'),list=modal.querySelector('section');
 const name=modal.querySelector('input'),note=modal.querySelector('p');
 let cars,chosen;
 const preview=ride=>{
  draw(ride.carAppearance);
  showRideStats(note,ride);
  note.prepend(CAR_BODY_STYLES[ride.carAppearance.body]+' ・ ');
 };
 function render(){
  list.replaceChildren();
  cars.forEach(({name,ride},index)=>{
   const row=document.createElement('button');
   const paint=document.createElement('i');
   paint.style.backgroundColor=ride.carAppearance.paint;
   row.append(paint,(cars[index].favorite?'★ ':'')+name);
   row.title=CAR_BODY_STYLES[ride.carAppearance.body];
   row.setAttribute('aria-pressed',String(index===chosen));
   row.onclick=()=>{chosen=index;render();};
   list.append(row);
  });
  if(!cars.length)list.textContent='すきなくるまを つくって ここに あつめよう！';
  const ride=cars[chosen]?.ride??rideOf(current());
  name.value=cars[chosen]?.name??CAR_BODY_STYLES[ride.carAppearance.body];
  modal.querySelector('[data-use]').disabled=modal.querySelector('[data-delete]').disabled=chosen<0;
  const star=modal.querySelector('[data-favorite]');
  star.disabled=chosen<0;
  star.textContent=cars[chosen]?.favorite?'★':'☆';
  star.setAttribute('aria-label','おきにいり');
  star.setAttribute('aria-pressed',String(!!cars[chosen]?.favorite));
  preview(ride);
 }
 function store(next,index){
  try{
   localStorage.setItem(KEY,JSON.stringify(next));
  }catch{note.textContent='ほぞんできないよ。ブラウザの あきようりょうを たしかめてね。';return;}
  cars=next;chosen=index;render();
 }
 document.querySelector('#garage-open3').onclick=()=>{
  modal.showModal();
  try{cars=entries();}catch{modal.close();window.alert('ガレージを よみこめませんでした。');return;}
  chosen=-1;render();
 };
 modal.querySelector('[data-close]').onclick=()=>modal.close();
 modal.querySelector('[data-save]').onclick=()=>{
  const title=name.value.trim();
  if(!title){name.focus();return;}
  const ride=cars[chosen]?.ride??rideOf(current());
  store([{name:title,ride},...cars],0);
 };
 modal.querySelector('[data-current]').onclick=()=>{chosen=-1;render();};
 modal.querySelector('[data-favorite]').onclick=()=>{
  const car=cars[chosen],next=cars.filter((_,i)=>i!==chosen);
  store([{...car,favorite:!car.favorite},...next],0);
 };
 modal.querySelector('[data-use]').onclick=()=>{
  apply(structuredClone(cars[chosen].ride));modal.close();
 };
 modal.querySelector('[data-delete]').onclick=()=>{
  if(window.confirm('「'+cars[chosen].name+'」を ガレージから けしますか？'))store(cars.filter((_,i)=>i!==chosen),-1);
 };
}
