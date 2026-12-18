import {vehiclePicker,showRideStats} from './garage3d.js?v=20261218h';
import {courseInfo,openCollection,startCup,scoreRound,standings,points} from './grand-prix3d.js?v=20261218d';
import {validate3D} from './engine3d.js?v=20261218d';

function el(tag,text,style){
 const node=document.createElement(tag);
 if(text!=null)node.textContent=text;
 if(style)node.className=style;
 return node;
}
function button(text,click,style){
 const b=el('button',text,style);
 b.type='button';b.onclick=click;return b;
}
function mapFor(project,route){
 const canvas=el('canvas');
 canvas.width=420;canvas.height=188;
 const ctx=canvas.getContext('2d');
 const paths=(project.roads||[]).map(r=>r.closed?[...r.points,r.points[0]]:r.points);
 const list=paths.flat();
 if(!list.length)return canvas;
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const {x,z} of list){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);
 }
 const scale=Math.min(370/Math.max(1,right-left),140/Math.max(1,bottom-top));
 const xy=p=>[210+(p.x-(left+right)/2)*scale,94+(p.z-(top+bottom)/2)*scale];
 ctx.lineJoin=ctx.lineCap='round';
 function draw(path,color,width){
  ctx.beginPath();for(const p of path)ctx.lineTo(...xy(p));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 for(const path of paths)draw(path,'#738099',13);
 if(route?.length){
  draw(route,'#ffde76',6);
  ctx.beginPath();ctx.arc(...xy(route[0]),10,0,Math.PI*2);
  ctx.fillStyle='#65f1c0';ctx.fill();ctx.strokeStyle='#183e47';ctx.lineWidth=3;ctx.stroke();
 }
 return canvas;
}

