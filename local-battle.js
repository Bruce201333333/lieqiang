/* Local campaigns share player/opponent team slots. The selected route owns its country identity, missions and save. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./local-campaign-late'),require('./local-tactics'),require('./local-campaign-germany'),require('./local-campaign-italy'),require('./local-campaign-marne'),require('./local-campaign-amiens'));else root.WarLocalBattle=factory(root.WarLocalCampaignLate,root.WarLocalTactics,root.WarLocalCampaignGermany,root.WarLocalCampaignItaly,root.WarLocalCampaignMarne,root.WarLocalCampaignAmiens);})(typeof window==='undefined'?globalThis:window,function(Late,Tactics,Germany,Italy,Marne,Amiens){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),W=1000,H=700,CELL=20,COLS=50,ROWS=35;
const roles={tank:{name:'坦克',speed:1.28,range:115,sight:110,damage:.75},infantry:{name:'步兵',speed:1.7,range:92,sight:125,damage:.44},artillery:{name:'炮兵',speed:1.15,range:310,min:70,sight:90,damage:9},engineer:{name:'工兵',speed:1.65,range:72,sight:115,damage:.22},cavalry:{name:'骑兵',speed:2.65,range:75,sight:190,damage:.30}};
const terrain={forests:[{x:335,y:150,rx:110,ry:95},{x:600,y:600,rx:110,ry:70},{x:885,y:110,rx:85,ry:90}],towns:[{x:765,y:300,rx:72,ry:65},{x:365,y:495,rx:55,ry:45}],hills:[{x:720,y:135,rx:105,ry:65}],roads:[[[100,580],[230,430],[350,300],[500,230],[650,250],[780,300],[975,150]],[[100,580],[350,490],[500,480],[690,530],[790,420],[780,300]],[[350,490],[480,620],[620,610],[690,530]],[[975,600],[830,560],[690,530]],[[500,230],[690,135],[780,300]]]};
const facilities=[{id:'rear',name:'法军后方',kind:'base',x:110,y:580,owner:'FR',hp:100},{id:'north',name:'北部公路桥',kind:'bridge',x:500,y:230,owner:null,hp:100},{id:'south',name:'南部铁路桥',kind:'bridge',x:500,y:480,owner:null,hp:25},{id:'ford',name:'南方渡口',kind:'ford',x:500,y:620,owner:null,hp:100},{id:'depot',name:'农场补给站',kind:'depot',x:690,y:530,owner:'DE',hp:100},{id:'lookout',name:'山脊观察所',kind:'lookout',x:720,y:135,owner:'DE',hp:100},{id:'station',name:'铁路枢纽',kind:'station',x:780,y:300,owner:'DE',hp:100}];
const links=[['rear','north'],['north','station'],['rear','south'],['south','depot'],['rear','ford'],['ford','depot'],['depot','station']];
const config={id:'ourcq-rail',title:'乌尔克方向：铁路枢纽',date:'1914年9月7日',place:'乌尔克河战区 · 历史背景改编',width:W,height:H,cell:CELL,terrain,facilities,links,roles,
 brief:['第六集团军正在乌尔克方向牵制德军右翼。前线需要一处可靠的铁路转运点。','夺取铁路枢纽，保持一条连接法军后方的补给通道，并在有限反击后稳住阵地。无需歼灭所有敌军。','已知北桥可通车、南桥受损，南方有可徒涉的渡口。敌方守备和预备队位置、行动时机尚不确定。'],
 choices:[{id:'shells',name:'炮弹与军需优先',detail:'每支炮兵多8发；军需+25。基础步兵数量保持不变。'},{id:'reserve',name:'调来一个预备步兵队',detail:'增援1支步兵；军需减少15，基础炮弹不增加。'}]};
// Each scenario owns its terrain and deployment. The original id and save schema remain valid.
Object.assign(config,{limitSec:2400,secureSec:60,missionType:'capture',riverEnabled:true,constraints:'保持枢纽与后方通道，附近无有效敌军；击退已投入的有限反击。保留至少3支步兵，40分钟内完成。',railway:[[110,580],[500,480],[780,300]],labels:[{x:365,y:505,text:'河湾村'},{x:500,y:370,text:'乌尔克河'}],telegram:'铁路枢纽与通道必须同时得到保障。敌情以现场侦察为准。',reserveEntry:{x:970,y:130},reserveCount:3});
const aisneTerrain={forests:[{x:770,y:155,rx:95,ry:85},{x:350,y:300,rx:85,ry:85},{x:835,y:565,rx:100,ry:65}],towns:[{x:670,y:430,rx:70,ry:55},{x:220,y:560,rx:70,ry:60}],hills:[{x:750,y:240,rx:85,ry:65}],roads:[[[160,565],[330,380],[500,200],[650,250],[790,375],[970,340]],[[160,565],[350,530],[500,455],[670,430],[790,375]],[[350,530],[500,620],[680,590],[790,375]],[[650,250],[750,240],[960,100]],[[970,620],[790,500],[670,430]]]};
const aisneFacilities=[{id:'rear',name:'南岸撤离站',kind:'base',x:160,y:565,owner:'FR',hp:100},{id:'north',name:'上游公路桥',kind:'bridge',x:500,y:200,owner:'FR',hp:100},{id:'south',name:'受损铁路桥',kind:'bridge',x:500,y:455,owner:'FR',hp:25},{id:'ford',name:'浅滩',kind:'ford',x:500,y:620,owner:null,hp:100},{id:'depot',name:'桥头军需站',kind:'depot',x:670,y:430,owner:'FR',hp:100},{id:'lookout',name:'高地观察所',kind:'lookout',x:750,y:240,owner:'DE',hp:100},{id:'station',name:'德军前沿集结点',kind:'station',x:900,y:350,owner:'DE',hp:100}];
const aisne={id:'aisne-bridgehead',title:'埃纳河：桥头撤运',date:'1914年9月14日',place:'埃纳河桥头 · 局部战场与护送情节改编',width:W,height:H,cell:CELL,roles,terrain:aisneTerrain,facilities:aisneFacilities,links:[['rear','north'],['north','depot'],['rear','south'],['south','depot'],['rear','ford'],['ford','depot'],['depot','lookout']],riverEnabled:true,missionType:'escort',limitSec:1800,secureSec:0,reserveEntry:{x:970,y:100},reserveCount:2,railway:[[160,565],[500,455],[670,430]],labels:[{x:670,y:442,text:'桥头村'},{x:500,y:345,text:'埃纳河'}],constraints:'3批运输队中至少2批到达南岸撤离站；保住撤离站并保留至少3支步兵，30分钟内完成。运输只走我方控制的完好桥梁。',brief:['马恩河之后，追击部队在埃纳河遭遇顽强抵抗。战线正在转入阵地战。','你负责一个暴露桥头的运输撤离：至少保全三批军需与伤员运输中的两批，并保持后方撤离站安全。首批运输在开战90秒后出发，先部署掩护与抢修；无需夺取敌方集结点。','上游公路桥完好，但绕行较远；就近铁路桥损坏，工兵可抢修。敌军在高地活动，规模与主攻方向尚不确定。'],choices:[{id:'repair',name:'抢修列车优先',detail:'工程物资+30、增派1支工兵；保留90秒部署时间。少一批炮弹补给。'},{id:'escort',name:'护送与火力优先',detail:'增援1支步兵，两支炮兵各+6发；运输队加装防护，受击伤害降低20%。'}],telegram:'首批运输将在开战90秒后出发。先选择桥梁与部署掩护，三批运输至少撤走两批，并为后卫留下退路。'};
const champagneTerrain={forests:[{x:400,y:140,rx:75,ry:70},{x:810,y:570,rx:100,ry:70}],towns:[{x:790,y:280,rx:65,ry:60},{x:385,y:520,rx:65,ry:45}],hills:[{x:700,y:145,rx:90,ry:65},{x:610,y:390,rx:110,ry:60}],roads:[[[120,570],[300,400],[450,220],[700,145],[790,280],[970,150]],[[120,570],[385,520],[480,490],[680,500],[790,280]],[[450,220],[600,320],[790,280]],[[680,500],[860,430],[970,580]]]};
const champagneFacilities=[{id:'rear',name:'法军军需集结地',kind:'base',x:120,y:570,owner:'FR',hp:100},{id:'north',name:'北线转运站',kind:'depot',x:450,y:220,owner:null,hp:100},{id:'south',name:'南线转运站',kind:'depot',x:480,y:490,owner:null,hp:100},{id:'ford',name:'后方补充点',kind:'depot',x:385,y:520,owner:'FR',hp:100},{id:'depot',name:'前沿弹药库',kind:'depot',x:680,y:500,owner:'DE',hp:100},{id:'lookout',name:'白垩高地阵地',kind:'lookout',x:700,y:145,owner:'DE',hp:100},{id:'station',name:'村庄防线',kind:'station',x:790,y:280,owner:'DE',hp:100}];
const champagne={id:'champagne-offensive',title:'香槟：打开缺口',date:'1915年9月25日',place:'香槟攻势 · 战区、兵力与通路压缩改编',width:W,height:H,cell:CELL,roles,terrain:champagneTerrain,facilities:champagneFacilities,links:[['rear','north'],['north','lookout'],['lookout','station'],['rear','ford'],['ford','south'],['south','depot'],['depot','station']],riverEnabled:false,missionType:'breakthrough',limitSec:2400,secureSec:45,reserveEntry:{x:970,y:150},reserveCount:3,railway:[[120,570],[385,520],[680,500]],labels:[{x:610,y:390,text:'白垩坡地'},{x:790,y:292,text:'前沿村庄'}],constraints:'同时控制高地与村庄防线；至少一处连通后方，附近无有效敌军，击退已投入反击并稳固45秒。保留至少3支步兵，40分钟内完成。',brief:['1915年9月25日，法国第二、第四集团军在香槟发动攻势。炮火准备之后，步兵必须夺取并保持突破口。','同时控制白垩高地与村庄防线，建立至少一条通往后方的补给线，并稳固突破口45秒。无须清空整个战场。','北线观察良好但防御集中；南线经过村落与前沿弹药库。敌人仍有有限预备队，具体部署须由侦察确认。'],choices:[{id:'barrage',name:'集中炮火',detail:'每支炮兵+10发，增派1支炮兵；军需减少15。'},{id:'sustain',name:'持续推进',detail:'军需+45、工程物资+20，增援1支步兵；基础炮弹不增加。'}],telegram:'同时打开高地与村庄防线，守住一条补给线。侦察和预备队将决定突破能否保持。'};
// Retain the previous third mission for already-running saves; new attempts use the corridor assault.
const legacyChampagne=clone(champagne);
Object.assign(champagne,{title:'香槟：突破纵深',secureSec:0,garrisonCount:2,exits:[{id:'north-exit',name:'北线突破出口',x:955,y:150,node:'lookout'},{id:'village-exit',name:'村庄线突破出口',x:955,y:350,node:'station'}],constraints:'打通北线高地或村庄线任一路，使3支步兵突破对应东部出口；出口安全、通道连通且突破口100范围留有2支兵力高于25%的步兵，才能完成突破。保住后方与累计至少5支步兵（含已突破），40分钟内完成。',brief:['1915年9月25日，香槟攻势展开。夺下第一线阵地只是开始，统帅部需要能通向敌军纵深的突破口。','选择北线高地或村庄线，打通一条后方补给通路，让至少3支步兵抵达对应的东部突破出口。另外留2支兵力高于25%的步兵守突破口。无需同时夺取两条轴线或歼灭全部敌军。','德军有前后两层阵地和有限机动预备队。你需要决定炮弹用于压制还是反炮兵，哪支部队守交通线，何时投入突破梯队。敌方确切部署须由侦察确认。'],choices:[{id:'barrage',name:'集中炮火',detail:'每支炮兵多8发；军需减少15，不增加新炮兵。适合压制阵地与反炮兵。'},{id:'sustain',name:'纵深预备队',detail:'增援1支步兵，军需+45、工程物资+20；炮弹保持基础数量。适合留守与轮换。'}],telegram:'打开一条通向纵深的走廊，让3支步兵突破敌军后方。留兵守住交通线，出口受阻时可改走另一轴线。'});
const [verdun,vosges,soissons]=Late.createScenarios(roles);
const marne=Marne.createScenario(roles),amiens=Amiens.createScenario(roles);
// Both battles lead into Amiens, including for returning careers that already finished Soissons.
amiens.prerequisites=[marne.id,soissons.id];
const scenarios=[config,aisne,champagne,verdun,vosges,marne,soissons,amiens];
// Keep the retired field addressable for original saves and previously earned growth only.
const archivedPiave={...Italy.createScenario(roles),route:'FR',archived:true,nextScenarioId:null};
const frenchSupply={
 'ourcq-rail':50,'aisne-bridgehead':55,'champagne-offensive':55,'verdun-lifeline':55,
 'vosges-raids':55,'marne-rock':55,'soissons-counterstroke':85,'piave-crossing':60
};
const frenchOrders={
 'ourcq-rail':{label:'保住铁路枢纽',message:'后方刚接上铁路，东侧又有德军小部队折返。击退反扑，保住枢纽和后方通道。',roles:['infantry','infantry','cavalry']},
 'aisne-bridgehead':{label:'集结桥头后卫',message:'两批运输已经发出平安信号。后方列车即将撤离，召回至少三支步兵到南岸撤离站。'},
 'piave-crossing':{label:'抢占河谷观察坡',message:'桥头的信号旗已经看见。联军还需要河谷观察坡引导后续渡河部队。占领坡顶，原地留兵维护一处桥头。'}
};
scenarios.forEach((scenario,i)=>{scenario.chapter=i+1;});
[...scenarios,archivedPiave].forEach(scenario=>{
 scenario.startingSupplies=frenchSupply[scenario.id]??scenario.startingSupplies;
 if(Object.hasOwn(frenchOrders,scenario.id))scenario.followupOrder=true;
});
const routes={
 FR:{country:'FR',saveRoute:'france-west',KEY:'great-powers-local-ourcq-v1',BACKUP:'great-powers-local-ourcq-safety-v1',scenarios},
 DE:{country:'DE',saveRoute:'germany-local',KEY:'great-powers-local-germany-v1',BACKUP:'great-powers-local-germany-safety-v1',scenarios:Germany.createScenarios(roles)}
};
const scenarioIndex=new Map([[archivedPiave.id,archivedPiave]]);
for(const route of Object.values(routes)){
 for(const scenario of route.scenarios){
  scenario.route=route.country;
  scenarioIndex.set(scenario.id,scenario);
 }
}
const scenarioById=id=>scenarioIndex.get(id);
function operationFor(cfg){
 if(cfg.german)return Germany.eastOperations[cfg.eastMission]||Germany;
 if(cfg.marne)return Marne;
 if(cfg.amiens)return Amiens;
 if(cfg.italy)return Italy;
 if(cfg.late)return Late;
 return null;
}
// Local terrain additions preserve facility coordinates and traversability of older saves.
terrain.forests.push({x:285,y:365,rx:50,ry:92},{x:835,y:475,rx:70,ry:46});
terrain.hills.push({x:350,y:260,rx:90,ry:42},{x:880,y:350,rx:62,ry:90});
terrain.towns.push({x:575,y:250,rx:32,ry:36});
terrain.roads.push([[350,300],[350,490]],[[690,530],[850,475],[875,350],[780,300]]);
aisneTerrain.forests.push({x:265,y:150,rx:105,ry:48},{x:610,y:555,rx:48,ry:62});
aisneTerrain.hills.push({x:615,y:310,rx:82,ry:42},{x:300,y:620,rx:100,ry:30});
aisneTerrain.towns.push({x:570,y:200,rx:35,ry:30});
aisneTerrain.roads.push([[330,380],[350,530]],[[670,430],[615,310],[650,250]]);
champagneTerrain.forests.push({x:485,y:365,rx:47,ry:75},{x:855,y:195,rx:40,ry:50});
champagneTerrain.hills.push({x:520,y:170,rx:85,ry:38},{x:800,y:420,rx:80,ry:45});
champagneTerrain.towns.push({x:560,y:505,rx:42,ry:34});
champagneTerrain.roads.push([[300,400],[385,520]],[[600,320],[680,500]],[[700,145],[955,150]]);
// New attempts use distinct local landscapes. Unmarked 8.21.0 saves keep their
// terrain, sight lines and movement costs; the older pre-assault third mission
// continues to use legacyChampagne above. A retry deliberately adopts revision 2.
const legacyEarlyLandscapes=Object.fromEntries([config,aisne,champagne].map(c=>[c.id,clone(c)]));
config.landscapeStyle='rail-country';
terrain.towns.push({x:230,y:430,rx:30,ry:24},{x:690,y:530,rx:43,ry:32});
terrain.forests.push({x:580,y:375,rx:45,ry:65});
terrain.hills.push({x:225,y:255,rx:95,ry:30});
config.labels.push({x:230,y:452,text:'田间路口'},{x:690,y:565,text:'铁路农庄'},{x:580,y:390,text:'河岸林地'});
config.brief[2]='北线公路桥完好，可沿田间道路快速展开；南线铁路桥受损，修复后能利用村庄与农庄掩护推进，轻部队也可走渡口。敌方部署须侦察确认。';
aisne.landscapeStyle='river-valley';
aisneTerrain.hills.push({x:405,y:185,rx:55,ry:120},{x:615,y:350,rx:70,ry:78});
aisneTerrain.forests.push({x:875,y:380,rx:78,ry:95});
aisneTerrain.towns.push({x:350,y:530,rx:43,ry:27});
aisne.labels.push({x:405,y:120,text:'西岸高地'},{x:615,y:345,text:'桥头坡地'},{x:350,y:558,text:'撤运道路'});
aisne.brief[2]='上游公路桥完好，但绕行较远；铁路桥受损，双工兵可以分配抢修与筑垒。河谷两岸高地利于观察，桥头与撤离道路都要有人掩护；唯一炮兵支援哪一边由你决定。';
aisne.choices=[{id:'repair',name:'抢修列车优先',detail:'工程物资+30，再增派1支工兵；三支工兵可分工修桥与筑垒。炮弹保持基础数量。'},{id:'escort',name:'护送与火力优先',detail:'增援1支步兵，唯一炮兵多6发；运输队加装防护，受击伤害降低20%。'}];
champagne.landscapeStyle='chalk-front';
champagneTerrain.hills.push({x:550,y:75,rx:145,ry:28},{x:635,y:605,rx:120,ry:35});
champagneTerrain.towns.push({x:875,y:335,rx:30,ry:26});
champagne.labels.push({x:550,y:55,text:'白垩开阔坡'},{x:875,y:370,text:'破碎村落'},{x:635,y:640,text:'南侧低坡'});
champagne.brief[2]='北线是开阔白垩坡与纵深战壕，利于观察也容易暴露；南线依靠村庄掩护接近。德军有前后两层阵地和有限预备队，确切部署须侦察确认。';
// Initial forces, never injected into a running save. Briefing intentionally omits these patrols.
aisne.rearRaiders=[{x:245,y:385},{x:335,y:650}];
const groundOn=(t,p)=>(t.lakes||[]).some(e=>within(p,e))?'lake':(t.mountains||[]).some(e=>within(p,e))?'mountain':t.blockCells?.[cell(p)]==='1'||t.towns.some(e=>within(p,e))?'town':t.forests.some(e=>within(p,e))?'forest':t.hills.some(e=>within(p,e))?'hill':'open';
const careerRecord=(career,id)=>career.missions?.[id]||(id===config.id?{best:career.best||0,reward:career.reward||null}:{best:0,reward:null});
// Preserve chapter access earned under the old order without awarding new mission results.
function finishedOldGermanRoute(career){
 return routes.DE.scenarios.filter(s=>Number.isInteger(s.operationIndex)).every(s=>careerRecord(career,s.id).best>=60);
}
const oldGermanEast=['de-tannenberg','de-masuria','de-gorlice','de-riga','de-brest'];
function finishedOldEast(career){
 return oldGermanEast.every(id=>careerRecord(career,id).best>=60);
}
function migrateRouteProgress(state,cfg){
 const career=state.career;
 if(state.routeRevision===(cfg.german?3:2))return;
 const earned=id=>!!careerRecord(career,id).reward;
 const unlocked=new Set(career.legacyUnlocks||[]);
 if(state.routeRevision===undefined){
  if(['soissons-counterstroke','de-amiens','de-city-hold','de-somme'].includes(cfg.id))unlocked.add(cfg.id);
  if(cfg.route==='FR'&&earned('vosges-raids'))unlocked.add('soissons-counterstroke');
  if(cfg.german){
   if(finishedOldGermanRoute(career))career.legacyWestEnding=true;
   if(earned('de-lys')&&earned('de-brest'))unlocked.add('de-amiens');
   if(earned('de-trench-relief')||Object.keys(career.missions||{}).length)unlocked.add('de-somme');
  }
 }
 if(cfg.german){
  if(finishedOldEast(career))career.legacyEastEnding=true;
  if(earned('de-riga')||cfg.id==='de-brest')unlocked.add('de-brest');
  for(const [before,after] of [['de-masuria','de-gorlice'],['de-gorlice','de-riga']]){
   if(earned(before)||cfg.id===after)unlocked.add(after);
  }
  state.routeRevision=3;
 }else if(unlocked.size)state.routeRevision=2;
 if(unlocked.size)career.legacyUnlocks=[...unlocked];
}
function recordCareer(career,id,patch){career.missions||={};career.missions[id]={...careerRecord(career,id),...patch};if(id===config.id){career.best=career.missions[id].best;career.reward=career.missions[id].reward;}}
const within=(p,e)=>((p.x-e.x)/e.rx)**2+((p.y-e.y)/e.ry)**2<=1;
const legacyRewards={
 staff:{id:'staff',title:'工程统筹',detail:'开局工程物资 +20。'},
 logistics:{id:'logistics',title:'运输保障',detail:'开局军需 +20。'},
 guns:{id:'guns',title:'炮兵保障',detail:'每支炮兵开局 +4 发。'}
};
const rewards=[
 {id:'field-works',title:'工兵器材',detail:'开局工程物资 +24，修桥与筑壕进度 +25%。'},
 {id:'shell-train',title:'炮弹列车',detail:'每支炮兵开局 +8 发，装填缩短 1 秒。'},
 {id:'supply-depot',title:'分散军需库',detail:'开局军需 +30，断开补给时随身补给消耗 −15%。'},
 {id:'field-hospital',title:'战地救护',detail:'安全停驻时补充兵力的速度 +30%。'},
 {id:'mounted-recon',title:'骑兵侦察',detail:'骑兵执行侦察时视野 +20%。'},
 {id:'march-drill',title:'行军调度',detail:'步兵与工兵在道路上的行军速度 +12%。'},
 {id:'reinforcement',title:'后备步兵',detail:'开局在后方增派 1 支步兵。'}
].map(reward=>({...reward,cap:2}));
const rewardIndex=new Map(rewards.map(reward=>[reward.id,reward]));
const germanOutcomes=new Map([['de-brest','moscow-settlement'],['de-amiens','paris-channel']]);
const validReward=id=>id===null||typeof id==='string'&&(rewardIndex.has(id)||Object.hasOwn(legacyRewards,id));
function rewardSeed(text){
 let seed=2166136261;
 for(const c of text)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 return seed>>>0;
}
function shuffleRewards(rewardIds,seed){
 const ids=[...rewardIds];
 for(let i=ids.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const index=Math.floor(seed/4294967296*(i+1));
  [ids[i],ids[index]]=[ids[index],ids[i]];
 }
 return ids;
}
function ground(p){if(terrain.towns.some(e=>within(p,e)))return 'town';if(terrain.forests.some(e=>within(p,e)))return 'forest';if(terrain.hills.some(e=>within(p,e)))return 'hill';return 'open';}
function segment(p,a,b){const t=clamp(((p.x-a[0])*(b[0]-a[0])+(p.y-a[1])*(b[1]-a[1]))/((b[0]-a[0])**2+(b[1]-a[1])**2||1),0,1);return Math.hypot(p.x-a[0]-t*(b[0]-a[0]),p.y-a[1]-t*(b[1]-a[1]));}
function road(p){return terrain.roads.some(r=>r.slice(1).some((b,i)=>segment(p,r[i],b)<15));}
function cell(p){return clamp(Math.floor(p.y/CELL),0,ROWS-1)*COLS+clamp(Math.floor(p.x/CELL),0,COLS-1);}
function center(i){return {x:(i%COLS+.5)*CELL,y:(Math.floor(i/COLS)+.5)*CELL};}
function riverX(y){return 500+Math.sin((y-230)/100)*8;}
// A bounded observer cache and a binary queue keep larger battles responsive.
class PathQueue{
 constructor(){this.items=[];}
 push(id,priority){const item={id,priority},a=this.items;let i=a.length;a.push(item);while(i>0){const p=(i-1)>>1;if(a[p].priority<=priority)break;a[i]=a[p];i=p;}a[i]=item;}
 pop(){const a=this.items,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].priority<a[c].priority)c++;if(a[c].priority>=last.priority)break;a[i]=a[c];i=c;}a[i]=last;}return first.id;}
 get length(){return this.items.length;}
}
const roofCache=new WeakMap();
function houseRoofs(config){
 if(roofCache.has(config))return roofCache.get(config);
 const roofs=[],terrain=config.terrain;
 function add(left,top,w,h,details){
  const id='house:'+roofs.length;
  roofs.push({id,kind:'house',x:left+w/2,y:top+h/2,left,top,w,h,capacity:1,...details});
 }
 if(terrain.blocks){
  for(const [block,{x,y,w,h}] of terrain.blocks.entries()){
   const works=block%7===0||block%9===4,vertical=block%3===1;
   const cols=Math.max(1,Math.round(w/(works?42:vertical?19:38))),rows=Math.max(1,Math.round(h/(works?42:vertical?42:20)));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    if(row>0&&row<rows-1&&col>0&&col<cols-1)continue;
    const inset=2+((col*3+row+block)%3);
    add(Math.round(x+col*w/cols)+inset,Math.round(y+row*h/rows)+inset,Math.max(5,Math.round(w/cols)-inset-3),Math.max(5,Math.round(h/rows)-inset-3),
     {block,index:row*cols+col,town:-1,vertical,dark:works||(block+col+row)%4===0});
   }
  }
 }else{
  for(const [town,t] of terrain.towns.entries())for(let index=0;index<22;index++){
   add(t.x+(index%5-2)*t.rx*.36-4,t.y+(Math.floor(index/5)-1.8)*t.ry*.35-4,7+index%4,5+index%3,{town,index,block:-1,dark:false,vertical:false});
  }
 }
 roofCache.set(config,roofs);return roofs;
}
const trenchId=t=>'trench:'+t.x+','+t.y;
function trenchSite(t){return {id:trenchId(t),kind:'trench',x:t.x,y:t.y,face:t.face,capacity:2};}
function coverBerth(site,slot){
 const offset=site.kind==='trench'?(slot===0?-7:7):0;
 return {x:site.x-Math.sin(site.face||0)*offset,y:site.y+Math.cos(site.face||0)*offset};
}
function coverHit(p,site){
 if(site.kind==='house')return p.x>=site.left-3&&p.x<=site.left+site.w+3&&p.y>=site.top-3&&p.y<=site.top+site.h+3;
 const dx=p.x-site.x,dy=p.y-site.y,a=site.face||0;
 return Math.abs(dx*Math.cos(a)+dy*Math.sin(a))<=11&&Math.abs(-dx*Math.sin(a)+dy*Math.cos(a))<=24;
}
const fieldServices={
 scout:{name:'空中侦察',cost:6,radius:135,seconds:45,detail:'穿过地形观察敌军，可侦察迷雾中的区域。'},
 smoke:{name:'烟幕掩护',cost:8,radius:80,seconds:60,detail:'阻断双方超过 180 米的穿烟视线，近战与间接炮击仍有威胁。'},
 aid:{name:'野战救护',cost:10,radius:95,seconds:60,detail:'选在己方分队附近。圈内停驻的非坦克分队每秒恢复 0.2 兵力。'}
};
function onBattlefield(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H;}
function validateServices(s){
 const calls=s.fieldCalls;
 if(calls===undefined)return;
 if(!Array.isArray(calls)||s.phase==='briefing'||calls.length>3||new Set(calls.map(c=>c?.kind)).size!==calls.length||
  calls.some(c=>!onBattlefield(c)||typeof c.kind!=='string'||!Object.hasOwn(fieldServices,c.kind)||!Number.isFinite(c.at)||c.at<0||c.at>s.t))
  throw Error('战场支援记录无效');
}
class Battle{
 constructor(state){this.s=state;const cfg=scenarioById(state.scenario);
  this.config=cfg.german?Germany.scenarioConfig?.(cfg,state)||cfg
   :state.scenario===champagne.id&&!state.assault?legacyChampagne
   :state.battlefieldRevision===undefined&&legacyEarlyLandscapes[state.scenario]||Late.scenarioConfig(cfg,state)||config;
  this.operationRules=operationFor(cfg);this.route=cfg.route;this.routeScenarios=routes[this.route].scenarios;this.growth=Object.fromEntries(rewards.map(reward=>[reward.id,Math.min(reward.cap,this.rewardCount(reward.id))]));this.visible={FR:new Set(),DE:new Set()};this.pathCache=new Map();this.observerCache=new Map();this.damageReports=new WeakMap();this.damageHistory=[];this.normalizeGroups();this.refreshVision(false);}
 static create(career={best:0,reward:null},scenarioId=config.id){const cfg=scenarioById(scenarioId);if(!cfg||cfg.archived)throw Error('此关已退出当前战役目录');const b=new Battle({version:1,routeRevision:cfg.german?3:2,scenario:cfg.id,...(!cfg.late?{battlefieldRevision:2}:{}),...(cfg.id===champagne.id?{assault:{version:1,delivered:[]}}:{}),t:0,phase:'briefing',choice:null,nextId:1,units:[],nodes:clone(cfg.facilities),trenches:[{x:648,y:270,face:Math.PI,owner:'DE'},{x:650,y:320,face:Math.PI,owner:'DE'},{x:665,y:482,face:Math.PI,owner:'DE'}],explored:{FR:Array(COLS*ROWS).fill(0),DE:Array(COLS*ROWS).fill(0)},memory:{FR:{},DE:{}},knownNodes:{FR:{},DE:{}},supplies:cfg.eastMission||cfg.route==='FR'?cfg.startingSupplies:95,spares:65,losses:{FR:0,DE:0},logs:[],shots:[],ai:{next:5,reserveCalled:false,reserveArrived:false,arrival:0,counterSeen:false,knownCapture:false,mode:'guard'},secure:0,career:clone(career),groups:{},checkpoint:null,stats:{scouted:0,repairs:0,cutSeconds:0,shots:0}});
  if(b.operationRules){b.operationRules.setup(b);}
  else if(cfg.id===config.id){for(let i=0;i<7;i++)b.spawn('FR','infantry',150+(i%3)*25,500+Math.floor(i/3)*27);b.spawn('FR','artillery',100,505);b.spawn('FR','engineer',185,580);b.spawn('FR','cavalry',230,520);for(const [role,x,y]of [['infantry',640,270],['infantry',650,320],['infantry',750,290],['infantry',665,482],['artillery',840,300],['cavalry',770,520],['infantry',725,145],['infantry',870,445]])b.spawn('DE',role,x,y);}
  else if(cfg.missionType==='escort'){for(let i=0;i<7;i++)b.spawn('FR','infantry',i<4?590+(i%2)*35:420,i<4?390+Math.floor(i/2)*60:180+(i-4)*45);b.spawn('FR','artillery',430,250);b.spawn('FR','engineer',445,470);b.spawn('FR','engineer',420,530);b.spawn('FR','cavalry',625,300);b.s.trenches=[{x:650,y:350,face:0,owner:'FR'},{x:680,y:480,face:0,owner:'FR'}];for(const [role,x,y]of [['infantry',875,230],['infantry',900,270],['infantry',915,420],['infantry',920,490],['infantry',860,610],['artillery',955,350],['cavalry',930,560]])b.spawn('DE',role,x,y);b.s.convoys=Array.from({length:3},(_,i)=>({id:'convoy-'+i,name:'第'+(i+1)+'批运输',x:690+i*28,y:415+i*12,hp:100,departAt:90+i*65,escaped:false,destroyed:false,path:[],bridge:null,status:'准备出发 · '+(90+i*65)+'秒后出发'}));b.s.spares=45;}
  else{for(let i=0;i<8;i++)b.spawn('FR','infantry',175+(i%4)*25,440+Math.floor(i/4)*65);b.spawn('FR','artillery',360,360);b.spawn('FR','engineer',210,560);b.spawn('FR','cavalry',250,365);b.s.trenches=[{x:650,y:155,face:Math.PI,owner:'DE'},{x:695,y:230,face:Math.PI,owner:'DE'},{x:730,y:310,face:Math.PI,owner:'DE'},{x:650,y:485,face:Math.PI,owner:'DE'}];for(const [role,x,y]of [['infantry',650,155],['infantry',695,230],['infantry',730,310],['infantry',650,485],['infantry',785,280],['infantry',870,440],['artillery',900,310],['cavalry',865,520]])b.spawn('DE',role,x,y);for(const u of b.units('DE').filter(u=>u.role==='artillery'))u.ammo=8;b.s.spares=55;}
  if(b.s.assault){for(const u of b.units('FR').filter(u=>u.role==='artillery'))u.ammo=10;for(const u of b.units('DE').filter(u=>u.role==='artillery')){u.ammo=10;u.fireSector='village';}for(const [role,x,y]of [['infantry',940,165],['infantry',940,360],['artillery',860,120]]){const u=b.spawn('DE',role,x,y);if(role==='artillery'){u.ammo=10;u.fireSector='north';}else{u.duty='rear-guard';u.guardPost={x,y};}}}
  for(const p of cfg.rearRaiders||[]){const u=b.spawn('DE','cavalry',p.x,p.y);u.rearRaider=true;u.raidPost={...p};}
  if(cfg.followupOrder&&cfg.route==='FR')b.s.frenchOrder={active:false,units:[]};
  b.applyStartingRewards();
  for(const id of cfg.knownAtStart??(cfg.german?[]:['north','south','ford'])){const n=b.node(id);b.s.knownNodes.FR[id]={owner:n.owner,hp:n.hp,t:0};}b.refreshVision();b.log('电报：'+cfg.telegram);return b;
 }

 static load(raw,expectedRoute){let data;try{data=JSON.parse(raw);}catch{throw Error('局部战役存档无法读取');}const s=data?.localBattle,scenario=scenarioById(s?.scenario),cfg=scenario?.german?Germany.scenarioConfig(scenario,s):scenario;
  if(data?.version!==1||!s||s.version!==1||!cfg||!['briefing','active','won','lost'].includes(s.phase)||!Number.isFinite(s.t)||s.t<0||!Array.isArray(s.units)||!Array.isArray(s.nodes)||!s.explored||!s.memory||!s.knownNodes||!s.ai||!s.career||!s.stats||!s.groups||!Array.isArray(s.logs)||!Array.isArray(s.trenches)||!Array.isArray(s.shots))throw Error('局部战役存档结构无效');
  if(expectedRoute!==undefined&&cfg.route!==expectedRoute||data.player!==undefined&&data.player!==cfg.route||data.historical!==undefined&&data.historical?.route!==routes[cfg.route].saveRoute)throw Error('存档与所选国家战役不符');
  if(s.battlefieldRevision!==undefined&&(s.battlefieldRevision!==2||cfg.late||cfg.id===champagne.id&&!s.assault))throw Error('战场地形版本无效');
  const order=s.frenchOrder;
  if(order!==undefined){
   const roles=frenchOrders[cfg.id]?.roles||[];
   const ids=order?.units;
   if(!cfg.followupOrder||typeof order?.active!=='boolean'||order.active&&s.phase==='briefing'||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.length!==(order.active?roles.length:0)||ids.some((id,i)=>!s.units.some(u=>u.id===id&&u.side==='DE'&&u.role===roles[i])))throw Error('法国追加军令数据无效');
   if(order.active&&(cfg.id===aisne.id&&(!Array.isArray(s.convoys)||s.convoys.filter(c=>c?.escaped).length<2)||cfg.id===config.id&&s.secure<cfg.secureSec))throw Error('法国追加军令触发条件无效');
  }
  if(!Number.isInteger(s.nextId)||s.nextId<1||new Set(s.units.map(u=>u.id)).size!==s.units.length||s.units.some(u=>!Number.isInteger(u.id)||u.id<=0||u.id>=s.nextId||!roles[u.role]||!['FR','DE'].includes(u.side)||![u.x,u.y,u.hp,u.org,u.supply,u.ammo,u.deployed,u.cooldown].every(Number.isFinite)||u.x<0||u.x>W||u.y<0||u.y>H||u.hp<0||u.hp>100||u.org<0||u.org>100||u.supply<0||u.supply>1||u.ammo<0||u.ammo>40||!Array.isArray(u.path)||u.path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||!['move','attack','defend','recon','retreat','support','repair','bombard'].includes(u.mode)||u.autoFollow!==undefined&&typeof u.autoFollow!=='boolean'))throw Error('局部战役部队数据无效');
  if(s.units.some(u=>u.rearRaider!==undefined&&(typeof u.rearRaider!=='boolean'||u.rearRaider&&(cfg.id!==aisne.id||u.side!=='DE'||u.role!=='cavalry'||!u.raidPost||![u.raidPost.x,u.raidPost.y].every(Number.isFinite)||u.raidPost.x<20||u.raidPost.x>=470||u.raidPost.y<20||u.raidPost.y>680))))throw Error('撤运骑兵存档数据无效');
  if(typeof s.groups!=='object'||Array.isArray(s.groups)||Object.entries(s.groups).some(([key,ids])=>!['1','2','3'].includes(key)||!Array.isArray(ids)||ids.some(id=>!Number.isInteger(id)||!s.units.some(u=>u.id===id&&u.side==='FR'))))throw Error('局部战役编队数据无效');
  if(s.nodes.length!==cfg.facilities.length||cfg.facilities.some(f=>!s.nodes.some(n=>n.id===f.id&&n.x===f.x&&n.y===f.y))||s.nodes.some(n=>![null,'FR','DE'].includes(n.owner)||!Number.isFinite(n.hp)||n.hp<0||n.hp>100)||!['FR','DE'].every(side=>Array.isArray(s.explored[side])&&s.explored[side].length===COLS*ROWS&&s.explored[side].every(v=>v===0||v===1))||![s.supplies,s.spares,s.secure,s.losses.FR,s.losses.DE,s.career.best].every(Number.isFinite)||s.supplies<0||s.spares<0||!(s.choice===null||cfg.choices.some(c=>c.id===s.choice))||!validReward(s.career.reward))throw Error('局部战役任务数据无效');
  if(s.career.best<0||s.career.best>100||s.career.reward&&s.career.best<60||s.phase==='won'&&(!(s.score>=60&&s.score<=100)||careerRecord(s.career,cfg.id).best<s.score)||s.checkpoint!==null&&typeof s.checkpoint!=='string')throw Error('局部战役成绩或检查点无效');
  if(s.career.missions!==undefined&&(typeof s.career.missions!=='object'||!s.career.missions||Array.isArray(s.career.missions)||Object.entries(s.career.missions).some(([id,m])=>scenarioById(id)?.route!==cfg.route||!m||!Number.isFinite(m.best)||m.best<0||m.best>100||!validReward(m.reward)||m.reward&&m.best<60||m.outcome!==undefined&&(m.best<60||m.outcome!==germanOutcomes.get(id))||m.offers!==undefined&&(m.best<60||!Array.isArray(m.offers)||m.offers.length<1||m.offers.length>3||new Set(m.offers).size!==m.offers.length||m.offers.some(offer=>!rewardIndex.has(offer))))))throw Error('战役成长数据无效');
  if(s.parisTelegramRead!==undefined||s.parisScoreVersion!==undefined){
   if(cfg.id!=='de-amiens'||!(s.germanOperation?.revision>=4)||s.phase!=='won'||s.parisTelegramRead!==undefined&&s.parisTelegramRead!==true||s.parisScoreVersion!==undefined&&s.parisScoreVersion!==1)throw Error('巴黎战后记录无效');
  }
  if(s.career.legacyWestEnding!==undefined&&(cfg.route!=='DE'||s.career.legacyWestEnding!==true||!finishedOldGermanRoute(s.career)))throw Error('原西线结局记录无效');
  if(s.career.legacyEastEnding!==undefined&&(!cfg.german||s.career.legacyEastEnding!==true||!finishedOldEast(s.career)))throw Error('原东线结局记录无效');
  if(s.routeRevision!==undefined&&s.routeRevision!==2&&!(cfg.german&&s.routeRevision===3)||s.career.legacyUnlocks!==undefined&&(!Array.isArray(s.career.legacyUnlocks)||new Set(s.career.legacyUnlocks).size!==s.career.legacyUnlocks.length||s.career.legacyUnlocks.some(id=>!routes[cfg.route].scenarios.some(scene=>scene.id===id))))throw Error('战役开放记录无效');
  if(cfg.missionType==='escort'&&(!Array.isArray(s.convoys)||s.convoys.length!==3||new Set(s.convoys.map(c=>c.id)).size!==3||s.convoys.some(c=>![c.x,c.y,c.hp,c.departAt].every(Number.isFinite)||c.hp<0||c.hp>100||c.x<0||c.x>W||c.y<0||c.y>H||typeof c.escaped!=='boolean'||typeof c.destroyed!=='boolean'||c.escaped&&c.destroyed||!Array.isArray(c.path)||c.path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))))throw Error('运输队数据无效');
  if(s.assault!==undefined&&(cfg.id!==champagne.id||!s.assault||s.assault.version!==1||!Array.isArray(s.assault.delivered)||s.assault.delivered.length>3||new Set(s.assault.delivered).size!==s.assault.delivered.length||s.assault.delivered.some(id=>!Number.isInteger(id)||!s.units.some(u=>u.id===id&&u.side==='FR'&&u.role==='infantry'&&u.hp>0&&u.breakthrough===true))||s.units.some(u=>u.breakthrough===true&&!s.assault.delivered.includes(u.id))))throw Error('纵深突破存档无效');
  if(s.assault&&s.ai.breachNode!==undefined&&!['lookout','station'].includes(s.ai.breachNode))throw Error('纵深反击存档无效');
  if(s.units.some(u=>u.fireSector!==undefined&&(!s.assault||u.side!=='DE'||u.role!=='artillery'||!['north','village'].includes(u.fireSector))))throw Error('炮兵防区存档无效');
  if(s.units.some(u=>u.breakthrough!==undefined&&(typeof u.breakthrough!=='boolean'||u.breakthrough&&!s.assault)))throw Error('突破部队存档无效');
  if(cfg.german)Germany.validate(s,cfg);
  else if(s.germanOperation!==undefined||s.germanAction!==undefined||s.lodz!==undefined||s.naroch!==undefined)throw Error('德国行动与所选战役不符');
  Late.validate(s,cfg);if(cfg.italy)Italy.validate(s,cfg);else if(s.piave!==undefined)throw Error('皮亚韦河任务数据不匹配');if(cfg.marne)Marne.validate(s,cfg);else if(s.marne!==undefined)throw Error('马恩防御任务不匹配');
  if(cfg.amiens)Amiens.validate(s,cfg);else if(s.amiens!==undefined)throw Error('亚眠任务不匹配');
  validateServices(s);Tactics.validate(s);if(s.units.some(u=>u.role==='tank'&&!cfg.tanksAllowed))throw Error('本关不开放坦克');
  if(s.checkpoint){try{const cp=JSON.parse(s.checkpoint);if(cp.scenario!==cfg.id||cp.battlefieldRevision!==s.battlefieldRevision||!!cp.assault!==!!s.assault||cp.operation?.combatRevision!==s.operation?.combatRevision||cp.operation?.finaleRevision!==s.operation?.finaleRevision||cp.germanOperation?.terrainRevision!==s.germanOperation?.terrainRevision||cfg.id==='de-lys'&&(cp.germanOperation?.revision>=5)!==(s.germanOperation?.revision>=5)||!!cp.frenchOrder!==!!s.frenchOrder||cp.frenchOrder?.active&&!s.frenchOrder?.active||cp.phase!=='active'||cp.t>s.t||cp.checkpoint!==undefined)throw Error();Battle.load(JSON.stringify({version:1,localBattle:{...cp,checkpoint:null}}));}catch{throw Error('局部战役检查点无效');}}
  const copy=clone(s);migrateRouteProgress(copy,cfg);for(const u of copy.units)if(u.autoFollow===undefined)u.autoFollow=u.mode==='support'&&u.support?.length>0;const battle=new Battle(copy);battle.validateCover();return battle;
 }
 serialize(){const slot=routes[this.route];return JSON.stringify({version:1,player:slot.country,countries:{[slot.country]:{}},day:Math.floor(this.s.t),historical:{route:slot.saveRoute,stage:this.route==='FR'?0:this.routeScenarios.findIndex(c=>c.id===this.s.scenario),phase:this.s.phase},localBattle:this.s});}
 spawn(side,role,x,y){if(role==='tank'&&!this.config.tanksAllowed)throw Error('本关地形或年代不允许部署坦克');const u={id:this.s.nextId++,side,role,x,y,hp:100,org:side==='FR'?85:90,supply:1,ammo:role==='artillery'?14:0,deployed:0,cooldown:0,mode:'defend',target:null,path:[],support:[],autoFollow:false,suppressed:0,entrench:side==='DE'?.6:0,status:'待命',lastHit:-100};this.s.units.push(u);return u;}
 units(side){return this.s.units.filter(u=>u.hp>0&&!u.breakthrough&&(!side||u.side===side));}
 preservedInfantry(){return this.units('FR').filter(u=>u.role==='infantry').length+(this.s.assault?.delivered.length||0);}
 normalizeGroups(){const seen=new Set();for(const key of ['1','2','3']){const original=this.s.groups[key];if(!original)continue;const ids=original.filter(id=>{if(seen.has(id))return false;seen.add(id);return true;});if(!ids.length)delete this.s.groups[key];else if(ids.length!==original.length)this.s.groups[key]=ids;}}
 groupUnits(slot){return this.units('FR').filter(u=>(this.s.groups[String(slot)]||[]).includes(u.id)).map(u=>u.id);}
 setGroup(slot,ids){const key=String(slot);if(!['1','2','3'].includes(key)||!Array.isArray(ids)||ids.some(id=>!Number.isInteger(id)))return {ok:false,message:'无效编队'};const members=[...new Set(ids)].filter(id=>this.units('FR').some(u=>u.id===id));if(!members.length)return {ok:false,message:'先选择存活的己方部队'};for(const other of ['1','2','3']){if(other===key)continue;const remaining=this.groupUnits(other).filter(id=>!members.includes(id));if(remaining.length)this.s.groups[other]=remaining;else delete this.s.groups[other];}this.s.groups[key]=members;return {ok:true,message:`已编入编队 ${key}，每支部队只属于一队`};}
 node(id){return this.s.nodes.find(n=>n.id===id);}
 log(text){this.s.logs.unshift({t:Math.floor(this.s.t),text});this.s.logs=this.s.logs.slice(0,40);}
 ground(p){return groundOn(this.config.terrain,p);}
 road(p){return this.config.terrain.roads.some(r=>r.slice(1).some((b,i)=>segment(p,r[i],b)<15));}
 riverX(y){return riverX(y);}
 choose(id){if(this.s.phase!=='briefing'||this.s.choice)return {ok:false,message:'战前方案已经确定'};if(!this.config.choices.some(c=>c.id===id))return {ok:false,message:'无效方案'};this.s.choice=id;if(this.operationRules){this.operationRules.choose(this,id);this.refreshVision();return {ok:true};}const rear=this.node('rear');if(id==='shells'){this.s.supplies+=25;for(const u of this.units('FR').filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+8);}else if(id==='reserve'){this.s.supplies-=15;this.spawn('FR','infantry',130,610);}else if(id==='repair'){this.s.spares+=30;this.spawn('FR','engineer',405,490);}else if(id==='escort'){this.spawn('FR','infantry',675,380);for(const u of this.units('FR').filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+6);}else if(id==='barrage'){this.s.supplies-=15;if(this.s.assault){for(const u of this.units('FR').filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+8);}else{const gun=this.spawn('FR','artillery',380,350);gun.ammo=Math.min(40,gun.ammo+4*Math.min(this.rewardCap(),this.rewardCount('guns'))+8*this.growth['shell-train']);for(const u of this.units('FR').filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+10);}}else if(id==='sustain'){this.s.supplies+=45;this.s.spares+=20;this.spawn('FR','infantry',rear.x+65,rear.y-30);}return {ok:true};}

 begin(){if(this.s.phase!=='briefing'||!this.s.choice)return false;this.s.phase='active';this.checkpoint();return true;}
 checkpoint(){
  // A flood can remove a trench and save the checkpoint during the same tick.
  for(const u of this.units('FR')){
   if(u.leavingHouse&&u.leavingHouse.until<=this.s.t)delete u.leavingHouse;
   if(u.garrison&&!this.coverSite(u.garrison))this.settleCover(u);
  }
  const saved=clone(this.s);delete saved.checkpoint;this.s.checkpoint=JSON.stringify(saved);}
 restore(){if(!this.s.checkpoint||this.s.phase==='won')return false;const career=clone(this.s.career),s=JSON.parse(this.s.checkpoint);s.checkpoint=this.s.checkpoint;const b=Battle.load(JSON.stringify({version:1,localBattle:s}));this.s=b.s;this.s.career=career;this.visible=b.visible;this.pathCache.clear();this.damageReports=new WeakMap();this.damageHistory=[];return true;}
 routeProgress(){
  return this.routeScenarios.map((scenario,index)=>{
   const record=careerRecord(this.s.career,scenario.id);
   const prerequisites=scenario.prerequisites??this.routeScenarios.slice(Math.max(0,index-1),index).map(c=>c.id);
   const unmet=prerequisites.filter(id=>{
    const prerequisite=careerRecord(this.s.career,id);
    return prerequisite.best<60||!prerequisite.reward;
   });
   const completed=record.best>=60,current=scenario.id===this.s.scenario;
   return {id:scenario.id,title:scenario.title,unlocked:completed||current||!!this.s.career.legacyUnlocks?.includes(scenario.id)||!unmet.length,completed,best:record.best,reward:record.reward,current,unmet};
  });
 }
 startScenario(id){
  if(!this.routeProgress().some(c=>c.id===id&&c.unlocked))throw Error('先完成该关的前置任务并选择成长');
  return Battle.create(this.s.career,id);
 }
 next(){
  if(this.isParisFinale()&&this.s.phase==='won')throw Error('当前战线已打完，返回选关继续其他战线');
  if(this.s.phase!=='won'||!careerRecord(this.s.career,this.s.scenario).reward)throw Error('通关并选择奖励后再进入下一关');
  const id=this.followingScenarioId();
  if(!id)throw Error('当前战线已打完，返回选关继续其他战线');
  return this.startScenario(id);
 }
 retry(){return Battle.create(this.s.career,this.s.scenario);}
 followingScenarioId(){
  if(Object.hasOwn(this.config,'nextScenarioId'))return this.config.nextScenarioId;
  const index=this.routeScenarios.findIndex(c=>c.id===this.s.scenario);
  return this.routeScenarios[index+1]?.id||null;
 }
 isParisFinale(){return this.s.scenario==='de-amiens'&&this.s.germanOperation?.revision>=4;}
 rewardCap(){return this.route==='DE'?4:3;}
 rewardCount(id){const records=this.s.career.missions||{};
  const count=Object.values(records).filter(record=>record.reward===id).length;
  return count+(this.route==='FR'&&!records[config.id]&&this.s.career.reward===id?1:0);}
 rewardDefinition(id){
  return rewardIndex.get(id)||(typeof id==='string'&&Object.hasOwn(legacyRewards,id)?{...legacyRewards[id],cap:this.rewardCap()}:undefined);
 }
 offeredRewards(){
  const record=careerRecord(this.s.career,this.s.scenario);
  if(this.isParisFinale()||this.s.phase!=='won'||record.reward)return [];
  const available=rewards.filter(reward=>this.rewardCount(reward.id)<reward.cap).map(reward=>reward.id);
  // A pre-update save awaiting a choice gets stable offers without a migration.
  const order=shuffleRewards(available,rewardSeed(this.s.scenario+':'+record.best));
  const saved=(record.offers||[]).filter(id=>available.includes(id));
  const ids=[...saved,...order.filter(id=>!saved.includes(id))].slice(0,3);
  return ids.map(id=>rewardIndex.get(id));
 }
 claim(id){
  const offers=this.offeredRewards().map(reward=>reward.id);
  if(!offers.includes(id))return false;
  recordCareer(this.s.career,this.s.scenario,{reward:id,offers});
  return true;
 }
 applyStartingRewards(){
  const stack=id=>Math.min(this.rewardCap(),this.rewardCount(id));
  const growth=this.growth, extraShells=4*stack('guns')+8*growth['shell-train'];
  this.s.supplies+=20*stack('logistics')+30*growth['supply-depot'];
  this.s.spares+=20*stack('staff')+24*growth['field-works'];
  for(const u of this.units('FR').filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+extraShells);
  if(!growth.reinforcement)return;
  const rear=this.node('rear');
  let remaining=growth.reinforcement;
  // Place reservists on nearby land, clear of preset formations.
  for(const radius of [28,50,72]){
   for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const position={x:rear.x+radius*Math.cos(angle),y:rear.y+radius*Math.sin(angle)};
    if(!this.passable(position,'infantry')||this.units().some(u=>dist(u,position)<19))continue;
    this.spawn('FR','infantry',position.x,position.y);
    if(--remaining===0)return;
   }
  }
 }

 passable(p,role){if(this.ground(p)==='lake'||role==='tank'&&(this.config.tanksDisabled||this.ground(p)==='mountain'))return false;if(p.x<20||p.x>980||p.y<20||p.y>680)return false;if(this.config.riverEnabled===false||Math.abs(p.x-this.riverX(p.y))>17)return true;return this.s.nodes.some(n=>n.kind==='bridge'&&n.hp>=60&&Math.abs(p.y-n.y)<22)||!['artillery','tank'].includes(role)&&this.s.nodes.some(n=>n.kind==='ford'&&Math.abs(p.y-n.y)<23);}
 traversable(a,b,role){const steps=Math.max(1,Math.ceil(dist(a,b)/4));for(let i=1;i<=steps;i++)if(!this.passable({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps},role))return false;return true;}
 path(u,p){if(!this.passable(p,u.role))return [];if(dist(u,p)<.1)return [];if(this.traversable(u,p,u.role))return [{x:p.x,y:p.y}];const end=cell(p),start=cell(u),key=`${u.x.toFixed(1)}:${u.y.toFixed(1)}:${end}:${p.x.toFixed(1)}:${p.y.toFixed(1)}:${u.role}:${this.node('south').hp>=60}:${this.node('north').hp>=60}`;if(this.pathCache.has(key))return clone(this.pathCache.get(key));const open=new PathQueue(),cost=new Map([[start,0]]),prev=new Map(),seen=new Set();open.push(start,0);
  while(open.length){const i=open.pop();if(seen.has(i))continue;if(i===end){const route=[{x:p.x,y:p.y}];let v=i;while(v!==start){route.unshift(center(v));v=prev.get(v);}const smooth=[];let origin=u,j=0;while(j<route.length){let k=route.length-1;while(k>j&&!this.traversable(origin,route[k],u.role))k--;if(!this.traversable(origin,route[k],u.role))return [];smooth.push(route[k]);origin=route[k];j=k+1;}this.pathCache.set(key,clone(smooth));if(this.pathCache.size>300)this.pathCache.clear();return smooth;}
   if(seen.has(i))continue;seen.add(i);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=i%COLS+dx,y=Math.floor(i/COLS)+dy;if(x<0||x>=COLS||y<0||y>=ROWS)continue;const j=y*COLS+x,q=center(j),origin=i===start?u:center(i);if(!this.traversable(origin,q,u.role))continue;const v=cost.get(i)+Math.hypot(dx,dy)*(this.road(q)?.75:this.ground(q)==='forest'?1.5:1);if(v<(cost.get(j)??Infinity)){cost.set(j,v);prev.set(j,i);open.push(j,v+dist(q,center(end))/CELL*.75);}}
  }this.pathCache.set(key,[]);return [];
 }
 coverSite(order){
  if(order.kind==='house'){
   const site=houseRoofs(this.config)[Number(order.id.slice(6))];
   return site?.id===order.id?site:null;
  }
  const trench=this.s.trenches.find(t=>trenchId(t)===order.id&&t.owner!=='DE');
  return trench?trenchSite(trench):null;
 }
 coverTargets(kind){
  const used=new Map();
  for(const u of this.units('FR')){
   if(u.garrison)used.set(u.garrison.id,(used.get(u.garrison.id)||0)+1);
   if(u.leavingHouse&&u.leavingHouse.id!==u.garrison?.id)used.set(u.leavingHouse.id,1);
  }
  const sites=kind==='house'?houseRoofs(this.config).filter(s=>this.s.explored.FR[cell(s)]):
   kind==='trench'?this.s.trenches.filter(t=>t.owner==='FR'||(!t.owner&&this.visible.FR.has(cell(t)))).map(trenchSite):[];
  return sites.map(site=>({...site,used:used.get(site.id)||0}));
 }
 releaseCoverOrder(u){
  if(u.garrison?.arrived&&u.garrison.kind==='house'&&!u.leavingHouse){
   const {id,x,y}=u.garrison;u.leavingHouse={id,x,y,until:this.s.t+12};
  }
  delete u.garrison;
 }
 leaveCover(ids){
  const active=this.units('FR').filter(u=>ids.includes(u.id)&&(u.garrison||u.leavingHouse));
  if(!active.length)return {ok:false,message:'所选分队没有驻防命令'};
  const result=this.halt(active.map(u=>u.id));
  if(!result.ok)return result;
  const waiting=active.filter(u=>u.leavingHouse).length;
  return {ok:true,message:[waiting?waiting+'支正在撤出房屋':'',active.length>waiting?(active.length-waiting)+'支已解除驻防':''].filter(Boolean).join('；')};
 }
 orderCover(ids,kind,x,y){
  const selected=this.units('FR').filter(u=>ids.includes(u.id));
  const candidates=selected.filter(u=>['infantry','engineer'].includes(u.role));
  if(!candidates.length)return {ok:false,message:'请选择步兵或工兵'};
  const name=kind==='house'?'房屋':'战壕',p={x,y};
  const hit=this.coverTargets(kind).filter(site=>coverHit(p,site)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if(!hit)return {ok:false,message:'此处没有已发现的可驻守'+name};
  if(this.seen('FR').some(e=>dist(e,hit)<13))return {ok:false,message:'入口有可见敌军，暂时无法驻入'};
  const booked=new Map();
  for(const u of this.units('FR')){
   if(u.garrison?.id===hit.id)booked.set(u.garrison.slot,u.id);
   if(u.leavingHouse?.id===hit.id)booked.set(0,u.id);
  }
  let count=0,full=0,unreachable=0,existing=0;
  for(const u of candidates.sort((a,b)=>dist(a,hit)-dist(b,hit))){
   if(u.garrison?.id===hit.id){existing++;continue;}
   let free=false,assigned=false;
   for(let slot=0;slot<hit.capacity;slot++){
    if(booked.has(slot)&&booked.get(slot)!==u.id)continue;
    free=true;
    const berth=coverBerth(hit,slot),route=this.path(u,berth);
    if(!this.passable(berth,u.role)||(!route.length&&dist(u,berth)>.1))continue;
    this.releaseCoverOrder(u);
    u.garrison={id:hit.id,kind,slot,...berth,arrived:false};
    Object.assign(u,{path:route,target:{...berth},mode:'move',support:[],autoFollow:false,work:null,workPaused:true,entrench:0});
    this.settleCover(u);u.status=this.commandState(u).status;
    booked.set(slot,u.id);assigned=true;count++;break;
   }
   if(!assigned){if(free)unreachable++;else full++;}
  }
  const messages=[];
  if(count)messages.push(count+'支分队已接令驻入'+name);
  if(existing)messages.push(existing+'支已在驻守或前往');
  if(full)messages.push(name+'已满，'+full+'支保留原令');
  if(unreachable)messages.push(unreachable+'支没有可通行路线');
  if(selected.length>candidates.length)messages.push('其他兵种保留原令');
  return {ok:count+existing>0,message:messages.join('；')};
 }
 settleCover(u){
  const g=u.garrison;if(!g)return;
  if(this.coverSite(g)){
   if(u.leavingHouse||g.arrived||u.path.length)return;
   if(dist(u,g)<=.1&&!this.seen('FR').some(e=>dist(e,u)<13)){
    g.arrived=true;u.mode='defend';u.status=g.kind==='house'?'驻守房屋':'驻守战壕';return;
   }
  }
  delete u.garrison;Object.assign(u,{path:[],target:null,mode:'defend',status:'驻防未能完成'});
 }
 validateCover(){
  const used=new Map();
  const fail=()=>{throw Error('局部战役驻防数据无效');};
  const claim=(id,slot,unit)=>{
   const key=id+'@'+slot;
   if(used.has(key)&&used.get(key)!==unit.id)fail();
   used.set(key,unit.id);
  };
  for(const u of this.s.units){
   const g=u.garrison,l=u.leavingHouse;
   if(g===undefined&&l===undefined)continue;
   if(this.s.phase==='briefing'&&(l||!g?.arrived||g.kind!=='house'||u.role!=='infantry'||!this.config.initialInfantryHouses?.includes(g.id)))fail();
   if(u.side!=='FR'||!['infantry','engineer'].includes(u.role)||u.hp<=0||u.breakthrough)fail();
   if(l!==undefined){
    if(typeof l?.id!=='string'||!Number.isFinite(l.until)||l.until<=this.s.t||l.until>this.s.t+12.001)fail();
    const site=this.coverSite({kind:'house',id:l.id});
    if(!site||l.x!==site.x||l.y!==site.y||dist(u,l)>.1)fail();
    claim(l.id,0,u);
   }
   if(g===undefined)continue;
   if(typeof g?.id!=='string'||!['house','trench'].includes(g.kind)||typeof g.arrived!=='boolean'||!Number.isInteger(g.slot))fail();
   const site=this.coverSite(g);
   if(!site||g.slot<0||g.slot>=site.capacity)fail();
   const berth=coverBerth(site,g.slot);
   if(g.x!==berth.x||g.y!==berth.y||!Number.isFinite(u.target?.x)||!Number.isFinite(u.target?.y)||dist(u.target,g)>.1)fail();
   if(g.arrived?(l||u.path.length||dist(u,g)>.1||u.mode!=='defend'):(u.mode!=='move'||!u.path.length&&dist(u,g)>.1||u.path.length&&dist(u.path.at(-1),g)>.1))fail();
   claim(g.id,g.slot,u);
  }
 }
 order(ids,mode,x,y,append=false){if(this.s.phase!=='active')return {ok:false,message:'请先开始作战'};if((mode==='garrison-house'||mode==='garrison-trench')&&Number.isFinite(x)&&Number.isFinite(y))return this.orderCover(ids,mode.slice(9),x,y);if(!['move','attack','defend','recon','retreat','support','repair','bombard'].includes(mode)||!Number.isFinite(x)||!Number.isFinite(y))return {ok:false,message:'未知命令'};const selected=this.units('FR').filter(u=>ids.includes(u.id));if(!selected.length)return {ok:false,message:'先选择部队'};const front=selected.filter(u=>u.role!=='artillery'),centerPoint={x:clamp(x,25,975),y:clamp(y,25,675)},origin=selected.reduce((p,u)=>({x:p.x+u.x/selected.length,y:p.y+u.y/selected.length}),{x:0,y:0}),travel=dist(origin,centerPoint),dx=(centerPoint.x-origin.x)/(travel||1),dy=(centerPoint.y-origin.y)/(travel||1);let count=0,reason='没有可执行的部队';const waiting=[];
  for(let i=0;i<selected.length;i++){const u=selected[i];if(mode==='repair'&&u.role!=='engineer'){reason='仅工兵可作业';continue;}if(mode==='bombard'){if(u.role!=='artillery'){reason='仅炮兵可轰击';continue;}Object.assign(u,{mode,target:{...centerPoint},path:[],support:[],autoFollow:false,fireArea:null});const state=this.commandState(u);u.status=state.status;if(state.blocked)waiting.push('炮兵 '+u.id+'：'+state.status);count++;continue;}
   let p={...centerPoint},support=[],autoFollow=false,nextMode=mode;
   if(mode==='repair'){const n=this.s.nodes.find(n=>n.kind==='bridge'&&dist(n,p)<65);if(n)p={x:n.x+(u.x<n.x?-40:40),y:n.y};}
   else if(mode==='retreat')p={x:this.node('rear').x+30+(i%3)*22,y:this.node('rear').y-40+Math.floor(i/3)*20};
   else if(mode==='support'){if(u.role!=='artillery'){reason='仅炮兵可支援';continue;}support=(front.length?front:this.units('FR').filter(v=>v.role==='infantry'&&dist(v,centerPoint)<150)).map(v=>v.id);autoFollow=support.length>0;if(dist(u,centerPoint)>roles.artillery.range){const d=dist(u,centerPoint);p={x:centerPoint.x+(u.x-centerPoint.x)/d*220,y:centerPoint.y+(u.y-centerPoint.y)/d*220};}else p={x:u.x,y:u.y};}
   else if(selected.length>1){const d=dist(u,centerPoint),spacing=Math.min(this.config.formationSpacing||20,d*.2),members=u.role==='artillery'&&front.length?selected.filter(v=>v.role==='artillery'):front.length?front:selected,index=members.indexOf(u),cols=Math.min(3,members.length),rows=Math.ceil(members.length/cols),lateral=(index%cols-(cols-1)/2)*spacing,depth=(Math.floor(index/cols)-(rows-1)/2)*spacing*.65;p.x+=-dy*lateral+dx*depth;p.y+=dx*lateral+dy*depth;if(u.role==='artillery'&&front.length){const rear=Math.min(85,d*.4);p.x+=(u.x-centerPoint.x)/(d||1)*rear;p.y+=(u.y-centerPoint.y)/(d||1)*rear;if(mode==='attack'){support=front.map(v=>v.id);nextMode='support';}}}
   if(!this.passable(p,u.role)&&Math.abs(p.x-this.riverX(p.y))<25)p.x=this.riverX(p.y)+(u.x<this.riverX(p.y)?-36:36);p.x=clamp(p.x,25,975);p.y=clamp(p.y,25,675);const route=this.path(u,p);if(!route.length&&dist(u,p)>1){reason=u.role==='tank'?'坦克无法通过山地、水面或渡口，请选择平地与完好桥梁':this.ground(p)==='lake'?'湖泊无法通行，请绕行':u.role==='artillery'?'无炮兵通路，请改走可用桥梁':'无通路，请绕开水面或使用桥梁与渡口';continue;}
   this.releaseCoverOrder(u);Object.assign(u,{path:append?[...u.path,...route]:route,target:p,mode:nextMode,support,autoFollow,entrench:0,status:'执行'+({move:'机动',attack:'进攻',defend:'防守',recon:'侦察',retreat:'撤退',repair:'工程',support:'支援'}[mode]||mode)});if(u.role==='engineer'){u.work=null;u.workPaused=false;}if(u.role==='artillery'){u.fireArea=nextMode==='support'?{...centerPoint}:null;u.status=this.commandState(u).status;}count++;
  }return {ok:count>0,message:count?`${count}支分队已接令${waiting.length?'；'+waiting.join('；'):''}`:reason};
 }
 halt(ids){if(this.s.phase!=='active')return {ok:false,message:'请先开始作战'};const units=this.units('FR').filter(u=>ids.includes(u.id));for(const u of units){this.releaseCoverOrder(u);Object.assign(u,{path:[],target:null,mode:'defend',support:[],autoFollow:false,fireArea:null,work:null,workPaused:true,status:'待命'});}return {ok:units.length>0,message:units.length?`${units.length}支分队已停止`: '先选择部队'};}
 artilleryTarget(u){if(u.mode==='bombard')return u.target;const supported=this.units(u.side).filter(v=>(u.support||[]).includes(v.id)),area=u.mode==='support'?(supported.length?supported.reduce((p,v)=>({x:p.x+v.x/supported.length,y:p.y+v.y/supported.length}),{x:0,y:0}):(u.fireArea||u.target)):null,candidates=this.seen(u.side).filter(e=>(!u.fireSector||(u.fireSector==='north'?e.y<245:e.y>=245))&&dist(u,e)>=roles.artillery.min&&dist(u,e)<=roles.artillery.range&&(!area||dist(e,area)<180));candidates.sort((a,b)=>(a.role==='artillery'?-50:0)+dist(a,u)-(b.role==='artillery'?-50:0)-dist(b,u));return candidates[0]||null;}
 commandState(u){
  if(u.leavingHouse)return {label:'撤出房屋',status:'撤出房屋 · 剩'+Math.ceil(Math.max(0,u.leavingHouse.until-this.s.t))+'秒',blocked:false,reason:''};
  if(u.garrison){const name=u.garrison.kind==='house'?'房屋':'战壕',pinned=!u.garrison.arrived&&!!this.pinningEnemy(u);return {label:'驻守'+name,status:pinned?'遭战壕阻击，驻防途中受阻':u.garrison.arrived?'驻守'+name:'前往'+name,blocked:pinned,reason:pinned?'遭战壕阻击':''};}
  if(this.config.late||this.config.german){const custom=(this.config.german?Germany:Late).engineerState?.(this,u);if(custom)return custom;}const label=u.role==='artillery'?({move:'转移炮位',retreat:'撤回后方',support:u.autoFollow?'跟随支援':'区域支援',bombard:'定点炮击'}[u.mode]||'自动支援'):({move:'机动',attack:'进攻',defend:'防守',recon:'侦察',retreat:'撤回后方',repair:'修桥 / 筑垒'}[u.mode]||'待命'),result=(status,blocked=false)=>({label,status,blocked,reason:blocked?status:''});
  if(u.role==='artillery'){if(u.path.length)return result(u.mode==='retreat'?'撤回后方':'转移炮位');if(u.mode==='retreat')return result('已撤回，停止开火');if(u.mode==='bombard'){if(!u.target)return result('尚未指定轰击目标',true);const distance=dist(u,u.target);if(distance<roles.artillery.min)return result('目标太近，最小射程70',true);if(distance>roles.artillery.range)return result('目标超过310射程，请转移炮位或更换目标',true);}if(u.ammo<1)return result('炮弹不足',true);if(u.deployed<8)return result('部署中：剩余'+Math.ceil(8-u.deployed)+'秒',true);if(u.cooldown>0)return result('装填中：剩余'+Math.ceil(u.cooldown)+'秒',true);return this.artilleryTarget(u)?result('准备开火'):result('射程内没有可见目标',true);}
  const seen=this.seen(u.side);if(u.path.length){if(this.pinningEnemy(u))return result('遭战壕正面阻击：压制守军或从侧翼绕行',true);if(u.mode==='retreat')return result('撤回后方');if(['attack','defend','recon'].includes(u.mode)&&seen.some(e=>dist(u,e)<(u.mode==='recon'?roles[u.role].sight*.83:roles[u.role].range*.85)&&this.los(u,e)))return result('接敌，暂停推进');return result('行军中');}if(u.mode==='retreat')return result('后方休整');if(u.role==='engineer'&&u.workPaused)return result('作业已停止');const bridge=u.role==='engineer'?this.s.nodes.find(n=>n.kind==='bridge'&&n.hp<100&&dist(n,u)<62):null;if(u.role==='engineer'&&(u.work||u.mode==='repair'||bridge)){if(seen.some(e=>dist(u,e)<85))return result('附近有敌军，暂停工程',true);if(u.work)return result((u.work.id==='trench'?'筑垒':'修桥')+'中：'+Math.floor(u.work.progress)+'秒');const cost=bridge?20:12;if(this.s.spares<cost)return result('工程物资不足：'+(bridge?'修桥需要20':'筑垒需要12'),true);if(bridge)return result('准备修桥');if(this.s.trenches.some(t=>t.owner==='FR'&&dist(t,u)<50))return result('附近已有我方阵地',true);if(this.s.trenches.filter(t=>t.owner==='FR').length>=4)return result('已达到4处阵地上限',true);return result('准备筑垒');}if(seen.some(e=>dist(u,e)<roles[u.role].range&&this.los(u,e)))return result('交火中');return result(u.mode==='defend'?'就地防守':'待命');
 }
 serviceCheck(kind,target){
  const spec=fieldServices[kind];
  if(typeof kind!=='string'||!Object.hasOwn(fieldServices,kind)||this.s.phase!=='active')return '本次行动不可请求支援';
  if(this.s.fieldCalls?.some(c=>c.kind===kind))return '本场已调用';
  if(this.s.supplies<spec.cost)return '军需不足';
  if(target!==undefined){
   if(!onBattlefield(target))return '请在战场内选点';
   if(kind==='aid'&&!this.units('FR').some(u=>u.role!=='tank'&&dist(u,target)<=spec.radius))return '救护范围内需要己方非坦克分队';
  }
  return '';
 }
 requestService(kind,p){
  const message=this.serviceCheck(kind,p);
  if(message||!onBattlefield(p))return {ok:false,message:message||'请在战场内选点'};
  const spec=fieldServices[kind];
  this.s.supplies-=spec.cost;
  (this.s.fieldCalls??=[]).push({kind,at:this.s.t,x:p.x,y:p.y});
  if(kind==='smoke')this.observerCache.clear();
  this.refreshVision();
  this.log(spec.name+'已抵达，持续 '+spec.seconds+' 秒。军需 −'+spec.cost+'。');
  return {ok:true,message:spec.name+'已部署'};
 }
 service(kind){return this.s.fieldCalls?.find(c=>c.kind===kind&&this.s.t<c.at+fieldServices[kind].seconds);}
 los(a,b){const d=dist(a,b),cloud=this.service('smoke');
  if(cloud&&d>45&&segment(cloud,[a.x,a.y],[b.x,b.y])<=fieldServices.smoke.radius)return false;
  const steps=Math.ceil(d/18);for(let i=1;i<steps;i++){const p={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps};if(['forest','town','mountain'].includes(this.ground(p))&&dist(a,p)>45&&dist(p,b)>25)return false;}return true;}
 revisedFinale(){return this.config.missionType==='encirclement'&&this.s.operation?.finaleRevision>=2;}
 controlsFinale(u){return Late.controlsFinale(this,u);}
 observers(side){const list=this.units(side).map(u=>{const highGround=['hill','mountain'].includes(this.ground(u));const reconBonus=u.role==='cavalry'&&this.revisedFinale()?1.35:1.18;return {x:u.x,y:u.y,range:roles[u.role].sight*(highGround?1.25:1)*(u.mode==='recon'?reconBonus*(side==='FR'&&u.role==='cavalry'?1+.2*this.growth['mounted-recon']:1):1)};});for(const n of this.s.nodes.filter(n=>n.owner===side))list.push({x:n.x,y:n.y,range:n.kind==='lookout'?245:n.kind==='base'?130:65});return list;}
 refreshVision(record=true){for(const side of ['FR','DE']){const visible=new Set(),observers=this.observers(side);for(const o of observers){const key=o.x+':'+o.y+':'+o.range;let cells=this.observerCache.get(key);if(cells){this.observerCache.delete(key);this.observerCache.set(key,cells);}else{cells=[];const r=o.range;for(let y=Math.max(0,Math.floor((o.y-r)/CELL));y<Math.min(ROWS,Math.ceil((o.y+r)/CELL));y++)for(let x=Math.max(0,Math.floor((o.x-r)/CELL));x<Math.min(COLS,Math.ceil((o.x+r)/CELL));x++){const i=y*COLS+x,p=center(i),d=dist(o,p);if(d<=r&&(d<45||this.los(o,p)))cells.push(i);}this.observerCache.set(key,cells);if(this.observerCache.size>512)this.observerCache.delete(this.observerCache.keys().next().value);}for(const i of cells){visible.add(i);if(record)this.s.explored[side][i]=1;}}if(side==='FR'){
    const air=this.service('scout');
    if(air)for(let i=0;i<COLS*ROWS;i++){
     if(dist(air,center(i))>fieldServices.scout.radius)continue;
     visible.add(i);if(record)this.s.explored.FR[i]=1;
    }
   }
   this.visible[side]=visible;if(!record)continue;
   for(const u of this.units(side==='FR'?'DE':'FR'))if(visible.has(cell(u))){const fresh=!this.s.memory[side][u.id];this.s.memory[side][u.id]={id:u.id,x:u.x,y:u.y,role:u.role,t:this.s.t};if(side==='FR'&&fresh){this.s.stats.scouted++;this.log(`侦察接触：发现敌方${roles[u.role].name}活动。`);}}
   for(const [id,m]of Object.entries(this.s.memory[side]))if(visible.has(cell(m))&&!this.units(side==='FR'?'DE':'FR').some(u=>u.id===Number(id)&&visible.has(cell(u))))delete this.s.memory[side][id];
   for(const n of this.s.nodes)if(n.owner===side||visible.has(cell(n)))this.s.knownNodes[side][n.id]={owner:n.owner,hp:n.hp,t:this.s.t};
  }}
 seen(side){return this.units(side==='FR'?'DE':'FR').filter(u=>this.visible[side].has(cell(u)));}
 view(side='FR'){const enemies=this.seen(side),ids=new Set(enemies.map(u=>u.id));return {t:this.s.t,phase:this.s.phase,units:[...this.units(side).map(clone),...enemies.map(clone)],stale:Object.values(this.s.memory[side]).filter(m=>!ids.has(m.id)&&this.s.t-m.t<300).map(m=>({...m,age:Math.floor(this.s.t-m.t)})),visible:[...this.visible[side]],explored:this.s.explored[side].slice(),nodes:this.s.nodes.map(n=>{const k=this.s.knownNodes[side][n.id];return {...this.config.facilities.find(f=>f.id===n.id),owner:k?.owner??null,hp:k?.hp??null,known:!!k,stale:k&&!this.visible[side].has(cell(n))&&n.owner!==side};}),convoys:(this.s.convoys||[]).filter(c=>side==='FR'||this.visible[side].has(cell(c))).map(c=>({id:c.id,name:c.name,x:c.x,y:c.y,hp:c.hp,status:c.status,escaped:c.escaped,destroyed:c.destroyed})),logs:clone(this.s.logs),status:this.status()};}
 connected(links=this.config.links){const owner=this.s.nodes.filter(n=>n.owner==='FR'&&(n.kind!=='bridge'||n.hp>=60)).map(n=>n.id),good=new Set(['rear']),edges=[];for(const [a,b]of links){if(!owner.includes(a)||!owner.includes(b))continue;const p=this.node(a),q=this.node(b),cut=this.units('DE').some(e=>segment(e,[p.x,p.y],[q.x,q.y])<48&&dist(e,p)>35&&dist(e,q)>35);if(!cut)edges.push([a,b]);}for(let i=0;i<7;i++)for(const[a,b]of edges){if(good.has(a))good.add(b);if(good.has(b))good.add(a);}return good;}
 supplied(u,connected){if(Late.rearSupply(this,u))return true;if(u.side==='DE')return this.s.nodes.some(n=>n.owner==='DE'&&['station','depot'].includes(n.kind)&&dist(n,u)<230);return this.s.nodes.some(n=>connected.has(n.id)&&dist(n,u)<190);}
 replenishmentBlocker(u,supplied){
  if(!supplied)return '附近无连通补给点';
  if(this.s.t-u.lastHit<=12||!Late.canReplenish(this,u))return '阵地不安全，暂缓补弹';
  return '';
 }
 artilleryResupplyStatus(u,connected){
  if(this.s.supplies<1)return '军需不足，无法补弹';
  return this.replenishmentBlocker(u,this.supplied(u,connected))||'等待自动补弹';
 }
 cover(u,attacker){
  const ground=this.ground(u);
  let factor=ground==='town'?.62:ground==='forest'?.72:ground==='mountain'?.68:1;
  const trench=this.s.trenches.find(t=>t.owner===u.side&&dist(t,u)<35);
  if(trench){
   const angle=Math.atan2(attacker.y-u.y,attacker.x-u.x),front=Math.cos(angle-trench.face)>.4;
   factor*=front?(attacker.role==='tank'?.7:attacker.role==='artillery'&&Late.revisedVerdun(this)?.72:.46):.88;
  }
  const shelter=u.leavingHouse||(u.garrison?.arrived&&u.garrison);
  if(shelter&&dist(u,shelter)<=.1){
   const insideHouse=Boolean(u.leavingHouse)||shelter.kind==='house';
   if(insideHouse)factor*=attacker.role==='artillery'?0.20:0.65;
   else if(attacker.role!=='artillery')factor*=0.85;
  }
  return factor*(1-u.entrench*.25)*(u.suppressed>this.s.t?1.35:1);
 }
 pinningEnemy(u){if(!this.s.assault||u.side!=='FR'||u.role==='artillery'||u.mode!=='move'||!u.path.length)return null;const q=u.path[0];return this.seen('FR').find(e=>e.role!=='artillery'&&e.hp>35&&e.mode!=='retreat'&&e.suppressed<=this.s.t&&dist(u,e)<60&&this.los(u,e)&&(q.x-u.x)*(e.x-u.x)+(q.y-u.y)*(e.y-u.y)>0&&this.s.trenches.some(t=>t.owner==='DE'&&dist(t,e)<35&&Math.cos(Math.atan2(u.y-e.y,u.x-e.x)-t.face)>.4));}
 move(u,dt){if(u.leavingHouse){if(this.s.t>=u.leavingHouse.until)delete u.leavingHouse;return false;}if(!u.path.length)return false;if(this.pinningEnemy(u)){u.status='遭战壕正面阻击：压制守军或从侧翼绕行';return false;}if(u.role==='artillery'&&u.autoFollow&&u.mode==='support'&&this.seen(u.side).some(e=>dist(u,e)<=roles.artillery.range&&dist(u,e)>=roles.artillery.min)){u.path=[];u.status='部署支援火力';return false;}const q=u.path[0],d=dist(u,q);if(!this.traversable(u,q,u.role)){u.path=[];u.status='通路受损，等待重新下令';return false;}const enemy=this.seen(u.side).find(e=>dist(u,e)<(u.mode==='recon'?roles[u.role].sight*.83:roles[u.role].range*.85)&&this.los(u,e));if(enemy&&['attack','defend','recon'].includes(u.mode)&&u.role!=='artillery'){u.status='就地接敌';return false;}
  const terrainFactor=this.ground(u)==='town'?.65:this.ground(u)==='forest'?(['cavalry','tank'].includes(u.role)?.43:.64):this.ground(u)==='mountain'?(u.role==='artillery'?.42:u.role==='cavalry'?.4:.6):this.ground(u)==='hill'?.8:1,ford=this.config.riverEnabled!==false&&Math.abs(u.x-this.riverX(u.y))<28&&this.s.nodes.some(n=>n.kind==='ford'&&Math.abs(u.y-n.y)<35)?.42:1;const speed=roles[u.role].speed*terrainFactor*ford*(this.road(u)?1.45*(u.side==='FR'&&['infantry','engineer'].includes(u.role)?1+.12*this.growth['march-drill']:1):1)*(u.supply<.25?(u.role==='tank'?.5:.72):1),step=speed*dt*(this.operationRules?.movementFactor?.(this,u)??1);
  if(d<=step){u.x=q.x;u.y=q.y;u.path.shift();}else{u.x+=(q.x-u.x)/d*step;u.y+=(q.y-u.y)/d*step;}u.deployed=0;u.entrench=0;return true;
 }
 recentDamage(u){
  return Object.values(this.damageReports.get(u)||{}).filter(hit=>this.s.t-hit.at<8);
 }
 lastDamage(u){
  return Object.values(this.damageReports.get(u)||{}).sort((a,b)=>b.at-a.at)[0]||null;
 }
 recordDamage(unit,kind,loss){
  const at=this.s.t,window=Math.floor(at/5);
  // Group hits by type over short intervals so small-arms fire cannot flood the log.
  const index=this.damageHistory.findLastIndex(event=>event.window===window&&event.kind===kind);
  const event=index<0?{window,at,kind,loss:0,units:new Map()}:this.damageHistory.splice(index,1)[0];
  const total=event.units.get(unit.id)?.loss||0;
  event.units.set(unit.id,{id:unit.id,role:unit.role,loss:total+loss,out:unit.hp===0});
  event.at=at;
  event.loss+=loss;
  this.damageHistory.push(event);
  if(this.damageHistory.length>12)this.damageHistory.shift();
 }
 hasAntiArmourPosition(u){return u.role==='engineer'&&!u.path.length&&this.s.trenches.some(t=>t.owner===u.side&&dist(t,u)<35);}
 hurt(target,damage,source){
  let armour=1;
  if(target.role==='tank'){
   const finale=this.revisedFinale();
   if(source.role==='artillery')armour=finale?.8:1.4;
   else if(source.role==='tank')armour=finale?1.25:.85;
   else if(source.role==='engineer')armour=finale&&this.hasAntiArmourPosition(source)?2.4:1.1;
   else armour=.48;
  }
  const previousHP=target.hp;
  target.hp=Math.max(0,target.hp-damage*this.cover(target,source)*armour);
  target.lastHit=this.s.t;
  const kind=source.role==='artillery'?'炮击':source.role==='tank'?'坦克射击':'地面交火';
  if(target.side==='FR'&&previousHP>target.hp){
   let reports=this.damageReports.get(target);
   if(!reports){reports={};this.damageReports.set(target,reports);}
   const last=reports[kind];
   const loss=previousHP-target.hp;
   reports[kind]={kind,at:this.s.t,loss:(last?.at===this.s.t?last.loss:0)+loss};
   this.recordDamage(target,kind,loss);
  }
  if(target.hp<=0){
   delete target.garrison;delete target.leavingHouse;this.s.losses[target.side]++;
   if(target.side==='FR')this.log(`${roles[target.role].name} ${target.id} 遭${kind}，失去战斗力。`);
  }
 }
 combat(u,dt){const r=roles[u.role];u.cooldown=Math.max(0,u.cooldown-dt);if(u.role==='artillery'){const state=this.commandState(u);u.status=state.status;if(state.blocked||u.path.length||u.mode==='retreat')return;const point=this.artilleryTarget(u);
   if(!point||dist(u,point)>r.range||dist(u,point)<r.min){u.status='待命：无射程内可见目标';return;}u.ammo--;u.cooldown=14-(u.side==='FR'?this.growth['shell-train']:0);u.status='装填中：剩余'+u.cooldown+'秒';this.s.stats.shots+=u.side==='FR'?1:0;this.s.shots.push({kind:'shell',unitId:u.id,x:point.x,y:point.y,fromX:u.x,fromY:u.y,t:this.s.t,side:u.side});
   const frenchFinaleFire=u.side==='FR'&&this.revisedFinale();
   for(const e of this.units(u.side==='FR'?'DE':'FR').filter(e=>dist(e,point)<40)){e.suppressed=this.s.t+(frenchFinaleFire?17:22);
    // Standard campaign enemy bombardment keeps its suppression but cannot
    // amplify its own blast through that newly applied suppression. Peripheral
    // units take less damage. The revised finale also has French blast falloff.
    const fraction=dist(e,point)/40;
    const blastDamage=u.side==='DE'?(8-5*fraction)/1.35:r.damage-(frenchFinaleFire?2.5*fraction:0);
    this.hurt(e,blastDamage*(u.supply<.2?.55:1),u);
   }for(const n of this.s.nodes.filter(n=>n.kind==='bridge'&&dist(n,point)<25)){n.hp=Math.max(0,n.hp-4);}return;
  }
  if(u.mode==='retreat')return;const seen=this.seen(u.side),targets=seen.filter(e=>dist(u,e)<r.range&&this.los(u,e));targets.sort((a,b)=>dist(a,u)-dist(b,u));
  const preferArmour=this.revisedFinale()&&(u.role==='tank'||this.hasAntiArmourPosition(u));
  const target=(preferArmour&&targets.find(e=>e.role==='tank'))||targets[0];if(target){let factor=u.hp/100*(u.supply<.25?.48:1)*(u.suppressed>this.s.t?.5:1);if(u.role==='cavalry'&&(target.entrench>.2||this.s.trenches.some(t=>t.owner===target.side&&dist(t,target)<35)))factor*=.48;this.hurt(target,r.damage*dt*factor,u);u.status='交火中';if(u.cooldown<=0){this.s.shots.push({kind:u.role==='tank'?'tank':'rifle',unitId:u.id,x:target.x,y:target.y,fromX:u.x,fromY:u.y,t:this.s.t,side:u.side});u.cooldown=1.6;}}
 }
 engineer(u,dt){if(u.garrison||u.leavingHouse)return;if(this.config.german&&Germany.engineer?.(this,u,dt)||this.config.late&&Late.engineer(this,u,dt))return;if(u.role!=='engineer'||u.workPaused||u.path.length||this.seen(u.side).some(e=>dist(u,e)<85))return;const bridge=this.s.nodes.find(n=>n.kind==='bridge'&&n.hp<100&&dist(n,u)<62);if(bridge&&u.side==='FR'){if(!u.work){if(this.s.spares<20)return;this.s.spares-=20;u.work={id:bridge.id,progress:0};}if(u.work.id!==bridge.id)return;u.work.progress+=dt*(1+.25*this.growth['field-works']);u.status='抢修通路 '+Math.min(100,Math.floor(u.work.progress/45*100))+'%';if(u.work.progress>=45){bridge.hp=100;this.s.stats.repairs++;u.work=null;this.pathCache.clear();this.log(bridge.name+'抢修完毕，炮兵及运输恢复通行。');}return;}
  if(u.mode==='repair'&&!u.work&&this.s.spares>=12&&!this.s.trenches.some(t=>t.owner==='FR'&&dist(t,u)<50)&&this.s.trenches.filter(t=>t.owner==='FR').length<4){this.s.spares-=12;u.work={id:'trench',progress:0};}if(u.work?.id==='trench'){u.work.progress+=dt*(u.side==='FR'?1+.25*this.growth['field-works']:1);u.status='修筑防线 '+Math.min(100,Math.floor(u.work.progress/40*100))+'%';if(u.work.progress>=40){this.s.trenches.push({x:u.x,y:u.y,face:0,owner:'FR'});u.work=null;this.log('工兵阵地完工，东向防御增强。');}}
 }
 capture(dt){for(const n of this.s.nodes){if(n.kind==='bridge'&&n.hp<60)continue;const near=this.units().filter(u=>u.role!=='artillery'&&u.hp>25&&(!(this.config.german||this.config.marne||this.config.amiens)||u.mode!=='retreat')&&dist(u,n)<43),fr=near.filter(u=>u.side==='FR'),de=near.filter(u=>u.side==='DE');const side=fr.length&&!de.length?'FR':de.length&&!fr.length?'DE':null;
  const needsInfantry=this.revisedFinale()&&['station','depot'].includes(n.kind);
  if(!side||side===n.owner||needsInfantry&&!near.some(u=>u.role==='infantry'&&u.mode!=='retreat')){n.progress=Math.max(0,(n.progress||0)-dt);continue;}
  n.progressSide=side;n.progress=(n.progress||0)+dt;if(n.progress>=16){n.owner=side;n.progress=0;if(side==='FR'||this.visible.FR.has(cell(n)))this.log(n.name+(side==='FR'?'已由我军控制。':'失守。'));if(!this.config.german&&!this.config.marne&&!this.config.amiens&&n.id==='station'&&side==='FR'){this.checkpoint();this.log(n.name+'已夺取。保持通道，留意敌方反击。');}}}}
 aiOrder(u,p,mode='attack'){if(u.path.length&&u.target&&dist(u.target,p)<35)return;const route=this.path(u,p);if(route.length){u.target={x:p.x,y:p.y};u.path=route;u.mode=mode;}}
 patrol(u,points){const index=Number.isInteger(u.patrolIndex)?u.patrolIndex%points.length:0;u.patrolIndex=dist(u,points[index])<24?(index+1)%points.length:index;this.aiOrder(u,points[u.patrolIndex],'attack');}
 think(){if(this.operationRules?.think){this.operationRules.think(this);return;}const ai=this.s.ai,seen=this.seen('DE'),de=this.units('DE'),station=this.node('station'),memory=Object.values(this.s.memory.DE).filter(m=>this.s.t-m.t<70);const north=memory.filter(u=>u.y<360).length,south=memory.filter(u=>u.y>=360).length;
  // Patrol routes are on the German side. Reactions use only observed/last-known contacts.
  const observedBreach=this.s.assault&&this.config.exits.find(exit=>this.node(exit.node).owner==='FR'&&this.visible.DE.has(cell(this.node(exit.node))));if((this.s.assault?observedBreach:seen.length>=4||station.owner==='FR'&&this.visible.DE.has(cell(station)))&&!ai.reserveCalled){ai.reserveCalled=true;ai.arrival=this.s.t+70;if(observedBreach)ai.breachNode=observedBreach.node;}
  if(station.owner==='FR'&&this.visible.DE.has(cell(station)))ai.knownCapture=true;
  for(const u of de){if(u.operationRetreat||u.missionWave||this.controlsFinale(u))continue;if(u.rearRaider&&this.config.missionType==='escort')continue;if(this.s.frenchOrder?.units.includes(u.id)){if(u.hp<=38||u.mode==='retreat')this.aiOrder(u,{x:970,y:595},'retreat');else this.aiOrder(u,station);continue;}if(u.hp<38){this.aiOrder(u,this.node('depot').owner==='DE'?this.node('depot'):{x:935,y:310},'retreat');continue;}
   const contacts=u.fireSector?seen.filter(e=>u.fireSector==='north'?e.y<245:e.y>=245):seen,nearest=contacts.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0],threat=nearest&&dist(nearest,u)<180?nearest:null;
   if(u.role==='artillery'){if(u.aiGunState==='evade'&&u.path.length)continue;if(threat&&dist(threat,u)<100){const d=dist(u,threat)||1;u.aiGunState='evade';this.aiOrder(u,{x:clamp(u.x+(u.x-threat.x)/d*120,560,950),y:clamp(u.y+(u.y-threat.y)/d*120,50,650)},'move');continue;}
    if(nearest&&dist(u,nearest)>roles.artillery.range&&u.fireSector){u.mode='defend';u.path=[];u.target=null;continue;}if(nearest&&dist(u,nearest)>roles.artillery.range){const d=dist(u,nearest),p={x:clamp(nearest.x+(u.x-nearest.x)/d*250,560,950),y:clamp(nearest.y+(u.y-nearest.y)/d*250,50,650)};if(dist(p,nearest)>=170){u.aiGunState='advance';this.aiOrder(u,p,'move');}continue;}
    if(nearest){u.path=[];u.target=null;u.fireArea=null;u.mode='defend';u.aiGunState='fire';}else if(!u.path.length){u.mode='defend';u.target=null;u.fireArea=null;u.aiGunState='guard';}continue;}
   if(u.role==='cavalry'){if(memory.length){const exposed=seen.find(e=>e.role==='artillery'&&!seen.some(v=>v.role==='infantry'&&dist(v,e)<65));if(exposed){this.aiOrder(u,exposed);ai.mode='raid';}else if(north>south+1||south>north+1){const p=north>south?this.node('south'):this.node('north');this.aiOrder(u,{x:p.x+65,y:p.y+30});ai.mode='flank';}else if(nearest){this.aiOrder(u,nearest);ai.mode='screen';}else this.patrol(u,[{x:605,y:530},{x:590,y:390},{x:620,y:205},{x:770,y:520}]);}else this.patrol(u,[{x:605,y:530},{x:590,y:390},{x:620,y:205},{x:770,y:520}]);continue;}
   if(u.reserve&&(ai.knownCapture||this.s.assault&&ai.breachNode)){this.aiOrder(u,this.node(ai.breachNode||'station'));ai.mode='counter';continue;}
   if(u.duty==='rear-guard'){if(threat&&dist(u,threat)<145)this.aiOrder(u,threat);else if(!u.path.length&&dist(u,u.guardPost)>24)this.aiOrder(u,u.guardPost,'move');continue;}
   if(!u.duty){u.duty=this.s.trenches.some(t=>t.owner==='DE'&&dist(t,u)<55)||dist(u,station)<90||dist(u,this.node('lookout'))<70?'guard':'mobile';u.guardPost={x:u.x,y:u.y};}
   if(threat&&dist(threat,u)<155){if(u.hp<60&&seen.filter(e=>dist(e,u)<150).length>2)this.aiOrder(u,{x:Math.min(900,u.x+70),y:u.y},'retreat');else if(!this.s.trenches.some(t=>dist(t,u)<45)&&dist(threat,u)>90)this.aiOrder(u,threat);else u.path=[];}
   else if(ai.knownCapture&&u.x>700&&u.role==='infantry')this.aiOrder(u,station);
   else if(u.duty==='mobile'){if(nearest){this.aiOrder(u,nearest);ai.mode='reinforce';}else if(memory.length){const contact=memory.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0];this.aiOrder(u,{x:Math.max(565,contact.x),y:contact.y});}else this.patrol(u,[{x:800,y:465},{x:720,y:400},{x:820,y:240}]);}
   else if(!u.path.length&&dist(u,u.guardPost)>24)this.aiOrder(u,u.guardPost,'move');
  }
 }
 rearRaidThink(u){const post=u.raidPost,nearby=this.seen('DE').filter(e=>e.x<470&&dist(e,u)<150&&this.los(u,e)),threat=nearby.sort((a,b)=>dist(a,u)-dist(b,u))[0];if(u.hp<38){if(dist(u,post)>20)this.aiOrder(u,post,'retreat');else{u.path=[];u.target=null;u.mode='retreat';}return;}
  // Rear patrols act on locally observed transport, not shared sight of the eastern bridgehead.
  const convoy=(this.s.convoys||[]).filter(c=>!c.escaped&&!c.destroyed&&c.x<470&&dist(u,c)<roles.cavalry.sight&&this.visible.DE.has(cell(c))&&this.los(u,c)).sort((a,b)=>dist(a,u)-dist(b,u))[0];
  if(threat&&dist(u,threat)<95){this.aiOrder(u,threat);return;}if(convoy){this.aiOrder(u,convoy);return;}if(dist(u,post)>20)this.aiOrder(u,post,'move');else{u.path=[];u.target=null;u.mode='defend';}
 }
 escortThink(){const seen=this.seen('DE'),observedConvoys=(this.s.convoys||[]).filter(c=>!c.escaped&&!c.destroyed&&this.visible.DE.has(cell(c)));for(const u of this.units('DE')){if(u.rearRaider){this.rearRaidThink(u);continue;}if(u.role==='artillery'||u.hp<38)continue;const threat=seen.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0];if(threat&&dist(threat,u)<150){this.aiOrder(u,threat);continue;}if(u.role==='cavalry'&&observedConvoys.length){this.aiOrder(u,observedConvoys.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0]);continue;}const objective=u.y<330?this.node('north'):this.node('south');this.aiOrder(u,{x:objective.x+45,y:objective.y},'attack');}}
 moveConvoys(dt){for(const c of this.s.convoys||[]){if(c.escaped||c.destroyed)continue;if(this.s.t<c.departAt){c.status='准备出发 · '+Math.ceil(c.departAt-this.s.t)+'秒后出发';continue;}const attackers=this.units('DE').filter(e=>e.mode!=='retreat'&&e.role!=='artillery'&&this.visible.DE.has(cell(c))&&dist(e,c)<110&&this.los(e,c));const close=attackers.some(e=>e.role!=='artillery'&&dist(e,c)<85);if(attackers.length){c.hp=Math.max(0,c.hp-attackers.length*.65*dt*(this.s.choice==='escort'?.8:1));if(c.hp<=0){c.destroyed=true;c.status='运输损失';c.path=[];this.log(c.name+'遭袭损失。');continue;}}if(close){c.status='遭拦截，等待护送清除敌军';continue;}
   const options=this.s.nodes.filter(n=>n.kind==='bridge'&&n.owner==='FR'&&n.hp>=60);if(c.x>this.riverX(c.y)+25&&(!c.bridge||!options.some(n=>n.id===c.bridge)||!c.path.length)){const bridge=options.sort((a,b)=>dist(c,a)+dist(a,this.node('rear'))-dist(c,b)-dist(b,this.node('rear')))[0];if(!bridge){c.path=[];c.status='等待控制并修复桥梁';continue;}const east={x:bridge.x+40,y:bridge.y},west={x:bridge.x-40,y:bridge.y},rear=this.node('rear'),a=this.path({...c,role:'artillery'},east),d=this.path({...west,role:'artillery'},rear);if(!a.length&&dist(c,east)>1||!d.length){c.status='等待可用通路';continue;}c.path=[...a,west,...d];c.bridge=bridge.id;}
   if(c.x<=this.riverX(c.y)+25&&!c.path.length)c.path=this.path({...c,role:'artillery'},this.node('rear'));
   const q=c.path[0];if(q){if(!this.traversable(c,q,'artillery')){c.path=[];c.status='桥梁受损，重新寻找通路';continue;}const d=dist(c,q),step=1.55*dt*(this.road(c)?1.3:1);if(d<=step){c.x=q.x;c.y=q.y;c.path.shift();}else{c.x+=(q.x-c.x)/d*step;c.y+=(q.y-c.y)/d*step;}c.status=attackers.length?'遭到远程火力，继续撤离':'撤离途中';}if(dist(c,this.node('rear'))<28){c.escaped=true;c.status='已安全撤离';c.path=[];this.log(c.name+'到达撤离站。');this.checkpoint();}
  }}
 reserveSettled(){const targets=this.config.missionType==='breakthrough'?[this.node('station'),this.node('lookout')]:[this.node('station')];return !this.s.ai.reserveCalled||this.s.ai.reserveArrived&&!this.units('DE').some(u=>u.reserve&&u.hp>35&&u.mode!=='retreat'&&targets.some(n=>dist(u,n)<420));}
 enemyNear(n){return this.units('DE').some(u=>u.mode!=='retreat'&&(u.role!=='artillery'||u.ammo>0)&&dist(u,n)<115);}
 assaultRoutes(connected=this.connected()){return (this.config.exits||[]).map(exit=>{const node=this.node(exit.node),garrison=this.units('FR').filter(u=>u.role==='infantry'&&u.hp>25&&u.mode!=='retreat'&&dist(u,node)<100).length,interdicted=this.units('DE').some(e=>e.mode!=='retreat'&&(e.role!=='artillery'||e.ammo>0)&&segment(e,[node.x,node.y],[exit.x,exit.y])<48&&dist(e,node)>35&&dist(e,exit)>35);return {...exit,garrison,ready:garrison>=2&&node.owner==='FR'&&connected.has(node.id)&&!this.enemyNear(exit)&&!interdicted};});}
 advanceAssault(){if(!this.s.assault)return;const routes=this.assaultRoutes();for(const u of this.units('FR').filter(u=>u.role==='infantry')){if(this.s.assault.delivered.length>=3)break;const exit=routes.find(exit=>exit.ready&&dist(u,exit)<34);if(!exit)continue;u.breakthrough=true;delete u.garrison;delete u.leavingHouse;u.path=[];u.target=null;u.status='已突破敌后';this.s.assault.delivered.push(u.id);this.log('一支步兵已突破敌后（'+this.s.assault.delivered.length+' / 3）。');}if(this.s.assault.delivered.length>=3&&routes.some(exit=>exit.ready)&&this.node('rear').owner==='FR')this.finish(true);else if(this.preservedInfantry()<5||this.node('rear').owner!=='FR'||this.s.t>=this.config.limitSec)this.finish(false);}
 assaultStatus(){const routes=this.assaultRoutes(),delivered=this.s.assault.delivered.length,route=routes.some(r=>r.ready),garrison=Math.max(0,...routes.filter(r=>this.node(r.node).owner==='FR').map(r=>r.garrison)),own=this.units('FR'),preserved=this.preservedInfantry(),objective=(id,label,met,value,ratio)=>({id,label,met,value,ratio:clamp(ratio,0,1)}),objectives=[objective('breakthrough','让3支步兵突破东部出口',delivered>=3,delivered+' / 3',delivered/3),objective('corridor','保持一条通道与2支步兵守备，出口安全',route,'守备 '+Math.min(2,garrison)+' / 2 · '+(route?'通道可用':garrison<2?'需留步兵守突破口':'出口或通道受阻'),route?1:0)],failures=objectives.filter(o=>!o.met).map(o=>o.label);if(preserved<5)failures.push('累计保留至少5支步兵（含已突破）');if(this.node('rear').owner!=='FR')failures.push('保住后方基地');if(this.s.t>=this.config.limitSec)failures.push('40分钟内完成突破');return {station:this.node('station').owner==='FR',route,secure:0,remaining:Math.max(0,Math.ceil(this.config.limitSec-this.s.t)),alive:own.length+delivered,infantry:preserved,activeInfantry:own.filter(u=>u.role==='infantry').length,preservedInfantry:preserved,delivered,garrison,garrisonRequired:2,supplies:Math.floor(this.s.supplies),spares:Math.floor(this.s.spares),losses:this.s.losses.FR,score:this.s.score||0,phase:this.s.phase,counterThreat:!route,objectives,optionalObjectives:[objective('depot','控制弹药库，建立南线补给',this.node('depot').owner==='FR',this.node('depot').owner==='FR'?'已控制':'未控制',this.node('depot').owner==='FR'?1:0)],failures,limitSec:this.config.limitSec,nextScenarioId:this.s.phase==='won'?this.followingScenarioId():null,rewardClaimed:!!careerRecord(this.s.career,this.s.scenario).reward,stageLabel:this.s.phase==='won'?'纵深突破完成':this.s.phase==='lost'?'行动结束':this.s.phase==='briefing'?'战前部署':delivered?'扩大突破':route?'投入突破梯队':'侦察与撕开防线',requirementsLabel:'突破3支步兵，另留2支守突破口（兵力>25%）'};}
 completeFrenchObjective(){
  const state=this.s.frenchOrder;
  if(!state){this.finish(true);return;}
  if(state.active)return;
  if(this.s.t>=this.config.limitSec){this.finish(false);return;}
  const spec=frenchOrders[this.s.scenario];
  state.active=true;
  for(const [i,role] of (spec.roles||[]).entries()){
   const u=this.spawn('DE',role,960-i*16,574+i*24);
   u.hp=82;u.entrench=0;u.duty='counter';
   state.units.push(u.id);
   this.aiOrder(u,this.node('station'),'attack');
  }
  this.log('紧急命令：'+spec.message);
  this.checkpoint();
 }
 frenchOrderGoals(){
  const order=this.s.frenchOrder;
  if(!order?.active)return null;
  const goal=(id,label,met,value=met?'已完成':'未完成',ratio=met?1:0)=>({id,label,met,value,ratio});
  const own=this.units('FR');
  if(this.s.scenario===aisne.id){
   const rear=this.node('rear');
   const assembled=own.filter(u=>u.role==='infantry'&&u.hp>25&&dist(u,rear)<=110).length;
   return [goal('rear-assembly','三支有效步兵到南岸撤离站',assembled>=3,Math.min(3,assembled)+' / 3',Math.min(3,assembled)/3),
    goal('evacuation-security','保持撤离站安全',rear.owner==='FR'&&!this.enemyNear(rear))];
  }
  const connected=this.connected();
  if(this.config.italy){
   const bridgehead=Italy.bridgeheads(this).some(head=>head.supplied&&head.secure);
   const hill=this.node('lookout'),secure=hill.owner==='FR'&&connected.has(hill.id)&&!this.enemyNear(hill);
   return [goal('crossing-security','保留一处连通且有步兵驻守的桥头',bridgehead),
    goal('signal-hill','拿下河谷观察坡并接通桥头',secure)];
  }
  const counter=this.units('DE').some(u=>order.units.includes(u.id)&&u.hp>38&&u.mode!=='retreat');
  const rail=this.node('station');
  return [goal('rail-security','守住铁路枢纽和后方通道',rail.owner==='FR'&&connected.has(rail.id)&&!this.enemyNear(rail)),
   goal('rail-counter','击退折返的敌军分队',!counter,counter?'反扑进行中':'敌军退却')];
 }
 advanceFrenchOrder(){
  if(this.s.t>=this.config.limitSec||this.node('rear').owner!=='FR'||this.units('FR').filter(u=>u.role==='infantry').length<3)this.finish(false);
  else if(this.frenchOrderGoals().every(goal=>goal.met))this.finish(true);
 }
 frenchOrderStatus(base){
  const objectives=this.frenchOrderGoals();
  if(!objectives)return base;
  const failures=objectives.filter(goal=>!goal.met).map(goal=>goal.label);
  if(base.infantry<3)failures.push('保留至少3支步兵');
  if(this.node('rear').owner!=='FR')failures.push('保住后方基地');
  if(this.s.t>=this.config.limitSec)failures.push(this.config.limitSec/60+'分钟内完成');
  const stageLabel=this.s.phase==='won'?'行动完成':this.s.phase==='lost'?'行动结束':'新军令 · '+frenchOrders[this.s.scenario].label;
  return {...base,objectives,failures,stageLabel,requirementsLabel:'保住后方 · 保留至少3支步兵'};
 }
 evaluateMission(dt){if(this.operationRules){this.operationRules.tick(this,dt);return;}if(this.s.assault){this.advanceAssault();return;}if(this.s.frenchOrder?.active){this.advanceFrenchOrder();return;}const connected=this.connected(),station=this.node('station'),infantry=this.units('FR').filter(u=>u.role==='infantry').length,kind=this.config.missionType;if(kind==='escort'){const escaped=this.s.convoys.filter(c=>c.escaped).length,lost=this.s.convoys.filter(c=>c.destroyed).length;if(escaped>=2&&this.node('rear').owner==='FR'&&infantry>=3)this.completeFrenchObjective();else if(lost>=2||this.node('rear').owner!=='FR'||infantry<3||this.s.t>=this.config.limitSec)this.finish(false);return;}
  const targets=kind==='breakthrough'?[station,this.node('lookout')]:[station],owned=targets.every(n=>n.owner==='FR'),route=kind==='breakthrough'?targets.some(n=>connected.has(n.id)):connected.has('station'),quiet=targets.every(n=>!this.enemyNear(n));if(owned&&route&&quiet)this.s.secure+=dt;else if(!owned)this.s.secure=0;if(owned&&route&&quiet&&this.s.secure>=this.config.secureSec&&this.reserveSettled()){if(this.s.frenchOrder&&infantry<3)this.finish(false);else this.completeFrenchObjective();}else if(this.node('rear').owner!=='FR'||infantry<3||this.s.t>=this.config.limitSec)this.finish(false);
 }
 step(dt=1){if(this.s.phase!=='active')return;if(dt>.5){this.step(.5);this.step(Math.min(1,dt)-.5);return;}dt=clamp(dt,.1,.5);const aid=this.service('aid'),smoke=this.service('smoke'),scout=this.service('scout');
  this.s.t+=dt;
  const smokeCleared=smoke&&!this.service('smoke'),flightEnded=scout&&!this.service('scout');
  if(smokeCleared)this.observerCache.clear();
  const connected=this.connected();const cut=this.s.nodes.some(n=>n.owner==='FR'&&n.id!=='rear'&&!(this.config.italy&&n.id==='ford')&&!connected.has(n.id));if(cut&&!this.s.supplyCut){this.log('交通线报告：前沿节点与后方失去连接，请保障桥头或另一条通道。');}this.s.supplyCut=cut;if(smokeCleared||flightEnded||Math.floor(this.s.t)!==Math.floor(this.s.t-dt))this.refreshVision();if(this.s.t>=this.s.ai.next){this.think();if(this.config.missionType==='escort')this.escortThink();if(!this.operationRules?.think)Tactics.augment(this);this.s.ai.next=this.s.t+7;}
  if(!this.operationRules?.think&&this.s.ai.reserveCalled&&!this.s.ai.reserveArrived&&this.s.t>=this.s.ai.arrival){this.s.ai.reserveArrived=true;for(let i=0;i<this.config.reserveCount;i++){const entry=this.config.reserveEntry,u=this.spawn('DE','infantry',entry.x,clamp(entry.y+i*25,25,675));u.reserve=true;this.aiOrder(u,this.s.ai.flankTarget||this.node(this.s.assault?this.s.ai.breachNode||'station':this.config.missionType==='escort'?'north':'station'));}}
  for(const u of this.units()){const supply=this.supplied(u,connected);u.supply=clamp(u.supply+(supply?.004:-.0014*(u.side==='FR'?1-.15*this.growth['supply-depot']:1))*dt-(u.lastHit>this.s.t-4?.0018*dt:0),0,1);if(u.side==='FR'&&u.supply<.25)this.s.stats.cutSeconds+=dt;
   if(u.role==='artillery'&&u.autoFollow&&u.support.length&&!u.path.length&&u.mode==='support'){const front=this.units(u.side).filter(v=>u.support.includes(v.id));if(front.length){const p=front.reduce((p,v)=>({x:p.x+v.x/front.length,y:p.y+v.y/front.length}),{x:0,y:0});if(dist(u,p)>roles.artillery.range){const d=dist(u,p);this.aiOrder(u,{x:p.x+(u.x-p.x)/d*220,y:p.y+(u.y-p.y)/d*220},'support');}}}
   const moved=this.move(u,dt);if(u.garrison)this.settleCover(u);if(!moved){
    if(aid&&u.side==='FR'&&u.role!=='tank'&&u.hp>0&&dist(u,aid)<=fieldServices.aid.radius)
     u.hp=Math.min(100,u.hp+.2*Math.min(dt,aid.at+fieldServices.aid.seconds-this.s.t+dt));
    u.deployed+=dt;if(u.mode==='defend')u.entrench=Math.min(.8,u.entrench+.002*dt);if(u.side==='FR'&&!this.replenishmentBlocker(u,supply)){if(u.hp<100&&this.s.supplies>0){u.hp=Math.min(100,u.hp+(dist(u,this.node('rear'))<150?.15:.07)*(1+.3*this.growth['field-hospital'])*dt);this.s.supplies=Math.max(0,this.s.supplies-.012*dt);}if(u.role==='artillery'&&u.ammo<14&&u.cooldown===0&&this.s.supplies>=1&&Math.floor(this.s.t)%12===0){u.ammo++;this.s.supplies--;}}}
   this.engineer(u,dt);this.combat(u,dt);
  }
  this.capture(dt);if(this.config.missionType==='escort')this.moveConvoys(dt);this.evaluateMission(dt);
  this.s.shots=this.s.shots.filter(s=>this.s.t-s.t<2);
 }
 advance(seconds){for(let i=0;i<seconds&&this.s.phase==='active';i++)this.step(1);return this.s.phase;}
 finish(win){if(this.s.phase!=='active')return;this.s.phase=win?'won':'lost';if(win){const alive=this.units('FR').length+(this.s.assault?.delivered.length||0),score=clamp((this.isParisFinale()||this.config.sideAction||this.config.scoreByLosses||this.config.eastMission||this.config.marne||this.config.amiens)?this.operationRules.score(this):60+alive*2+this.s.stats.repairs*4+(this.node('lookout').owner==='FR'?7:0)+(this.node('depot').owner==='FR'?7:0),60,100);const record=careerRecord(this.s.career,this.s.scenario);
 const patch={best:Math.max(score,record.best)};
 const outcome=this.config.german&&Germany.outcomeForVictory?.(this);
 if(outcome&&outcome===germanOutcomes.get(this.s.scenario))patch.outcome=outcome;
 if(this.isParisFinale())this.s.parisScoreVersion=1;
 if(!this.isParisFinale()&&!record.reward&&!record.offers){
  const available=rewards.filter(reward=>this.rewardCount(reward.id)<reward.cap).map(reward=>reward.id);
  patch.offers=shuffleRewards(available,Math.floor(Math.random()*4294967296)).slice(0,3);
 }
 recordCareer(this.s.career,this.s.scenario,patch);
 if(this.route==='DE'&&this.s.career.legacyUnlocks?.includes('de-brest')&&finishedOldEast(this.s.career))this.s.career.legacyEastEnding=true;
 this.s.score=score;}this.log(win?'任务完成：'+(this.operationRules?this.config.victoryText:this.s.assault?'纵深突破完成，通道已建立。':this.config.missionType==='escort'?'运输已抵达后方，桥头任务完成。':this.config.missionType==='breakthrough'?'两处突破口已巩固，补给通路保持畅通。':'铁路枢纽和补给通道已经稳固。'):'本次行动结束。');}
 operationStatus(){const own=this.units('FR'),out=this.operationRules.status(this);return {station:this.node('station').owner==='FR',route:false,secure:0,remaining:Math.max(0,Math.ceil(this.config.limitSec-this.s.t)),alive:own.length,infantry:own.filter(u=>u.role==='infantry').length,supplies:Math.floor(this.s.supplies),spares:Math.floor(this.s.spares),losses:this.s.losses.FR,score:this.s.score||0,phase:this.s.phase,counterThreat:false,optionalObjectives:[],failures:[],limitSec:this.config.limitSec,nextScenarioId:this.s.phase==='won'?this.followingScenarioId():null,rewardClaimed:!!careerRecord(this.s.career,this.s.scenario).reward,...out};}
 status(){return this.frenchOrderStatus(this.primaryStatus());}
 primaryStatus(){if(this.operationRules)return this.operationStatus();if(this.s.assault)return this.assaultStatus();const connected=this.connected(),station=this.node('station'),kind=this.config.missionType,infantry=this.units('FR').filter(u=>u.role==='infantry').length,convoys=this.s.convoys||[],escaped=convoys.filter(c=>c.escaped).length,lost=convoys.filter(c=>c.destroyed).length,targets=kind==='breakthrough'?[station,this.node('lookout')]:[station],route=kind==='breakthrough'?targets.some(n=>connected.has(n.id)):connected.has('station'),counterThreat=targets.some(n=>this.enemyNear(n))||!this.reserveSettled(),objective=(id,label,met,value,ratio)=>({id,label,met,value,ratio:clamp(ratio,0,1)}),objectives=kind==='escort'?[objective('convoys','掩护至少2批运输安全撤离',escaped>=2,escaped+' / 2',escaped/2),objective('rear','守住南岸撤离站',this.node('rear').owner==='FR',this.node('rear').owner==='FR'?'我方控制':'已失守',this.node('rear').owner==='FR'?1:0)]:[...(kind==='breakthrough'?[objective('lookout','夺取白垩高地阵地',this.node('lookout').owner==='FR',this.node('lookout').owner==='FR'?'已控制':'未控制',this.node('lookout').owner==='FR'?1:0)]:[]),objective('station',kind==='breakthrough'?'夺取村庄防线':'夺取铁路枢纽',station.owner==='FR',station.owner==='FR'?'已控制':'未控制',station.owner==='FR'?1:0),objective('route',kind==='breakthrough'?'保持一处突破口的后方补给':'保持枢纽与后方补给通路',route,route?'已连通':'未连通',route?1:0),objective('secure','击退反击并稳固'+this.config.secureSec+'秒',this.s.secure>=this.config.secureSec&&!counterThreat,Math.floor(this.s.secure)+' / '+this.config.secureSec,this.s.secure/this.config.secureSec)];const failures=objectives.filter(o=>!o.met).map(o=>o.label);if(infantry<3)failures.push('保留至少3支步兵');if(this.node('rear').owner!=='FR'&&!failures.includes('守住南岸撤离站'))failures.push('保住后方基地');if(this.s.t>=this.config.limitSec)failures.push('在'+this.config.limitSec/60+'分钟内完成');if(kind==='escort'&&lost>=2)failures.push('运输损失不能超过1批');const nextScenarioId=this.s.phase==='won'?this.followingScenarioId():null;return {station:station.owner==='FR',route,secure:Math.floor(this.s.secure),remaining:Math.max(0,Math.ceil(this.config.limitSec-this.s.t)),alive:this.units('FR').length,infantry,supplies:Math.floor(this.s.supplies),spares:Math.floor(this.s.spares),losses:this.s.losses.FR,score:this.s.score||0,phase:this.s.phase,counterThreat,objectives,optionalObjectives:kind==='escort'?[objective('bridge','修复铁路桥，缩短撤离通路',this.node('south').hp>=60,this.node('south').hp>=60?'已通车':'受损',this.node('south').hp/100)]:[objective('depot','控制前沿补给站',this.node('depot').owner==='FR',this.node('depot').owner==='FR'?'已控制':'未控制',this.node('depot').owner==='FR'?1:0)],failures,limitSec:this.config.limitSec,nextScenarioId,rewardClaimed:!!careerRecord(this.s.career,this.s.scenario).reward,stageLabel:this.s.phase==='won'?'行动完成':this.s.phase==='lost'?'行动结束':this.s.phase==='briefing'?'战前部署':kind==='escort'?(escaped?'后卫掩护':'桥头撤运'):targets.every(n=>n.owner==='FR')?'巩固突破口':'侦察与展开',convoysEscaped:escaped,convoysLost:lost,...(kind==='escort'?{requirementsLabel:(this.s.t<Math.min(...convoys.map(c=>c.departAt))?'首批运输 '+Math.ceil(Math.min(...convoys.map(c=>c.departAt))-this.s.t)+' 秒后出发 · ':'')+'保留3支步兵'}:{})};}

}
// Each route uses the same revision checks and safety mirror with different storage keys.
function createStore(storage,HistoricalSaves,route='FR'){
 if(!Object.hasOwn(routes,route))throw Error('未知国家战役');
 return HistoricalSaves.create(storage,raw=>Battle.load(raw,route),routes[route]);
}
return {Battle,fieldServices,houseRoofs,config,scenarios,routes,roles,rewards,ground,road,cell,center,riverX,createStore,KEY:routes.FR.KEY,BACKUP:routes.FR.BACKUP};
});
