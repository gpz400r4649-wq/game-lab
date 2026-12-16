import {setReadingText,kanaText} from './readings3d.js?v=20261201k';
import {updateRoadGateWidths} from './race3d.js?v=20261216l';
import {MAX_ROADS,MAX_ROAD_POINTS,MAX_ROAD_HEIGHT,ROAD_HEIGHT_STEP,ROAD_SIDEWALK_WIDTH,ROAD_WIDTHS,alignRoadEndpoints,cutRoadTerrain,roadPoint,roadGridSites,roadConnection,roadStartConnection,nearestRoad,nearestRoadHandle,removeRoadPoint,reverseOpenRoad,roadArcPlacement,roadDemolitionSection,roadPiecePlacement,roadRepairEnds,roadRepairPlan,roadStrokeAim,roadStrokePlacement,roadPointsFit,roadSegmentAt,roadSegmentStyle,splitRoadSection,replaceRoadSegmentStyle,roadTerrainConflicts,validRoads} from './road3d.js?v=20261216l';
import {closeLiveRangeEditor,mountLiveRangeEditor} from './range-panel3d.js?v=20261124a';
import {setStageRangePainter} from './stage-range3d.js?v=20261216l';
import {refitTownParts,townPlacementReason} from './town3d.js?v=20261216l';
import {terrainHeight} from './terrain3d.js?v=20261216c';
import {fitRoadRepairTerrain} from './town-traffic3d.js?v=20261216l';

