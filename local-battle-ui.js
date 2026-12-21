/* The local sample owns its canvas, controls and clock. Old modes remain asleep. */
(()=>{'use strict';
const L=WarLocalBattle,{Battle,roles}=L,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
let b=null,store=null,root=null,canvas,ctx,base,fog,view,selected=new Set(),mode='context',running=false,speed=1,frame=0,last=0,acc=0,lastDraw=0,lastHud=0,lastSave=0,drag=null,camera={x:0,y:0,w:1000,h:700},overlay='',staticIntro=false,tips=false,saveMessage='',savedRaw=null,pendingImport=null,pendingScenario=null,pendingReplay=false,soundOn=false,audio=null,heardShots=new Set(),heardNotice='',heardOrder='';
let dispatchRecap='',draft=null,lastPersisted=null,routeSelection='',routeFromHome=false,returnToCampaignMode=false,overlayError='';
let earnedAtStart=new Set(),finalDispatch=null;
let serviceMode='',dropPoint=null;
let atlasZoom=1,aiming=false,showSites=true;
// Public map references from the orders only. Never read live owners or enemy units.
const briefingSites={
 'ourcq-rail':['rear','north','south','station'],
 'aisne-bridgehead':['depot','rear'],
 'champagne-offensive':['north-exit','village-exit'],
 'verdun-lifeline':['lookout','station','depot'],
 'vosges-raids':['lookout','station','rear'],
 'marne-rock':['station'],
 'soissons-counterstroke':['north','south','station'],
 'fr-amiens-1918':['north','station','south'],
 'de-tannenberg':['north','south'],
 'de-masuria':['north','south','rear'],
 'de-lodz':['depot','rear'],
 'de-gorlice':['north','south','station'],
 'de-naroch':['station','depot'],
 'de-riga':['depot','north','south'],
 'de-brest':['north','south','rear'],
 'de-trench-relief':['north','center','south','rear'],
 'de-somme':['north','south'],
 'de-cambrai':['north','south','rear'],
 'de-michael':['north','south','rear'],
 'de-lys':['north','south','station'],
 'de-city-hold':['rear'],
 'de-amiens':['station']
};
function orderSites(cfg,op){
 let ids=briefingSites[cfg.id]||[];
 if(cfg.id==='champagne-offensive'&&!cfg.exits)ids=['station','lookout'];
 if(op?.parisFallen)ids=['station','north'];
 const extra=op?.followup;
 if(extra){
  switch(extra.kind){
   case 'rally-village':ids=['north','south','station'];break;
   case 'lake-outpost':ids=[extra.lane];break;
   case 'lys-counter':ids=[extra.lane,'station'];break;
   case 'moscow-breakthrough':case 'workshop-spares':ids=['station'];break;
   case 'bridge-counter':ids=['depot'];break;
  }
 }
 return ids.map(id=>cfg.facilities.find(n=>n.id===id)||cfg.exits?.find(n=>n.id===id)).filter(Boolean);
}
function drawOrderSites(c,scale,sites){
 if(!sites.length)return;
 c.save();
 // Keep names readable at full-map zoom. Draw beneath unit counters.
 const px=Math.max(1,Math.min(2.6,1/scale));
 c.font='bold '+Math.round(14*px)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
 for(const n of sites){
  if(n.node)continue; // Exit plaques already have a dedicated renderer.
  if(n.x<camera.x||n.x>camera.x+camera.w||n.y<camera.y||n.y>camera.y+camera.h)continue;
  const radius=n.kind==='bridge'?34:23,half=c.measureText(n.name).width/2+7*px;
  const x=Math.max(camera.x+half,Math.min(camera.x+camera.w-half,n.x));
  const below=n.id==='rear'&&n.y>540&&camera.y+camera.h-n.y>radius+28*px;
  const y=!below&&n.y-camera.y>radius+28*px?n.y-radius-14*px:n.y+radius+14*px;
  c.beginPath();c.arc(n.x,n.y,radius,0,Math.PI*2);
  c.strokeStyle='#142f2c';c.lineWidth=4*px;c.stroke();
  c.strokeStyle='#f5d589';c.lineWidth=2*px;c.stroke();
  c.fillStyle='#18352f';c.fillRect(x-half,y-11*px,half*2,22*px);
  c.fillStyle='#ffe5a8';c.fillText(n.name,x,y);
 }
 c.restore();
}

const effects=new WarLocalEffects.Effects(),combatMotionMedia=matchMedia('(prefers-reduced-motion: reduce)');let noticeTimer=0,commandSelectionKey='',commandMarkup='';
const $=id=>root.querySelector('#'+id),btn=(text,action,extra='')=>`<button data-local="${action}" ${extra}>${text}</button>`;
function notify(text){clearTimeout(noticeTimer);$('localNotice').textContent=text;noticeTimer=setTimeout(()=>{if(root)$('localNotice').textContent='';},5000);}
// Preparing a mission is a transaction: no storage writes until Begin succeeds.
function save(force=false){if(!b||draft&&!force)return true;const data=b.serialize();if(data===lastPersisted||!force&&!lastPersisted&&b.s.phase==='briefing')return true;try{store.save(data);lastPersisted=data;savedRaw=data;overlayError='';saveMessage='已保存 '+new Date().toLocaleTimeString('zh-CN');lastSave=b.s.t;$('localSaveStatus').textContent=saveMessage;return true;}catch(e){running=false;overlayError=e.message;notify(e.message);$('localSaveStatus').textContent='保存未确认，请导出备份';return false;}}
function cancelDraft(){if(!draft)return;const old=draft;draft=null;b=old.b;resetBattleView();selected=old.selected;mode=old.mode;camera=old.camera;lastSave=old.lastSave;saveMessage=old.saveMessage;$('localSaveStatus').textContent=saveMessage||'尚未开始';overlayError='';}
function prepareScenario(id,replay=false){cancelDraft();const next=b.startScenario(id);draft={b,selected:new Set(selected),mode,camera:{...camera},lastSave,saveMessage};b=next;resetBattleView();overlay=replay||b.routeProgress().some(stage=>stage.current&&stage.completed)?'brief':'intro';staticIntro=false;overlayError='';render();}
function showRoute(){if(!overlay)routeFromHome=false;cancelDraft();running=false;routeSelection=routeSelection||b.s.scenario;overlay='route';overlayError='';render();}
function routeBack(){cancelDraft();if(routeFromHome){close(returnToCampaignMode);return;}overlay=b.s.phase==='briefing'?'brief':['won','lost'].includes(b.s.phase)?'result':'';render();}
function playCue(boom=false){if(!soundOn||!audio||audio.state!=='running')return;const gain=audio.createGain(),now=audio.currentTime;gain.gain.setValueAtTime(boom?.045:.025,now);gain.gain.exponentialRampToValueAtTime(.0001,now+(boom?.35:.13));gain.connect(audio.destination);if(boom){const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.35),audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const source=audio.createBufferSource(),filter=audio.createBiquadFilter();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=350;source.connect(filter);filter.connect(gain);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start();}else{const tone=audio.createOscillator();tone.type='sine';tone.frequency.value=650;tone.connect(gain);tone.onended=()=>{tone.disconnect();gain.disconnect();};tone.start(now);tone.stop(now+.13);}}
const countryName=()=>b.route==='DE'?'德国':'法国';
const fronts=['东线','西线'];
const pickerFront=cfg=>cfg?.theatre;
let prologueTimer=0,prologueRemaining=0,prologueStartedAt=null;
const surveyTeam=()=>b.s.germanOperation?.revision>=4;
const envoyName=()=>surveyTeam()?'铁路侦察队':'停战代表团';
const contingents={AU:'澳军',CA:'加军',FR:'法军'};
const unitLabel=u=>(contingents[u.contingent]?contingents[u.contingent]+' ':'')+(b.s.germanAction?.reliefIds.includes(u.id)?'原守军':u.germanEnvoy?envoyName():u.recoveredTank?'缴获坦克':roles[u.role].name)+' '+u.id;
function open(showRoute=false,route='FR',fromCampaignMode=false){
 if(root&&!root.hidden)return;
 try{
  const nextStore=L.createStore(localStorage,WarHistoricalSaves,route),raw=nextStore.read();
  const battle=raw?Battle.load(raw,route):Battle.create(undefined,L.routes[route].scenarios[0].id);
  store=nextStore;savedRaw=raw;b=battle;returnToCampaignMode=fromCampaignMode;
 }catch(e){alert(e.message);return;}
 pendingImport=null;pendingScenario=null;saveMessage=savedRaw?'已读取存档':'尚未开始';draft=null;lastPersisted=savedRaw?b.serialize():null;routeSelection=b.s.scenario;routeFromHome=showRoute||!savedRaw||b.s.phase==='briefing';overlayError='';if(!root)mount();root.hidden=false;heardShots=new Set();heardNotice='';document.body.classList.add('local-battle-active');window.dispatchEvent(new CustomEvent('local-battle-open',{detail:{route:b.route}}));document.getElementById('frontMenu').inert=true;selected=new Set();commandSelectionKey='';mode='context';effects.reset(b.s.shots);running=false;speed=1;camera={x:0,y:0,w:1000,h:700};overlay=showRoute||!savedRaw?'route':b.s.phase==='briefing'?'intro':['won','lost'].includes(b.s.phase)?'result':'';staticIntro=false;resetBattleView();render();draw();if(!overlay)canvas.focus();}
function close(backToCountries=false){cancelProloguePlayback();running=false;cancelAnimationFrame(frame);frame=0;cancelDraft();if(!save()){render();return;}effects.reset();root.hidden=true;document.body.classList.remove('local-battle-active');document.getElementById('frontMenu').inert=false;window.dispatchEvent(new CustomEvent('local-battle-close',{detail:{route:b.route,returnToCampaignMode:backToCountries}}));}
function mount(){const config=b.config||L.config;root=document.createElement('section');root.className='local-battle-shell';root.hidden=true;root.innerHTML=`<header class="local-header"><div><span class="local-fr-flag" aria-hidden="true"></span><strong id="localNation"></strong><small id="localDate">${E(config.date)}</small></div><button class="local-stocks" data-local="resources" aria-haspopup="dialog" title="查看库存说明"><span>军需 <b id="localSupplies" class="local-stock-value"></b></span><span>工程物资 <b id="localSpares" class="local-stock-value"></b></span><span class="local-stocks-info" aria-hidden="true">?</span></button><nav>${btn('关卡 / 重玩','route')}<button data-music aria-haspopup="dialog">音乐</button>${btn('音效关','sound','aria-pressed="false"')}${btn('简报','brief')}${btn('检查点','checkpoint')}${btn('保存','save')}${btn('备份','backup')}${btn('返回主菜单','home')}</nav></header><div class="local-objectives" id="localObjectives"></div><main class="local-workbench"><aside class="local-roster"><div class="local-panel-title"><strong>作战编队</strong>${btn('全选','all')}</div><div class="local-group-buttons" id="localGroups"></div><div id="localReliefSelectors" class="local-relief-selectors" hidden></div><div id="localRoster"></div><details><summary>兵力统计</summary><div id="localResources"></div></details></aside><section class="local-map-wrap"><canvas id="localCanvas" width="1000" height="700" tabindex="0" aria-label="局部战场。左键选择或拖框，右键下令。"></canvas><div id="serviceDesk" hidden></div><div class="local-map-tools">${btn('支援','service','title="呼叫战地支援" aria-expanded="false"')}${btn('+','zoom-in')}${btn('−','zoom-out')}${btn('全图','fit','title="显示整个战场"')}${btn('要地','sites','aria-pressed="true" title="标出命令涉及的地点，不显示敌情"')}${btn('操作','tips')}</div><div class="local-map-legend"><i class="fr"></i> 己方　<i class="de"></i> <span id="localEnemyName">敌军</span>　? 旧情报<span id="localHitAlert"></span></div><div class="local-notice" id="localNotice" role="status"></div></section><aside class="local-selection"><div id="localSelection"></div><div id="localConvoys"></div><details open><summary>前线短讯</summary><div id="localDispatch"></div></details></aside></main><div id="serviceConfirm" hidden></div><div class="local-commandbar"><div class="local-command-heading"><strong id="localSelectedCount"></strong><small id="localCommandHint"></small></div><div id="localCommands"></div></div><footer class="local-timebar"><strong id="localClock"></strong><div>${btn('推进5秒','step')}${btn('开始','play')}${[1,2,4].map(n=>btn(n+'×','speed',`data-value="${n}"`)).join('')}</div><small id="localSaveStatus">空格暂停</small></footer><div id="localOverlay" class="local-overlay" hidden></div>`;document.body.append(root);canvas=$('localCanvas');ctx=canvas.getContext('2d');base=document.createElement('canvas');base.width=1000;base.height=700;fog=document.createElement('canvas');fog.width=50;fog.height=35;drawTerrain(base.getContext('2d'));
 root.addEventListener('click',e=>{const a=e.target.closest('[data-local]');if(a)act(a.dataset.local,a.dataset.value,e.shiftKey);});
 canvas.addEventListener('contextmenu',e=>{e.preventDefault();if(serviceMode){cancelService();render();}else if(e.pointerType!=='touch')order(point(e));});
 canvas.addEventListener('pointerdown',e=>{if(drag||e.button!==0&&e.button!==1)return;const p=point(e);drag={id:e.pointerId,touchPan:e.pointerType==='touch'&&camera.w<1000,x:p.x,y:p.y,cx:e.clientX,cy:e.clientY,pan:e.altKey||e.button===1,old:{...camera},shift:e.shiftKey};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;if(drag.touchPan&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)>9)drag.pan=true;if(drag.pan){const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/drag.old.w,r.height/drag.old.h);camera.x=drag.old.x-(e.clientX-drag.cx)/scale;camera.y=drag.old.y-(e.clientY-drag.cy)/scale;clampCamera();}else drag.end=point(e);draw();});
 canvas.addEventListener('pointerup',fieldPointerUp);
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=point(e),factor=e.deltaY>0?1.15:.87;zoom(factor,p);},{passive:false});
 root.addEventListener('toggle',e=>{if(e.target.matches('[data-local-tips]'))tips=e.target.open;},true);
 canvas.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){drag=null;draw();}});
 }
