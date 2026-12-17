import {raceRoute} from './town-traffic3d.js?v=20261218d';
import {DEFAULT_RIVAL} from './town3d.js?v=20261216l';

export const points=[10,7,5,3,1];

export function courseInfo(project){
 const route=raceRoute(project);
 const length=route?.reduce((sum,p,i)=>i?sum+Math.hypot(p.x-route[i-1].x,p.z-route[i-1].z):sum,0)??0;
 return {route,length,ready:length>=1};
}

// Use the same entrants and player setup throughout, without editing saved courses.
export function startCup(courses,driver,rides=[]){
 if(courses.length<2||courses.some(p=>p.template!=='car'||!courseInfo(p).ready))throw Error('つながったコースを 2ついじょう えらぼう');
 const rivals=courses[0].rivals?.length?courses[0].rivals:Array.from({length:3},()=>({...DEFAULT_RIVAL}));
 const roster=rivals.map((r,i)=>rides[i]?{...r,ride:rides[i]}:r);
 const rounds=courses.map(course=>structuredClone({...course,rivals:roster,
  handling:driver.handling,cameraStyle:driver.cameraStyle,
  carAppearance:driver.carAppearance,carTuning:driver.carTuning,racePlay:{...course.racePlay,mode:'race'}}));
 return {rounds,results:[],totals:[0,...rivals.map(()=>0)]};
}

export function scoreRound(cup,round,order){
 if(round!==cup.results.length||round>=cup.rounds.length)return false;
 if(order.length!==cup.totals.length||new Set(order).size!==order.length||
  order.some(i=>!Number.isInteger(i)||i<0||i>=order.length))throw Error('じゅんいを たしかめてね');
 order.forEach((id,place)=>cup.totals[id]+=points[place]);
 cup.results.push([...order]);
 return true;
}

export function standings(cup){
 const last=cup.results.at(-1);
 const rows=cup.totals.map((total,id)=>({id,total,place:last.indexOf(id)+1}));
 rows.sort((a,b)=>b.total-a.total||a.place-b.place);
 let rank=1;
 rows.forEach((row,i)=>{
  if(i&&row.total!==rows[i-1].total)rank=i+1;
  row.rank=rank;
 });
 return rows;
}

// Each card is an independent structured clone. Resolve writes only after commit.
export function openCollection(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('game-lab-car-courses',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('library');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result;
   db.onversionchange=()=>db.close();
   function run(mode,action){
    return new Promise((ok,fail)=>{
     const tx=db.transaction('library',mode);
     const result=action(tx.objectStore('library'));
     tx.oncomplete=()=>ok(result?.result);
     tx.onabort=()=>fail(tx.error);
    });
   }
   resolve({
    list:()=>run('readonly',store=>store.getAll()),
    put:entry=>run('readwrite',store=>store.put(entry,entry.id)),
    remove:(id,lineup)=>run('readwrite',store=>{store.delete(id);store.put(lineup,'lineup');})
   });
  };
 });
}