export function installCollection({current,edit,play,leave,confirmReplace}){
 const opener=document.querySelector('#courses-open3'),dialog=document.querySelector('#courses3');
 const body=dialog.querySelector('.courses-body'),status=dialog.querySelector('[role=status]');
 const result=document.querySelector('#cup-results3'),grid=el('div',null,'courses-grid');
 const name=el('input'),line=el('section',null,'cup-line');
 name.maxLength=40;name.setAttribute('aria-label','コースのなまえ');
 const save=button('＋ コースをほぞん',()=>write(), 'primary');
 const controls=el('div',null,'course-save');
 controls.append(name,save,button('つぎをつくる',()=>transact(async()=>{
  await backup();
  dialog.close();
  document.querySelector('#new3').click();
 })));
 body.append(controls,line,grid);
 let db,cards=[],ids=[],busy=false,cup=null,round=0;
 const stats=el('div',null,'cup-ride-stats');
 const garageChoices=el("div",null,"ride-options");
 let driver,rides=[],firstId;
 const selected=()=>ids.map(id=>cards.find(c=>c.id===id));
 const lineup=order=>({id:'lineup',order});
 const note=text=>status.textContent=text;
 async function transact(action){
  if(busy)return;
  busy=true;body.inert=true;
  try{await action();}
  catch(e){console.error(e);note('ほぞんできなかったよ。ブラウザの あきようりょうを たしかめよう。');}
  finally{busy=false;body.inert=false;}
 }
 function card(entry){
  try{
   const p=validate3D(entry.project);
   if(p.template!=='car')throw Error();
   return {...entry,project:p,...courseInfo(p)};
  }catch{return {...entry,broken:true};}
 }
 function write(){
  const title=name.value.trim();
  if(!title){note('なまえを いれてね');name.focus();return;}
  return transact(async()=>{
   const entry={id:crypto.randomUUID(),time:Date.now(),project:validate3D({...current(),title})};
   const item=card(entry);
   if(item.broken){note('コースを たしかめてね');return;}
   await db.put(entry);
   cards.unshift(item);render();grid.scrollTop=0;
   note('「'+title+'」を ほぞんしたよ。'+(item.ready?'':'つづきは「ひらく」から つくれるよ。'));
  });
 }
 function reorder(order){
  return transact(async()=>{await db.put(lineup(order));ids=order;render();note('えらんだ じゅんばんで はしるよ。');});
 }
 async function backup(){
  const p=validate3D(current());
  const content=project=>JSON.stringify({...project,title:''});
  const data=content(p);
  if(!cards.some(c=>!c.broken&&content(c.project)===data))
   await db.put({id:crypto.randomUUID(),time:Date.now(),project:p});
 }
 async function open(entry){
  if(!await confirmReplace('「'+entry.project.title+'」のコピーを ひらくよ。いまの さくひんも コレクションに のこすよ。'))return;
  await transact(async()=>{
   await backup();
   dialog.close();edit(structuredClone(entry.project));
  });
 }
 function remove(c){
  if(!window.confirm('「'+(c.project?.title||'コース')+'」を コレクションから けしますか？'))return;
  transact(async()=>{
   const next=ids.filter(id=>id!==c.id);
   await db.remove(c.id,lineup(next));ids=next;cards=cards.filter(item=>item!==c);render();note('コースを けしたよ');
  });
 }
 function render(){
  const chosen=selected(),start=button('🏆 グランプリをはじめる',()=>{
   cup=startCup(selected().map(c=>c.project),driver??current(),rides);round=0;
   dialog.close();play(cup.rounds[0]);
  },'primary');
  start.disabled=ids.length<2;
  const summary=el('div');
  summary.append(el('strong','はしるじゅんばん　'+ids.length+'コース'),start);
  const list=el('div',null,'cup-order');
  if(!ids.length)list.append(el('span','下のカードで「えらぶ」をおそう。2つから あそべるよ。'));
  chosen.forEach((c,i)=>{
   const chip=el('div');
   chip.append(el('strong',(i+1)+'　'+c.project.title));
   if(i)chip.append(button('←',()=>{
    const order=[...ids];order.splice(i,1);order.splice(i-1,0,c.id);reorder(order);
   }));
   chip.append(button('×',()=>reorder(ids.filter(id=>id!==c.id))));
   for(const b of chip.querySelectorAll('button'))b.setAttribute('aria-label',c.project.title+(b.textContent==='←'?'をひとつまえへ':'をはずす'));
   list.append(chip);
  });
  const count=chosen[0]?.project.rivals?.length||3;
  if(firstId!==ids[0]||!garageChoices.children.length){
   firstId=ids[0];rides=[];driver=null;
   stats.setAttribute('aria-live','polite');
   showRideStats(stats,current());
   garageChoices.replaceChildren(vehiclePicker('あなた','いまのくるま',v=>{
    driver=v;showRideStats(stats,v??current());
   }));
   for(let i=0;i<count;i++)garageChoices.append(vehiclePicker('あいて'+(i+1),'コースの車',v=>rides[i]=v));
  }
  line.replaceChildren(summary,list,garageChoices,stats,el('small','あいて'+count+'だい（さいしょのコースのせってい。なしなら3だい）　1〜5いは 10・7・5・3・1てん'));
  grid.replaceChildren();
  if(!cards.length)grid.append(el('p','ここに じぶんのコースが ならぶよ。まずは いまのコースに なまえをつけて ほぞんしよう！'));
  for(const c of cards){
   const tile=el('article'),p=c.project,i=ids.indexOf(c.id);
   const del=button('けす',()=>remove(c));
   if(c.broken){tile.append(el('strong','よみこめないコース'),del);grid.append(tile);continue;}
   const pick=button(i<0?'えらぶ':'✓ '+(i+1)+'ばん',()=>reorder(i<0?[...ids,c.id]:ids.filter(id=>id!==c.id)));
   pick.setAttribute('aria-pressed',String(i>=0));pick.disabled=!c.ready;
   const actions=el('div');
   actions.append(pick,button('ひらく',()=>open(c)),del);
   tile.append(mapFor(p,c.route),el('strong',p.title||'なまえなし'),
    el('small',c.ready?(p.raceLaps?p.raceLaps+'しゅう':'いっぽんみち')+' ・ '+Math.round(c.length)+' m':
     p.raceLaps?'みちを ひとまわり つなごう':'スタートとゴールを みちで つなごう'),actions);
   grid.append(tile);
  }
 }
 opener.hidden=false;
 opener.onclick=()=>{
  garageChoices.replaceChildren();dialog.showModal();name.value=current().title;note('このブラウザに ほぞんするよ。');
  transact(async()=>{
   db??=await openCollection();
   const entries=await db.list();
   cards=entries.filter(c=>c.id!=='lineup').sort((a,b)=>b.time-a.time).map(card);
   ids=(entries.find(c=>c.id==='lineup')?.order||[]).filter(id=>cards.some(c=>c.ready&&c.id===id));
   render();
  });
 };
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 function stop(){
  cup=null;if(result.open)result.close();leave();
 }
 result.oncancel=e=>{e.preventDefault();stop();};
 function finish(order){
  if(!cup||!scoreRound(cup,round,order))return;
  const final=round+1===cup.rounds.length,rows=standings(cup),mine=rows.find(row=>!row.id);
  const title=final?(mine.rank===1?'🏆 グランプリ ゆうしょう！':'そうごう '+mine.rank+'い！'):'だい '+(round+1)+' せん　'+mine.place+'い！';
  const table=el('table');
  const header=el('tr');
  for(const t of ['そうごう','なまえ','こんかい','てん','ごうけい'])header.append(el('th',t));
  table.append(header);
  for(const row of rows){
   const tr=el('tr',null,row.id?'':'cup-me');
   for(const value of [row.rank+'い',row.id?'あいて '+row.id:'あなた',row.place+'い','+'+points[row.place-1],row.total])tr.append(el('td',value));
   table.append(tr);
  }
  const next=button(final?'もういちど':'つぎのコースへ',()=>{
   result.close();
   if(final){cup.results=[];cup.totals.fill(0);round=0;}else round++;
   play(cup.rounds[round]);
  },'primary');
  const footer=el('div');
  footer.append(button('つくるにもどる',stop),next);
  result.replaceChildren(el('h2',title),el('strong',(round+1)+' / '+cup.rounds.length+'　'+cup.rounds[round].title),table,
   el('p',final?'おなじ てんすうは おなじ じゅんいだよ。':'つぎは「'+cup.rounds[round+1].title+'」'),footer);
  result.showModal();
 }
 return {finish,stop,progress:()=>cup?(round+1)+' / '+cup.rounds.length+' せん':''};
}