// One explicit command arms a single primary click. Ordinary clicks keep selecting.
function fieldPointerUp(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag,p=point(e);
 drag=null;canvas.releasePointerCapture(e.pointerId);
 if(d.pan){draw();return;}
 if(serviceMode){
  if(serviceMode==='menu'){cancelService();render();return;}
  if(p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=700){dropPoint={x:p.x,y:p.y};render();}
  else notify('请在地图范围内选点');
  return;
 }
 const box=Math.hypot(e.clientX-d.cx,e.clientY-d.cy)>9;
 if(!box&&!d.shift&&aiming&&selected.size){
  order(p);return;
 }
 aiming=false;mode='context';
 if(box){
  if(!d.shift)selected.clear();
  for(const u of b.units('FR')){
   if(u.x>=Math.min(d.x,p.x)&&u.x<=Math.max(d.x,p.x)&&u.y>=Math.min(d.y,p.y)&&u.y<=Math.max(d.y,p.y))selected.add(u.id);
  }
 }else{
  const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/camera.w,r.height/camera.h);
  const distance=u=>Math.hypot(u.x-p.x,u.y-p.y);
  const hit=view.units.filter(u=>u.side==='FR'&&distance(u)<Math.max(14,10/scale)).sort((a,c)=>distance(a)-distance(c))[0];
  if(hit){
   if(!d.shift)selected.clear();
   if(d.shift&&selected.has(hit.id))selected.delete(hit.id);else selected.add(hit.id);
  }else{
   if(!d.shift)selected.clear();
   const n=view.nodes.find(n=>distance(n)<25);if(n)notify(nodeDetail(n));
  }
 }
 render();
}
function firstOrderHint(){
 if(b.s.t||running||b.s.phase!=='active')return '';
 const tip={
  'ourcq-rail':'可派骑兵先探北桥，步兵跟进守住通道。',
  'de-tannenberg':'分兵前往北林口和南驿道，两处都要留步兵。',
  'de-trench-relief':'先调接替步兵进壕，再让原守军回集合地。'
 }[b.s.scenario];
 return tip?`<span class="local-first-order">${tip}</span>`:'';
}
function orderPrompt(us){
 if(aiming){
  const kind=coverKind(mode);
  if(kind)return coverHint(kind);
  if(mode==='support')return '点选要支援的部队或区域';
  if(mode==='bombard')return '点选炮击位置，炮兵停驻开火';
  return '在地图点选目标，再点同一命令可取消';
 }
 if(!us.length)return matchMedia('(pointer:coarse)').matches&&camera.w<1000?'拖动平移 · 回到全图可框选':b.s.t===0?'先点己方军标或名册中的分队':'点选军标 · 拖框多选';
 if(matchMedia('(pointer:coarse)').matches)return '点下方命令，再点地图目标';
 if(mode==='context')return '点命令再点地图，或直接右键';
 const label=commandOptions(us).find(option=>option[0]===mode)?.[1]||'目标';
 return '右键继续'+label+'，或点命令再选目标';
}
function selectBriefingChoice(value){
 if(overlay!=='brief'||b.s.phase!=='briefing'||b.s.choice===value)return;
 const brief=$('localOverlay').firstElementChild,top=brief.scrollTop;
 // Rebuild from the original career to avoid stacking troops, costs or ammunition.
 const next=draft&&b.s.choice?draft.b.startScenario(b.s.scenario):b;
 const result=next.choose(value);
 if(!result.ok){notify(result.message);return;}
 b=next;save();render();
 const updated=$('localOverlay').firstElementChild;
 updated.scrollTop=top;
 updated.querySelector('[aria-pressed="true"][data-local=choice]')?.focus({preventScroll:true});
 updated.querySelector('footer')?.scrollIntoView({block:'nearest'});
}
function point(e){const r=canvas.getBoundingClientRect();const scale=Math.min(r.width/camera.w,r.height/camera.h),ox=(r.width-camera.w*scale)/2,oy=(r.height-camera.h*scale)/2;return {x:camera.x+(e.clientX-r.left-ox)/scale,y:camera.y+(e.clientY-r.top-oy)/scale};}
function clampCamera(){camera.x=Math.max(0,Math.min(1000-camera.w,camera.x));camera.y=Math.max(0,Math.min(700-camera.h,camera.y));}
function zoom(factor,p={x:camera.x+camera.w/2,y:camera.y+camera.h/2}){const w=Math.max(420,Math.min(1000,camera.w*factor)),h=w*.7;camera.x=p.x-(p.x-camera.x)*w/camera.w;camera.y=p.y-(p.y-camera.y)*h/camera.h;camera.w=w;camera.h=h;clampCamera();draw();}
function coverKind(command){
 return command==='garrison-house'?'house':command==='garrison-trench'?'trench':null;
}
function coverHint(kind){
 return kind==='house'?'点选标出的屋顶 · 每屋 1 队 · 撤出需 12 秒':'点选标出的壕段 · 每段 2 队';
}
function commandUnits(us,kind){
 return us.filter(u=>kind==='support'||kind==='bombard'?u.role==='artillery':kind==='repair'?u.role==='engineer':kind==='recon'?u.role==='cavalry':true);
}
function commandOptions(us){
 const has=role=>us.some(u=>u.role===role),guns=has('artillery'),front=us.some(u=>u.role!=='artillery');
 const options=[['context','移动 / 攻击'],['move',guns&&!front?'转移炮位':'机动']];
 if(front)options.push(['attack',has('cavalry')&&!has('infantry')&&!has('engineer')?'袭扰':'进攻'],['defend','防守']);
 if(has('infantry')||has('engineer')){
  if(L.houseRoofs(b.config).length)options.push(['garrison-house','驻守房屋']);
  if(b.coverTargets('trench').length)options.push(['garrison-trench','进入战壕']);
 }
 if(has('cavalry'))options.push(['recon','侦察']);
 if(guns)options.push(['bombard','定点炮击'],['support','跟随支援']);
 if(has('engineer'))options.push(['repair',engineeringLabel(b.config)]);
 return options;
}
function engineeringLabel(cfg){
 if(cfg.german)return ({2:'切断通信 / 筑垒',4:'修复坦克 / 筑垒'})[cfg.operationIndex]||'筑垒';
 return cfg.missionType==='raid'?'爆破 / 筑垒':'修桥 / 筑垒';
}
function renderCommands(us){const key=us.map(u=>u.id).join(',');if(key!==commandSelectionKey)commandSelectionKey=key;const options=commandOptions(us);if(!us.length||!options.some(o=>o[0]===mode)){aiming=false;mode='context';}const markup=us.length?options.map(([id,label])=>btn(label,'mode',`data-value="${id}" title="${id==='context'?'右键空地移动，可见敌军攻击':label+' · 点击地图指定目标'}"`)).join('')+(us.some(u=>u.garrison||u.leavingHouse)?btn('撤出掩体','leave-cover'):'')+btn('撤回后方','retreat')+btn('停止','halt')+btn('×','clear','aria-label="取消选中部队"'):btn('全选','all');if(commandMarkup!==markup){$('localCommands').innerHTML=markup;commandMarkup=markup;}root.querySelectorAll('[data-local=mode]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.value===mode)));}
function order(p){if(overlay||p.x<0||p.x>1000||p.y<0||p.y>700)return;const us=b.units('FR').filter(u=>selected.has(u.id));if(!us.length){notify('先选择部队');return;}let results=[];if(mode==='context'){const v=b.view(),visible=new Set(v.visible),enemy=v.units.find(u=>u.side==='DE'&&Math.hypot(u.x-p.x,u.y-p.y)<18),enemyNode=v.nodes.find(n=>n.owner==='DE'&&visible.has(L.cell(n))&&Math.hypot(n.x-p.x,n.y-p.y)<25),target=enemy||enemyNode;if(target){const front=us.filter(u=>u.role!=='artillery'),guns=us.filter(u=>u.role==='artillery');if(front.length)results.push(b.order(front.map(u=>u.id),'attack',target.x,target.y));if(guns.length)results.push(b.order(guns.map(u=>u.id),'bombard',target.x,target.y));}else results.push(b.order(us.map(u=>u.id),'move',p.x,p.y));}else results.push(b.order(commandUnits(us,mode).map(u=>u.id),mode,p.x,p.y));const ok=results.some(r=>r.ok);notify(results.map(r=>r.message).join('；')+(ok&&!running?' · 点「开始」或「推进5秒」执行':''));if(ok){aiming=false;save();}render();}

function stageReplay(id,replay=true){if(!b.routeProgress().some(s=>s.id===id&&s.unlocked)){notify('先完成该关的前置任务并选择成长');return;}running=false;pendingScenario=id;pendingReplay=replay;overlay='stage-confirm';render();}
function cancelService(){serviceMode='';dropPoint=null;}
function handleService(action,value){
 if(overlay||b.s.phase!=='active')return;
 running=false;aiming=false;mode='context';
 if(action==='service-send'&&dropPoint){
  const result=b.requestService(serviceMode,dropPoint);
  if(result.ok){cancelService();playCue();if(save())notify(result.message+' · 点开始继续');}
  else notify(result.message);
 }else if(action==='service-kind'&&!b.serviceCheck(value)){
  serviceMode=value;dropPoint=null;
 }else if(action==='service'&&!serviceMode){
  serviceMode='menu';dropPoint=null;
 }else cancelService();
 render();
}
function servicePanel(){
 const menu=$('serviceDesk'),confirm=$('serviceConfirm'),toggle=root.querySelector('[data-local=service]');
 if(overlay||b.s.phase!=='active')cancelService();
 toggle.setAttribute('aria-expanded',String(!!serviceMode));
 toggle.textContent='支援 '+(3-(b.s.fieldCalls?.length||0));
 menu.hidden=serviceMode!=='menu';
 confirm.hidden=!serviceMode||!menu.hidden;
 root.querySelector('.local-commandbar').hidden=!confirm.hidden;
 canvas.classList.toggle('service-point',!confirm.hidden);
 if(!menu.hidden){
  menu.innerHTML='<header><strong>前线支援</strong><span>每项限一次 · 已暂停</span>'+btn('×','service-cancel','aria-label="关闭支援"')+'</header>'+
   Object.entries(L.fieldServices).map(([kind,s])=>{
    const reason=b.serviceCheck(kind),active=b.service(kind);
    const label=active?'剩 '+Math.ceil(active.at+s.seconds-b.s.t)+' 秒':reason||s.cost+' 军需';
    return btn('<b>'+s.name+' · '+s.seconds+' 秒</b><span>'+label+'</span><small>'+s.detail+'</small>','service-kind','data-value="'+kind+'" '+(reason?'disabled':''));
   }).join('');
 }
 if(!confirm.hidden){
  const spec=L.fieldServices[serviceMode],reason=dropPoint?b.serviceCheck(serviceMode,dropPoint):'点地图预览范围';
  const count=dropPoint&&serviceMode==='aid'?b.units('FR').filter(u=>u.role!=='tank'&&Math.hypot(u.x-dropPoint.x,u.y-dropPoint.y)<=spec.radius).length:null;
  confirm.innerHTML='<div><strong>'+spec.name+' · '+spec.cost+' 军需</strong><small>'+(reason||(count!==null?'圈内 '+count+' 支分队':'再次点图可改位置'))+'</small></div>'+btn('确认部署','service-send',reason?'disabled':'class="primary"')+btn('取消','service-cancel');
 }
}
function drawServices(c,scale){
 const pending=dropPoint?{...dropPoint,kind:serviceMode}:null;
 for(const call of [...(b.s.fieldCalls||[]),pending]){
  if(!call)continue;
  const {x,y,kind}=call,s=L.fieldServices[kind],preview=call===pending;
  const left=Math.ceil(call.at+s.seconds-b.s.t);
  if(!preview&&left<=0)continue;
  const colour=preview?'#ffda80':{scout:'#8be0ff',smoke:'#e4dfcf',aid:'#a8f7b4'}[kind],px=Math.max(.7,Math.min(2.25,1/scale));
  c.save();c.translate(x,y);c.strokeStyle=colour;c.fillStyle=colour+'2c';c.lineWidth=px*2;
  c.beginPath();c.arc(0,0,s.radius,0,Math.PI*2);c.fill();
  c.setLineDash([7*px,4*px]);c.stroke();c.setLineDash([]);
  if(kind==='smoke'&&!preview){
   for(let i=0;i<12;i++){
    const a=i*2.4+b.s.t*.035,d=15*Math.sqrt(i),cx=d*Math.cos(a),cy=d*Math.sin(a);
    const cloud=c.createRadialGradient(cx,cy,0,cx,cy,37);
    cloud.addColorStop(0,'#eee9dbb0');cloud.addColorStop(1,'#eee9db00');
    c.fillStyle=cloud;c.fillRect(cx-37,cy-37,74,74);
   }
  }
  c.beginPath();c.moveTo(-10,0);c.lineTo(10,0);c.moveTo(0,-10);c.lineTo(0,10);c.stroke();
  c.font='bold '+Math.round(13*px)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
  const title=s.name+(preview?' · 预览':' '+left+'秒'),w=c.measureText(title).width+12*px;
  const dy=y-camera.y>s.radius+22*px?-s.radius-11*px:s.radius*.58;
  const dx=Math.max(camera.x+w/2-x,Math.min(camera.x+camera.w-w/2-x,0));
  c.fillStyle='#132d29';c.fillRect(dx-w/2,dy-10*px,w,20*px);c.fillStyle=colour;c.fillText(title,dx,dy);c.restore();
 }
}
function act(a,v,shift=false){
 if(a==='service'||a.startsWith('service-')){handleService(a,v);return;}
 if(serviceMode&&!['fit','zoom-in','zoom-out','sites'].includes(a))cancelService();
 if(a==='final-show-all'&&overlay==='final-telegram'){
  finishTelegramReading(root.querySelector('.local-final-telegram'));return;
 }
 if(a==='theatre-expand'&&(overlay==='intro'||overlay==='final-telegram')){
  if(overlay==='final-telegram')finalDispatch.viewingMap=true;
  else staticIntro=true;
  atlasZoom=1.5;overlay='theatre-map';renderOverlay();return;
 }
 if(overlay==='theatre-map'){
  if(a==='theatre-return'){
   overlay=finalDispatch?.viewingMap?'final-telegram':'intro';
   if(finalDispatch)finalDispatch.viewingMap=false;
   renderOverlay('theatre-return');
  }
  if(a==='theatre-zoom-in')sizeAtlas(atlasZoom+.5);
  if(a==='theatre-zoom-out')sizeAtlas(atlasZoom-.5);
  if(a==='theatre-fit')sizeAtlas(1);
  return;
 }
 if(a==='final-telegram'&&(overlay==='result'||overlay==='route')){
  const report=overlay==='result'?WarLocalCampaignStory.victoryEnding(b):
   WarLocalCampaignStory.endings(b).find(item=>item.id===v&&(item.missionId===routeSelection||item.missionId==='piave-crossing'));
  if(report?.id===v)openFinalTelegram(report,overlay);
  return;
 }
 if(a==='final-return'&&overlay==='final-telegram'){
  const {from,report}=finalDispatch;
  if(from==='result'&&report.id==='germany-west-paris'&&!b.s.parisTelegramRead){
   b.s.parisTelegramRead=true;save();
  }
  overlay=from;finalDispatch=null;renderOverlay('final-return');return;
 }
 if(a==='resources'&&!overlay){running=false;overlay='resources';render();return;}
 if(a==='resources-close'&&overlay==='resources'){
  overlay='';render();
  root.querySelector('[data-local=resources]').focus({preventScroll:true});
  return;
 }
 if(a==='route'||a==='draft-cancel'){showRoute();return;}if(a==='route-back'){routeBack();return;}if(a==='stage-preview'||a==='stage-front'){previewStage(a,v);return;}if(a==='stage-prepare'){try{prepareScenario(v);}catch(e){overlayError=e.message;render();}return;}if(a==='stage-retry'){stageReplay(v);return;}if(a==='stage'){if(v===b.s.scenario){cancelDraft();routeFromHome=false;overlay=b.s.phase==='briefing'?'brief':['won','lost'].includes(b.s.phase)?'result':'';render();}else stageReplay(v,!!b.routeProgress().find(s=>s.id===v)?.completed);return;}if(a==='stage-confirm'){try{prepareScenario(pendingScenario,pendingReplay);pendingScenario=null;pendingReplay=false;}catch(e){notify(e.message);}return;}if(a==='next'){try{const next=b.next();routeSelection=next.s.scenario;showRoute();}catch(e){notify(e.message);}return;}if(a==='sound'){soundOn=!soundOn;try{if(soundOn){const Context=window.AudioContext||window.webkitAudioContext;audio??=new Context();audio.resume().then(()=>playCue());}}catch(e){soundOn=false;notify('当前浏览器未启用声音，仍可正常指挥。');}const button=root.querySelector('[data-local=sound]');button.textContent=soundOn?'音效开':'音效关';button.setAttribute('aria-pressed',String(soundOn));return;}if(a==='home'){close();return;}if(a==='export'){download();return;}if(a==='export-original'){download(draft?.b||b);return;}if(a==='backup'){running=false;overlay='backup';render();return;}if(a==='import'){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{const f=input.files[0];if(!f)return;try{if(f.size>5*1024*1024)throw Error('备份不能超过5MB');const source=b,raw=await f.text();if(b!==source||root.hidden||overlay!=='backup')return;pendingImport=Battle.load(raw,b.route);overlay='import';render();}catch(e){overlayError=e.message;render();}};input.click();return;}if(a==='import-confirm'&&pendingImport){const previous=b;b=pendingImport;if(save(true)){pendingImport=null;resetBattleView();overlay=b.s.phase==='briefing'?'brief':['won','lost'].includes(b.s.phase)?'result':'';}else b=previous;render();return;}if(a==='save'){save();return;}if(a==='brief'){running=false;overlay='brief';render();return;}if(a==='skip'&&overlay==='intro'){overlay='brief';renderOverlay('prologue-complete');return;}if(a==='static'&&overlay==='intro'){staticIntro=true;renderOverlay('static');return;}if(a==='replay'){running=false;overlay='intro';staticIntro=false;render();return;}if(a==='choice'){selectBriefingChoice(v);return;}if(a==='begin'){const before=b.serialize();if(b.begin()){if(save(true)){draft=null;routeFromHome=false;overlay='';}else b=Battle.load(before);render();}return;}if(a==='resume'){overlay='';render();return;}if(a==='retry'){stageReplay(b.s.scenario);return;}if(a==='retry-confirm'){prepareScenario(b.s.scenario,true);return;}if(a==='restore'){running=false;if(b.restore()){aiming=false;mode='context';effects.reset(b.s.shots);overlay='';save();render();}return;}if(a==='checkpoint'){running=false;overlay='checkpoint';render();return;}if(a==='checkpoint-save'){b.checkpoint();save();overlay='';render();return;}if(a==='reward'&&overlay==='result'){chooseReward(v);return;}if(overlay)return;
 if(a==='sites'){showSites=!showSites;render();return;}
 if(['unit','group','clear','all','relief-select','retreat','leave-cover','halt'].includes(a))aiming=false;
 if(a==='relief-select'&&!overlay&&b.config.sideAction==='trench-relief'){
  const originals=new Set(b.s.germanAction.reliefIds),veterans=v==='original';
  selected=new Set(b.units('FR').filter(u=>u.role==='infantry'&&originals.has(u.id)===veterans).map(u=>u.id));
  mode='context';render();return;
 }
 if(['clear','all','unit','group'].includes(a))mode='context';if(a==='clear')selected.clear();if(a==='all')selected=new Set(b.units('FR').map(u=>u.id));if(a==='unit'){if(!shift)selected.clear();if(shift&&selected.has(Number(v)))selected.delete(Number(v));else selected.add(Number(v));const u=b.units('FR').find(u=>u.id===Number(v));if(u&&camera.w<1000){camera.x=u.x-camera.w/2;camera.y=u.y-camera.h/2;clampCamera();}}
 if(a==='mode'){
  aiming=!(aiming&&mode===v);
  mode=aiming?v:'context';
  notify(aiming?orderPrompt(b.units('FR').filter(u=>selected.has(u.id))):'已取消选点');
 }
 if(a==='leave-cover'){
  const result=b.leaveCover([...selected]);
  notify(result.message);mode='context';if(result.ok)save();
 }
 if(a==='halt'){notify(b.halt([...selected]).message);mode='context';save();}
 if(a==='retreat'){const rear=b.s.nodes.find(n=>n.id==='rear'),r=b.order([...selected],'retreat',rear.x,rear.y);notify(r.message);mode='context';save();}
 if(a==='group'){const ids=b.groupUnits(v);if(ids.length)selected=new Set(ids);else if(selected.size){const r=b.setGroup(v,[...selected]);notify(r.message);if(r.ok)save();}}
 if(a==='play'){if(b.s.phase!=='active'){overlay=b.s.phase==='briefing'?'brief':'result';render();return;}running=!running;last=performance.now();acc=0;if(running)wake();else save();}
 if(a==='speed')speed=Number(v);if(a==='step'){running=false;for(let i=0;i<5;i++)b.step();afterStep();}
 if(a==='zoom-in')zoom(.8);if(a==='zoom-out')zoom(1.25);if(a==='fit'){camera={x:0,y:0,w:1000,h:700};notify('全战场');}if(a==='tips'){running=false;overlay='help';}render();
}
function chooseReward(id){
 const career=JSON.stringify(b.s.career);
 if(!b.claim(id))return;
 if(!save())b.s.career=JSON.parse(career);
 render();
}
function afterStep(){
 if(b.s.phase==='won'||b.s.phase==='lost'){
  running=false;overlay='result';
  const stored=save(),report=WarLocalCampaignStory.victoryEnding(b);
  if(stored&&report&&!b.isParisFinale()&&!earnedAtStart.has(report.id)){
   earnedAtStart.add(report.id);
   openFinalTelegram(report,'result');
  }else render();
  return;
 }
 if(b.s.t-lastSave>=10)save();
}
function openFinalTelegram(report,from){
 finalDispatch={report,from};overlay='final-telegram';render();
}
function finalTelegramButton(report){
 return report?btn('回看总电报','final-telegram',`data-value="${E(report.id)}"`):'';
}
function renderFinalTelegram(){
 const {report,from}=finalDispatch;
 return `<article class="local-dialog local-final-telegram" aria-labelledby="localTelegramTitle">
  <header><strong>战役总电报</strong><small>${report.alternateHistory?'架空历史':'历史背景 · 剧情改编'}</small></header>
  <h1 id="localTelegramTitle">${E(report.title)}</h1>
  <p class="local-telegram-origin">${E(report.sender)} · ${E(report.date)}</p>
  <div class="local-telegram-layout">
   <div class="local-telegram-text">${report.paragraphs.map(line=>'<p>'+E(line)+'</p>').join('')}</div>
   <div class="local-strategic-map local-final-map">${WarLocalTheatreMap.renderEnding(report.id)}${btn('放大地图','theatre-expand')}</div>
  </div>
  <footer>${btn(from==='result'?'返回战后结算':'返回选关','final-return')}${btn('显示全文','final-show-all','hidden')}<button data-music aria-haspopup="dialog">音乐</button></footer>
 </article>`;
}
function finishTelegramReading(article){
 if(!article||overlay!=='final-telegram')return;
 finalDispatch.readAll=true;
 article.removeAttribute('data-receiving');
 for(const paragraph of article.querySelectorAll('.local-telegram-text p')){
  paragraph.textContent=paragraph.textContent;
 }
 const button=article.querySelector('[data-local=final-show-all]');
 if(document.activeElement===button)article.querySelector('[data-local=final-return]').focus({preventScroll:true});
 button.hidden=true;
}
function playFinalTelegram(article){
 if(finalDispatch.readAll)return;
 if(!combatMotion()){finalDispatch.readAll=true;return;}
 const now=performance.now();
 finalDispatch.startedAt??=now;
 const elapsed=now-finalDispatch.startedAt,fadeMs=620;
 let nextAt=0,lastGlyph=null;
 article.style.setProperty('--ink-fade',fadeMs+'ms');
 for(const paragraph of article.querySelectorAll('.local-telegram-text p')){
  const fragment=document.createDocumentFragment();
  for(const character of paragraph.textContent){
   const delay=nextAt-elapsed;
   if(delay<=-fadeMs){
    fragment.append(character);
   }else{
    const glyph=document.createElement('span');
    glyph.className='local-telegram-glyph';
    glyph.style.setProperty('--ink-at',delay+'ms');
    glyph.textContent=character;
    fragment.append(glyph);
    lastGlyph=glyph;
   }
   nextAt+=92;
   if('，、：；'.includes(character))nextAt+=150;
   if('。！？'.includes(character))nextAt+=360;
  }
  paragraph.replaceChildren(fragment);
  nextAt+=420;
 }
 if(!lastGlyph){finishTelegramReading(article);return;}
 article.dataset.receiving='';
 article.querySelector('[data-local=final-show-all]').hidden=false;
 lastGlyph.addEventListener('animationend',()=>{
  if(article.isConnected)finishTelegramReading(article);
 },{once:true});
}
combatMotionMedia.addEventListener('change',()=>{
 if(!combatMotion()&&overlay==='final-telegram')finishTelegramReading(root?.querySelector('.local-final-telegram'));
});
function combatMotion(){return document.documentElement.dataset.windowMotion!=='off'&&!combatMotionMedia.matches;}
function wake(){if(frame||(!running&&!effects.active(performance.now()))||document.hidden||root.hidden)return;frame=requestAnimationFrame(loop);}
function loop(now){frame=0;if(root.hidden||document.hidden)return;if(running){acc+=Math.min(.2,(now-last)/1000)*speed;last=now;while(acc>=.5&&b.s.phase==='active'){b.step(.5);acc-=.5;}afterStep();}if(now-lastDraw>(effects.active(now)?30:80)||!running){lastDraw=now;draw(now);}if(running&&now-lastHud>250){lastHud=now;render(false);}wake();}

function render(paintOverlay=true){if(!root||!b)return;
 if(!root.hidden)syncScore();
 if(overlay)aiming=false;view=b.view();const living=new Set(b.units('FR').map(u=>u.id));selected=new Set([...selected].filter(id=>living.has(id)));const s=view.status,config=b.config||L.config;$('localDate').textContent=config.date;$('localEnemyName').textContent=b.s.germanOperation?.parisFallen?'英军':config.enemyName||'德军';
 $('localObjectives').hidden=b.s.phase==='briefing';
 $('localObjectives').innerHTML=b.s.phase==='briefing'?'':`${s.objectives.map(g=>`<span class="${g.met?'met':''}">${g.met?'✓':'○'} ${E(g.label)} <b>${E(g.value)}</b></span>`).join('')}${firstOrderHint()}<small>${E(s.stageLabel)} · ${E(s.requirementsLabel||'保留3支步兵')} · 限时${Math.floor(s.limitSec/60)}分钟</small>`;
 const reliefSelectors=$('localReliefSelectors');
 reliefSelectors.hidden=config.sideAction!=='trench-relief';
 if(!reliefSelectors.hidden&&!reliefSelectors.childElementCount){
  reliefSelectors.innerHTML=btn('选原守军','relief-select','data-value="original"')+btn('选接替步兵','relief-select','data-value="fresh"');
 }
 const groupMarkup=[1,2,3].map(n=>{
  const size=b.groupUnits(n).length;
  if(config.amiens||config.eastMission==='lodz'){
   const label=(config.amiens?['北纵队','中纵队','南纵队']:['纵队步兵','随队支援','北方接应'])[n-1];
   return btn(`<span>${label}</span><small>${size} 支</small>`,'group',`data-value="${n}" aria-label="${label} · ${size}支，快捷键${n}"`);
  }
  return btn(size?'编队 '+n+' · '+size:'编队 '+n+' +','group',`data-value="${n}"`);
 }).join('');if($('localGroups').dataset.markup!==groupMarkup){$('localGroups').innerHTML=groupMarkup;$('localGroups').dataset.markup=groupMarkup;}
 const connected=b.units('FR').some(u=>u.role==='artillery'&&u.ammo<1)?b.connected():null;
 renderRoster(connected);
 const lastDamage=b.damageHistory.at(-1);
 const hitAlert=$('localHitAlert'),hitMessage=lastDamage?`${clock(lastDamage.at)} ${lastDamage.kind} · ${lastDamage.units.size} 支 ${lossLabel(lastDamage.loss)}`:'';
 if(hitAlert.textContent!==hitMessage)hitAlert.textContent=hitMessage;
 const stockButton=root.querySelector('[data-local=resources]');
 stockButton.classList.toggle('supply-low',s.supplies<=15);
 stockButton.title=s.supplies<=15?'军需告急 · 点击查看库存用途':'查看库存说明';
 $('localSupplies').textContent=s.supplies;$('localSpares').textContent=s.spares;
 $('localResources').innerHTML=`<p>在场步兵 ${s.activeInfantry??s.infantry}　${s.delivered!==undefined?'已突破 '+s.delivered+'　':''}战损分队 ${s.losses}</p>`;
 const us=b.units('FR').filter(u=>selected.has(u.id));renderCommands(us);$('localSelectedCount').textContent=us.length?'已选 '+us.length+' 支分队':'点选部队 · 右键下令';
 renderSelection(us,connected);$('localConvoys').innerHTML=b.s.phase!=='briefing'&&view.convoys?.length?'<section class="local-convoy-status"><h3>撤离运输</h3>'+view.convoys.map(c=>'<div><span>'+E(c.name)+'</span><strong>'+E(c.escaped?'已撤离':c.destroyed?'已损失':c.status)+'</strong><small>兵力 '+Math.ceil(c.hp)+'%</small></div>').join('')+'</section>':'';
 if(!overlay&&b.s.phase==='active'){
  const order=view.logs.find(entry=>entry.text.startsWith('紧急命令：'));
  const key=order?order.t+order.text:'';
  if(key&&heardOrder!==key){heardOrder=key;notify(order.text);playCue();}
 }
 const latest=view.logs[0];if(latest&&heardNotice!==latest.t+latest.text){heardNotice=latest.t+latest.text;if(/发现|受阻|失守/.test(latest.text))playCue();}$('localDispatch').innerHTML=view.logs.slice(0,5).map(l=>`<p><time>${clock(l.t)}</time>${E(l.t===0&&l.text.startsWith('电报：')&&dispatchRecap?'电报：'+dispatchRecap:l.text)}</p>`).join('');$('localClock').textContent=(running?'战斗 ':b.s.phase==='active'?'已暂停 ':'战斗 ')+clock(b.s.t)+' / '+clock(s.limitSec);root.querySelector('[data-local=play]').textContent=running?'暂停':'开始';root.querySelectorAll('[data-local=speed]').forEach(e=>e.classList.toggle('active',Number(e.dataset.value)===speed));root.querySelectorAll('[data-local=mode]').forEach(e=>e.classList.toggle('active',e.dataset.value===mode));
 servicePanel();if(paintOverlay)renderOverlay();draw();}
function previewStage(action,value){
 if(overlay!=='route')return;
 const stages=b.routeScenarios;
 if(action==='stage-front'){
  if(b.route!=='DE'||!fronts.includes(value)||pickerFront(stages.find(cfg=>cfg.id===routeSelection))===value)return;
  const group=b.routeProgress().filter(stage=>pickerFront(stages.find(cfg=>cfg.id===stage.id))===value);
  value=(group.find(stage=>stage.current)||group.find(stage=>stage.unlocked&&!stage.completed)||group[0]).id;
 }
 if(!stages.some(cfg=>cfg.id===value)||routeSelection===value)return;
 routeSelection=value;
 overlayError='';
 renderOverlay(action);
}
function cancelProloguePlayback(){
 clearTimeout(prologueTimer);
 prologueTimer=0;
 prologueRemaining=0;
 prologueStartedAt=null;
}
function updateProloguePlayback(intro){
 if(!intro||root.hidden||overlay!=='intro')return;
 intro.toggleAttribute('data-reading-paused',document.hidden);
 if(document.hidden){
  if(prologueStartedAt!==null){
   clearTimeout(prologueTimer);
   prologueRemaining=Math.max(0,prologueRemaining-(performance.now()-prologueStartedAt));
   prologueStartedAt=null;
  }
  return;
 }
 if(prologueStartedAt!==null)return;
 prologueStartedAt=performance.now();
 prologueTimer=setTimeout(()=>{
  if(document.hidden){updateProloguePlayback(intro);return;}
  overlay='brief';
  renderOverlay('prologue-complete');
 },prologueRemaining);
}
function syncScore(){
 const phase=b.s.phase;
 const report=overlay==='final-telegram'||overlay==='theatre-map'&&finalDispatch?.viewingMap;
 globalThis.WarMusic?.setScene(report?'won':overlay==='route'||phase==='briefing'?'brief':phase==='active'?'war':phase);
}
function renderOverlay(focusAction){
 syncScore();
 if(overlay==='result'&&b.isParisFinale()&&!b.s.parisTelegramRead){
  const report=WarLocalCampaignStory.victoryEnding(b);
  if(report){finalDispatch={report,from:'result'};overlay='final-telegram';}
 }
 cancelProloguePlayback();const el=$('localOverlay');root.toggleAttribute('data-opening',overlay==='intro'||overlay==='theatre-map');if(!overlay){const wasOpen=!el.hidden;el.hidden=true;for(const n of root.children)if(n!==el)n.inert=false;if(wasOpen)canvas.focus({preventScroll:true});return;}el.hidden=false;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');for(const n of root.children)if(n!==el)n.inert=true;let html='';const intro=overlay==='intro',prepare=b.s.phase==='briefing',config=b.config||L.config;
 if(intro)html=renderPrologue(config);
 else if(overlay==='brief')html=renderBriefing(config,prepare,focusAction==='prologue-complete');
 else if(overlay==='resources'){html=`<div class="local-dialog local-resource-dialog"><h2>库存说明</h2>${renderResourceCosts(config)}<footer>${btn('返回作战','resources-close')}</footer></div>`;}
 else if(overlay==='help'){html=`<div class="local-dialog"><h2>战场操作</h2><p>点军标选兵，拖框多选，按 Shift 加选。点下方命令，再点地图目标即可下令。再次点同一命令或按 Esc 取消选点。<br>也可直接右键空地移动、右键敌军攻击。专属命令会保留供右键重复使用。点「移动 / 攻击」恢复默认。<br>开局暂停，下令后点「开始」或「推进5秒」。地图「要地」标出简报地点，仍需侦察敌情。<br>按 Alt 拖动平移，滚轮缩放。触屏用加减号缩放，放大后单指拖动平移，回到「全图」可拖框多选。<br>Ctrl+数字编队 · 数字选择 · 空格暂停</p><p>点「支援」暂停战斗，选种类和落点，确认后才扣军需。烟幕遮挡双方视线，空中侦察可以看穿烟幕。救护范围内须有己方非坦克分队。</p><p>定点炮击停驻开火，未部署则原地展开；跟随支援才会调动炮位。工兵停驻修桥，骑兵侦察。</p><p>步兵、工兵可选「驻守房屋」或「进入战壕」，再点标出的屋顶或壕段。驻屋可减免 80% 炮击伤害。炮火仍会压制守军，使其火力减半。撤出需 12 秒，期间仍受房屋保护，可以改目的地。壕段可立即撤出。</p><p>己方炮兵在连通补给点附近安全停驻时，消耗 1 军需补 1 发。补到的炮弹若立刻打出，库存仍显示 0 发。</p>${terrainLegend(config)}<footer>${btn('返回作战','resume')}</footer></div>`;}else if(overlay==='backup'){html=`<div class="local-dialog"><h2>本关保存与备份</h2><p>${countryName()}战役单独保存关卡与成长。换设备或网址前，可在这里导出备份。</p><p>保存状态：${E(saveMessage||'尚未确认保存')}</p><footer>${btn('导出'+countryName()+'战役JSON','export')}${btn('导入本关备份','import')}${btn('返回作战','resume')}</footer></div>`;}else if(overlay==='import'){html=`<div class="local-dialog"><h2>恢复这份局部战役备份？</h2><p>${E(pendingImport.config.title)} · ${clock(pendingImport.s.t)}。恢复后替换当前${countryName()}战役进度。</p><footer>${btn('先导出当前进度','export')}${btn('确认恢复','import-confirm')}${btn('取消','resume')}</footer></div>`;}else if(overlay==='checkpoint'){html=`<div class="local-dialog"><h2>本关检查点</h2><p>自动保存与检查点分开。恢复重置检查点之后的战场变化，已得成绩与奖励保留；胜利后不能恢复来重复领奖。</p><footer>${btn('保存当前检查点','checkpoint-save',b.s.phase!=='active'?'disabled':'')}${btn('恢复最近检查点','restore',!b.s.checkpoint||b.s.phase==='won'?'disabled':'')}${btn('重新挑战','retry')}${btn('返回作战','resume')}</footer></div>`;}
 else if(overlay==='retry'){html=`<div class="local-dialog"><h2>重新挑战这一关？</h2><p>重置部队、资源、地图探索与任务进度，保留最好成绩和一次性奖励。</p><footer>${btn('确认重试','retry-confirm')}${btn('取消','resume')}</footer></div>`;}
 else if(overlay==='route'){html=renderRoutePicker();}
 else if(overlay==='stage-confirm'){const cfg=b.routeScenarios.find(c=>c.id===pendingScenario),unclaimed=b.s.phase==='won'&&b.offeredRewards().length>0,updatedRules=pendingScenario===b.s.scenario&&cfg?.exits?.length&&!b.config.exits;html=`<div class="local-dialog"><h2>${pendingReplay?'重新挑战':'进入'}${E(cfg?.title)}？</h2><p>战场、部队、资源与检查点将重置。最佳成绩和已选成长保留，重复通关不重复领奖。</p>${updatedRules?'<p>重新挑战将采用新版突破目标。</p>':''}${unclaimed?'<p class="local-constraints">本次胜利尚未选择成长。建议先取消并返回结算领取；进入作战后，需要再次通关才能领取。</p>':''}<p>查看简报仍可取消；点击「进入作战」后才重置当前局，可先导出备份。</p><footer>${btn('导出当前战局','export')}${btn('查看战前简报','stage-confirm')}${btn('取消','route')}</footer></div>`;}
 else if(overlay==='final-telegram')html=renderFinalTelegram();
 else if(overlay==='theatre-map')html=renderAtlasViewer(config);
 else if(overlay==='result'&&b.s.phase==='won'&&b.isParisFinale())html=renderParisDebrief();
 else if(overlay==='result'){const s=b.status(),win=b.s.phase==='won',progress=b.routeProgress(),record=progress.find(x=>x.current)||b.s.career.missions?.[config.id];html=`<div class="local-dialog"><small>${E(config.title)} · 战后结算</small><h1>${win?'行动完成':'本次行动未完成'}</h1>${win?`${config.victoryText?'<p>'+E(config.victoryText)+'</p>':''}<p>评价 ${s.score>=90?'A':s.score>=75?'B':'C'} · ${s.score}分　用时 ${clock(b.s.t)}　保留 ${s.alive}支　损失 ${s.losses}支</p><ul class="local-result-goals">${s.objectives.map(g=>`<li>✓ ${E(g.label)}　${E(g.value)}</li>`).join('')}</ul>${renderRewardChoices(record,s.rewardClaimed)}${routeOutcome(progress,s)}`:`<p>未完成条件：</p><ul>${s.failures.map(t=>'<li>'+E(t)+'</li>').join('')}</ul>`}<footer>${finalTelegramButton(WarLocalCampaignStory.victoryEnding(b))}${btn('选择关卡重玩','route')}${config.italy?'':btn('重新挑战本关','retry')}${btn('恢复检查点','restore',win||!b.s.checkpoint?'disabled':'')}${btn('导出战役备份','export')}${btn('返回主菜单','home')}</footer></div>`;}

 const oldList=focusAction==='stage-preview'?el.querySelector('.local-chapter-list:not([hidden])'):null;
 const scroll=oldList?{top:oldList.scrollTop,left:oldList.scrollLeft}:null;
 el.setAttribute('aria-label',overlay==='theatre-map'?'战区态势图':overlay==='final-telegram'?'战役总电报':overlay==='route'?'选择'+countryName()+'战役关卡':intro?'战局播报':config.title);
 el.innerHTML=html;globalThis.WarMusic?.paint();
 if(overlay==='theatre-map')bindAtlasViewer();
 if(overlay==='final-telegram')playFinalTelegram(el.firstElementChild);
 if(intro&&!staticIntro){
  const playback=el.firstElementChild;
  prologueRemaining=Number(playback.dataset.prologueDuration);
  updateProloguePlayback(playback);
 }
 if(overlayError){
  const error=document.createElement('p');
  error.className='local-picker-error';error.setAttribute('role','alert');error.textContent=overlayError;
  el.firstElementChild?.prepend(error);
 }
 if(overlay==='route'){
  const list=el.querySelector('.local-chapter-list:not([hidden])'),selected=list.querySelector('.local-chapter.selected');
  if(scroll)list.scrollTo(scroll);
  if(selected){
   const rail=list.getBoundingClientRect(),card=selected.getBoundingClientRect();
   const delta=(start,end,min,max)=>start<min?start-min:Math.max(0,end-max);
   list.scrollBy(delta(card.left,card.right,rail.left,rail.right),delta(card.top,card.bottom,rail.top,rail.bottom));
  }
 }
 const focus=focusAction==='theatre-return'?'[data-local=theatre-expand]':focusAction==='final-return'?'[data-local=final-telegram]':focusAction==='stage-preview'?'.local-chapter.selected':focusAction==='stage-front'?'[data-local=stage-front][aria-pressed=true]':focusAction==='prologue-complete'?'.local-orders-wire':focusAction==='static'?'[data-local=skip]':'button:not(:disabled)';
 el.querySelector(focus)?.focus({preventScroll:true});
}

function renderAtlasViewer(config){
 const ending=finalDispatch?.viewingMap?finalDispatch.report:null;
 return `<section class="local-dialog local-theatre-viewer">
  <header><h2>${ending?'战役终局地图':'战区态势图'}</h2>${btn(ending?'返回总电报':'返回播报','theatre-return')}</header>
  <div class="local-atlas-viewport" tabindex="0" aria-label="战区地图，可拖动或使用方向键平移">
   <div class="local-atlas-sheet">${ending?WarLocalTheatreMap.renderEnding(ending.id):WarLocalTheatreMap.render(config)}</div>
  </div>
  <nav aria-label="地图缩放">${btn('−','theatre-zoom-out','aria-label="缩小地图"')}
   <output class="local-atlas-scale" aria-live="polite"></output>
   ${btn('＋','theatre-zoom-in','aria-label="继续放大地图"')}${btn('全图','theatre-fit')}
  </nav></section>`;
}
function sizeAtlas(zoom,anchor,initial=false){
 const viewport=root.querySelector('.local-atlas-viewport');
 if(!viewport)return;
 const svg=viewport.querySelector('svg'),bounds=viewport.getBoundingClientRect(),old=svg.getBoundingClientRect();
 const x=anchor?.x??bounds.width/2,y=anchor?.y??bounds.height/2;
 let fx=(bounds.left+x-old.left)/old.width,fy=(bounds.top+y-old.top)/old.height;
 const box=svg.viewBox.baseVal;
 if(initial){
  const target=svg.querySelector('[data-theatre-focus] circle');
  fx=target?Number(target.getAttribute('cx'))/box.width:.5;
  fy=target?Number(target.getAttribute('cy'))/box.height:.5;
 }
 atlasZoom=Math.max(1,Math.min(4,zoom));
 const scale=Math.min(viewport.clientWidth/box.width,viewport.clientHeight/box.height)*atlasZoom;
 const width=box.width*scale,height=box.height*scale;
 svg.style.width=width+'px';svg.style.height=height+'px';
 viewport.scrollTo(Math.max(0,width*fx-x),Math.max(0,height*fy-y));
 root.querySelector('.local-atlas-scale').textContent=Math.round(atlasZoom*100)+'%';
 root.querySelector('[data-local=theatre-zoom-out]').disabled=atlasZoom===1;
 root.querySelector('[data-local=theatre-zoom-in]').disabled=atlasZoom===4;
}
function bindAtlasViewer(){
 const viewport=root.querySelector('.local-atlas-viewport');
 sizeAtlas(atlasZoom,null,true);
 let pan=null;
 viewport.onpointerdown=e=>{
  if(e.pointerType==='touch'||e.button!==0)return;
  viewport.setPointerCapture(e.pointerId);
  pan={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
 };
 viewport.onpointermove=e=>{
  if(pan)viewport.scrollTo(pan.left+pan.x-e.clientX,pan.top+pan.y-e.clientY);
 };
 viewport.onlostpointercapture=()=>{pan=null;};
 viewport.addEventListener('wheel',e=>{
  if(!e.deltaY)return;
  e.preventDefault();
  const rect=viewport.getBoundingClientRect();
  sizeAtlas(atlasZoom-Math.sign(e.deltaY)*.25,{x:e.clientX-rect.left,y:e.clientY-rect.top});
 },{passive:false});
}
function briefingNavigation(){
 return `<header class="local-brief-navigation">${btn('返回选关','route')}<button data-music aria-haspopup="dialog">音乐</button>${btn('主菜单','home')}</header>`;
}
function renderBriefing(config,prepare,arriving){
 const location=[...new Set([...config.place.split(' · '),...(config.alternateHistory?['架空历史']:[])])].join(' · ');
 const map=`<figure class="local-route-preview local-report-map${config.id==='de-amiens'&&config.terrain.blocks?' local-paris-map':''}">
  ${scenarioMap(config,orderSites(config,b.s.germanOperation).map(n=>n.id))}<figcaption>战场要地</figcaption>
 </figure>`;
 const choices=prepare?`<h3>选择战前方案</h3><div class="local-choices" role="group" aria-label="战前资源分配">${config.choices.map(c=>
  `<button data-local="choice" data-value="${E(c.id)}" aria-pressed="${b.s.choice===c.id}" ${!draft&&b.s.choice?'disabled':''} class="${b.s.choice===c.id?'chosen':''}"><strong>${E(c.name)}${b.s.choice===c.id?' ✓':''}</strong><small>${E(c.detail)}</small></button>`).join('')}</div>`:'';
 const controls=(prepare?btn('进入作战','begin',b.s.choice?'':'disabled'):btn('返回作战','resume'))+btn('回看战局播报','replay');
 return `<div class="local-brief${arriving?' local-brief-arriving':''}">
  ${briefingNavigation()}
  <small>${E(location)}</small>
  <h1>${E(config.title)}</h1><p class="local-brief-date">${E(config.date)}</p>
  <div class="local-brief-opening">${map}${renderTacticalOrders(config,prepare)}</div>
  <section class="local-tactical-brief">${terrainLegend(config)}${renderBriefStocks(config)}</section>
  ${choices}
  ${draft?`<p class="local-commit-note" role="status">${b.s.choice?'方案可改选。开局暂停，可以先下令。':'先选一个方案，再点「进入作战」。'}${lastPersisted?'进入后替换当前战局，成绩与成长保留。可先备份原战局。':''}</p>`:''}
  <footer>${controls}${draft&&lastPersisted?btn('备份原战局','export-original'):''}</footer>
 </div>`;
}
function renderPrologue(config){
 const {sender,paragraphs}=WarLocalCampaignStory.prologue(b,config);
 const timeline=config.alternateHistory?'架空历史':'历史背景 · 剧情改编';
 const readingTime=(line,minimum,perCharacter)=>Math.max(minimum,Array.from(line).length*perCharacter);
 let readAt=500;
 const lines=paragraphs.map((line,i)=>{
  const html=`<p class="local-brief-line" style="--read-at:${readAt}ms">${E(line)}</p>`;
  readAt+=i===paragraphs.length-1?readingTime(line,9500,200):readingTime(line,6000,220);
  return html;
 }).join('');
 const fadeAt=readAt,fadeDuration=950;
 const playback=staticIntro?'':` data-prologue-duration="${fadeAt+fadeDuration}" style="--opening-fade-at:${fadeAt}ms;--opening-fade:${fadeDuration}ms"`;
 return `<div class="local-brief local-prologue${staticIntro?'':' local-intro'}"${playback}>
  ${briefingNavigation()}
  <div class="local-prologue-grid">
   <section class="local-prologue-story">
    <small>${E(config.date)} · ${timeline}</small>
    <h1>战局播报</h1>
    <p class="local-prologue-sender">${E(sender)}</p>
    ${lines}
   </section>
   <div class="local-strategic-map">${WarLocalTheatreMap.render(config)}${btn('放大地图','theatre-expand','aria-haspopup="dialog"')}</div>
  </div>
  <footer>${btn(staticIntro?'继续到前线电报':'跳到前线电报','skip')}${staticIntro?'':btn('停留阅读','static')}</footer>
 </div>`;
}
function renderTacticalOrders(config,prepare){
 const status=b.status();
 const instructions=prepare?config.brief[1]:'';
 const limits=status.requirementsLabel||config.constraints;
 const wire=prepare?WarLocalCampaignStory.dispatch(b,config):null;
 const situation=wire?[wire.recap,wire.paragraphs.at(-1)].filter(Boolean).map(line=>`<p class="local-wire-situation">${E(line)}</p>`).join(''):'';
 const orders=instructions?`<div class="local-mission-orders"><b>作战命令</b><p>${E(instructions)}</p></div>`:
  `<ul>${status.objectives.map(goal=>`<li>${E(goal.label)} · ${E(goal.value)}</li>`).join('')}</ul>`;
 return `<section class="local-wire local-orders-wire" aria-label="前线电报" tabindex="-1">
  <header><b>前线电报</b><small>${wire?E(wire.sender):'当前任务'}</small></header>
  ${situation}${orders}
  <p class="local-constraints">${E(limits)}</p>
 </section>`;
}
function renderResourceCosts(config){
 const supplyRows=[
  ['安全补员','受损分队在连通补给点附近安全停驻时，每作战秒消耗 0.012 军需。'],
  ['炮兵补弹','安全停驻时补 1 发消耗 1 军需。'],
  ['前线支援','空中侦察 6、烟幕掩护 8、野战救护 10 军需，每场各限一次。']
 ];
 if(config.id==='de-michael')supplyRows.push(['前送军需','工兵在后方装一车消耗 20 军需。']);
 const engineeringRows=[['筑垒','每处 12 工程物资，基础用时 40 秒。']];
 if(config.facilities.some(site=>site.kind==='bridge'))engineeringRows.push(['抢修桥梁','每座 20 工程物资，基础用时 45 秒。']);
 if(config.sabotageCost)engineeringRows.push(['爆破储弹所',`每处 ${config.sabotageCost} 工程物资。`]);
 if(config.id==='de-cambrai')engineeringRows.push(['修复搁浅坦克','每辆 20 工程物资。']);
 if(config.id==='de-lys')engineeringRows.push(['切断信号哨','每处 15 工程物资。']);
 return `<div class="local-resource-details">${[['军需',b.s.supplies,supplyRows],['工程物资',b.s.spares,engineeringRows]].map(([label,amount,rows])=>
  `<section><h3>${label} <b>${Math.floor(amount)}</b></h3><dl>${rows.map(([use,description])=>`<div><dt>${use}</dt><dd>${description}</dd></div>`).join('')}</dl></section>`
 ).join('')}</div>`;
}
function renderBriefStocks(config){
 return `<details class="local-resource-note"><summary>库存说明 · 军需 ${Math.floor(b.s.supplies)} · 工程物资 ${Math.floor(b.s.spares)}</summary>${renderResourceCosts(config)}</details>`;
}
function renderParisDebrief(){
 const a=b.operationRules.parisAssessment(b),score=b.s.score;
 const grade=score>=90?'A':score>=75?'B':'C',recorded=b.s.parisScoreVersion===1;
 const force=a.lost===0?'各分队均已归建。':`有 ${a.lost} 支分队未能归建。`;
 const condition=a.strength>=85?'主力仍有余力。':a.strength>=65?'部队需要补员。':'归建部队急需休整。';
 const rows=[
  ['任务完成','巴黎枢纽与海峡撤运站连通，两波反击均已击退。',60,60],
  ['保全分队',`归建 ${a.survivors} 支，损失 ${a.lost} 支`,a.preservation,20],
  ['部队战备',`归建分队平均剩余兵力 ${a.strength}%`,a.readiness,15],
  ['补给覆盖',`结算时 ${a.supplied} / ${a.survivors} 支分队在补给范围内`,a.logistics,5]
 ];
 return `<article class="local-dialog local-paris-debrief">
  <small>${E(b.config.title)} · 战后结算</small><h1>西线战役告捷</h1>
  <header class="local-assessment-head"><strong aria-label="评价 ${grade}">${grade}</strong><div><b>${score} 分 · ${recorded?'本次指挥评价':'原存档评价'}</b><p>${force}${condition}</p></div></header>
  <dl class="local-assessment-lines">${rows.map(([label,detail,points,max])=>`<div><dt>${label}</dt><dd>${detail}</dd>${recorded?`<dd class="local-points">${points} / ${max}</dd>`:''}</div>`).join('')}</dl>
  <p class="local-assessment-time">作战用时 ${clock(b.s.t)} · 历史最佳 ${b.s.career.missions[b.s.scenario].best} 分</p>
  <footer>${btn('返回选关','route')}${finalTelegramButton(WarLocalCampaignStory.victoryEnding(b))}${btn('重新挑战本关','retry')}${btn('导出战役备份','export')}${btn('返回主菜单','home')}</footer></article>`;
}
function renderRewardChoices(record,claimed){
 if(claimed){
  const reward=b.rewardDefinition(record?.reward);
  return `<p class="local-reward-receipt">本关成长：<b>${E(reward?.title||'已领取')}</b>${reward?.detail?`<span>${E(reward.detail)}</span>`:''}</p>`;
 }
 const offers=b.offeredRewards();
 return `<h3>本关首次成长 · ${offers.length===3?'三选一':offers.length===2?'二选一':'领取成长'}</h3><p class="local-constraints">选择后在本国战役的新开局生效，每关可领一次。</p><div class="local-choices local-reward-choices">${offers.map(reward=>{
  const {id,title,detail,cap}=reward;
  const count=b.rewardCount(id);
  return btn(`<strong>${E(title)}</strong><small>${E(detail)}</small><small class="local-reward-rank">已累计 ${count} / ${cap} 级</small>`,'reward',`data-value="${E(id)}"`);
 }).join('')}</div>`;
}
function routeOutcome(progress,status){
 if(b.config.italy)return '<p class="local-route-complete">旧战局已归档。可返回法国主线选择关卡。</p>';
 const next=b.routeScenarios.find(c=>c.id===status.nextScenarioId);
 if(next){
  const missing=progress.find(row=>row.id===next.id).unmet.filter(id=>id!==b.s.scenario);
  const titles=missing.map(id=>b.routeScenarios.find(c=>c.id===id).title);
  const action=missing.length?`<p>解锁前还需完成 ${E(titles.join('、'))} 并领取成长。</p>`:btn('进入下一关','next',status.rewardClaimed?'':'disabled');
  return `<div class="local-next-stage"><small>${next.theatre?E(next.theatre)+' · ':''}下一关</small><strong>${E(next.title)}</strong>
   <details><summary>查看下关战况</summary>${WarLocalCampaignStory.dispatch(b,next).paragraphs.map(line=>'<p>'+E(line)+'</p>').join('')}</details>
   ${action}${!missing.length&&!status.rewardClaimed?'<small>先选择本关成长</small>':''}</div>`;
 }
 if(progress.every(row=>row.completed))return `<p class="local-route-complete">${countryName()}战役已完成。成长与成绩已保留。</p>`;
 return '<p class="local-route-complete">本战线已完成，可从选关进入另一战线。</p>';
}
const tankOutline='M -5.2 0 A 5.2 2.7 0 1 0 5.2 0 A 5.2 2.7 0 1 0 -5.2 0 Z';
const tankBadge=new Path2D(tankOutline), tankStrokeWidth=.95;
const roleSymbol={infantry:'⚑',artillery:'✹',engineer:'⚒',cavalry:'♞',tank:'<svg class="local-tank-glyph" viewBox="-10 -7 20 14" width="20" height="14"><path fill="none" stroke="currentColor" stroke-width="'+tankStrokeWidth+'" d="'+tankOutline+'"/></svg>'},commandLabels={context:'移动 / 攻击',move:'机动',attack:'进攻',defend:'防守',recon:'侦察',support:'跟随支援',bombard:'定点炮击','garrison-house':'驻守房屋','garrison-trench':'进入战壕',repair:'修桥 / 筑垒'};
function meterMarkup(kind,label){return `<span class="local-meter local-${kind}"><span>${label}</span><span class="local-meter-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><span></span></span><b></b></span>`;}
function updateMeter(el,value){value=Math.max(0,Math.min(100,value));el.querySelector('.local-meter-track').setAttribute('aria-valuenow',Math.floor(value));el.querySelector('.local-meter-track > span').style.width=value+'%';el.querySelector('b').textContent=Math.floor(value)+'%';el.classList.toggle('low',value<30);}
function lossLabel(loss){return loss<0.1?'不足 0.1 点':`−${Math.round(loss*10)/10} 点`;}
function carriedObjective(u) {
 if(u.lodzColumn&&u.side==='FR')return {mark:'归',name:'被围原纵队',order:'在北方接应区归队'};
 const op=b.s.germanOperation;
 if(!op||u.side!=='FR')return null;
 if(u.germanEnvoy&&op.talks!=='delivered')return {mark:'使',name:envoyName(),order:op.talks==='return'?'送回后方':surveyTeam()?'护送到接应站':'护送到谈判点'};
 if(b.config.operationIndex===1){
  const route=['north','south'].find(id=>op.reports[id]===u.id);
  if(route)return {mark:'图',name:(route==='north'?'北哨':'南哨')+'路线图',order:'运回后方'};
 }
 if(b.config.operationIndex===5&&op.cargo.includes(u.id))return {mark:'运',name:'前线军需',order:'送至已控制的终点'};
 return null;
}
function unitFacts(u,connected){
 const state=b.commandState(u),load=carriedObjective(u);
 const supplyStatus=u.role==='artillery'&&u.ammo<1?b.artilleryResupplyStatus(u,connected):'';
 const justFired=!!supplyStatus&&b.s.shots.some(shot=>shot.kind==='shell'&&shot.unitId===u.id);
 if(state.status==='炮弹不足')state.status=justFired?'刚开火 · 库存 0':supplyStatus;
 return {...state,load,supplyStatus,hits:b.recentDamage(u),hp:u.hp,supply:u.supply*100,terrain:{open:'开阔地',town:'城镇',forest:'林地',hill:'丘陵',mountain:'山地',lake:'湖泊'}[b.ground(u)]};
}
function renderRoster(connected){const roster=$('localRoster'),units=b.units('FR'),ids=new Set(units.map(u=>String(u.id)));for(const el of [...roster.children])if(!ids.has(el.dataset.value))el.remove();for(const u of units){let el=roster.querySelector(`[data-value="${u.id}"]`);if(!el){el=document.createElement('button');el.className='local-unit-row';el.dataset.local='unit';el.dataset.value=u.id;el.innerHTML=`<span class="local-role" aria-hidden="true">${roleSymbol[u.role]}</span><span class="local-unit-content"><strong>${unitLabel(u)}</strong><small class="local-unit-status"></small><small class="local-unit-hit" hidden></small>${meterMarkup('hp','兵力')}</span>`;roster.append(el);}const f=unitFacts(u,connected);el.classList.toggle('selected',selected.has(u.id));el.setAttribute('aria-pressed',String(selected.has(u.id)));el.setAttribute('aria-label',`${unitLabel(u)}，兵力${Math.floor(u.hp)}%，${f.status}`);el.title=f.label+' · '+f.status;const status=el.querySelector('.local-unit-status');status.textContent=f.load?f.load.name+' · '+f.status:f.status;status.classList.toggle('blocked',f.blocked);
 const hit=el.querySelector('.local-unit-hit');
 hit.hidden=!f.hits.length;hit.textContent=f.hits.map(h=>h.kind+' 受损').join(' · ');
 if(f.hits.length)el.setAttribute('aria-label',el.getAttribute('aria-label')+'，'+hit.textContent);
 updateMeter(el.querySelector('.local-hp'),u.hp);}}
function renderSelection(us,connected){const panel=$('localSelection'),key=us.map(u=>u.id).join(',');if(panel.dataset.selection!==key){panel.dataset.selection=key;panel.innerHTML=us.length?`<div class="local-selection-heading"><h2>${us.length===1?unitLabel(us[0]):'已选 '+us.length+' 支分队'}</h2><small>当前战备</small></div>${us.length>1?`<div class="local-formation-summary">${meterMarkup('hp','平均兵力')}<p>${Object.keys(roles).filter(role=>us.some(u=>u.role===role)).map(role=>roles[role].name+' '+us.filter(u=>u.role===role).length).join('　')}</p></div>`:''}<div class="local-unit-details">${us.map(u=>`<${us.length>1?'details':'section'} data-detail-unit="${u.id}" ${us.length>1?'open':''}><${us.length>1?'summary':'h3'}>${unitLabel(u)}<small class="local-detail-status"></small></${us.length>1?'summary':'h3'}><div class="local-unit-metrics">${meterMarkup('hp','兵力')}${meterMarkup('supply','补给')}</div><dl class="local-unit-facts"></dl>${u.role==='artillery'?'<p class="local-ammo-note" hidden></p>':''}</${us.length>1?'details':'section'}>`).join('')}</div>`:'<h2>部队详情</h2><p class="local-empty-selection">先点己方军标，再点下方命令和目标。<br>也可右键移动或攻击。</p>';}
 if(us.length>1){updateMeter(panel.querySelector('.local-formation-summary .local-hp'),us.reduce((v,u)=>v+u.hp,0)/us.length);}
 for(const u of us){const el=panel.querySelector(`[data-detail-unit="${u.id}"]`),f=unitFacts(u,connected),status=el.querySelector('.local-detail-status');status.textContent=f.load?f.load.name+' · '+f.status:f.status;status.classList.toggle('blocked',f.blocked);for(const kind of ['hp','supply'])updateMeter(el.querySelector('.local-'+kind),f[kind]);const facts=[['命令',f.label],['地形',f.terrain]];
 if(u.leavingHouse||u.garrison?.arrived){
  const house=!!u.leavingHouse||u.garrison.kind==='house';
  facts.push(['驻防效果',house?'地面交火伤害 −35% · 炮击伤害 −80% · 仍受压制 · 撤出需 12 秒':'地面交火伤害 −15% · 可立即撤出']);
 }
 if(f.load)facts.push([u.lodzColumn?'归属':'携带',f.load.name],['目的地',f.load.order]);
 if(b.revisedFinale())facts.push(['本关职责',{infantry:'夺取补给站与指挥站',artillery:'压制阵地，装甲目标伤害较低',engineer:'停驻己方战壕，近距反装甲',cavalry:'使用侦察命令扩大视野，可控制观察哨',tank:'优先攻击可见的敌方装甲'}[u.role]]);
 if(f.hits.length)facts.push(['最近受击',f.hits.map(h=>h.kind+' '+lossLabel(h.loss)).join(' / ')]);
 else{const hit=b.lastDamage(u);if(hit)facts.push(['上次受击',clock(hit.at)+' '+hit.kind+' '+lossLabel(hit.loss)]);}
 if(f.terrain==='山地'){facts.push(['地形机动',(u.role==='artillery'?42:u.role==='cavalry'?40:60)+'% · 道路另计'],['地形掩护','所受伤害×0.68'],['地形观察','范围+25% · 视线受山体遮挡']);}if(u.role==='artillery'){facts.push(['炮弹库存',Math.floor(u.ammo)+' 发'],['炮位',u.deployed>=8?'已展开':Math.floor(u.deployed)+' / 8 秒'],['装填',u.cooldown>0?Math.ceil(u.cooldown)+' 秒':u.ammo<1?'缺弹':'就绪'],['射程','70—310']);if(f.supplyStatus)facts.push(['补弹',f.supplyStatus]);if(u.mode==='bombard'&&u.target)facts.push(['目标距离',Math.round(Math.hypot(u.x-u.target.x,u.y-u.target.y))]);}if(u.role==='tank'){facts.push(['定位','突破与直射支援'],['地形限制','山地、湖泊与浅滩不可通行'],['射程',String(roles.tank.range)]);}if(u.role==='engineer'&&b.config.missionType==='raid'){const job=b.config.sabotageTargets.map(id=>({node:b.node(id),job:b.s.operation.sabotage[id]})).find(x=>Math.hypot(x.node.x-u.x,x.node.y-u.y)<58&&!x.job.done);if(job)facts.push(['爆破进度',Math.floor(job.job.progress/b.config.sabotageSec*100)+'%']);}if(u.work)facts.push(['工程进度',Math.min(100,Math.floor(u.work.progress/(u.work.id==='trench'?40:45)*100))+'%']);el.querySelector('.local-unit-facts').innerHTML=facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${E(value)}</dd></div>`).join('');
 const note=el.querySelector('.local-ammo-note');
 if(note){note.hidden=!f.supplyStatus;note.textContent=f.supplyStatus?'补 1 发花 1 军需。补到的炮弹若立刻打出，库存仍显示 0 发。':'';}}
 $('localCommandHint').textContent=orderPrompt(us);
 canvas.classList.toggle('local-aiming',aiming);
 const sites=root.querySelector('[data-local=sites]');
 sites.setAttribute('aria-pressed',String(showSites));
 sites.hidden=!orderSites(b.config,b.s.germanOperation).length;
}
function resetBattleView(){cancelService();aiming=false;showSites=true;earnedAtStart=new Set(WarLocalCampaignStory.endings(b).map(report=>report.id));finalDispatch=null;dispatchRecap=WarLocalCampaignStory.dispatch(b).recap;heardOrder='';effects.reset(b.s.shots);selected.clear();mode='context';heardNotice='';heardShots=new Set();running=false;speed=1;acc=0;lastSave=b.s.t;camera={x:0,y:0,w:1000,h:700};if(root){root.dataset.mission=b.s.scenario;root.dataset.country=b.config.flag||b.route;const fieldName=b.config.fieldName||countryName();root.setAttribute('aria-label',fieldName+'局部作战指挥部');$('localNation').textContent=fieldName+' · 局部战役';$('localEnemyName').textContent=b.config.enemyName||'德军';$('localSaveStatus').textContent=saveMessage||'尚未开始';$('localRoster').innerHTML='';$('localSelection').removeAttribute('data-selection');$('localNotice').textContent='';canvas.setAttribute('aria-label',b.config.title+'。点军标选兵，点命令再点目标，或直接右键下令。');clearTimeout(noticeTimer);drawTerrain(base.getContext('2d'));}}
function replaceBattle(next,screen='intro'){const previous=b;b=next;if(!save()){b=previous;return false;}resetBattleView();overlay=screen;staticIntro=false;render();return true;}
function routeYears(){const years=b.routeScenarios.map(c=>String(c.date).match(/\d{4}/)?.[0]).filter(Boolean);return years.length?years[0]+'—'+years.at(-1):'';}
function renderRoutePicker(){
 const progress=b.routeProgress(),stage=progress.find(c=>c.id===routeSelection)||progress.find(c=>c.current)||progress.find(c=>c.unlocked&&!c.completed)||progress[0];
 const byId=new Map(b.routeScenarios.map(cfg=>[cfg.id,cfg])),latest=byId.get(stage.id);
 const oldField=stage.current&&lastPersisted&&(latest.title!==b.config.title||
  latest.terrainRevision!==b.config.terrainRevision||latest.finaleRevision!==b.config.finaleRevision);
 const cfg=oldField?b.config:latest,number=cfg.chapter??progress.indexOf(stage)+1;
 const preview=oldField?b:Battle.create(b.s.career,cfg.id),army=preview.units('FR'),stocks=preview.status();
 const kinds={breakthrough:'纵深突破',escort:'撤离掩护',defense:'防御与轮换',raid:'山地破袭',encirclement:'步坦合围'};
 const kind=cfg.kindLabel||kinds[cfg.missionType]||'夺取与守备';
 const isSaved=!!lastPersisted,canContinue=stage.current&&(isSaved||b.s.phase!=='briefing');
 const status=entry=>{
  if(entry.current&&isSaved)return entry.completed?'当前战局 · 已通关':'当前战局';
  return entry.completed?'已通关':entry.unlocked?'可挑战':'未解锁';
 };
 const chapter=(entry,index)=>{
  const scene=entry.current&&isSaved?b.config:byId.get(entry.id),selected=entry.id===stage.id;
  return `<button class="local-chapter ${selected?'selected':''} ${!entry.unlocked?'locked':''}" data-local="stage-preview" data-value="${entry.id}" aria-pressed="${selected}" aria-controls="localStagePreview">
   <b class="local-chapter-number">${String(scene.chapter??index+1).padStart(2,'0')}</b>
   <span class="local-chapter-title"><strong>${E(scene.title)}</strong><small>${E(scene.date)}</small></span>
   <small class="local-chapter-state">${status(entry)}</small>
  </button>`;
 };
 const german=b.route==='DE';
 const groups=fronts.map(front=>({front,entries:progress.filter(entry=>pickerFront(byId.get(entry.id))===front)}));
 const frontControls=german?`<div class="local-front-switch" role="group" aria-label="战线">${groups.map(({front,entries})=>{
  const won=entries.filter(entry=>entry.completed).length;
  const state=won===entries.length?'已完成 · ':'';
  return btn(`<span>${front}</span><small aria-label="${state||'已通关 '}${won} / ${entries.length} 关">${state}${won}/${entries.length}</small>`,
   'stage-front',`data-value="${front}" aria-pressed="${pickerFront(latest)===front}"`);
 }).join('')}</div>`:`<p class="local-route-progress">${progress.every(entry=>entry.completed)?'已完成':'已通关'} <b>${progress.filter(entry=>entry.completed).length} / ${progress.length}</b></p>`;
 const navigation=german?groups.map(({front,entries})=>
  `<nav class="local-chapter-list" aria-label="${front}关卡" ${pickerFront(latest)===front?'':'hidden'}>${entries.map(chapter).join('')}</nav>`).join(''):
  `<nav class="local-chapter-list" aria-label="法国战役关卡">${progress.map(chapter).join('')}</nav>`;
 const wire=WarLocalCampaignStory.dispatch(b,cfg);
 const missing=stage.unmet.map(id=>byId.get(id).title);
 const growthNote=stage.reward?' · 成长已领取':preview.isParisFinale()?'':' · 成长待选';
 const record=stage.completed?`<p class="local-picker-record">最佳 ${stage.best} 分${growthNote}</p>`:'';
 const description=!stage.unlocked?`完成 ${E(missing.join('、'))} 并领取成长后解锁。`:oldField?'继续沿用当前战局。重玩将采用新版。':canContinue?'继续保留当前进度。':'进入作战前可取消。';
 const primary=canContinue?btn(['won','lost'].includes(b.s.phase)?'查看当前结算':'继续当前战局','stage',`data-value="${stage.id}"`):
  btn(stage.unlocked?'查看战前简报':'尚未解锁','stage-prepare',`data-value="${stage.id}" ${stage.unlocked?'':'disabled'}`);
 return `<div class="local-dialog local-route-dialog local-route-picker">
  <header class="local-picker-header">
   <div><small>${countryName()}战役 · ${german?'架空历史':E(routeYears())}</small><h1>选择关卡</h1></div>
   <nav>${btn(routeFromHome?(returnToCampaignMode?'返回国家选择':'返回主菜单'):'返回当前战局','route-back')}<button data-music aria-haspopup="dialog">音乐</button>${!routeFromHome?btn('主菜单','home'):''}</nav>
  </header>
  <div class="local-picker-body">
   <aside class="local-picker-index">${b.config.italy&&lastPersisted?btn('皮亚韦河 · 读取旧战局','stage','data-value="piave-crossing"'):''}${frontControls}${navigation}${finalTelegramButton(WarLocalCampaignStory.endings(b).find(report=>report.missionId==='piave-crossing'))}</aside>
   <section class="local-stage-preview" id="localStagePreview" aria-label="关卡详情" tabindex="0">
    <div class="local-stage-heading">
     <small>${(cfg.theatre?E(cfg.theatre)+' · ':'')+'第 '+number+' 关'} · ${E(cfg.date)}</small>
     <h2>${E(cfg.title)}</h2>
     <p>${E(cfg.place)}</p>
    </div>
    <figure class="local-picker-map">${scenarioMap(cfg)}<figcaption>${E(kind)}</figcaption></figure>
    ${terrainLegend(cfg)}
    ${WarLocalCampaignStory.historicalNote(cfg)?'<details class="local-history-note"><summary>历史原型</summary><p>'+E(WarLocalCampaignStory.historicalNote(cfg))+'</p></details>':''}
    <div class="local-stage-dossier">
     <section class="local-picker-background"><h3>战况</h3>${wire.paragraphs.map(line=>'<p>'+E(line)+'</p>').join('')}</section>
     <section class="local-picker-muster">
      <h3>${oldField?'当前兵力':'预设兵力'}</h3>
      <div class="local-starting-force">${Object.entries(roles).map(([role,spec])=>{
       const count=army.filter(u=>u.role===role).length;
       return count?`<span><i aria-hidden="true">${roleSymbol[role]}</i>${spec.name}<b>${count}</b></span>`:'';
      }).join('')}</div>
      <p class="local-force-note">${oldField?'现有':'开局'}军需 <b>${stocks.supplies}</b> · 工程物资 <b>${stocks.spares}</b></p>
      ${record}
     </section>
    </div>
   </section>
  </div>
  <footer class="local-picker-footer">
   <small>${description}</small><div>${primary}${finalTelegramButton(WarLocalCampaignStory.endings(b).find(report=>report.missionId===stage.id))}${canContinue?btn('重新挑战本关','stage-retry',`data-value="${stage.id}"`):''}</div>
  </footer>
 </div>`;
}
function terrainLegend(cfg){const t=cfg.terrain,items=[['forest','林地 · 掩护与视线遮挡'],['hill','坡地 · 远眺与慢行'],['town','村镇 · 防御掩护']];if(cfg.trenchBands)items.push(['trench','连续战壕 · 正面掩护']);if(t.blocks?.length)items.push(['urban',cfg.id==='de-amiens'?'街区 · 房屋可驻守':'街区 · 遮蔽视线与掩护']);if(t.mountains?.length)items.push(['mountain','山地 · 慢行、掩护与视线遮挡']);if(t.lakes?.length)items.push(['lake','湖泊 · 不可通行']);return `<div class="local-terrain-key" aria-label="战场地形">${items.filter(([kind])=>kind==='forest'?t.forests.length:kind==='hill'?t.hills.length:kind==='town'?t.towns.length:true).map(([kind,label])=>`<span><i class="terrain-${kind}" aria-hidden="true"></i>${label}</span>`).join('')}</div>`;}
// Printed map features are shared by the briefing and the cached battle canvas.
const sideFieldCache=new WeakMap();
function sideFieldLayers(config){
 if(!config.sideAction&&!config.eastMission&&!config.terrain.blocks?.length)return [];
 if(sideFieldCache.has(config))return sideFieldCache.get(config);
 const layers=[];
 const add=(path,paint,lineWidth=0)=>{if(path)layers.push({path,paint,lineWidth});};
 if(config.eastMission==='lodz'){
  const {x,y}=config.facilities.find(n=>n.id==='rear'),r=config.musterRadius;
  const ring='M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0';
  add(ring,'#4b796629');add(ring,'#456f62',2.2);
 }else if(config.eastMission==='naroch'){
  for(const {x,y,rx,ry} of config.thawLowlands){
   const margin='M'+(x-rx)+' '+y+'a'+rx+' '+ry+' 0 1 0 '+(2*rx)+' 0a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0';
   add(margin,'#79a5a62e');add(margin,'#668788',1.6);
  }
 }else if(config.terrain.blocks?.length){
  let masonry='',shade='',tile='',slate='',lit='',ridges='';
  const rect=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z';
  function house(x,y,w,h,dark,vertical){
   const corner=Math.max(2,Math.round(Math.min(w,h)*.29));
   shade+=rect(x+2,y+3,w,h);
   if(dark)slate+=rect(x,y,w,h);else tile+=rect(x,y,w,h);
   const start='M'+x+' '+y;
   if(vertical){
    const mid=Math.round(w/2);
    lit+=start+'l'+mid+' '+corner+'v'+(h-2*corner)+'l-'+mid+' '+corner+'Z';
    ridges+='M'+(x+mid)+' '+(y+corner)+'v'+(h-2*corner);
   }else{
    const mid=Math.round(h/2);
    lit+=start+'h'+w+'l-'+corner+' '+mid+'h-'+(w-2*corner)+'Z';
    ridges+='M'+(x+corner)+' '+(y+mid)+'h'+(w-2*corner);
   }
  }
  for(const {x,y,w,h} of config.terrain.blocks||[])masonry+=rect(x,y,w,h);
  for(const roof of L.houseRoofs(config))house(roof.left,roof.top,roof.w,roof.h,roof.dark,roof.vertical);
  add(masonry,'#b3a48e');add(shade,'#786f60');add(tile,'#a38771');add(slate,'#838784');
  add(lit,'#e8d6af55');add(ridges,'#d5c4a7',.85);
 }else if(config.trenchBands){
  for(const band of config.trenchBands){
   const {x,from,to}=band,sign=band.side==='FR'?-1:1;
   let trench='M'+x+' '+from,boards='',steps='';
   for(let y=from;y<to;y+=24){
    const bottom=Math.min(to,y+24),mid=Math.min(bottom,y+12),ledge=x+sign*7;
    trench+='V'+mid+'H'+ledge+'V'+bottom+'H'+x;
    boards+='M'+(x-2)+' '+(y+5)+'h4';
    if((y-from)%96===0)steps+='M'+x+' '+y+'h'+sign*21+'v12h'+sign*13;
   }
   add(steps,'#897b61',4);add(trench,'#a38c68',14);add(trench,'#e2ca9e',9);
   add(trench,'#514b3c',5);add(boards,'#b29772',1.6);
  }
 }
 sideFieldCache.set(config,layers);
 return layers;
}
function fieldSvg(config){
 return sideFieldLayers(config).map(({path,paint,lineWidth})=>lineWidth
  ?'<path d="'+path+'" fill="none" stroke="'+paint+'" stroke-width="'+lineWidth+'"/>'
  :'<path d="'+path+'" fill="'+paint+'"/>').join('');
}
function paintSideField(ctx,config){
 for(const {path,paint,lineWidth} of sideFieldLayers(config)){
  const geometry=new Path2D(path);
  if(lineWidth){ctx.strokeStyle=paint;ctx.lineWidth=lineWidth;ctx.stroke(geometry);}
  else{ctx.fillStyle=paint;ctx.fill(geometry);}
 }
}
function briefSite(cfg,n,focus){
 const parisHub=cfg.id==='de-amiens'&&cfg.tacticalRevision>=4&&n.id==='station';
 const symbol=parisHub
  ? `<g transform="translate(${n.x} ${n.y})"><rect x="-22" y="-16" width="44" height="32" rx="3" fill="#324b43" stroke="#f4e4bb" stroke-width="4"/><path d="M-15 -5L0 -11L15 -5M-12 -4V7H12V-4M-4 -2V7M4 -2V7" fill="none" stroke="#f4e4bb" stroke-width="3"/></g>`
  : `<circle cx="${n.x}" cy="${n.y}" r="${n.kind==='station'?18:11}" fill="${n.kind==='base'?'#315d55':'#716044'}" stroke="#f5e8c1" stroke-width="3"/>`;
 if(focus.includes(n.id))return symbol;
 if(focus.length||!parisHub&&!((cfg.german||cfg.italy)&&['north','south','rear'].includes(n.id)))return symbol;
 return symbol+`<text x="${n.x}" y="${n.y-26}" text-anchor="middle" fill="#202e27" stroke="#e7dec7" stroke-width="5" paint-order="stroke" font-size="${parisHub?33:28}"${parisHub?' font-weight="bold"':''}>${E(n.name)}</text>`;
}
function scenarioMap(cfg,focus=[]){const t=cfg.terrain,pts=path=>path.map(p=>p.join(',')).join(' '),ellipse=(e,fill)=>`<ellipse cx="${e.x}" cy="${e.y}" rx="${e.rx}" ry="${e.ry}" fill="${fill}"/>`;return `<svg viewBox="0 0 1000 700" role="img" aria-label="${E(cfg.title)}地形简图"><rect width="1000" height="700" fill="${cfg.landscapeStyle==='river-valley'?'#aeb899':cfg.landscapeStyle==='chalk-front'?'#cbbb9b':'#b8b89c'}"/>${t.hills.map(h=>ellipse(h,'#a19878')).join('')}${(t.mountains||[]).map(h=>`<g data-terrain="mountain">${ellipse(h,'#7a7b72')}<path d="M${h.x-h.rx*.5} ${h.y+h.ry*.4} L${h.x} ${h.y-h.ry*.55} L${h.x+h.rx*.45} ${h.y+h.ry*.3}" fill="none" stroke="#d6cdb0" stroke-width="6"/></g>`).join('')}${t.forests.map(f=>ellipse(f,'#698266')).join('')}${cfg.riverEnabled!==false?'<path d="M500 0 V700" stroke="#8ca9a2" stroke-width="35"/>':''}${(t.lakes||[]).map(l=>`<g data-terrain="lake">${ellipse(l,'#73989c')}</g>`).join('')}${t.roads.map(r=>`<polyline points="${pts(r)}" fill="none" stroke="#ded0a6" stroke-width="10"/>`).join('')}${(cfg.terrain.blocks?[]:t.towns).map(town=>`<rect x="${town.x-town.rx*.55}" y="${town.y-town.ry*.55}" width="${town.rx*1.1}" height="${town.ry*1.1}" fill="#817158" stroke="#e0cba5" stroke-width="3"/>`).join('')}${cfg.id==='de-amiens'&&t.blocks?`<polyline data-terrain="railway" fill="none" stroke="#57564c" stroke-width="3" stroke-dasharray="8 5" points="${pts(cfg.railway)}"/>`:''}${fieldSvg(cfg)}${cfg.facilities.map(n=>briefSite(cfg,n,focus)).join('')}${focusMap(cfg,focus)}</svg>`;}
function focusMap(cfg,focus){
 return focus.map((id,i)=>{
  const n=cfg.facilities.find(site=>site.id===id)||cfg.exits?.find(site=>site.id===id);
  if(!n)return '';
  const anchor=n.x>740?'end':n.x<260?'start':'middle';
  const textY=n.y>545?n.y-45:n.y+66;
  return `<g class="local-film-mark" style="--beat:${i}">
   <circle cx="${n.x}" cy="${n.y}" r="23"/><circle class="local-film-pulse" cx="${n.x}" cy="${n.y}" r="29"/>
   <text x="${n.x}" y="${textY}" text-anchor="${anchor}">${E(n.name)}</text>
  </g>`;
 }).join('');
}
function nodeDetail(n){const effects={base:'补给源与撤退恢复点；失守则任务失败',bridge:'决定重装备通行，完好度至少60才可通车；工兵可修复',ford:'仅步兵、骑兵和工兵可徒涉；通过缓慢，可维持驮运通道',depot:'控制后提供前沿补给与补充',lookout:'控制后扩大245范围视野',station:'前沿补给点'};return n.name+'：'+(n.description||(b.config.sabotageTargets?.includes(n.id)?'工兵控制后执行爆破；每处20工程物资、20秒；附近有敌军时暂停':b.config.missionType==='defense'&&n.id==='station'?'前沿堡垒，阻挡敌军推进':b.config.missionType==='encirclement'&&['north','south'].includes(n.id)?'敌军补给站；同时切断两处可耗尽前线储备':effects[n.kind])||'战场设施，具体作用见本关目标')+(n.hp===null?'；当前状态未知':n.kind==='bridge'?'；完好度'+Math.round(n.hp)+'%':'')+(n.stale?'（上次情报）':'');}
// Terrain is baked once per scenario. No per-frame noise or animated filter is needed.
function drawTerrain(c){const config=b.config||L.config,t=config.terrain;c.clearRect(0,0,1000,700);const palette=config.landscapeStyle==='river-valley'?['#c0bf9e','#a9b297','#a2ab91']:config.landscapeStyle==='chalk-front'?['#d2c4a5','#c6b99b','#b7ad94']:['#c5c1a4','#b8b79b','#b3b298'],paper=c.createLinearGradient(0,0,1000,700);paper.addColorStop(0,palette[0]);paper.addColorStop(.55,palette[1]);paper.addColorStop(1,palette[2]);c.fillStyle=paper;c.fillRect(0,0,1000,700);
 for(let i=0;i<600;i++){const x=(i*137)%1000,y=(i*199)%700;c.fillStyle=i%2?'#ded1a51a':'#596c4214';c.fillRect(x,y,16+(i%19),1);}
 if(config.landscapeStyle==='rail-country'){for(const [x,y,w,h] of [[210,280,90,60],[285,400,88,45],[750,430,76,65],[820,550,90,40]]){c.fillStyle='#d0c08d35';c.fillRect(x,y,w,h);c.strokeStyle='#797d5033';c.lineWidth=.6;for(let row=4;row<h;row+=6){c.beginPath();c.moveTo(x,y+row);c.lineTo(x+w,y+row);c.stroke();}}}if(config.landscapeStyle==='chalk-front'&&config.sideAction!=='city-hold'){for(let i=0;i<80;i++){const x=440+(i*53)%470,y=100+(i*79)%500;c.beginPath();c.ellipse(x,y,3+i%4,2+i%3,-.3,0,Math.PI*2);c.fillStyle='#82796035';c.fill();c.strokeStyle='#e4d6b15c';c.lineWidth=1;c.stroke();}}
 for(const h of t.hills){const shade=c.createRadialGradient(h.x-h.rx*.35,h.y-h.ry*.35,2,h.x,h.y,Math.max(h.rx,h.ry));shade.addColorStop(0,'#ece0ae8f');shade.addColorStop(.6,'#9a967b70');shade.addColorStop(1,'#78776008');c.fillStyle=shade;c.beginPath();c.ellipse(h.x,h.y,h.rx,h.ry,0,0,Math.PI*2);c.fill();for(let i=4;i>0;i--){c.beginPath();c.ellipse(h.x+(4-i)*3,h.y+(4-i)*2,h.rx*i/4,h.ry*i/4,0,0,Math.PI*2);c.strokeStyle='#756d4f38';c.lineWidth=.8;c.stroke();}}
 for(const h of t.mountains||[]){c.save();c.beginPath();c.ellipse(h.x,h.y,h.rx,h.ry,0,0,Math.PI*2);c.clip();const shade=c.createLinearGradient(h.x-h.rx,h.y-h.ry,h.x+h.rx,h.y+h.ry);shade.addColorStop(0,'#c4c0a8');shade.addColorStop(.48,'#9a9a8b');shade.addColorStop(1,'#626c66');c.fillStyle=shade;c.fillRect(h.x-h.rx,h.y-h.ry,h.rx*2,h.ry*2);for(let i=5;i>0;i--){c.beginPath();c.ellipse(h.x,h.y,h.rx*i/5,h.ry*i/5,0,0,Math.PI*2);c.strokeStyle='#4c585771';c.lineWidth=1;c.stroke();}for(let j=0;j<5;j++){const x=h.x+(j-2)*h.rx*.35,y=h.y+Math.sin(j*4)*h.ry*.2;c.fillStyle='#57666155';c.beginPath();c.moveTo(x-h.rx*.18,y+h.ry*.55);c.lineTo(x,y-h.ry*.5);c.lineTo(x+h.rx*.28,y+h.ry*.6);c.fill();c.strokeStyle='#eee3bfad';c.lineWidth=2;c.beginPath();c.moveTo(x-h.rx*.18,y+h.ry*.55);c.lineTo(x,y-h.ry*.5);c.lineTo(x+h.rx*.07,y-h.ry*.17);c.stroke();}c.restore();c.beginPath();c.ellipse(h.x,h.y,h.rx,h.ry,0,0,Math.PI*2);c.strokeStyle='#59686388';c.lineWidth=1;c.stroke();}
 for(const f of t.forests){c.save();c.beginPath();c.ellipse(f.x,f.y,f.rx,f.ry,0,0,Math.PI*2);c.clip();c.fillStyle='#768663';c.fillRect(f.x-f.rx,f.y-f.ry,f.rx*2,f.ry*2);for(let i=0;i<115;i++){const x=f.x+Math.sin(i*17)*f.rx,y=f.y+Math.cos(i*11)*f.ry;c.fillStyle=i%3?'#4e684b99':'#92a476b0';c.beginPath();c.arc(x,y,4+i%6,0,Math.PI*2);c.fill();c.fillStyle='#bcc09644';c.beginPath();c.arc(x-1.5,y-2,2+i%3,0,Math.PI*2);c.fill();}c.restore();}
 if(config.riverEnabled!==false){c.beginPath();for(let y=0;y<=700;y+=5){const x=b.riverX(y);if(!y)c.moveTo(x,y);else c.lineTo(x,y);}c.strokeStyle='#687e7470';c.lineWidth=43;c.stroke();c.strokeStyle='#7a9b9a';c.lineWidth=35;c.stroke();c.strokeStyle='#b7cac06b';c.lineWidth=18;c.stroke();}
 for(const l of t.lakes||[]){const water=c.createLinearGradient(l.x,l.y-l.ry,l.x,l.y+l.ry);water.addColorStop(0,'#819e9d');water.addColorStop(1,'#537f88');c.beginPath();c.ellipse(l.x,l.y,l.rx,l.ry,0,0,Math.PI*2);c.fillStyle=water;c.fill();c.strokeStyle='#d3d5b8';c.lineWidth=2;c.stroke();c.save();c.clip();for(let i=0;i<7;i++){const y=l.y-l.ry+i*l.ry/3;c.beginPath();c.moveTo(l.x-l.rx*.7,y);c.lineTo(l.x+l.rx*.6,y+3);c.strokeStyle='#d6e2c02a';c.lineWidth=1;c.stroke();}c.restore();}
 // Roads remain legible through forest and relief; their geometry is the simulation's road geometry.
 for(const r of t.roads){c.beginPath();r.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineJoin='round';c.lineCap='round';c.strokeStyle='#796f5466';c.lineWidth=11;c.stroke();c.strokeStyle='#ddcea9';c.lineWidth=6;c.stroke();c.strokeStyle='#b4a783';c.lineWidth=1;c.stroke();}c.lineCap='butt';
 c.strokeStyle='#4e524e';c.lineWidth=2;c.setLineDash([8,5]);c.beginPath();(config.railway||[]).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
 paintSideField(c,config);
 const roofs=L.houseRoofs(config);
 for(const [townIndex,town] of (t.blocks?[]:t.towns).entries()){
  c.fillStyle='#98866c40';c.beginPath();c.ellipse(town.x,town.y,town.rx,town.ry,0,0,Math.PI*2);c.fill();c.save();c.clip();
  for(const roof of roofs){
   if(roof.town!==townIndex)continue;
   const {left:x,top:y,w,h,index}=roof;
   c.fillStyle='#4f554b55';c.fillRect(x+2,y+6,w+3,h+3);
   c.fillStyle='#d7c8a6';c.fillRect(x,y,w,h);
   c.fillStyle=index%3?'#82715c':'#9c8368';c.fillRect(x-1,y-1,w+2,3);
   c.strokeStyle='#675e4a';c.lineWidth=.65;c.strokeRect(x,y,w,h);
  }
  c.restore();
 }
 c.fillStyle='#465644';c.font='11px sans-serif';c.textAlign='center';for(const label of config.labels||[])c.fillText(label.text,label.x,label.y);c.strokeStyle='#59624c55';c.lineWidth=1;c.strokeRect(8,8,984,684);c.fillStyle='#344c45';c.font='12px sans-serif';for(let i=0;i<5;i++)c.fillText(String.fromCharCode(65+i),100+i*200,22);for(let i=0;i<4;i++)c.fillText(i+1,15,100+i*160);c.textAlign='left';c.fillText('地形与部队为玩法缩放',24,680);c.fillRect(35,650,100,2);c.fillText('400 m',35,644);
}
function drawUnitBadge(c,u){c.fillStyle=u.side==='FR'?'#304f56':'#884d43';c.fillRect(u.x-10,u.y-7,20,14);c.strokeStyle='#e2d4aa';c.lineWidth=1;c.strokeRect(u.x-10,u.y-7,20,14);c.fillStyle='#f0e8cd';if(u.role==='tank'){c.save();c.translate(u.x,u.y);c.strokeStyle='#f0e8cd';c.lineWidth=tankStrokeWidth;c.stroke(tankBadge);c.restore();}else{c.textAlign='center';c.font='12px serif';c.fillText({infantry:'×',artillery:'●',engineer:'⌁',cavalry:'/'}[u.role]||'?',u.x,u.y+4);}c.fillStyle='#738d5f';c.fillRect(u.x-10,u.y+9,20*u.hp/100,2);if(u.side==='FR'&&b.route==='DE'){for(const [i,color] of ['#252823','#eee9d9','#ad5d4f'].entries()){c.fillStyle=color;c.fillRect(u.x-10,u.y-14+i*2,12,2);}}else if(u.side==='FR'&&(b.config.marne||u.contingent==='AU'||u.contingent==='CA')){
   // Compact coalition identifiers remain legible beside the other period counters.
   if(b.config.marne){c.fillStyle='#eadbc5';c.fillRect(u.x-10,u.y-14,12,6);c.fillStyle='#a05c55';for(let i=0;i<3;i++)c.fillRect(u.x-10,u.y-14+i*2,12,1);c.fillStyle='#455c72';c.fillRect(u.x-10,u.y-14,5,3);}
   else{c.fillStyle=u.contingent==='AU'?'#445e77':'#925d53';c.fillRect(u.x-10,u.y-15,12,7);c.fillStyle='#faf0dc';c.font='bold 6px sans-serif';c.textAlign='center';c.fillText(u.contingent,u.x-4,u.y-9);}
  }else if(u.side==='FR'){c.fillStyle=b.config.flag==='IT'?'#609376':'#65899d';c.fillRect(u.x-10,u.y-11,4,3);c.fillStyle='#eee9d9';c.fillRect(u.x-6,u.y-11,4,3);c.fillStyle='#ad5d4f';c.fillRect(u.x-2,u.y-11,4,3);}}
function drawCoverTargets(c,kind){
 c.save();
 c.lineWidth=1.5;
 for(const target of b.coverTargets(kind)){
  const full=target.used>=target.capacity;
  c.strokeStyle=full?'#dcc99a':'#edfbd4';
  c.fillStyle=full?'#332f2580':'#638e6d55';
  const w=kind==='house'?target.w:10, h=kind==='house'?target.h:42;
  c.save();c.translate(target.x,target.y);
  if(kind==='trench')c.rotate(target.face);
  c.fillRect(-w/2,-h/2,w,h);c.strokeRect(-w/2,-h/2,w,h);
  if(full){c.beginPath();c.moveTo(-w/2,h/2);c.lineTo(w/2,-h/2);c.stroke();}
  c.restore();
 }
 c.restore();
}
function drawGarrisonBadge(c,u){
 if(u.side!=='FR'||(!u.garrison?.arrived&&!u.leavingHouse))return;
 const x=u.x-13,y=u.y-3;
 c.save();
 c.fillStyle='#203c34';c.strokeStyle='#ebe3bc';c.lineWidth=1.3;
 c.beginPath();c.moveTo(x-3.8,y-3.5);c.lineTo(x+3.8,y-3.5);c.lineTo(x+3.8,y+.6);c.lineTo(x,y+4.5);c.lineTo(x-3.8,y+.6);c.closePath();c.fill();c.stroke();
 c.restore();
}
function draw(now=performance.now()){if(!ctx||root.hidden)return;view=b.view();const dpr=Math.min(2,window.devicePixelRatio||1),r=canvas.getBoundingClientRect(),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const scale=Math.min(w/camera.w,h/camera.h),ox=(w-camera.w*scale)/2,oy=(h-camera.h*scale)/2;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#263b39';ctx.fillRect(0,0,w,h);ctx.setTransform(scale,0,0,scale,ox-camera.x*scale,oy-camera.y*scale);ctx.drawImage(base,0,0);
 if(b.s.naroch?.thawed){
  ctx.fillStyle='#447f8e55';
  for(const zone of b.config.thawLowlands){
   ctx.beginPath();ctx.ellipse(zone.x,zone.y,zone.rx,zone.ry,0,0,Math.PI*2);ctx.fill();
  }
 }
 for(const t of b.s.trenches){if(t.fixedLine||t.owner==='DE'&&!view.explored[L.cell(t)])continue;ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.face);ctx.strokeStyle='#544533';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-5,-24);ctx.lineTo(-5,24);ctx.stroke();ctx.strokeStyle='#e0c79c';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
 const marked=showSites&&b.s.phase==='active'?orderSites(b.config,b.s.germanOperation):[];
 for(const n of view.nodes){ctx.fillStyle=n.owner==='FR'?'#356d69':n.owner==='DE'?'#9a5748':'#746f57';if(n.kind==='bridge'){ctx.save();ctx.translate(n.x,n.y);ctx.fillStyle=n.hp!==null&&n.hp<60?'#6b483d':'#b59d74';ctx.fillRect(-30,-10,60,20);ctx.strokeStyle='#554c3c';ctx.strokeRect(-30,-10,60,20);if(n.hp!==null&&n.hp<60){ctx.strokeStyle='#d4b899';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-8,-14);ctx.lineTo(8,14);ctx.moveTo(8,-14);ctx.lineTo(-8,14);ctx.stroke();}ctx.restore();}else{ctx.beginPath();ctx.arc(n.x,n.y,n.kind==='station'?15:11,0,7);ctx.fill();ctx.strokeStyle='#eee2b8';ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='#eee2b8';ctx.lineWidth=1.5;ctx.beginPath();if(n.kind==='station'){ctx.rect(n.x-8,n.y-5,16,10);ctx.moveTo(n.x-11,n.y-6);ctx.lineTo(n.x,n.y-12);ctx.lineTo(n.x+11,n.y-6);}else if(n.kind==='lookout'){ctx.moveTo(n.x,n.y-7);ctx.lineTo(n.x,n.y+7);ctx.moveTo(n.x,n.y-7);ctx.lineTo(n.x+7,n.y-4);ctx.lineTo(n.x,n.y);}else if(n.kind==='depot'){ctx.rect(n.x-6,n.y-5,12,11);ctx.moveTo(n.x-6,n.y-5);ctx.lineTo(n.x+6,n.y+6);}ctx.stroke();}if(marked.some(site=>site.id===n.id))continue;ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#e4ddc5';ctx.strokeText(n.name,n.x,n.y-22);ctx.fillStyle='#273d36';ctx.fillText(n.name,n.x,n.y-22);}
 const f=fog.getContext('2d');f.clearRect(0,0,50,35);const visible=new Set(view.visible);for(let i=0;i<view.explored.length;i++){if(visible.has(i))continue;f.fillStyle=view.explored[i]?'rgba(25,41,43,.38)':'rgba(25,41,43,.76)';f.fillRect(i%50,Math.floor(i/50),1,1);}ctx.drawImage(fog,0,0,1000,700);
 drawServices(ctx,scale/dpr);drawOrderSites(ctx,scale/dpr,marked);
 const targetKind=coverKind(mode);if(targetKind)drawCoverTargets(ctx,targetKind);
 // Briefed exit locations are known terrain objectives, never a source of hidden enemy status.
 for(const exit of b.s.phase==='briefing'?[]:b.config.exits||[]){ctx.save();ctx.fillStyle='#d6c58922';ctx.fillRect(exit.x-24,exit.y-34,48,68);ctx.strokeStyle='#e4cc84';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(exit.x-24,exit.y-34,48,68);ctx.setLineDash([]);ctx.font='bold 12px sans-serif';ctx.textAlign='right';ctx.strokeStyle='#263b39';ctx.lineWidth=3;ctx.strokeText(exit.name,exit.x-31,exit.y-12);ctx.fillStyle='#f4e6b5';ctx.fillText(exit.name,exit.x-31,exit.y-12);ctx.restore();}
 // These are player-completed demolition jobs, never hidden enemy ownership or activity.
 for(const id of b.config.sabotageTargets||[]){const n=b.node(id),job=b.s.operation.sabotage[id];if(!job.done&&!job.paid)continue;ctx.save();ctx.textAlign='center';ctx.font='bold 11px sans-serif';const label=job.done?'已破坏':'爆破 '+Math.floor(job.progress/b.config.sabotageSec*100)+'%';ctx.strokeStyle='#263b39';ctx.lineWidth=3;ctx.strokeText(label,n.x,n.y+30);ctx.fillStyle=job.done?'#e0c69a':'#f4dd94';ctx.fillText(label,n.x,n.y+30);if(job.done){ctx.strokeStyle='#e0c69a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(n.x-8,n.y-8);ctx.lineTo(n.x+8,n.y+8);ctx.moveTo(n.x+8,n.y-8);ctx.lineTo(n.x-8,n.y+8);ctx.stroke();}ctx.restore();}
 for(const [index,convoy] of (view.convoys||[]).entries()){if(convoy.escaped)continue;ctx.fillStyle=convoy.destroyed?'#72524a':'#d5be7c';ctx.fillRect(convoy.x-12,convoy.y-7,24,14);ctx.strokeStyle='#293c36';ctx.lineWidth=2;ctx.strokeRect(convoy.x-12,convoy.y-7,24,14);for(const dx of [-7,7]){ctx.beginPath();ctx.arc(convoy.x+dx,convoy.y+8,3,0,7);ctx.fillStyle='#293c36';ctx.fill();}ctx.textAlign='center';ctx.font='10px sans-serif';ctx.strokeStyle='#233c33';ctx.lineWidth=3;const text='运输'+(index+1)+(convoy.destroyed?' ×':'');ctx.strokeText(text,convoy.x,convoy.y-15);ctx.fillStyle='#f0e5c3';ctx.fillText(text,convoy.x,convoy.y-15);ctx.fillStyle='#799c6d';ctx.fillRect(convoy.x-12,convoy.y+13,24*convoy.hp/100,3);}
 for(const m of view.stale){ctx.fillStyle='#d9c597';ctx.font='bold 18px serif';ctx.textAlign='center';ctx.fillText('?',m.x,m.y);ctx.font='9px sans-serif';ctx.fillText(Math.floor(m.age/60)+'分前',m.x,m.y+12);}
 const shelledIds=new Set(b.units('FR').filter(u=>b.recentDamage(u).some(hit=>hit.kind==='炮击')).map(u=>u.id));
 for(const u of view.units){if(shelledIds.has(u.id)){ctx.strokeStyle='#ffc295';ctx.lineWidth=2;ctx.strokeRect(u.x-13,u.y-11,26,24);}if(u.side==='FR'&&selected.has(u.id)){ctx.strokeStyle='#f7da83';ctx.lineWidth=2;ctx.beginPath();ctx.arc(u.x,u.y,14,0,7);ctx.stroke();if(u.role==='artillery'&&(mode==='bombard'||u.mode==='bombard')){ctx.save();ctx.strokeStyle='#e6cc8070';ctx.lineWidth=1;ctx.setLineDash([5,5]);for(const radius of [70,310]){ctx.beginPath();ctx.arc(u.x,u.y,radius,0,7);ctx.stroke();}if(u.mode==='bombard'&&u.target){ctx.strokeStyle='#e6cc80';ctx.beginPath();ctx.moveTo(u.x,u.y);ctx.lineTo(u.target.x,u.target.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeRect(u.target.x-6,u.target.y-6,12,12);}ctx.restore();}if(u.path.length){ctx.strokeStyle='#f4d77590';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(u.x,u.y);u.path.forEach(p=>ctx.lineTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);const end=u.path.at(-1);ctx.beginPath();ctx.arc(end.x,end.y,4,0,Math.PI*2);ctx.stroke();}}
  drawUnitBadge(ctx,u);drawGarrisonBadge(ctx,u);
  const load=carriedObjective(u);
  if(load){ctx.fillStyle='#ecd79e';ctx.fillRect(u.x+6,u.y-18,14,13);ctx.fillStyle='#253831';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(load.mark,u.x+13,u.y-8);}
 }
 const motion=combatMotion();if(effects.observe(b.s.shots,now,visible,motion))playCue(true);effects.draw(ctx,now,visible,b.s.shots,motion);if(effects.active(now))wake();
 if(drag?.end&&!drag.pan){ctx.fillStyle='#e1cd7628';ctx.strokeStyle='#f4d575';ctx.lineWidth=1;ctx.fillRect(drag.x,drag.y,drag.end.x-drag.x,drag.end.y-drag.y);ctx.strokeRect(drag.x,drag.y,drag.end.x-drag.x,drag.end.y-drag.y);}
}
function download(battle=b){const data=battle.serialize(),url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='列强-'+(battle.route==='DE'?'德国':'法国')+'战役-'+battle.config.title+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.addEventListener('click',e=>{
 const launch=e.target.closest('[data-local-german-launch],[data-local-route-launch]');
 if(launch)open(true,launch.hasAttribute('data-local-german-launch')?'DE':'FR',!!launch.closest('.campaign-mode-modal'));
});
document.addEventListener('keydown',e=>{if(!root||root.hidden||e.target.closest?.('.gramophone'))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();if(serviceMode){cancelService();render();return;}if(!overlay&&aiming){aiming=false;mode='context';notify('已取消选点');render();return;}if(overlay==='theatre-map')act('theatre-return');else if(overlay==='final-telegram')act('final-return');else if(overlay==='route')routeBack();else if(overlay==='resources')act('resources-close');else if(draft||['intro','stage-confirm'].includes(overlay))showRoute();else if(overlay){if(b.s.phase==='briefing')showRoute();else act('resume');}else{running=false;overlay='checkpoint';render();}return;}
 if(overlay){if(e.key==='Tab'){const targets=[...$('localOverlay').querySelectorAll('button:not(:disabled),a[href],summary,input,select,[tabindex="0"]')].filter(el=>el.getClientRects().length);const first=targets[0],end=targets.at(-1);if(first&&(!targets.includes(document.activeElement)||e.shiftKey&&document.activeElement===first)){e.preventDefault();(e.shiftKey?end:first).focus();}else if(end&&!e.shiftKey&&document.activeElement===end){e.preventDefault();first.focus();}}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();}return;}
 if(e.target.matches('input,textarea,select')||['Enter',' '].includes(e.key)&&e.target.closest('button,a,summary'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return;}if(e.code==='Space'){e.preventDefault();act('play');}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();act('all');}else if(/[123]/.test(e.key)&&e.key.length===1){if(e.ctrlKey||e.metaKey){e.preventDefault();const r=b.setGroup(e.key,[...selected]);notify(r.message);if(r.ok)save();render();}else act('group',e.key);}else if(e.key.toLowerCase()==='s')act('halt');else if(e.key.toLowerCase()==='r')act('retreat');},true);
document.addEventListener('visibilitychange',()=>{
 if(!root||root.hidden)return;
 if(overlay==='intro'){
  updateProloguePlayback($('localOverlay').querySelector('.local-intro'));
  return;
 }
 if(overlay==='theatre-map'||overlay==='final-telegram')return;
 if(document.hidden){running=false;cancelAnimationFrame(frame);frame=0;effects.reset(b.s.shots);save();render();}
});window.addEventListener('pagehide',()=>{if(root&&!root.hidden)save();});window.addEventListener('resize',()=>{if(root&&!root.hidden){if(overlay==='theatre-map')sizeAtlas(atlasZoom);else draw();}});
window.addEventListener('music-desk',()=>{if(root&&!root.hidden){running=false;render(false);}});
window.WarLocalUI={open,active:()=>!!root&&!root.hidden,get battle(){return b;},get audioState(){return audio?.state||'off';}};
})();