export function createRoadEditor({$,getProject,save,rebuild,view,focusRoad,pickRoad,pickLand,pickPart,erasePart,pickHandle,pickStylePoint,pointerAtHeight,isOnStage,focusHeight,toast}){
 const bar=$('#city-build3'),demolish=$('#city-demolish3'),repair=$('#road-repair3'),presets=$('#road-presets3'),host=$('#road-draft3');
 const categories=[...bar.querySelectorAll('[data-city-panel]')];
 const stage=$('#viewport'),panels=[...bar.querySelectorAll('.city-build-panel')];
 function keepStageControlsVisible(){
  const dockTop=Math.min(bar.getBoundingClientRect().top,
   ...panels.filter(panel=>panel.offsetHeight).map(panel=>panel.getBoundingClientRect().top));
  const overlap=bar.offsetHeight?Math.max(0,stage.getBoundingClientRect().bottom-dockTop):0;
  stage.style.setProperty('--city-panel-overlap',overlap+'px');
 }
 if(typeof ResizeObserver==='function'){
  const layout=new ResizeObserver(keepStageControlsVisible);
  [stage,bar,...panels].forEach(panel=>layout.observe(panel));
 }
 const panelVisibility=new MutationObserver(keepStageControlsVisible);
 panelVisibility.observe(host,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('resize',keepStageControlsVisible);
 window.addEventListener('scroll',keepStageControlsVisible,{capture:true,passive:true});
 const widthTabs=$('#road-width-tabs3');
 let chooseStyle=null,restoreRepair=null;
 function button(text,onclick,className=''){
  const element=document.createElement('button');element.type='button';setReadingText(element,text);element.onclick=onclick;element.className=className;
  return element;
 }
 const roadLimit=$('#road-limit3');
 setReadingText(roadLimit,MAX_ROADS+'本まで道を作ったよ。道の端からなぞると、ある道をのばせるよ。');
 demolish.onclick=()=>{
  const active=demolish.getAttribute('aria-pressed')==='true';
  if(!host.hidden)closeLiveRangeEditor();
  if(!active){
   $('[data-editor-tool][data-part=select]').click();
   pickDemolition();
  }
 };
 repair.onclick=()=>{
  const active=repair.getAttribute('aria-pressed')==='true';
  if(active){closeLiveRangeEditor();return;}
  beginRepair();
 };
 function beginRepair(suggested=[]){
  if(!host.hidden)closeLiveRangeEditor();
  $('[data-editor-tool][data-part=select]').click();
  focusRoad();openRepair(suggested);
 }
 function refreshMenu(){
  const roads=getProject().roads||[];
  roadLimit.hidden=roads.length<MAX_ROADS;
 }
 function roadCard(label,width,variant){
  const style={width,...variant};
  const control=button('',()=>{
   if(chooseStyle){chooseStyle(style,control);return;}
   openEditor({id:crypto.randomUUID(),closed:false,points:[],...style});
  },'road-preset-card');
  const name=kanaText(label)+' '+style.width+'m';
  control.title=name;control.setAttribute('aria-label',name);
  const preview=document.createElement('span');preview.className='road-preset-preview';preview.setAttribute('aria-hidden','true');
  preview.style.setProperty('--road-preview-width',style.width*2.65+'px');
  preview.dataset.lines=style.markings==='street'?(style.width>=8?'street':'edge'):'race';
  if(style.sidewalk)preview.dataset.sidewalk=style.sidewalk;
  if(style.barrier)preview.dataset.barrier=style.barrier;
  control.append(preview);return control;
 }
 const widthLabels={4:'とてもせまい',8:'せまい',12:'ふつう',16:'ひろい'};
 const widthGroups=ROAD_WIDTHS.map((width,index)=>{
  const tab=button(`${widthLabels[width]} ${width}m`,()=>selectWidth(index));
  const panel=document.createElement('div');
  tab.id=`road-width-tab3-${width}`;panel.id=`road-preset-panel3-${width}`;
  tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);
  panel.className='city-build-options road-preset-strip';
  panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
  const choices=[
   ['ふつうの道',{markings:'street'}],
   ['歩道つき',{markings:'street',sidewalk:'both'}],
   ['ガードレールつき',{markings:'street',barrier:'guardrail'}]
  ];
  if(width<=8)choices.push(['コースのさくつき',{barrier:'mini'}]);
  if(width===8)choices.push(['レース用',{}]);
  if(width>=12)choices.push(['高いさくつき',{markings:'street',barrier:'highway'}]);
  panel.append(...choices.map(([label,style])=>roadCard(label,width,style)));
  widthTabs.append(tab);presets.append(panel);return {tab,panel};
 });
 function selectWidth(index,focus=false){
  for(const [i,{tab,panel}] of widthGroups.entries()){
   const active=i===index;
   tab.tabIndex=active?0:-1;
   tab.setAttribute('aria-selected',String(active));
   panel.hidden=!active;
  }
  if(focus)widthGroups[index].tab.focus();
 }
 widthTabs.onkeydown=event=>{
  const index=widthGroups.findIndex(({tab})=>tab===event.target),end=widthGroups.length-1;
  const target={ArrowLeft:(index+end)%(end+1),ArrowRight:(index+1)%(end+1),Home:0,End:end}[event.key];
  if(index<0||target===undefined)return;
  event.preventDefault();selectWidth(target,true);
 };
 selectWidth(ROAD_WIDTHS.indexOf(12));
 function showCategory(id){
  for(const category of categories){
   const active=category.dataset.cityPanel===id;
   category.setAttribute('aria-expanded',String(active));
   $('#'+category.dataset.cityPanel).hidden=!active;
  }
  if(id==='city-roads3')refreshMenu();
  keepStageControlsVisible();
 }
 for(const category of categories)category.onclick=()=>{
  const id=category.getAttribute('aria-expanded')==='true'?null:category.dataset.cityPanel;
  if(!host.hidden)closeLiveRangeEditor();
  if(id||category.dataset.cityPanel==='city-town3')$('[data-editor-tool][data-part=select]').click();
  showCategory(id);
 };
 bar.hidden=false;

 function applyRoads(next,objects=getProject().objects,align=true){
  const project=getProject();
  if(align)next=alignRoadEndpoints(next,project);
  project.objects=refitTownParts(updateRoadGateWidths(objects,project.roads||[],next),next,project);
  project.roads=next;save();rebuild();
  return next;
 }
 function openRepair(suggested){
  showCategory(null);
  const panel=document.createElement('section'),heading=document.createElement('div'),title=document.createElement('h2'),hint=document.createElement('p');
  heading.className='range-live-heading';hint.className='road-editor-hint';hint.setAttribute('role','status');
  setReadingText(title,'みちをつなぐ');
  const same=(a,b)=>!!a&&!!b&&a.id===b.id&&a.index===b.index;
  let ends=[],pair=[],first=null,press=null;
  const connect=button('ここをつなぐ',()=>join(pair[1]),'primary');
  const prompt=()=>ends.length<2?'つなげる道のはしが ２ついるよ':'つなぎたい道の はしを おそう';
  function update(useSuggestion=false){
   ends=roadRepairEnds(getProject().roads||[]);
   pair=useSuggestion?suggested.map(end=>ends.find(candidate=>same(candidate,end))).filter(Boolean):[];
   if(pair.length!==2)pair=[];
   first=pair[0]||null;
   connect.hidden=!pair.length;
   view.showRepairEnds(pair.length?pair:ends,first);
   setReadingText(hint,pair.length?'この２つの はしを つなげるよ':prompt());
  }
  const finish=mountLiveRangeEditor(panel,()=>{
   restoreRepair=null;setStageRangePainter(null);view.showRepairEnds([]);view.showTerrainConflicts();
   repair.setAttribute('aria-pressed','false');
  },{host});
  repair.setAttribute('aria-pressed','true');
  const actions=document.createElement('div');actions.className='road-repair-actions';
  actions.append(connect,button('とじる',finish));heading.append(title,actions);panel.append(heading,hint);
  restoreRepair=()=>{press=null;view.showTerrainConflicts();update(true);return true;};
  update(true);keepStageControlsVisible();
  function endpoint(event){
   const marker=pickStylePoint(event);
   if(marker)return marker;
   const hit=pickRoad(event);
   if(!hit)return null;
   return (pair.length?pair:ends).find(end=>end.id===hit.id&&Math.abs((end.point.y||0)-hit.point.y)<.8&&Math.hypot(end.point.x-hit.point.x,end.point.z-hit.point.z)<4);
  }
  function join(end){
   if(!first||!end)return;
   const project=getProject(),plan=roadRepairPlan(project,first,end,crypto.randomUUID());
   if(plan.reason){setReadingText(hint,plan.reason);return;}
   if(!validRoads(plan.roads,project)){setReadingText(hint,'ここには道をつなげないよ');return;}
   const fitted=fitRoadRepairTerrain(project,plan);
   if(!fitted){
    const conflict=roadTerrainConflicts(plan.roads,project,[plan.road]);
    view.showTerrainConflicts(conflict);setReadingText(hint,'赤いところで地面にぶつかるよ。地面か道の高さを ちょうせいしよう');return;
   }
   const leveled=fitted.terrain!==project.terrain;
   project.terrain=fitted.terrain;
   view.showTerrainConflicts();applyRoads(plan.roads,project.objects,false);
   update();
   setReadingText(hint,leveled?'みちの下を ならして つないだよ':ends.length>=2?'つないだよ。ほかの はしも えらべるよ':'みちを つないだよ');
  }
  setStageRangePainter((kind,id,ground,canceled)=>{
   if(press&&press.id!==id)return true;
   const event=ground?.pointerEvent;
   if(kind==='start'){
    const end=event&&isOnStage(event)&&endpoint(event);
    if(!end)return false;
    press={id,event,end};return true;
   }
   if(!press)return false;
   if(kind!=='end')return true;
   const {event:down,end}=press;press=null;
   if(canceled||!event||!isOnStage(event)||Math.hypot(event.clientX-down.clientX,event.clientY-down.clientY)>10||!same(end,endpoint(event)))return true;
   view.showTerrainConflicts();
   if(!first||same(first,end)){
    if(pair.length){update();return true;}
    first=first?null:end;
    view.showRepairEnds(ends,first);
    setReadingText(hint,first?'つなぐ先の はしを おそう':prompt());
    return true;
   }
   join(end);
   return true;
  });
 }
 function pickDemolition(){
  showCategory(null);
  const panel=document.createElement('section'),heading=document.createElement('div'),title=document.createElement('h2'),hint=document.createElement('p');
  heading.className='range-live-heading';hint.className='road-editor-hint';
  setReadingText(title,'🚜 こわす');
  setReadingText(hint,'けしたい道やたてものをおそう。赤くなったところが消えるよ。');
  const finish=mountLiveRangeEditor(panel,()=>{setStageRangePainter(null);view.showSegment(null);demolish.setAttribute('aria-pressed','false');},{host});
  demolish.setAttribute('aria-pressed','true');
  heading.append(title,button('おわる',finish));
  panel.append(heading,hint);
  let press=null;
  setStageRangePainter((kind,id,ground,canceled)=>{
   if(press&&press.id!==id)return true;
   const event=ground?.pointerEvent,onStage=event&&isOnStage(event);
   const hit=onStage?pickRoad(event):null,part=onStage?pickPart(event):null;
   const target=part&&(!hit||part.distance<hit.distance)?part:hit;
   const project=getProject(),road=target===hit&&hit&&(project.roads||[]).find(item=>item.id===hit.id);
   const picked=road?roadSegmentAt(road,hit.point):null;
   const segment=picked&&(press?.targetId===target.id?press.segment:{...picked,...roadDemolitionSection(road,picked.index)});
   view.showSegment(kind==='end'?null:segment);
   if(kind==='start'){
    if(!target)return false;
    press={id,event,targetId:target.id,segment};return true;
   }
   if(kind!=='end'||press?.id!==id)return !!press;
   const from=press;press=null;
   if(canceled||!target||target.id!==from.targetId||segment?.index!==from.segment?.index||!from.event||
    Math.hypot(event.clientX-from.event.clientX,event.clientY-from.event.clientY)>10)return true;
   if(part&&target===part){erasePart(part.id);return true;}
   if(!road)return true;
   const surviving=splitRoadSection(road,segment.index,segment.endIndex);
   const next=project.roads.flatMap(item=>item===road?surviving:[item]);
   if(next.length>MAX_ROADS){toast('道の数が上限です。端の区間からけそう');return true;}
   const objects=project.objects.map(part=>{
    const key=part.townRoadId===road.id?'townRoadId':part.gateRoadId===road.id?'gateRoadId':null;
    if(!key)return part;
    const fit=nearestRoad(surviving,part.townAnchor||part,.8);
    const updated={...part};
    if(fit&&fit.gap<.64)updated[key]=fit.roadId;else delete updated[key];
    return updated;
   });
   applyRoads(next,objects);toast('道を１区間けしたよ');
   return true;
  });
 }
 function openStylePalette(road,pointIndex){
  showCategory(null);
  const home=$('#city-roads3'),panel=document.createElement('section'),header=document.createElement('div'),title=document.createElement('h2'),hint=document.createElement('p');
  panel.className='road-style-panel';header.className='range-live-heading';hint.className='road-editor-hint';hint.setAttribute('role','status');
  setReadingText(title,'道路をかえる');setReadingText(hint,'道の見本をえらぼう。');
  let style=null,press=null;
  const finish=mountLiveRangeEditor(panel,()=>{
   chooseStyle=null;
   for(const card of presets.querySelectorAll('[aria-pressed]'))card.removeAttribute('aria-pressed');
   home.insertBefore(widthTabs,roadLimit);home.insertBefore(presets,roadLimit);
   view.showStylePoints([]);view.showSegment(null);view.showTerrainConflicts();setStageRangePainter(null);
  },{host});
  header.append(title,button('できた',finish,'primary'));
  panel.append(header,widthTabs,presets,hint);
  const startIndex=Math.min(Math.max(0,pointIndex),road.points.length-(road.closed?1:2));
  selectWidth(ROAD_WIDTHS.indexOf(roadSegmentStyle(road,startIndex).width));
  view.showStylePoints(getProject().roads||[]);
  chooseStyle=(next,selected)=>{
   style=next;
   for(const card of presets.querySelectorAll('button'))card.setAttribute('aria-pressed',String(card===selected));
   setReadingText(hint,selected.title+' · 点や道路をおすと、その区間がかわるよ。');
  };
  setStageRangePainter((kind,id,ground,canceled)=>{
   if(press&&press.id!==id)return true;
   const event=ground?.pointerEvent;
   if(kind==='start'){
    if(!event||!isOnStage(event))return false;
    const marker=pickStylePoint(event),hit=marker||pickRoad(event);
    if(!hit)return false;
    const part=!marker&&pickPart(event);
    if(part&&part.distance<hit.distance)return false;
    const road=(getProject().roads||[]).find(item=>item.id===hit.id);
    if(!road)return false;
    const segment=roadSegmentAt(road,hit.point);
    if(marker)segment.index=marker.index;
    press={id,event,road,segment};view.showSegment(segment,0x36bba8);return true;
   }
   if(!press)return false;
   if(kind!=='end')return true;
   const {road,segment,event:down}=press;press=null;view.showSegment(null);
   if(canceled||!event||!isOnStage(event)||Math.hypot(event.clientX-down.clientX,event.clientY-down.clientY)>10)return true;
   if(!style){setReadingText(hint,'先に道の見本をえらぼう。');return true;}
   const updated=replaceRoadSegmentStyle(road,segment.index,style);
   if(updated!==road){
    const project=getProject(),roads=project.roads.map(item=>item.id===road.id?updated:item);
    const conflict=roadTerrainConflicts(roads,project,[updated]);
    view.showTerrainConflicts(conflict);
    if(conflict.length)setReadingText(hint,'赤いところは地形に当たるよ。');
    else applyRoads(roads,project.objects,false);
   }
   return true;
  });
 }
 let closeSelectedRoad=null,restoreDrawing=null;
 function openEditor(original,pickedPoint=null,selectionOnly=!!pickedPoint){
  showCategory(null);
  let draft=structuredClone(original),selected=pickedPoint?nearestRoadHandle(original.points,pickedPoint,Infinity):-1,pointer=null,mode=original.points.length?'move':'piece';
  let grade=0,slopePercent=10,startHeight=0,heightChosen=false,fromStart=false,arcSide=1;
  let waiting=false,lastDrawingMode='piece',pendingCut=null;
  const drawingMode=()=>mode==='piece'||mode==='add';
  const lastIndex=()=>draft.points.length-1;
  const drawingIndex=()=>fromStart?0:lastIndex();
  const tipHeight=()=>draft.points[drawingIndex()]?.y??startHeight;
  const drawingRoad=()=>fromStart?reverseOpenRoad(draft):draft;
  function withDrawnPoints(points,closed=false){
   const road={...drawingRoad(),points};
   return {...(fromStart?reverseOpenRoad(road):road),closed};
  }
  const panel=document.createElement('section'),toolbar=document.createElement('div'),tools=document.createElement('div'),controls=document.createElement('div');
  panel.className='road-drawing-panel';panel.tabIndex=-1;panel.setAttribute('aria-label',original.points.length?'道をなおす':'道をひく');
  toolbar.className='road-tools-top';tools.className='stage-range-tools road-tool-strip';controls.className='stage-range-tools road-tool-strip road-tool-options';
  const legend=document.createElement('div'),cutLabel=document.createElement('span'),bridgeLabel=document.createElement('span');
  legend.className='road-preview-legend';legend.hidden=cutLabel.hidden=bridgeLabel.hidden=true;
  cutLabel.className='road-preview-cut';cutLabel.textContent='あか：けずる';
  bridgeLabel.className='road-preview-bridge';bridgeLabel.textContent='あお：はし';
  legend.append(cutLabel,bridgeLabel);
  toolbar.append(tools,legend);panel.append(toolbar,controls);
  function terrainConflicts(road){
   const project=getProject();
   const roads=[...(project.roads||[]).filter(item=>item.id!==road.id),road];
   return roadTerrainConflicts(roads,project,[road]);
  }
  function showRoadDraft(road,index,transient,bridgeFrom=null){
   const bridge=view.showDraft(road,index,transient,bridgeFrom);
   const conflict=road?terrainConflicts(road):[];
   view.showTerrainConflicts(conflict);
   cutLabel.hidden=!conflict.length;bridgeLabel.hidden=!bridge;legend.hidden=cutLabel.hidden&&bridgeLabel.hidden;
   const text=pendingCut?'赤いところの地面をけずれるよ':conflict.length?'赤いところは地形に当たるよ':waiting&&drawingMode()?'次に道を引きたい場所から、指をすべらせよう':
    grade<0&&!draft.points.length&&!heightChosen&&!pointer?'さかの上に指を置いて、くだる方へなぞろう':
    mode==='piece'?'タップで１つ、なぞると連続でおけるよ':mode==='move'?'点をドラッグでうごかす':'指をすべらせて、半円のおわりをえらぼう';
   setReadingText(help,text);
  }
  function replacementRoads(road){
   const project=getProject(),roads=project.roads||[];
   const next=roads.some(item=>item.id===road.id)?roads.map(item=>item.id===road.id?road:item):[...roads,road];
   return validRoads(next,project)?alignRoadEndpoints(next,project):null;
  }
  function commit(bridgeFrom=null){
   const project=getProject();
   const next=replacementRoads(draft);
   if(!next)return;
   const road=next.find(item=>item.id===draft.id);
   if(roadTerrainConflicts(next,project,[road]).length){
    if(bridgeFrom)pendingCut={road,bridgeFrom};
    else toast('おかにぶつかるよ。もう少し高くするか、平らな場所をえらぼう');
    draft=structuredClone(project.roads?.find(road=>road.id===draft.id)||{...draft,points:[],closed:false});
    if(!draft.points.length)waiting=false;
    return;
   }
   draft=structuredClone(road);
   applyRoads(next,project.objects,false);
  }
  const cut=button('じめんをけずって道をおく',()=>{
   if(!pendingCut||pointer)return;
   const project=getProject(),next=replacementRoads(pendingCut.road);
   if(!next)return;
   const road=next.find(item=>item.id===pendingCut.road.id);
   const terrain=cutRoadTerrain(next,project,road),plan={...project,terrain};
   if(project.objects.some(part=>part.type==='town'&&townPlacementReason(part,[],plan)&&!townPlacementReason(part,[],project))){
    toast('たてものの下はけずれないよ。少しはなして道をひこう');return;
   }
   if(roadTerrainConflicts(next,plan,[road]).length){
    toast('ここはけずりきれないよ。少し高くするか、道をずらそう');return;
   }
   pendingCut=null;selected=-1;waiting=true;draft=structuredClone(road);
   project.terrain=terrain;
   applyRoads(next,project.objects,false);refresh();
   toast('じめんをけずって道をおいたよ');
  },'primary');
  const loop=button('つないで１しゅう',()=>{
   if(!draft.closed&&!roadPointsFit(draft.points,true)){toast('はじめとおわりをすこしはなして、３かしょいじょうえらぼう');return;}
   draft.closed=!draft.closed;
   if(draft.closed&&(mode==='piece'||mode==='add'))mode='move';
   if(!draft.closed)for(const key of ['segmentBarriers','segmentStyles'])if(draft[key])delete draft[key][draft.points.length-1];
   waiting=false;
   commit();refresh();
  });
  const remove=button('てんをけす',()=>{
   if(selected<0||draft.points.length<3)return;
   const updated=removeRoadPoint(draft,selected);
   if(!roadPointsFit(updated.points,false)){toast('この点をけすと坂がきゅうになるよ');return;}
   draft=updated;selected=-1;
   commit();refresh();
  });
  const modes=[['piece','まっすぐ'],['add','カーブ'],['move','点をうごかす']].map(([key,label])=>[key,button(label,()=>{
   if(pointer)return;
   pendingCut=null;
   if(mode==='move'&&selected>=0&&(key==='piece'||key==='add'))fromStart=selected<lastIndex()/2;
   if(!waiting&&(key==='piece'||key==='add'))selected=drawingIndex();
   if(key==='move')waiting=false;
   else lastDrawingMode=key;
   mode=key;view.showSnap([],null);refresh();
  })]);
  const menu=original.points.length?null:'city-roads3';
  toolbar.append(button('とじる',()=>{finish();showCategory(menu);},'road-drawing-close'));
  const heightTools=document.createElement('div'),heightLabel=document.createElement('span');
  heightTools.className='road-height-tools';heightTools.setAttribute('role','group');heightTools.setAttribute('aria-label','てんのたかさ');
  heightLabel.setAttribute('aria-live','polite');
  const lower=button('− さげる',()=>changeHeight(-ROAD_HEIGHT_STEP));
  const raise=button('＋ あげる',()=>changeHeight(ROAD_HEIGHT_STEP));
  const groundHeight=button('地面にあわせる',()=>{
   if(selected<0)return;
   const point=draft.points[selected],project=getProject(),before=draft.points[selected-1]||(draft.closed?draft.points.at(-1):point),
    after=draft.points[selected+1]||(draft.closed?draft.points[0]:point);
   const span=Math.hypot(after.x-before.x,after.z-before.z)||1;
   const styles=[roadSegmentStyle(draft,selected===0&&draft.closed?draft.points.length-1:Math.max(0,selected-1)),roadSegmentStyle(draft,selected)];
   const extent=side=>Math.max(...styles.map(style=>style.width/2+(style.sidewalk===side||style.sidewalk==='both'?ROAD_SIDEWALK_WIDTH:0)));
   const left=extent('left'),width=left+extent('right'),y=Math.max(0,...Array.from({length:Math.ceil(width)+1},(_,i)=>{
    const offset=-left+Math.min(width,i);
    return terrainHeight(project.terrain,point.x+(after.z-before.z)*offset/span,point.z-(after.x-before.x)*offset/span);
   }));
   changeHeight(Math.ceil(y*2)/2-(point.y||0));
  });
  heightTools.append(heightLabel,lower,raise);
  const grades=document.createElement('div'),pieceHeight=document.createElement('span'),startControls=document.createElement('div');
  const ends=document.createElement('div');ends.className='road-height-tools';ends.setAttribute('aria-label','道をのばす側');ends.setAttribute('role','group');
  const endButtons=[[true,'はじめから'],[false,'おわりから']].map(([value,label])=>{
   const control=button(label,()=>{
    if(pointer)return;
    fromStart=value;selected=drawingIndex();view.showSnap([],null);refresh();
   });
   ends.append(control);return [value,control];
  });
  grades.className='road-height-tools';grades.setAttribute('role','group');grades.setAttribute('aria-label','つぎの道');
  const displayHeight=value=>Number(value.toFixed(1));
  function showPieceHeight(from,to){
   setReadingText(pieceHeight,to===undefined?`高さ ${displayHeight(from)}m`:`高さ ${displayHeight(from)} → ${displayHeight(to)}m`);
  }
  const gradeButtons=[[-1,'↘ 下る'],[0,'→ 平ら'],[1,'↗ 上る']].map(([value,label])=>{
   const control=button(label,()=>{if(!pointer){grade=value;refresh();}});
   grades.append(control);return [value,control];
  });
  const slopes=document.createElement('div');slopes.className='road-height-tools';slopes.setAttribute('role','group');
  slopes.setAttribute('aria-label','坂のきつさ');
  const slopeButtons=[5,10,15].map(value=>{
   const control=button(value+'%',()=>{if(!pointer){slopePercent=value;refresh();}});
   control.title=kanaText(({5:'ゆるい坂',10:'ふつうの坂',15:'きつい坂'})[value]);
   control.setAttribute('aria-label',control.title+' '+value+'%');
   slopes.append(control);return [value,control];
  });
  pieceHeight.setAttribute('aria-live','polite');grades.append(pieceHeight);
  startControls.className='road-height-tools';startControls.setAttribute('role','group');startControls.setAttribute('aria-label','はじめの高さ');
  const shiftStart=delta=>{
   if(pointer)return;
   heightChosen=true;
   startHeight=Math.max(0,Math.min(MAX_ROAD_HEIGHT,startHeight+delta));focusHeight?.(startHeight);refresh();
  };
  const startDown=button('−',()=>shiftStart(-ROAD_HEIGHT_STEP));
  const startUp=button('＋',()=>shiftStart(ROAD_HEIGHT_STEP));
  startDown.setAttribute('aria-label','はじめの高さをさげる');startUp.setAttribute('aria-label','はじめの高さをあげる');
  const startLabel=document.createElement('span');setReadingText(startLabel,'はじめの高さ');
  startControls.append(startLabel);
  startControls.append(startDown,startUp);
  const help=document.createElement('span');help.className='road-editor-hint';help.setAttribute('role','status');
  const flipArc=button('↶ カーブを反対に',()=>{if(!pointer){arcSide=-arcSide;view.showSnap([],null);refresh();}});
  const railSection=button('道路をかえる',()=>{if(!pointer)openStylePalette(draft,selected);});
  let showTrafficRules=false;
  const trafficRules=button('こうつうのルール',()=>{
   if(pointer)return;
   showTrafficRules=!showTrafficRules;refresh();
  });
  const trafficOptions=document.createElement('div');
  trafficOptions.id='road-traffic-options3';trafficRules.setAttribute('aria-controls',trafficOptions.id);
  trafficOptions.className='stage-range-tools road-tool-strip road-tool-options';trafficOptions.setAttribute('role','group');
  trafficOptions.setAttribute('aria-label','えらんだ道のこうつうルール');
  function applyTrafficRule(change){
   if(pointer)return;
   const project=getProject();
   draft={...draft,...change};
   applyRoads(project.roads.map(road=>road.id===draft.id?draft:road),project.objects,false);
   refresh();
  }
  const trafficDirections=[[undefined,'りょうほう'],['forward','いっぽうつうこう →'],['backward','← いっぽうつうこう']].map(([value,label])=>{
   const control=button(label,()=>applyTrafficRule({trafficDirection:value}));
   trafficOptions.append(control);return [value,control];
  });
  const priorityRoad=button('ゆうせんどうろ',()=>applyTrafficRule({trafficPriority:draft.trafficPriority?undefined:true}));
  priorityRoad.title=kanaText('まじわる道の車は、この道の車が通るまで待つよ');
  trafficOptions.append(priorityRoad);
  tools.append(...modes.filter(([key])=>!selectionOnly||key==='move').map(([,control])=>control),trafficRules);
  heightTools.append(groundHeight);
  controls.append(ends,grades,slopes,startControls,flipArc,heightTools,remove,loop,railSection,cut,help);
  panel.append(trafficOptions);
  const finish=mountLiveRangeEditor(panel,()=>{
   setStageRangePainter(null);view.showDraft(null);view.showSnap([],null);view.showTerrainConflicts();
   if(selectionOnly)closeSelectedRoad=null;
   else restoreDrawing=null;
   keepStageControlsVisible();
  },{host});
  if(selectionOnly)closeSelectedRoad=finish;
  else restoreDrawing=()=>{
   const saved=getProject().roads?.find(road=>road.id===draft.id);
   if(saved){
    draft=structuredClone(saved);
    if(draft.closed)mode='move';
   }else{
    const {id,width,markings,sidewalk,barrier}=draft;
    draft={id,width,markings,sidewalk,barrier,closed:false,points:[]};
    mode=lastDrawingMode;fromStart=false;
   }
   selected=-1;pointer=null;pendingCut=null;waiting=drawingMode()&&draft.points.length>0;
   view.showSnap([],null);refresh();
   return true;
  };
  function changeHeight(delta){
   if(selected<0||Math.abs(delta)<1e-6)return;
   const y=(draft.points[selected].y||0)+delta;
   if(y<0||y>MAX_ROAD_HEIGHT)return;
   const points=draft.points.map((point,index)=>index===selected?{...point,y}:point);
   if(!roadPointsFit(points,draft.closed)){toast('坂がきゅうすぎるよ。てんの間をひろげよう');return;}
   draft.points=points;commit();view.showSnap([],null);refresh();
  }
  function refresh(){
   cut.hidden=!pendingCut;
   loop.setAttribute('aria-pressed',String(draft.closed));
   for(const [key,control] of modes){
    control.setAttribute('aria-pressed',String(key===mode));
    control.disabled=draft.closed&&!waiting&&(key==='piece'||key==='add');
    if(key==='move')control.hidden=draft.points.length<2;
   }
   remove.disabled=selected<0||draft.points.length<3;remove.hidden=mode!=='move'||waiting;
   loop.hidden=draft.points.length<3;
   railSection.hidden=mode!=='move'||draft.points.length<2;
   trafficRules.hidden=!selectionOnly||draft.points.length<2;
   trafficRules.setAttribute('aria-expanded',String(showTrafficRules));
   trafficOptions.hidden=trafficRules.hidden||!showTrafficRules;
   controls.hidden=!trafficOptions.hidden;
   for(const [value,control] of trafficDirections)control.setAttribute('aria-pressed',String(draft.trafficDirection===value));
   priorityRoad.setAttribute('aria-pressed',String(draft.trafficPriority===true));
   const height=draft.points[selected]?.y||0;
   const base=tipHeight();
   const autoStart=(!draft.points.length&&!heightChosen)||waiting;
   grades.hidden=!drawingMode();slopes.hidden=!drawingMode()||!grade;
   for(const [value,control] of slopeButtons)control.setAttribute('aria-pressed',String(value===slopePercent));
   startControls.hidden=!drawingMode()||!!draft.points.length;
   flipArc.hidden=mode!=='add';flipArc.setAttribute('aria-pressed',String(arcSide<0));
   ends.hidden=!draft.points.length||draft.closed||!drawingMode()||waiting;
   for(const [value,control] of endButtons)control.setAttribute('aria-pressed',String(value===fromStart));
   heightTools.hidden=mode!=='move'||waiting;
   startDown.disabled=startHeight<=0;startUp.disabled=startHeight>=MAX_ROAD_HEIGHT;
   for(const [value,control] of gradeButtons){
    control.disabled=!autoStart&&(value<0&&base<=0||value>0&&base>=MAX_ROAD_HEIGHT);
    control.setAttribute('aria-pressed',String(value===grade));
   }
   if(pendingCut)showPieceHeight(pendingCut.road.points[0].y||0,pendingCut.road.points.at(-1).y||0);
   else if(autoStart)setReadingText(pieceHeight,'たかさ：さわった場所にあわせる');
   else showPieceHeight(base);
   setReadingText(heightLabel,selected<0?'てんをえらぶと高さをかえられるよ':`てん ${selected+1} の高さ ${Number(height.toFixed(1))}m`);
   lower.disabled=selected<0||height<=0;raise.disabled=selected<0||height>=MAX_ROAD_HEIGHT;
   groundHeight.disabled=selected<0||!getProject().terrain;
   showRoadDraft(pendingCut?.road||(waiting?null:draft),selected,!!pendingCut||!!pointer?.before,pendingCut?.bridgeFrom);
   keepStageControlsVisible();
  }
  function moveHandle(ground){
   if(!ground||pointer.index<0)return;
   const {grab,origin,index}=pointer;
   if(ground.pointerEvent&&origin.y)ground=pointerAtHeight(ground.pointerEvent,origin.y)||ground;
   if(!pointer.dragged&&Math.hypot(ground.x-grab.x,ground.z-grab.z)<.45)return;
   pointer.dragged=true;
   const target={x:origin.x+ground.x-grab.x,z:origin.z+ground.z-grab.z};
   const project=getProject(),join=findConnection(target,origin.y||0),point=join?{x:join.x,y:join.y,z:join.z}:roadPoint(target,project);
   if(point&&!join&&origin.y!==undefined)point.y=origin.y;
   if(point&&origin.corner)point.corner=origin.corner;
   showGuide(target,point,join);
   if(!point)return;
   const from=draft.points[index];if(from.x===point.x&&from.z===point.z&&(from.y||0)===(point.y||0))return;
   const points=draft.points.map((item,i)=>i===index?point:item);
   if(!roadPointsFit(points,draft.closed))return;
   pointer.before??=structuredClone(draft);draft.points=points;refresh();
  }
  function findConnection(target,height){const p=getProject();return roadConnection((p.roads||[]).filter(road=>road.id!==draft.id),target,height,p);}
  function showGuide(target,point,connection){view.showSnap(connection?[connection]:roadGridSites(target,getProject()),connection||point);}
  function drawPointer(kind,id,ground,canceled,nextStroke=null){
   if(pointer&&pointer.id!==id)return kind==='start';
   if(kind==='end'&&!pointer)return false;
   const base=tipHeight();
   const arc=mode==='add';
   const height=pointer?.height??base;
   const event=ground?.pointerEvent;
   const onStage=!event||isOnStage(event);
   let target=onStage?(event&&height?pointerAtHeight(event,height):ground):null;
   const project=getProject();
   const connections=(project.roads||[]).filter(road=>road.id!==draft.id);
   let attachment=nextStroke?.attachment??null;
   if(!pointer&&!draft.points.length&&onStage){
    const hit=event&&!heightChosen?pickRoad(event):null;
    if(!hit&&!heightChosen&&event&&project.terrain)target=pickLand?.(event)||target;
    attachment??=roadStartConnection(connections,target,base,project,hit);
   }
   if(attachment&&event&&attachment.y!==height)target=pointerAtHeight(event,attachment.y)||target;
   const anchor=roadPoint(target,project);
   if(kind==='start'){
    if(!target||!anchor&&!attachment)return true;
    const land=anchor&&!heightChosen?Math.max(base,terrainHeight(project.terrain,anchor.x,anchor.z)):base;
    const start=draft.points.length?null:(attachment||{...anchor,y:land});
    const startY=start?.y??height;
    const grab=event&&startY!==height?pointerAtHeight(event,startY)||target:target;
    target=grab;
    pointer={id,start,attachment,height:startY,grab,event,nextStroke,dragged:false,lockedSector:null};
   }
   const start=pointer?.start||(!draft.points.length&&(attachment||anchor&&{...anchor,y:base}));
   const grab=pointer?.grab;
   const delta=grab&&target?{x:target.x-grab.x,z:target.z-grab.z}:null;
   let sector=null;
   if(pointer&&delta&&event&&pointer.event){
    const moved=event.cameraMoved||Math.hypot(event.clientX-pointer.event.clientX,event.clientY-pointer.event.clientY)>=6;
    pointer.dragged||=moved&&Math.hypot(delta.x,delta.z)>=.5;
    if(pointer.dragged&&!arc){
     const aim=roadStrokeAim(draft.width,delta,pointer.lockedSector);
     sector=aim.sector;pointer.lockedSector=aim.lockedSector;
    }
   }
   const options={start,height:base,slope:grade*slopePercent/100,connections};
   const road=drawingRoad();
   let placement=null;
   if(!canceled&&arc&&pointer?.dragged&&delta){
    const origin=road.points.at(-1)||start;
    const aim={x:origin.x+delta.x,z:origin.z+delta.z};
    placement=roadArcPlacement(road,aim,project,{...options,side:arcSide});
   }else if(!canceled&&!arc){
    placement=pointer?.dragged?sector!==null&&roadStrokePlacement(road,delta,sector,project,options):
     !pointer?.nextStroke?.requireSlide&&target&&(anchor||start)&&roadPiecePlacement(road,start||target,project,options);
   }
   const bridgeFrom=placement&&(fromStart?
    {first:0,last:placement.points.length-draft.points.length-(draft.points.length?1:2)}:
    {first:Math.max(0,draft.points.length-1),last:placement.points.length-(placement.closed?1:2)});
   if(kind==='end'){
    if(placement){
     draft=withDrawnPoints(placement.points,placement.closed);selected=-1;waiting=true;
     commit(bridgeFrom);
    }else if(!canceled&&arc&&pointer.dragged&&anchor){
     toast(draft.points.length>=MAX_ROAD_POINTS-2?'この道はこれ以上のばせないよ':'半円がおけるように、指を動かすきょりや向きを変えよう');
    }else if(!canceled&&anchor&&pointer&&draft.points.length>=MAX_ROAD_POINTS)toast('この道はこれ以上のばせないよ。つぎの道をつくろう。');
    if(!placement)restoreUnplacedStroke(pointer.nextStroke);
    pointer=null;view.showSnap([],null);refresh();return true;
   }
   let preview=placement?withDrawnPoints(placement.points,placement.closed):draft;
   if(arc&&placement&&!placement.closed)preview=alignRoadEndpoints([preview,...connections],project)[0];
   showRoadDraft(preview,placement&&fromStart?0:selected,true,bridgeFrom);
   const startY=road.points.at(-1)?.y??start?.y??base;
   showPieceHeight(startY,placement?placement.end.y||0:undefined);
   const snappedStart=pointer?.attachment||attachment;
   const guide=placement?.end||(arc?(road.points.at(-1)||start):null);
   const guides=guide&&guide!==snappedStart?[snappedStart,guide].filter(Boolean):[snappedStart||guide].filter(Boolean);
   view.showSnap(guides,guide||snappedStart);
   return true;
  }
  function restoreUnplacedStroke(stroke){
   if(stroke?.before)({draft,fromStart,startHeight,heightChosen}=stroke.before);
  }
  function extendAtRoadLimit(id,ground,canceled){
   const event=ground?.pointerEvent,hit=event&&isOnStage(event)&&pickRoad(event);
   const road=hit&&getProject().roads.find(item=>item.id===hit.id&&!item.closed);
   const distance=point=>Math.hypot(point.x-hit.point.x,(point.y||0)-(hit.point.y||0),point.z-hit.point.z);
   const first=road?distance(road.points[0]):Infinity,last=road?distance(road.points.at(-1)):Infinity;
   if(!road||Math.min(first,last)>Math.max(3,road.width*.42)){
    toast('これ以上あたらしい道をおけないよ。ある道の端からのばそう');return true;
   }
   const before={draft,fromStart,startHeight,heightChosen};
   draft=structuredClone(road);fromStart=first<last;
   const result=drawPointer('start',id,ground,canceled,{before,requireSlide:true});
   if(!pointer)restoreUnplacedStroke({before});
   return result;
  }
  function beginNextStroke(id,ground,canceled){
   const event=ground?.pointerEvent;
   if(!event||!isOnStage(event))return false;
   const hit=pickRoad(event),point=hit?.point||ground;
   const before={draft,fromStart,startHeight,heightChosen};
   if(!draft.closed&&(!hit||hit.id===draft.id)){
    const [first,last]=[draft.points[0],draft.points.at(-1)].map(end=>
     Math.hypot(end.x-point.x,(end.y||0)-(point.y||0),end.z-point.z));
    if(Math.min(first,last)<=Math.max(3,draft.width*.42)){
     fromStart=first<last;
     const result=drawPointer('start',id,ground,canceled,{before,requireSlide:true});
     if(!pointer)restoreUnplacedStroke({before});
     return result;
    }
   }
   const project=getProject(),roads=project.roads||[];
   if(roads.length>=MAX_ROADS){toast('これ以上あたらしい道をおけないよ。ある道の端からのばそう');return true;}
   const source=hit&&roads.find(road=>road.id===hit.id);
   const attachment=source?nearestRoad([source],hit.point,.3):null;
   const {width,markings,sidewalk,barrier}=draft;
   draft={id:crypto.randomUUID(),width,markings,sidewalk,barrier,closed:false,points:[]};
   fromStart=false;startHeight=0;heightChosen=false;
   const result=drawPointer('start',id,ground,canceled,{before,attachment});
   if(!pointer)restoreUnplacedStroke({before});
   return result;
  }
  setStageRangePainter((kind,id,ground,canceled)=>{
   if(kind==='start'&&pendingCut){pendingCut=null;refresh();}
   if(waiting){
    if(!drawingMode())return false;
    if(pointer)return drawPointer(kind,id,ground,canceled);
    return kind==='start'&&beginNextStroke(id,ground,canceled);
   }
   if(drawingMode()){
    if(kind==='start'&&!pointer&&!draft.points.length&&(getProject().roads?.length||0)>=MAX_ROADS)return extendAtRoadLimit(id,ground,canceled);
    return drawPointer(kind,id,ground,canceled);
   }
   if(kind==='start'){
    if(pointer)return true;
    const picked=ground?.pointerEvent?pickHandle(ground.pointerEvent):-1;
    if(selectionOnly&&picked<0)return false;
    selected=picked>=0?picked:ground?nearestRoadHandle(draft.points,ground):-1;
    if(selected<0){view.showSnap([],null);refresh();return false;}
    const origin=draft.points[selected];
    const grab=origin?.y&&ground?.pointerEvent?pointerAtHeight(ground.pointerEvent,origin.y)||ground:ground;
    pointer={id,index:selected,origin,grab,before:null,dragged:false};
    view.showSnap([],null);refresh();return true;
   }
   if(pointer?.id!==id)return false;
   if(kind!=='end'){moveHandle(ground);return true;}
   if(!canceled)moveHandle(ground);
   if(pointer.before){if(canceled)draft=pointer.before;else commit();}
   pointer=null;view.showSnap([],null);refresh();return true;
  });
  focusRoad();refresh();panel.focus({preventScroll:true});
 }
 return {
  repairGap:beginRepair,
  applyRaceRepairs(roads,terrain){
   closeLiveRangeEditor();
   getProject().terrain=terrain;
   applyRoads(roads,getProject().objects,false);
  },
  restoreDrawing(){return restoreDrawing?.()??restoreRepair?.()??false;},
  finishSelection(){if(!closeSelectedRoad)return false;closeSelectedRoad();return true;},
  editAt(event,objectDistance=Infinity){
   const hit=pickRoad(event);
   const road=hit&&hit.distance<objectDistance&&(getProject().roads||[]).find(item=>item.id===hit.id);
   if(!road)return false;
   openEditor(road,hit.point);return true;
  },
  refresh(){if(!$('#city-roads3').hidden)refreshMenu();}
 };
}
