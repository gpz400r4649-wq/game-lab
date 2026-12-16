import {FURNITURE_PRESETS} from './furniture3d.js?v=20261119d';
import {createChoiceControl} from './choices3d.js?v=20261201k';
import {BLOCK_TEXTURES,textureChoices} from './block-textures3d.js?v=20261216l';
import {MAX_BUILD_LEVEL} from './limits3d.js?v=20261216c';
import {appearanceFor,GUN_SHAPES,GUN_COLORS,GUN_SCOPES,gunPreviewSVG} from './appearance3d.js?v=20261216g';
import {bindGameAction} from './input3d.js?v=20261209h';
import {setReadingText,applyReadings,kanaText} from './readings3d.js?v=20261201k';
import {LIMITS,PROJECTILES,IMPACTS,impactEffects,weaponPresetKey,SHOT_PATTERNS,cadenceHandling} from './weapons3d.js?v=20261216j';
import {buildChoices,activeBuildTool,cycleBuildType,facingBuildRotation,makeTool,TOOL_EFFECTS,BUILD_TYPES,equipTool,keepStructures,equipBlock} from './building3d.js?v=20261216l';
import {WEAPON_PRESETS,PARTS} from './engine3d.js?v=20261216l';
export function createToolsUI(api){
  const {$,getProject,getGame,getMode,field,save,refresh,finishBuilding}=api;
  let editing=0,rotation=0,level=0,activePage='basic';
  const dialog=document.createElement('dialog');dialog.className='tools-dialog';dialog.id='tools-dialog3';dialog.addEventListener('pointerdown',event=>{const menu=dialog.querySelector('.gun-catalog-menu');if(menu&&!menu.contains(event.target))menu.open=false;});dialog.addEventListener('close',()=>api.onCatalogChange?.());document.body.append(dialog);
  function selectField(parent,label,values,current,change){const l=document.createElement('div');l.className='field choice-field';const caption=document.createElement('span');setReadingText(caption,label);l.append(caption);const s=createChoiceControl();s.setAttribute('aria-label',label);values.forEach(([k,v])=>s.add(new Option(kanaText(v),k)));s.value=current;s.onchange=()=>change(s.value);l.append(s);parent.append(l);return s;}
  function changed(){save();renderHotbar();}
  function renderEditor(){
    const p=getProject();editing=Math.min(editing,p.loadout.length-1);const tool=p.loadout[editing],openHelp=new Set([...dialog.querySelectorAll('details[data-gun-help]')].filter(node=>node.open).map(node=>node.dataset.gunHelp));dialog.replaceChildren();
    const title=document.createElement('h2');setReadingText(title,'持ちものと銃づくり');const intro=document.createElement('p');setReadingText(intro,'「何を出す銃にする？」を選ぼう。遊んでいるときは画面の持ちもの、または数字キーで持ち替えられるよ。');dialog.append(title,intro);
    const list=document.createElement('div');list.className='tool-editor-list gun-catalog-list';list.setAttribute('role','group');list.setAttribute('aria-label','作った銃の一覧');p.loadout.forEach((t,i)=>{const button=document.createElement('button');button.type='button';button.dataset.toolIndex=String(i);button.textContent=`${i+1}. ${t.name}`;button.dataset.noFurigana='';button.classList.toggle('active',i===editing);button.setAttribute('aria-pressed',String(i===editing));button.onclick=()=>{editing=i;renderEditor();};list.append(button);});dialog.append(list);
    const nameLabel=document.createElement('label');nameLabel.className='field choice-field';const nameCaption=document.createElement('span');setReadingText(nameCaption,'銃の名前');nameLabel.append(nameCaption);const name=document.createElement('input');name.type='text';name.setAttribute('aria-label','銃の名前');name.maxLength=32;name.value=tool.name;name.oninput=()=>{if(name.value.trim()){tool.name=name.value;setReadingText(list.children[editing],`${editing+1}. ${tool.name}`);changed();}};name.onchange=()=>{name.value=tool.name;};nameLabel.append(name);dialog.append(nameLabel);
    selectField(dialog,'この銃から出るもの',Object.entries(TOOL_EFFECTS),tool.effect,effect=>{tool.effect=effect;delete tool.buildChoices;changed();renderEditor();});
    selectField(dialog,'この銃をいつ使える？',[['start','最初から持つ'],['pickup','イベントで拾って使う']],tool.pickupOnly?'pickup':'start',v=>{tool.pickupOnly=v==='pickup';changed();renderEditor();});
    let syncPreset=()=>{};const tuningControls=new Map();
    const lookPanel=document.createElement('section'),lookTitle=document.createElement('summary'),preview=document.createElement('div');lookPanel.className='gun-appearance';setReadingText(lookTitle,'銃の見た目をつくる');lookPanel.append(lookTitle,preview);preview.className='gun-preview';
    const scopeOptions=document.createElement('div');
    const syncLook=()=>{preview.innerHTML=gunPreviewSVG(tool);scopeOptions.hidden=tool.effect!=='shoot'||appearanceFor(tool).shape!=='sniper';};
    const changeLook=patch=>{tool.appearance={...appearanceFor(tool),...patch};syncLook();changed();api.onAppearanceChange?.();};
    selectField(lookPanel,'銃の形',Object.entries(GUN_SHAPES),appearanceFor(tool).shape,v=>{
     changeLook({shape:v,...(v==='sniper'?{scope:4}:{})});
     scope.value=appearanceFor(tool).scope;
    });
    lookPanel.append(scopeOptions);
    const scope=selectField(scopeOptions,'スコープのばいりつ',Object.entries(GUN_SCOPES),appearanceFor(tool).scope,v=>changeLook({scope:Number(v)}));
    scope.setAttribute('aria-describedby','scope-help3');
    const scopeHelp=document.createElement('p');scopeHelp.id='scope-help3';
    setReadingText(scopeHelp,'あそぶときはスコープボタンか Q キーで のぞけるよ。');
    scopeOptions.append(scopeHelp);syncLook();
    selectField(lookPanel,'本体の色',Object.entries(GUN_COLORS),appearanceFor(tool).color,v=>changeLook({color:v}));selectField(lookPanel,'かざりの色',Object.entries(GUN_COLORS),appearanceFor(tool).accent,v=>changeLook({accent:v}));performanceField(lookPanel,'銃身の長さ','barrel',1,1.8,.1,[['ふつう',1],['ながい',1.4],['とてもながい',1.8]],{target:appearanceFor(tool),onChange:n=>changeLook({barrel:n})});const accessory=document.createElement('label'),suppressor=document.createElement('input'),accessoryText=document.createElement('span');accessory.className='suppressor-choice';suppressor.type='checkbox';suppressor.checked=appearanceFor(tool).suppressor;suppressor.setAttribute('aria-label','サプレッサーをつける');setReadingText(accessoryText,'サプレッサーをつける');suppressor.onchange=()=>changeLook({suppressor:suppressor.checked});accessory.append(suppressor,accessoryText);lookPanel.append(accessory);dialog.append(lookPanel);
      function performanceField(parent,label,key,min,max,step,choices,options={}){
        const target=options.target||tool;
        let sync=()=>{};
        const assign=n=>{const previous=target[key];target[key]=step===1?Math.round(n):n;if(key==='interval'&&Math.abs(previous-target[key])>.000001){Object.assign(tool,cadenceHandling(tool.interval));tuningControls.get('recoil')?.();tuningControls.get('aimJitter')?.();}options.onChange?.(target[key]);sync();syncPreset();return target[key];};
        const old=field(parent,label,target[key],min,max,step,assign),number=old.querySelector('input'),row=document.createElement('div'),caption=document.createElement('label'),group=document.createElement('div');
        row.className='performance-field';row.dataset.tuningKey=key;number.id=`tune-${editing}-${key}`;caption.htmlFor=number.id;setReadingText(caption,label);group.className='tuning-options';group.setAttribute('role','radiogroup');group.setAttribute('aria-label',label+'のかんたん調整');
        const radios=[];
        for(const [text,value] of choices){
          const choice=document.createElement('label'),radio=document.createElement('input'),textNode=document.createElement('span');radio.type='radio';radio.name=number.id;radio.value=value;radio.setAttribute('aria-label',text);setReadingText(textNode,text);const amount=document.createElement('small');amount.textContent=value;choice.append(radio,textNode,amount);group.append(choice);radios.push([radio,value]);
          radio.onchange=()=>{if(!radio.checked)return;number.value=value;assign(value);changed();};
        }
        const custom=document.createElement('label'),customRadio=document.createElement('input'),customText=document.createElement('span');customRadio.type='radio';customRadio.name=number.id;customRadio.value='custom';customRadio.setAttribute('aria-label','数値で調整');setReadingText(customText,'こまかく');custom.append(customRadio,customText);group.append(custom);customRadio.onchange=()=>number.focus();
        sync=()=>{number.setAttribute('aria-valuenow',target[key]);let matched=false;for(const [radio,value] of radios){radio.checked=Math.abs(target[key]-value)<.000001;matched||=radio.checked;}customRadio.checked=!matched;};sync();tuningControls.set(key,()=>{number.value=target[key];sync();});row.append(caption,group,number);old.replaceWith(row);
      }
    if(tool.effect==='shoot'){
      let presetSelect;
      syncPreset=()=>{if(presetSelect)presetSelect.value=weaponPresetKey(tool,WEAPON_PRESETS);};
      presetSelect=selectField(dialog,'かんたん設定',[['custom','自分で調整中'],...Object.entries(WEAPON_PRESETS).map(([k,v])=>[k,v.name])],weaponPresetKey(tool,WEAPON_PRESETS),key=>{if(key!=='custom'){const {name,...stats}=WEAPON_PRESETS[key];Object.assign(tool,stats);delete tool.impacts;changed();renderEditor();}});
      selectField(dialog,'どんな弾が出る？',Object.entries(PROJECTILES),tool.projectile,v=>{tool.projectile=v;syncPreset();changed();});
      const impacts=document.createElement('fieldset');impacts.className='impact-choices';const legend=document.createElement('legend');setReadingText(legend,'当たったらどうなる？（いくつでも選べる）');impacts.append(legend);
      const selected=impactEffects(tool);
      for(const [value,label] of Object.entries(IMPACTS)){
        const row=document.createElement('label'),check=document.createElement('input'),caption=document.createElement('span');check.type='checkbox';check.value=value;check.checked=selected.includes(value);check.setAttribute('aria-label',label);setReadingText(caption,label);
        check.onchange=()=>{const values=new Set(impactEffects(tool));if(check.checked)values.add(value);else values.delete(value);tool.impacts=[...values];changed();const scroll=dialog.scrollTop;renderEditor();dialog.scrollTop=scroll;};row.append(check,caption);impacts.append(row);
      }
      const help=document.createElement('p');help.className='component-description';setReadingText(help,'跳ね返る＋爆発なら、ぶつかるたびに爆発して弾は跳ね返るよ。２回まで跳ね返り、その次にぶつかると消えるよ。ダメージは同じ命中で二重にはならないよ。');impacts.append(help);
      const d=document.createElement('div');d.className='weapon-settings';
      selectField(d,'弾の出る形',Object.entries(SHOT_PATTERNS),tool.pattern,v=>{tool.pattern=v;syncPreset();changed();});
      performanceField(d,'どこまで届く？（m）','range',2,LIMITS.maxRange,1,[['ちかく',10],['なかくらい',30],['とおく',60]]);
      performanceField(d,'発射の間かく（秒）','interval',LIMITS.minInterval,2,.01,[['ゆっくり',.8],['ふつう',.25],['はやい',.08]]);
      const handlingNote=document.createElement('p');handlingNote.className='handling-note';setReadingText(handlingNote,'連射を速くすると、反動とブレも大きくなるよ。次はこの２つを下げて、自分が使いやすい銃にしよう。速さをもう一度変えると、この２つの数値も変わるよ。');d.append(handlingNote);
      performanceField(d,'銃の反動（角度）','recoil',0,LIMITS.maxRecoil,.1,[['なし',0],['すこし',1],['おおきい',4]]);
      performanceField(d,'照準のブレ（角度）','aimJitter',0,LIMITS.maxJitter,.1,[['なし',0],['すこし',1],['おおきい',5]]);
      const meaning=document.createElement('p');meaning.className='component-description';meaning.dataset.gunPage='handling';setReadingText(meaning,'反動は撃つと視点が上がる強さ。ブレは弾がねらいからずれる広さで、照準の丸が広いほど当てにくくなるよ。');d.append(meaning);
      performanceField(d,'弾のつよさ','damage',1,LIMITS.maxDamage,1,[['よわい',1],['ふつう',5],['つよい',20]]);
      performanceField(d,'弾の大きさ（直径）','size',LIMITS.minSize,LIMITS.maxSize,.05,[['ちいさい',.1],['ふつう',.2],['おおきい',1]]);
      performanceField(d,'いちどに出る数','spread',1,LIMITS.pellets,1,[['すくない',1],['ふつう',3],['たくさん',8]]);
      performanceField(d,'弾の速さ','speed',5,LIMITS.maxSpeed,1,[['ゆっくり',5],['ふつう',24],['はやい',60]]);
      performanceField(d,'弾が広がる角度','spreadAngle',0,45,1,[['まっすぐ',0],['すこし',20],['ひろい',45]]);
      if(selected.includes('explode'))performanceField(d,'爆発の広さ','blastRadius',1,LIMITS.maxBlast,.5,[['せまい',1],['ふつう',3],['ひろい',6]]);
      dialog.append(d,impacts);const note=document.createElement('p');note.className='component-description';setReadingText(note,'まるを選ぶと右の数値も変わるよ。数値を直接変えてもOK。「こまかく」は、右の数値で決める設定だよ。弾の出る形と広がる角度は、弾が２個以上のときに変化がわかるよ。届く距離は、跳ね返った道のりも数えるよ。出せる弾は画面内で96発まで。');dialog.append(note);
    }else{
      const choices=document.createElement('fieldset'),legend=document.createElement('legend');choices.className='impact-choices';setReadingText(legend,'この銃で切り替えられるブロック');choices.append(legend);
      dialog.append(textureChoices(tool.texture||'plain',texture=>{
       if(texture==='plain')delete tool.texture;else tool.texture=texture;
       changed();
      }));
      for(const [type,label] of Object.entries(BUILD_TYPES)){const row=document.createElement('label'),check=document.createElement('input'),caption=document.createElement('span');check.type='checkbox';check.checked=buildChoices(tool).includes(type);check.setAttribute('aria-label',label+'を切り替えに入れる');setReadingText(caption,label);row.append(check,caption);choices.append(row);check.onchange=()=>{let values=buildChoices(tool).filter(t=>t!==type);if(check.checked)values.push(type);if(!values.length){check.checked=true;return;}tool.buildChoices=values;if(!values.includes(tool.effect))tool.effect=values[0];changed();renderEditor();};}
      const rule=document.createElement('p');setReadingText(rule,'① 切り替えボタンを押したら → ② 次にえらんだブロックを出す。２つ以上えらぶと、１つの銃で切り替えられるよ。チェック１つなら、そのブロックだけを出す銃だよ。');choices.append(rule);dialog.append(choices);
      const shared=document.createElement('section'),sharedNote=document.createElement('p'),openShared=document.createElement('button');shared.className='build-global-settings';const defaults=p.characterDefaults?.block||{hp:20,destructible:true};setReadingText(sharedNote,`出すブロックは「ブロックのぜんたい設定」を使うよ。体力：${defaults.hp} ／ ${defaults.destructible===false?'こわれない':'体力がなくなるとこわれる'}`);setReadingText(openShared,'ブロックのぜんたい設定をひらく');openShared.onclick=()=>{dialog.close();api.openBlockSettings?.();};shared.append(sharedNote,openShared);dialog.append(shared);const note=document.createElement('p');note.className='component-description';setReadingText(note,`狙った場所に${BUILD_TYPES[tool.effect]}を出す建築銃。緑のプレビューなら置けるよ。見る方向に合わせて向きがそろうよ。「90° 回す」で向きを変えることもできるよ。`);dialog.append(note);}
    const addRow=document.createElement('div');addRow.className='new-tools';
    for(const [effect,label] of [['shoot','＋ 射撃の銃'],['wall','＋ 壁の銃'],['diagonal','＋ ななめの壁の銃'],['floor','＋ 床の銃'],['roof','＋ 屋根の銃'],['ramp','＋ スロープの銃'],['stairs','＋ 階段の銃']]){const b=document.createElement('button');setReadingText(b,label);b.disabled=p.loadout.length>=8;b.onclick=()=>{p.loadout.push(makeTool(effect));editing=p.loadout.length-1;changed();renderEditor();};addRow.append(b);}dialog.append(addRow);
    const del=document.createElement('button');setReadingText(del,'この持ちものをはずす');del.disabled=p.loadout.length===1;del.onclick=()=>{p.loadout.splice(editing,1);editing=Math.max(0,editing-1);changed();renderEditor();};
    const close=document.createElement('button');setReadingText(close,'とじる');close.setAttribute('aria-label','銃づくりの設定をとじる');close.className='primary gun-editor-close';close.onclick=()=>{dialog.close();renderLauncher();};dialog.append(del,close);
    const header=document.createElement('div');
    header.className='gun-editor-header';
    const manage=document.createElement('details'),manageTitle=document.createElement('summary'),manageBody=document.createElement('div');manage.className='gun-catalog-menu';setReadingText(manageTitle,'＋ ふやす・けす');manageBody.className='gun-catalog-actions';manageBody.append(addRow,del);manage.append(manageTitle,manageBody);header.append(title,manage,close,list);
    const tabs=document.createElement('div');
    tabs.className='gun-editor-tabs';
    tabs.setAttribute('role','tablist');
    tabs.setAttribute('aria-label','銃の設定を切り替える');
    const pages=new Map();
    const names=tool.effect==='shoot'
      ? [['basic','はじめに'],['look','見た目'],['power','弾の力'],['pattern','弾の出かた'],['handling','連射・ブレ'],['impact','当たったら']]
      : [['basic','はじめに'],['look','見た目'],['build','建築']];
    tabs.classList.toggle('gun-tabs-build',tool.effect!=='shoot');
    const body=document.createElement('div');
    body.className='gun-editor-body';
    for(const [key,label]of names){
      const panel=document.createElement('section');
      panel.id='gun-page-'+key;
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-label',label);
      pages.set(key,panel);body.append(panel);
    }
    const moveSelect=(label,key,first=false)=>{
      const select=[...dialog.querySelectorAll('.setting-choices')].find(node=>node.getAttribute('aria-label')===label);
      if(select){const row=select.closest('.field');if(first)pages.get(key).prepend(row);else pages.get(key).append(row);}
    };
    pages.get('basic').append(nameLabel);
    for(const label of ['この銃から出るもの','この銃をいつ使える？','かんたん設定'])moveSelect(label,'basic');
    lookTitle.remove();const lookControls=document.createElement('div');lookControls.className='gun-look-controls';lookControls.append(...[...lookPanel.children].filter(node=>node!==preview));lookPanel.replaceChildren(preview,lookControls);pages.get('look').append(lookPanel);
    const groups={
      barrel:'look',range:'power',damage:'power',size:'power',speed:'power',
      spread:'pattern',spreadAngle:'pattern',interval:'handling',recoil:'handling',aimJitter:'handling',
      blastRadius:'impact'
    };
    for(const row of dialog.querySelectorAll('.performance-field')){
      if(groups[row.dataset.tuningKey]==='look')lookControls.append(row);else pages.get(groups[row.dataset.tuningKey]).append(row);
    }
    if(tool.effect==='shoot'){
      moveSelect('どんな弾が出る？','power',true);
      moveSelect('弾の出る形','pattern',true);
      pages.get('impact').prepend(dialog.querySelector('.impact-choices'));
      const handlingNotes=[...dialog.querySelectorAll('.handling-note,[data-gun-page="handling"]')];addHelp('handling','反動とブレのしくみ',handlingNotes);
      const brief=document.createElement('p');brief.className='gun-page-brief';setReadingText(brief,'連射を速くしたら、反動とブレも見直そう。');pages.get('handling').prepend(brief);
      const impactNote=pages.get('impact').querySelector('.impact-choices p');if(impactNote)addHelp('impact','跳ね返る＋爆発のしくみ',[impactNote]);
      for(const [key,label,text]of [['power','数値での調整について','まるを選んでも、数値を入力しても調整できるよ。届く距離は、跳ね返った道のりも数えるよ。'],['pattern','弾の出かたと上限について','弾が２個以上だと、形や広がりのちがいがわかるよ。画面内の弾は96発までだよ。']]){const note=document.createElement('p');setReadingText(note,text);addHelp(key,label,[note]);}
    }else{
      pages.get('build').prepend(dialog.querySelector('.impact-choices'));pages.get('build').append(dialog.querySelector('.build-global-settings'));const rule=pages.get('build').querySelector('.impact-choices p');if(rule)addHelp('build','ブロック切り替えのしくみ',[rule]);
    }
    function addHelp(key,label,notes){const help=document.createElement('details'),summary=document.createElement('summary');help.className='gun-help';help.dataset.gunHelp=key;help.open=openHelp.has(key);setReadingText(summary,'？ '+label);help.append(summary,...notes);pages.get(key).append(help);}
    const basicTip=document.createElement('p');basicTip.className='gun-page-brief';setReadingText(basicTip,'上のタブから、見た目や弾の力をつくろう。');pages.get('basic').append(basicTip);
    const showPage=key=>{
      activePage=key;manage.open=false;
      for(const [id,panel]of pages)panel.hidden=id!==key;
      for(const button of tabs.children){
        const current=button.dataset.page===key;
        button.setAttribute('aria-selected',String(current));
        button.classList.toggle('active',current);
      }
      body.scrollTop=0;
      dialog.scrollTop=0;
    };
    for(const [key,label]of names){
      const button=document.createElement('button');
      button.type='button';button.dataset.page=key;
      button.setAttribute('role','tab');button.setAttribute('aria-controls','gun-page-'+key);
      setReadingText(button,label);button.onclick=()=>showPage(key);tabs.append(button);
    }
    header.append(tabs);
    dialog.replaceChildren(header,body);
    showPage(pages.has(activePage)?activePage:'basic');

  }
  function open(){renderEditor();dialog.showModal();}
  function renderLauncher(){const el=$('#weapon3');if(!el)return;el.replaceChildren();const note=document.createElement('p');note.className='component-description';setReadingText(note,`${getProject().loadout.length}個の持ちもの。射撃の銃も、部品を出す建築銃も追加できるよ。`);const b=document.createElement('button');setReadingText(b,'持ちもの・銃をつくる');b.className='primary';b.onclick=open;el.append(note,b);}
  function renderHotbar(){
    const p=getProject(),g=getGame(),el=$('#hotbar3');el.replaceChildren();
    textureMenu.hidden=true;textureButton.setAttribute('aria-expanded','false');
    if(p.template==='car'){
      for(const id of ['#hotbar3','#keep-build3','#rotate-build3','#buildbar3','#build-status3'])$(id).hidden=true;
      setReadingText($('#fire3'),'ブレーキ');return;
    }
    p.loadout.forEach((t,i)=>{const b=document.createElement('button');b.className='hot-slot';b.classList.toggle('active',g?.equipped===i);const locked=getMode()==='play'&&g?.inventory&&!g.inventory.includes(t.id);b.disabled=!!locked;setReadingText(b,`${i+1} ${locked?'🔒 拾って使う ':''}${t.effect==='shoot'?'✦':'▧'} ${t.name}${(g?.inventoryCounts?.[t.id]||0)>1?' ×'+g.inventoryCounts[t.id]:''}`);const icon=document.createElement('span');icon.className='hot-gun-icon';icon.innerHTML=gunPreviewSVG(t);b.prepend(icon);b.setAttribute('aria-label',`持ちもの ${i+1} ${t.name}`);b.onclick=()=>{if(g)equipTool(g,p,i);renderHotbar();};el.append(b);});
    if(g)for(const stack of g.blockInventory||[]){if(stack.count<=0&&g.blockEquipped!==stack.id)continue;const b=document.createElement('button'),label=FURNITURE_PRESETS[stack.template.furnitureKind]||PARTS[stack.template.type];b.className='hot-slot';b.classList.toggle('active',g.blockEquipped===stack.id);setReadingText(b,'▧ '+label+' ×'+stack.count);b.setAttribute('aria-label','拾ったブロック '+label+' '+stack.count+'個');b.onclick=()=>{equipBlock(g,stack.id);renderHotbar();};el.append(b);}
    const tool=p.loadout[g?.equipped??0],building=getMode()==='play'&&(!!g?.blockEquipped||(!!tool&&tool.effect!=='shoot'));$('#keep-build3').hidden=!building;$('#rotate-build3').hidden=!building;$('#buildbar3').hidden=!building;$('#build-status3').hidden=!building;setReadingText($('#fire3'),building?'建てる ▧':tool?'発射 ✦':'銃をひろおう');setReadingText($('#build-level3'),`高さ ${level>=0?'+':''}${level} 段`);
    $('#keep-build3').disabled=!g?.buildings.length;const choices=buildChoices(tool),switcher=$('#switch-build3');switcher.hidden=!building||!!g?.blockEquipped||choices.length<2;setReadingText(switcher,'ブロック：'+(BUILD_TYPES[activeBuildTool(g,tool)?.effect]||'')+' ↻');
    textureButton.hidden=!building||!!g?.blockEquipped;
    if(!textureButton.hidden)setReadingText(textureButton,'もよう '+BLOCK_TEXTURES[activeBuildTool(g,tool)?.texture||'plain']);
  }
  const textureButton=$('#build-texture3'),textureMenu=$('#build-texture-menu3');
  bindGameAction(textureButton,()=>{
   if(!textureMenu.hidden){textureMenu.hidden=true;textureButton.setAttribute('aria-expanded','false');return;}
   const game=getGame(),tool=getProject().loadout[game?.equipped];
   if(!game||!tool||game.blockEquipped)return;
   textureMenu.replaceChildren(textureChoices(activeBuildTool(game,tool).texture||'plain',texture=>{
    game.buildTextures??={};
    game.buildTextures[tool.id]=texture;
    renderHotbar();
   },bindGameAction));
   textureMenu.hidden=false;textureButton.setAttribute('aria-expanded','true');
  });
  function setRotation(value){rotation=value;setReadingText($('#rotate-build3'),'↻ 90° 回す');$('#rotate-build3').setAttribute('aria-label',`90度回す（見る向きから ${rotation}度）`);}
  bindGameAction($('#switch-build3'),()=>{if(cycleBuildType(getGame(),getProject()))renderHotbar();});
  bindGameAction($('#rotate-build3'),()=>setRotation((rotation+90)%360));
  $('#lower-build3').onclick=()=>{level=Math.max(-MAX_BUILD_LEVEL,level-1);renderHotbar();};$('#raise-build3').onclick=()=>{level=Math.min(MAX_BUILD_LEVEL,level+1);renderHotbar();};
  $('#keep-build3').onclick=()=>{const g=getGame();if(!g)return;const count=keepStructures(getProject(),g);save();finishBuilding(count);};
  window.addEventListener('keydown',e=>{if(getMode()!=='play'||getProject().template==='car'||e.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;
    if(/^[1-8]$/.test(e.key)){equipTool(getGame(),getProject(),Number(e.key)-1);renderHotbar();}
    if(e.key.toLowerCase()==='q'&&!e.repeat){e.preventDefault();if(cycleBuildType(getGame(),getProject()))renderHotbar();}
    if(e.key.toLowerCase()==='r'&&!e.repeat){e.preventDefault();setRotation((rotation+90)%360);}if(e.key==='[')$('#lower-build3').click();if(e.key===']')$('#raise-build3').click();
  });
  const openButton=$('#tools-open3');openButton.onclick=open;
  return {renderLauncher,renderHotbar,getRotation:yaw=>facingBuildRotation(yaw,rotation),getLevel:()=>level,reset(){level=0;setRotation(0);renderHotbar();}};
}
