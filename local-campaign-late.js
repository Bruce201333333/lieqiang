/* Verdun, the Vosges, and Soissons. Local, compressed formations; never historical division counts. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WarLocalCampaignLate=factory();})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ids=['verdun-lifeline','vosges-raids','soissons-counterstroke'];
const sources={verdun:'https://memorial-verdun.fr/fr/ressources/la-bataille-de-verdun',vosges:'https://www.cheminsdememoire.gouv.fr/fr/revue/lhistorial-franco-allemand-du-hwk',marne:'https://www.aisne.com/territoire/terre-memoire/1914-1918-grande-guerre/18-juillet-1918-seconde-bataille-marne'};
const node=(id,name,kind,x,y,owner='DE',hp=100)=>({id,name,kind,x,y,owner,hp});
const ellipse=(x,y,rx,ry)=>({x,y,rx,ry});
const common={width:1000,height:700,cell:20,late:true,riverEnabled:false,secureSec:0,reserveCount:0,reserveEntry:{x:970,y:350},limitSec:2400};
const legacyFinale={
 brief:['1918年7月18日，协约国转入反攻。法军由勒茨森林方向投入步兵、炮兵和坦克，威胁苏瓦松附近的德军交通线。','夺取并保持南北两处敌军补给站，切断指挥站储备补充。敌军储备耗尽后，控制指挥站并守住一条我方后方补给线；无需歼灭所有敌军。','本关兵力规模最大。湖泊分开两个进攻方向，先控制中立前沿观察哨可扩大视野。坦克能帮助突破开阔地，敌方炮兵和阵地依旧危险。德军会根据侦察投入有限预备队。'],
 constraints:'同时控制南北敌军补给站，使75秒前线储备耗尽；随后控制指挥站、连接后方且附近无有效敌军，保住集结区和5支步兵。50分钟内完成。',
 telegram:'一次正面冲锋无法解决整个战区。切断两翼补给，掩护坦克，留兵应对侧翼反击。',
 victoryText:'敌军交通体系被切断，指挥站易手。马恩河突出部受到威胁，协约国开始筹划亚眠方向的下一次攻势。',
 waves:[{id:'s0',entry:{x:975,y:70},target:'north',roles:['infantry','infantry','infantry'],trigger:'north-seen',delay:35},{id:'s1',entry:{x:975,y:620},target:'south',roles:['infantry','infantry','infantry'],trigger:'south-seen',delay:35}]
};
const finaleWarningSec=45,finaleBreakRatio=.48;
const counterRevisionTwo={
 finaleRevision:2,brief:[legacyFinale.brief[0],'用步兵夺取南北补给站，再攻占指挥站。储备耗尽后夺取指挥站会引发敌军最后一次总反攻，留预备队守两翼并接通我方后方。','骑兵侦察并控制观察哨。坦克可压制步兵、迎击敌方装甲。工兵就地筑垒，协助守军抵御坦克。炮兵掩护步兵与坦克推进。敌方装甲和反攻为玩法改编。'],
 waves:[...legacyFinale.waves.map(w=>({...w,roles:[...w.roles,'tank']})),{id:'s2',entry:{x:975,y:350},target:'station',roles:['infantry','infantry','infantry','cavalry']}]
};
const counterAxes=['north','station','south'];
const counterAxisName={north:'北线',station:'中线',south:'南线'};
const counterRevisionThree={
 finaleRevision:3,
 brief:[legacyFinale.brief[0],counterRevisionTwo.brief[1],'敌军总预备队包括步兵、坦克和炮兵。指挥站易手后，在45秒预警内布防，准备同时应对三路进攻。反攻与兵力为玩法改编。'],
 telegram:'军情急报：德军有装甲部队。切断两翼补给，留兵准备反击。',
 waves:[
  ...legacyFinale.waves.map(w=>({...w,roles:['infantry','infantry']})),
  {id:'c-north',entry:{x:975,y:72},target:'north',roles:['infantry','infantry','infantry','tank','artillery']},
  {id:'c-center',entry:{x:975,y:330},target:'station',roles:['infantry','infantry','infantry','infantry','cavalry']},
  {id:'c-south',entry:{x:975,y:586},target:'south',roles:['infantry','infantry','infantry','tank','artillery']}
 ]
};
const verdunDeploymentBrief='南路补给村前壕未部署步兵，两支南路步兵在公路站附近待命。敌炮会压制已发现的阵地，突击队会侧击。可派南路步兵进驻前壕，也可让出补给村后再夺回。';
function scenarioConfig(c,s){
 if(c?.id===ids[0]&&s.operation&&s.operation.combatRevision!==3){
  return {...c,combatRevision:s.operation.combatRevision,brief:c.brief.map((line,i)=>i===2?'我军只有一支炮兵。敌炮会压制已发现的战壕，突击队会侧击；前沿受威胁时无法补员。应轮换伤兵、保留预备队，必要时放弃一处前沿节点。':line)};
 }
 if(c?.id!==ids[2]||!s.operation)return c;
 if(s.operation.finaleRevision===undefined)return {...c,...legacyFinale,finaleRevision:undefined};
 if(s.operation.finaleRevision===2)return {...c,...counterRevisionTwo,telegram:counterRevisionThree.telegram};
 if(s.operation.finaleRevision===3)return {...c,...counterRevisionThree};
 if(s.operation.finaleRevision===4){
  const waves=c.waves.map(wave=>wave.id==='c-center'?{...wave,roles:[...wave.roles.slice(0,-1),'artillery']}:wave);
  return {...c,finaleRevision:4,waves};
 }
 return c;
}
function revisedFinale(b){return b.config.id===ids[2]&&b.s.operation?.finaleRevision>=2;}
function controlsFinale(b,u){return revisedFinale(b)&&u.side==='DE'&&(u.role!=='artillery'||b.s.operation.finaleRevision>=3)&&b.s.operation.counter.startedAt!==null&&!b.s.operation.counter.repelled;}
function createScenarios(roles){
 const verdun={...common,id:ids[0],title:'凡尔登：守住生命线',date:'1916年2月24日',place:'凡尔登北部高地 · 局部守备任务改编',roles,missionType:'defense',minInfantry:3,combatRevision:3,
  terrain:{forests:[ellipse(445,145,110,95),ellipse(645,535,100,80),ellipse(825,325,95,80)],towns:[ellipse(355,460,68,55),ellipse(535,350,62,60)],hills:[ellipse(550,170,120,85),ellipse(615,370,90,110)],mountains:[],lakes:[ellipse(165,150,62,45)],roads:[[[100,350],[270,190],[530,170],[780,130],[970,95]],[[100,350],[280,500],[360,465],[590,490],[790,580],[970,610]],[[270,190],[360,465]],[[360,465],[535,350],[820,350],[970,350]],[[530,170],[535,350],[590,490]]]},
  facilities:[node('rear','法军后方接应点','base',100,350,'FR'),node('north','北线中转点','depot',270,190,'FR'),node('south','南线公路站','depot',280,500,'FR'),node('ford','后备兵集结点','depot',160,430,'FR'),node('depot','补给村','depot',360,465,'FR'),node('lookout','北部观察阵地','lookout',530,170,'FR'),node('station','前沿堡垒','station',535,350,'FR')],
  links:[['rear','north'],['north','lookout'],['lookout','station'],['rear','south'],['south','depot'],['depot','station'],['rear','ford'],['ford','depot']],railway:[],labels:[{x:165,y:150,text:'林间水库'},{x:630,y:350,text:'炮击高地'},{x:300,y:560,text:'生命线支路'}],
  brief:['1916年2月，德军向凡尔登高地发动攻势。后方道路与轮换部队维系着法国的防线。','抵御三个有限突击梯队。最后至少保有观察阵地、前沿堡垒、补给村中的两处，并使它们连通后方。阵地暂失可以反夺，不必歼灭整支德军。',verdunDeploymentBrief],
  constraints:'击退3个有限突击梯队；守住并连通3处防御节点中的至少2处，后方安全，保留3支步兵。40分钟内完成。',telegram:'先稳住交通线。阵地可以换取时间，但补给村和两翼不能同时暴露。',victoryText:'敌军三个突击梯队已经退却，生命线仍在我军手中。',
  choices:[{id:'verdun-shells',name:'炮火优先',detail:'唯一炮兵多12发炮弹；军需减少20。用火力打散密集突击。'},{id:'verdun-relief',name:'轮换步兵',detail:'增派1支步兵，军需增加25；炮弹保持基础数量。'}],
  waves:[{id:'v0',entry:{x:790,y:200},target:'station',roles:['infantry','infantry','infantry','infantry','infantry'],initial:true},{id:'v1',entry:{x:975,y:80},target:'lookout',roles:['infantry','infantry','infantry'],at:150},{id:'v2',entry:{x:975,y:610},target:'depot',roles:['infantry','infantry','infantry'],at:285}],historySource:sources.verdun};
 const vosges={...common,id:ids[1],title:'孚日山：山脊破袭',date:'1917年6月12日',place:'孚日山前线 · 历史环境中的虚构局部任务',roles,missionType:'raid',minInfantry:3,tanksDisabled:true,formationSpacing:36,limitSec:2700,
  terrain:{forests:[ellipse(270,220,110,120),ellipse(570,500,100,100),ellipse(805,190,100,95)],towns:[ellipse(175,500,65,50)],hills:[ellipse(465,235,95,75),ellipse(755,455,125,80)],mountains:[ellipse(480,90,180,75),ellipse(585,350,155,140),ellipse(820,580,130,80)],lakes:[ellipse(375,490,55,85)],roads:[[[100,560],[210,410],[270,240],[435,235],[605,175],[745,180],[970,100]],[[100,560],[215,610],[490,610],[640,540],[765,455],[970,565]],[[435,235],[540,270],[700,310],[765,455]],[[765,455],[850,350],[745,180]]]},
  facilities:[node('rear','山脚接应营地','base',100,560,'FR'),node('north','北坡瞭望哨','lookout',435,235,null),node('south','南谷通路','depot',490,610,null),node('ford','村庄补充点','depot',210,410,'FR'),node('depot','山口军需站','depot',640,540),node('lookout','北岭炮兵储弹所','depot',745,180),node('station','南岭炮兵储弹所','station',765,455)],
  links:[['rear','ford'],['ford','north'],['north','lookout'],['rear','south'],['south','depot'],['depot','station'],['lookout','station']],railway:[],labels:[{x:490,y:90,text:'岩脊 · 坦克禁行'},{x:585,y:350,text:'陡峭山体'},{x:375,y:490,text:'山地湖泊'}],
  brief:['孚日山的中等海拔山地前线长期存在林地、岩壁与彼此交错的战壕。本关为这一历史环境中的虚构破袭行动。','夺取两处炮兵储弹所，让工兵分别完成爆破，再将至少5支参与出击的分队带回山脚营地。每处需20工程物资、20秒安全作业；先后顺序由你决定。','本区山路不允许坦克投入。北坡瞭望哨能提供观察优势，南谷绕行较长；一支炮兵只能照顾有限方向。被发现后敌军可能封锁归路。'],
  constraints:'安全爆破北、南两处储弹所（工兵作业，各20物资/20秒），随后至少5支出击分队回到营地120范围（曾离营240以上）；保住营地和3支步兵。45分钟内完成。',telegram:'目标是储弹所，不是占满每座山头。为工兵留掩护，也为主力留一条回营地的路。',victoryText:'两处储弹所已被破坏，破袭部队返回接应营地。',
  choices:[{id:'vosges-demolition',name:'双工兵分路',detail:'增加1支工兵、工程物资+25；军需减少20。可同时在两条轴线作业。'},{id:'vosges-ammunition',name:'山地火力组',detail:'唯一炮兵多10发，军需+20；只保留原有工兵，必须保护其完成两处作业。'}],
  sabotageTargets:['lookout','station'],sabotageSec:20,sabotageCost:20,returnCount:5,returnRadius:120,
  waves:[{id:'m0',entry:{x:975,y:610},target:'south',roles:['infantry','infantry','cavalry'],trigger:'first-sabotage',delay:30}],historySource:sources.vosges};
 const soissons={...common,id:ids[2],title:'苏瓦松：合围反攻',date:'1918年7月18日',place:'第二次马恩河反攻 · 苏瓦松方向压缩改编',roles,missionType:'encirclement',minInfantry:5,tanksAllowed:true,formationSpacing:36,limitSec:3000,finaleRevision:5,
  terrain:{forests:[ellipse(225,155,125,100),ellipse(285,525,115,90),ellipse(875,580,80,65)],towns:[ellipse(705,175,70,70),ellipse(755,520,75,70),ellipse(825,345,72,65)],hills:[ellipse(495,190,85,60),ellipse(580,530,90,70)],mountains:[],lakes:[ellipse(545,350,75,108)],roads:[[[100,350],[270,235],[445,180],[705,175],[970,100]],[[100,350],[270,500],[455,540],[755,520],[970,610]],[[705,175],[825,345],[755,520]],[[445,180],[650,285],[825,345]],[[455,540],[620,445],[825,345]],[[825,345],[975,350]]]},
  facilities:[node('rear','法军进攻集结区','base',100,350,'FR'),node('north','北线敌军补给站','depot',705,175),node('south','南线敌军补给站','depot',755,520),node('ford','南路观察哨','lookout',455,540,null),node('depot','北路观察哨','lookout',445,180,null),node('lookout','湖东观察所','lookout',650,285),node('station','德军战区指挥站','station',825,345)],
  links:[['rear','depot'],['depot','north'],['north','lookout'],['lookout','station'],['rear','ford'],['ford','south'],['south','station']],railway:[[705,175],[825,345],[755,520]],labels:[{x:220,y:145,text:'勒茨森林方向'},{x:545,y:350,text:'湖泊与湿地'},{x:865,y:345,text:'德军交通枢纽'}],
  brief:[legacyFinale.brief[0],counterRevisionTwo.brief[1],'夺取指挥站后有45秒预警。敌军将从北、中、南三路投入总预备队，南线兵力最多。三路必须分别击退，留兵守住南北两个补给站。反攻与兵力为玩法改编。'],
  constraints:'封锁南北补给站，耗尽75秒储备。占领指挥站，击退总反攻后保持指挥站与后方连通。守住集结区，保留5支步兵。限时50分钟。',telegram:'军情急报：德军已在三路集结预备队。南线兵力最多，必须设防。',victoryText:'德军总反攻被击退，指挥站和补给线已稳固。马恩河突出部受到威胁，协约国开始筹划亚眠方向的下一次攻势。',
  choices:[{id:'soissons-armor',name:'装甲突击群',detail:'增加1支坦克；军需减少35，工程物资减少15。更强突破，但补给压力更大。'},{id:'soissons-reserve',name:'纵深步兵预备队',detail:'增加2支步兵、军需+30；保留3支原有坦克。适合留守交通线与反击。'}],
  enemyStock:75,waves:[
   ...counterRevisionThree.waves.slice(0,2),
   {id:'c-north',entry:{x:975,y:86},target:'north',roles:['infantry','infantry','tank','infantry','infantry','tank','artillery']},
   {id:'c-center',entry:{x:975,y:274},target:'station',roles:['infantry','infantry','tank','infantry','infantry','cavalry','infantry']},
   {id:'c-south',entry:{x:975,y:450},target:'south',roles:['tank','infantry','infantry','infantry','infantry','tank','infantry','infantry','cavalry','artillery']}
  ],historySource:sources.marne};
 return [verdun,vosges,soissons];
}
function add(b,side,role,x,y,props={}){const u=b.spawn(side,role,x,y);Object.assign(u,props);return u;}
function addLine(b,side,count,x,y,dx,dy,props={}){return Array.from({length:count},(_,i)=>add(b,side,'infantry',x+dx*i,y+dy*i,props));}
function setup(b){const c=b.config,s=b.s;s.operation={version:1,kind:c.missionType,...(c.combatRevision?{combatRevision:c.combatRevision}:{}),appliedChoice:null,nextOrder:0,nextWithdrawalOrder:0,waves:c.waves.map(w=>({id:w.id,announced:!!w.initial,called:!!w.initial,arrived:!!w.initial,arrival:w.initial?0:null,units:[],repelled:false})),sabotage:{},stock:c.enemyStock||0,cut:false,withdrawal:false,sortied:[],returned:[],checkpointFlags:[]};s.trenches=[];s.ai.reserveCalled=false;s.ai.reserveArrived=false;
 if(c.finaleRevision){s.operation.finaleRevision=c.finaleRevision;s.operation.counter={orderedAt:null,startedAt:null,repelled:false,strength:0,posts:{}};}
 if(c.id===ids[0]){
  addLine(b,'FR',2,490,160,0,32,{entrench:.48});addLine(b,'FR',2,500,330,0,35,{entrench:.48});addLine(b,'FR',2,235,475,25,40);add(b,'FR','artillery',320,310,{ammo:18});add(b,'FR','engineer',280,420);add(b,'FR','cavalry',250,200);s.spares=70;
  for(const p of [[490,160],[490,192],[500,330],[500,365],[350,440],[375,470]])s.trenches.push({x:p[0],y:p[1],face:0,owner:'FR'});
  const w=s.operation.waves[0];for(let i=0;i<5;i++){const u=add(b,'DE','infantry',760+(i%2)*35,225+Math.floor(i/2)*68,{missionWave:'v0',entrench:0});w.units.push(u.id);}
  addLine(b,'DE',3,825,475,25,28,{duty:'mobile',entrench:.1});add(b,'DE','artillery',875,290,{ammo:12});add(b,'DE','infantry',850,520,{duty:'mobile',entrench:.1});add(b,'DE','cavalry',810,115,{entrench:0});
 }else if(c.id===ids[1]){
  // The detachment has already reached the western assembly slopes; starting at the
  // distant extraction camp would add a long forest march before the first decision.
  for(const [x,y]of [[410,235],[405,285],[370,325],[350,410],[325,450],[300,485]])add(b,'FR','infantry',x,y);add(b,'FR','artillery',380,300,{ammo:14});add(b,'FR','engineer',335,350);add(b,'FR','cavalry',410,190);s.spares=75;
  for(const [x,y]of [[620,190],[735,160],[760,220],[665,465],[760,430],[805,495],[615,540],[875,315],[885,530]])add(b,'DE','infantry',x,y,{entrench:.35});add(b,'DE','artillery',805,175,{ammo:10,batteryId:'lookout'});add(b,'DE','artillery',835,450,{ammo:10,batteryId:'station'});add(b,'DE','cavalry',875,600,{entrench:0});
  for(const id of c.sabotageTargets)s.operation.sabotage[id]={progress:0,paid:false,done:false};for(const p of [[620,190],[735,160],[665,465],[760,430]])s.trenches.push({x:p[0],y:p[1],face:Math.PI,owner:'DE'});
 }else if(c.id===ids[2]){
  addLine(b,'FR',5,190,190,20,24);addLine(b,'FR',5,190,440,20,24);for(const p of [[170,130],[175,585]])add(b,'FR','artillery',...p,{ammo:18});add(b,'FR','engineer',190,330);add(b,'FR','engineer',240,595);add(b,'FR','cavalry',305,345);for(const p of [[310,220],[300,470],[245,350]])add(b,'FR','tank',...p);s.spares=80;
  for(const [x,y]of [[570,150],[595,210],[675,150],[725,205],[690,300],[780,310],[790,375],[615,480],[670,540],[755,475],[805,540],[850,250],[870,425],[885,340],[890,155],[915,510],[920,600]])add(b,'DE','infantry',x,y,{entrench:.42});add(b,'DE','infantry',840,110,{entrench:.42});add(b,'DE','artillery',850,590,{ammo:14});add(b,'DE','cavalry',905,210,{entrench:0});add(b,'DE','cavalry',920,560,{entrench:0});for(const p of [[570,150],[595,210],[675,150],[615,480],[670,540],[755,475],[780,310],[790,375]])s.trenches.push({x:p[0],y:p[1],face:Math.PI,owner:'DE'});
  if(revisedFinale(b)){
   add(b,'DE','infantry',935,365,{duty:'mobile',entrench:0});
   for(const [x,y] of [[895,265],[895,490]])add(b,'DE','tank',x,y,{duty:'mobile',entrench:0});
  }
 }else throw Error('未知后期法国战役');
}
function choose(b,id){const s=b.s,o=s.operation;if(!o||o.appliedChoice||s.phase!=='briefing'||!b.config.choices.some(c=>c.id===id))return false;o.appliedChoice=id;const rear=b.node('rear'),guns=b.units('FR').filter(u=>u.role==='artillery');
 if(id==='verdun-shells'){s.supplies-=20;for(const u of guns)u.ammo=Math.min(40,u.ammo+12);}else if(id==='verdun-relief'){add(b,'FR','infantry',rear.x+60,rear.y+25);s.supplies+=25;}
 else if(id==='vosges-demolition'){add(b,'FR','engineer',170,610);s.spares+=25;s.supplies-=20;}else if(id==='vosges-ammunition'){for(const u of guns)u.ammo=Math.min(40,u.ammo+10);s.supplies+=20;}
 else if(id==='soissons-armor'){add(b,'FR','tank',260,385);s.supplies-=35;s.spares-=15;}else if(id==='soissons-reserve'){add(b,'FR','infantry',150,300);add(b,'FR','infantry',150,400);s.supplies+=30;}return true;
}
function operationCheckpoint(b,key){if(b.s.operation.checkpointFlags.includes(key))return;b.s.operation.checkpointFlags.push(key);b.checkpoint();}
function observe(b,side,p){return b.visible[side].has(Math.floor(p.y/20)*50+Math.floor(p.x/20));}
function revisedVerdun(b){return b.config.id===ids[0]&&b.s.operation?.combatRevision>=2;}
function rearSupply(b,u){if(!revisedVerdun(b)||u.side!=='DE'||u.x<620||!b.road(u))return false;return !b.units('FR').some(e=>e.hp>25&&distance(e,u)<120);}
function canReplenish(b,u){return !revisedVerdun(b)||b.s.t-u.lastHit>30&&!b.seen(u.side).some(e=>distance(e,u)<180);}
function prepareVerdunAssault(b,w,spec,u){
 if(!revisedVerdun(b))return false;
 const target=b.node(spec.target),defenders=b.seen('DE').filter(e=>e.hp>25&&distance(e,target)<140&&e.role!=='cavalry');
 if(!defenders.length)return false;
 const index=w.units.indexOf(u.id),side=spec.target==='lookout'?-1:1;
 // Half the finite assault group fixes the front while the rest approaches a
 // side of the observed strongpoint. The detour is a real movement order.
 if(index>=Math.ceil(w.units.length/2)){
  u.verdunFlankStage||=0;const points=[{x:target.x+90,y:clamp(target.y+side*120,30,670)},{x:target.x-35,y:clamp(target.y+side*85,30,670)}];
  if(u.verdunFlankStage<2&&distance(u,points[u.verdunFlankStage])<28)u.verdunFlankStage++;
  if(u.verdunFlankStage<2){b.aiOrder(u,points[u.verdunFlankStage],'move');u.mode='move';return true;}
  b.aiOrder(u,target,'attack');return true;
 }
 const gun=b.units('DE').some(g=>g.role==='artillery'&&g.ammo>0&&distance(g,target)<430),suppressed=defenders.some(e=>e.suppressed>b.s.t);
 if(gun&&!suppressed&&distance(u,target)<190){w.fireWaitAt??=b.s.t;if(b.s.t-w.fireWaitAt<45){u.path=[];u.target=null;u.mode='defend';u.status='等待炮兵压制';return true;}}
 if(w.fireWaitAt!==undefined){b.aiOrder(u,target,'attack');return true;}
 return false;
}
function waveTrigger(b,w){if(Number.isFinite(w.at))return b.s.t>=w.at-25;if(w.trigger==='first-sabotage')return Object.values(b.s.operation.sabotage).some(x=>x.done);if(w.trigger?.endsWith('-seen')){const id=w.trigger.split('-')[0],n=b.node(id);return n.owner==='FR'&&observe(b,'DE',n)||b.s.ai.tactics?.flank?.id===id;}return false;}
function waves(b){const o=b.s.operation;for(const spec of b.config.waves){const w=o.waves.find(w=>w.id===spec.id);if(!w.called&&waveTrigger(b,spec)){w.called=true;w.arrival=Number.isFinite(spec.at)?spec.at:b.s.t+(spec.delay||25);const flank=b.s.ai.tactics?.flank;if(spec.trigger===flank?.id+'-seen'&&flank.target)w.flankGoal=clone(flank.target);if(b.config.missionType==='defense'){w.announced=true;b.log('前沿听音报告：'+(spec.entry.y<350?'北侧':'南侧')+'道路有敌军纵队接近。');}}
  if(w.called&&!w.arrived&&b.s.t>=w.arrival){w.arrived=true;spec.roles.forEach((role,i)=>{const u=add(b,'DE',role,spec.entry.x-i%2*16,clamp(spec.entry.y+Math.floor(i/2)*23,25,675),{reserve:true,missionWave:w.id,entrench:0});w.units.push(u.id);
    if(u.role==='artillery'&&o.finaleRevision>=3){u.ammo=10;orderCounterBattery(b,u,spec.target);}
    else b.aiOrder(u,w.flankGoal||b.node(spec.target),'attack');});}
  if(!w.arrived||w.repelled||b.config.missionType!=='defense')continue;const members=b.s.units.filter(u=>w.units.includes(u.id)),strength=members.reduce((sum,u)=>sum+u.hp,0);if(strength<=spec.roles.length*100*.42){w.repelled=true;for(const u of members.filter(u=>u.hp>0)){u.operationRetreat=true;b.aiOrder(u,spec.entry,'retreat');}b.log('一个敌军突击梯队正在退却（'+o.waves.filter(w=>w.repelled).length+' / '+o.waves.length+'）。');operationCheckpoint(b,'wave-'+w.id);}
 }
 if((o.counter&&o.counter.startedAt!==null)||b.s.t<o.nextOrder)return;o.nextOrder=b.s.t+6;for(const w of o.waves.filter(w=>w.arrived)){const spec=b.config.waves.find(v=>v.id===w.id);for(const u of b.units('DE').filter(u=>w.units.includes(u.id))){if(w.repelled||u.operationRetreat){u.operationRetreat=true;b.aiOrder(u,spec.entry,'retreat');continue;}if(u.hp<32){b.aiOrder(u,spec.entry,'retreat');continue;}if(prepareVerdunAssault(b,w,spec,u))continue;const nearby=b.seen('DE').some(e=>distance(e,u)<125);if(!nearby&&u.role!=='artillery')b.aiOrder(u,w.flankGoal||b.node(spec.target),'attack');}}
}
function supportWithdrawal(b,u){
 u.operationRetreat=true;u.mode='retreat';u.target=null;u.path=[];
 b.aiOrder(u,{x:975,y:u.y<250?70:u.y>450?620:350},'retreat');
}
function orderFinalCounter(b){
 const {counter,waves}=b.s.operation;
 counter.orderedAt=b.s.t;
 for(const wave of waves.filter(w=>!w.called)){
  wave.called=true;wave.announced=true;wave.arrival=b.s.t+finaleWarningSec;
 }
 const revision=b.s.operation.finaleRevision;
 if(revision>=3){
  const count=b.config.waves.filter(w=>w.id.startsWith('c-')).reduce((total,w)=>total+w.roles.length,0);
  b.log('战区急报：东侧道路发现装甲与炮兵纵队。45秒后，'+count+'支总预备队将同时从三路入场。'+(revision>=4?'南线敌军最多。':''));
 }else b.log('战区急报：德军总反攻即将展开，后续纵队将在45秒内从东侧道路到达。守住南北补给站与指挥站。');
 operationCheckpoint(b,'finale-warning');
}
// Batteries travel to a rear firing position on their own axis. The standard
// artillery system handles eight-second deployment, observed targets, ammunition and reloads.
function orderCounterBattery(b,u,axis){
 const post=b.node(axis),newFinale=b.s.operation.finaleRevision>=4;
 const position=newFinale&&axis==='station'?{x:955,y:344}:
  newFinale&&axis==='south'?{x:892,y:485}:{x:post.x+130,y:post.y+(axis==='north'?-34:34)};
 if(distance(u,position)>12){b.aiOrder(u,position,'move');return;}
 u.path=[];u.target=null;u.mode='defend';
}
function counterBatteryAxis(b,u){return b.config.waves.find(w=>w.id===u.missionWave)?.target||(u.y<350?'north':'south');}
function orderCounterUnits(b,units){
 const {counter}=b.s.operation,station=b.node('station');
 for(const u of units){
  const axis=u.role==='artillery'?counterBatteryAxis(b,u):counter.posts[u.id];
  if(counter.fronts?.[axis].repelled)continue;
  if(u.role==='artillery'){orderCounterBattery(b,u,axis);continue;}
  const post=b.node(axis);
  const goal=counter.fronts?post:post.owner==='DE'&&observe(b,'DE',post)?station:post;
  // Each new column stays on its axis and arrives across the face of the post.
  const angle=u.id*2.399963,r=u.role==='infantry'?25:36;
  b.aiOrder(u,{x:goal.x+Math.cos(angle)*r,y:goal.y+Math.sin(angle)*r},'attack');
 }
}
function repelCounterFronts(b,ground){
 const {counter}=b.s.operation;
 const survivors=b.units('DE');
 for(const [axis,front] of Object.entries(counter.fronts)){
  if(front.repelled)continue;
  const strength=ground.reduce((total,u)=>counter.posts[u.id]===axis?total+u.hp:total,0);
  if(strength>front.strength*finaleBreakRatio)continue;
  front.repelled=true;
  for(const u of survivors){
   const assigned=u.role==='artillery'?counterBatteryAxis(b,u):counter.posts[u.id];
   if(assigned===axis)supportWithdrawal(b,u);
  }
  b.log('德军'+counterAxisName[axis]+'反攻兵力已不足，余部撤退。');
 }
 return Object.values(counter.fronts).every(front=>front.repelled);
}
function finaleCounter(b){
 const s=b.s,o=s.operation,counter=o.counter,station=b.node('station');
 if(o.withdrawal&&station.owner==='FR'&&counter.orderedAt===null)orderFinalCounter(b);
 if(counter.orderedAt===null||s.t<counter.orderedAt+finaleWarningSec||counter.repelled)return;
 const ground=b.units('DE').filter(u=>u.role!=='artillery'),strength=ground.reduce((total,u)=>total+u.hp,0);
 if(counter.startedAt===null){
  counter.startedAt=s.t;counter.strength=strength;
  if(o.finaleRevision>=4)counter.fronts=Object.fromEntries(counterAxes.map(axis=>[axis,{strength:0,repelled:false}]));
  for(const u of ground){
   const assigned=b.config.waves.find(w=>w.id===u.missionWave)?.target;
   const axis=assigned||(u.y<245?'north':u.y>450?'south':'station');
   counter.posts[u.id]=axis;
   if(counter.fronts)counter.fronts[axis].strength+=u.hp;
   u.path=[];u.target=null;u.mode='attack';u.entrench=0;delete u.operationRetreat;
  }
  o.nextOrder=0;
  b.log('德军总反攻开始。保持两翼补给线，准备接战。');
 }
 const repelled=counter.fronts?repelCounterFronts(b,ground):strength<=counter.strength*finaleBreakRatio;
 if(repelled){
  counter.repelled=true;
  for(const u of b.units('DE'))if(!counter.fronts||!u.operationRetreat)supportWithdrawal(b,u);
  b.log('德军反攻失去继续进攻的兵力，余部撤退。稳住各补给站与指挥站。');
  operationCheckpoint(b,'finale-repelled');
  return;
 }
 if(s.t>=o.nextOrder){orderCounterUnits(b,o.finaleRevision>=3?b.units('DE'):ground);o.nextOrder=s.t+6;}
}
function engineerState(b,u){if(b.config.missionType!=='raid'||u.side!=='FR'||u.role!=='engineer')return null;const target=b.config.sabotageTargets.map(id=>b.node(id)).find(n=>distance(u,n)<58&&!b.s.operation.sabotage[n.id].done);if(!target)return null;const job=b.s.operation.sabotage[target.id],worker=b.units('FR').find(v=>v.id===job.workerId&&v.role==='engineer'&&v.mode==='repair'&&!v.path.length&&!v.workPaused&&distance(v,target)<58);let reason=u.mode!=='repair'?'选择工兵作业，开始准备爆破':u.path.length?'正在前往储弹所':u.workPaused?'作业已停止':target.owner!=='FR'?'等待我军控制储弹所':b.seen('FR').some(e=>distance(e,u)<85)?'附近有敌军，无法安全作业':worker&&worker.id!==u.id?'已有工兵负责此处爆破':!job.paid&&b.s.spares<b.config.sabotageCost?'需要20工程物资':'';return {label:'储弹所爆破',status:reason||'爆破准备 '+Math.floor(job.progress/b.config.sabotageSec*100)+'%',blocked:!!reason,reason};}
function engineer(b,u,dt){if(b.config.missionType!=='raid'||u.side!=='FR'||u.role!=='engineer')return false;const target=b.config.sabotageTargets.map(id=>b.node(id)).find(n=>distance(u,n)<58&&!b.s.operation.sabotage[n.id].done);if(!target||u.mode!=='repair')return false;const job=b.s.operation.sabotage[target.id],state=engineerState(b,u);if(state.blocked){u.status=state.status;return true;}if(!job.paid){b.s.spares-=b.config.sabotageCost;job.paid=true;}
 job.workerId=u.id;job.progress=Math.min(b.config.sabotageSec,job.progress+dt);u.status='爆破准备 '+Math.floor(job.progress/b.config.sabotageSec*100)+'%';if(job.progress>=b.config.sabotageSec){job.done=true;target.hp=0;for(const gun of b.units('DE').filter(g=>g.batteryId===target.id))gun.ammo=Math.min(gun.ammo,2);u.work=null;u.mode='defend';u.status='储弹所已爆破';b.s.stats.repairs++;b.log(target.name+'已被爆破。此炮组最多剩2发随身炮弹。');operationCheckpoint(b,'sabotage-'+target.id);}return true;
}
function connectedPosts(b){const connected=b.connected();return ['lookout','station','depot'].filter(id=>b.node(id).owner==='FR'&&connected.has(id));}
function returnedUnits(b){return b.units('FR').filter(u=>b.s.operation.sortied.includes(u.id)&&distance(u,b.node('rear'))<=b.config.returnRadius).map(u=>u.id);}
function sabotageCostRemaining(b){
 return Object.values(b.s.operation.sabotage).filter(job=>!job.paid).length*b.config.sabotageCost;
}
function tick(b,dt){if(!b.config.late||b.s.phase!=='active')return;const s=b.s,o=s.operation,c=b.config;waves(b);let won=false;
 if(c.missionType==='defense')won=o.waves.every(w=>w.repelled)&&connectedPosts(b).length>=2&&!b.enemyNear(b.node('rear'));
 else if(c.missionType==='raid'){
  const own=b.units('FR');
  for(const u of own)if(distance(u,b.node('rear'))>=240&&!o.sortied.includes(u.id))o.sortied.push(u.id);
  const done=Object.values(o.sabotage).every(j=>j.done);
  o.returned=done?returnedUnits(b):[];
  won=done&&o.returned.length>=c.returnCount&&!b.enemyNear(b.node('rear'));
  if(own.length<c.returnCount||!done&&(!own.some(u=>u.role==='engineer')||s.spares<sabotageCostRemaining(b))){b.finish(false);return;}
 }
 else if(c.missionType==='encirclement'){const cut=['north','south'].every(id=>b.node(id).owner==='FR');if(cut&&!o.cut)b.log('两处补给站均已切断。德军前线正在消耗最后储备。');if(!cut&&o.cut&&!o.withdrawal)b.log('敌军恢复了一条补给通路。前线储备重新补充。');o.cut=cut;if(!o.withdrawal)o.stock=clamp(o.stock+(cut?-dt:dt*.5),0,c.enemyStock);
  const revised=revisedFinale(b);
  if(o.stock===0&&!o.withdrawal){o.withdrawal=true;b.log(revised?'敌军前线储备已耗尽，原驻军补给受限。夺取指挥站，留兵防备反攻。':'敌军前线储备耗尽，部队开始撤离。夺取并接通指挥站。');operationCheckpoint(b,'isolation');}
  if(revised){
   if(o.withdrawal)for(const u of b.units('DE'))if(!u.missionWave)u.supply=Math.min(u.supply,.62);
   finaleCounter(b);
  }else if(o.withdrawal){for(const u of b.units('DE')){u.supply=Math.min(u.supply,.18);if(u.role==='artillery')u.ammo=Math.min(u.ammo,2);if(u.role!=='artillery'&&distance(u,b.node('station'))<260){u.operationRetreat=true;if(s.t>=o.nextWithdrawalOrder){b.aiOrder(u,{x:975,y:u.y<350?55:645},'retreat');}}}if(s.t>=o.nextWithdrawalOrder)o.nextWithdrawalOrder=s.t+8;}
  won=cut&&o.withdrawal&&(!revised||o.counter.repelled)&&b.node('station').owner==='FR'&&b.connected().has('station')&&!b.enemyNear(b.node('station'));
 }
 const infantry=b.units('FR').filter(u=>u.role==='infantry').length;if(b.node('rear').owner!=='FR'||infantry<c.minInfantry||s.t>=c.limitSec)b.finish(false);else if(won)b.finish(true);
}
const objective=(id,label,met,value,ratio=met?1:0)=>({id,label,met,value,ratio:clamp(ratio,0,1)});
function status(b){const s=b.s,o=s.operation,c=b.config,own=b.units('FR'),infantry=own.filter(u=>u.role==='infantry').length,connected=b.connected();let objectives,optionalObjectives=[],stageLabel,requirementsLabel,route=false,counterThreat=false;
 if(c.missionType==='defense'){
  const repelled=o.waves.filter(w=>w.repelled).length,posts=connectedPosts(b);
  const approaching=o.waves.find(w=>w.announced&&!w.arrived);
  const secureRear=!b.enemyNear(b.node('rear'));
  route=posts.length>=2;
  objectives=[objective('assaults','击退3个有限突击梯队',repelled===3,repelled+' / 3',repelled/3),objective('line','守住并连通至少2处防御节点',route,Math.min(posts.length,2)+' / 2',posts.length/2)];
  optionalObjectives=[objective('all-posts','保住全部3处节点，扩大补给与观察',posts.length===3,posts.length+' / 3',posts.length/3)];
  stageLabel=repelled===3?'整顿防线':repelled?'轮换与反击':'防御展开';
  if(approaching){
   const spec=c.waves.find(w=>w.id===approaching.id),direction=spec.entry.y<350?'北侧':'南侧';
   stageLabel=direction+'梯队 '+Math.ceil(approaching.arrival-s.t)+'秒后进场';
  }
  requirementsLabel='保留3支步兵 · '+(secureRear?'后方畅通':'后方警戒未解除');
 }
 else if(c.missionType==='raid'){const done=Object.values(o.sabotage).filter(j=>j.done).length,returned=done===2?returnedUnits(b).length:0;objectives=c.sabotageTargets.map(id=>{const j=o.sabotage[id];return objective(id,'爆破'+b.node(id).name,j.done,j.done?'已破坏':Math.floor(j.progress)+' / '+c.sabotageSec+'秒',j.progress/c.sabotageSec);});objectives.push(objective('return','爆破后至少5支出击分队返回营地',done===2&&returned>=5,returned+' / 5',returned/5));optionalObjectives=[objective('depot','控制山口军需站，补充破袭部队',b.node('depot').owner==='FR',b.node('depot').owner==='FR'?'我军控制':'未控制')];stageLabel=done===2?'带队撤回':done?'第二处破袭':'山地渗透';const cost=sabotageCostRemaining(b);
  requirementsLabel=done===2?(b.enemyNear(b.node('rear'))?'营地警戒未解除':'带出击分队回营'):'储弹所停驻工兵作业 · '+(cost?'剩余爆破需 '+cost+' 工程物资':'爆破物资已就位');
  route=done===2;}
 else{
  const cut=['north','south'].filter(id=>b.node(id).owner==='FR').length;
  const held=b.node('station').owner==='FR',secure=!b.enemyNear(b.node('station'));
  route=connected.has('station');
  const headquartersStatus=!held?'尚未控制':!route?'后方通道受阻':!secure?'周边警戒未解除':'通道已连通';
  objectives=[objective('isolate','保持南北两处敌军补给站受控',cut===2,cut+' / 2',cut/2),objective('stock','耗尽敌军前线储备',o.withdrawal,o.withdrawal?'储备耗尽':Math.ceil(o.stock)+'秒储备',1-o.stock/c.enemyStock),objective('headquarters','控制指挥站并连接后方，附近安全',held&&route&&secure,headquartersStatus)];optionalObjectives=[objective('armor','保全至少2支坦克',own.filter(u=>u.role==='tank').length>=2,own.filter(u=>u.role==='tank').length+'支')];stageLabel=o.withdrawal?'夺取指挥站':cut?'扩大交通线封锁':'装甲与步兵展开';requirementsLabel='保留5支步兵 · 同时封锁两线才能耗尽储备';
  if(revisedFinale(b)){
   const counter=o.counter;
   const time=counter.orderedAt===null?null:Math.max(0,Math.ceil(counter.orderedAt+finaleWarningSec-s.t));
   const cleared=counter.fronts?counterAxes.filter(axis=>counter.fronts[axis].repelled).length:0;
   const holding=counter.fronts?counterAxes.filter(axis=>!counter.fronts[axis].repelled).map(axis=>counterAxisName[axis]).join('、'):'';
   objectives.push(objective('counterattack','击退德军总反攻',counter.repelled,counter.repelled?'已经击退':time===null?'占领指挥站后':time?'反攻预警 · '+time+'秒':counter.fronts?cleared+' / 3 · 待击退'+holding:'反攻进行中',counter.fronts?cleared/3:undefined));
   counterThreat=time!==null&&!counter.repelled;
   if(counter.repelled)stageLabel='稳固战线';
   else if(counterThreat)stageLabel=time?'反攻预警':'击退总反攻';
  }
 }
 const failures=objectives.filter(x=>!x.met).map(x=>x.label);if(infantry<c.minInfantry)failures.push('保留至少'+c.minInfantry+'支步兵');if(b.node('rear').owner!=='FR')failures.push('保住后方基地');if(c.missionType==='raid'){
  if(!Object.values(o.sabotage).every(x=>x.done)&&!own.some(u=>u.role==='engineer'))failures.push('保留工兵完成爆破');
  const cost=sabotageCostRemaining(b);
  if(s.spares<cost)failures.push('剩余爆破需 '+cost+' 工程物资，现有 '+Math.floor(s.spares));
  if(own.length<c.returnCount)failures.push('保留至少'+c.returnCount+'支出击分队');
 }if(s.t>=c.limitSec)failures.push(c.limitSec/60+'分钟内完成');
 return {station:b.node('station').owner==='FR',route,secure:0,remaining:Math.max(0,Math.ceil(c.limitSec-s.t)),alive:own.length,infantry,supplies:Math.floor(s.supplies),spares:Math.floor(s.spares),losses:s.losses.FR,score:s.score||0,phase:s.phase,objectives,optionalObjectives,failures,limitSec:c.limitSec,counterThreat,nextScenarioId:s.phase==='won'?b.followingScenarioId():null,rewardClaimed:!!s.career.missions?.[c.id]?.reward,stageLabel:s.phase==='briefing'?'战前部署':s.phase==='won'?'行动完成':s.phase==='lost'?'行动结束':stageLabel,requirementsLabel};
}
function validFinale(s,c){
 const o=s.operation,counter=o.counter;
 if(o.finaleRevision===undefined)return counter===undefined;
 if(c.id!==ids[2]||![2,3,4,5].includes(o.finaleRevision)||!counter||typeof counter.repelled!=='boolean'||!Number.isFinite(counter.strength)||counter.strength<0||!counter.posts||typeof counter.posts!=='object'||Array.isArray(counter.posts))return false;
 const {orderedAt,startedAt,repelled,strength,posts}=counter;
 if(orderedAt!==null&&(!Number.isFinite(orderedAt)||orderedAt<0||orderedAt>s.t||!o.withdrawal||o.waves.some(w=>!w.called||w.arrival>orderedAt+finaleWarningSec)))return false;
 if(startedAt===null)return !repelled&&strength===0&&!Object.keys(posts).length&&counter.fronts===undefined;
 if(orderedAt===null||!Number.isFinite(startedAt)||startedAt<orderedAt+finaleWarningSec||startedAt>s.t||o.waves.some(w=>!w.arrived))return false;
 const ground=s.units.filter(u=>u.side==='DE'&&u.role!=='artillery');
 if(o.finaleRevision>=4){
  const fronts=counter.fronts;
  if(!fronts||Object.keys(fronts).length!==counterAxes.length||!counterAxes.every(axis=>{
   const f=fronts[axis],max=Object.values(posts).filter(post=>post===axis).length*100;
   return f&&Number.isFinite(f.strength)&&f.strength>=0&&f.strength<=max&&typeof f.repelled==='boolean';
  })||Math.abs(strength-Object.values(fronts).reduce((total,front)=>total+front.strength,0))>1e-6||repelled!==Object.values(fronts).every(f=>f.repelled))return false;
 }else if(counter.fronts!==undefined)return false;
 return strength<=Object.keys(posts).length*100&&ground.every(u=>u.hp<=0||Object.hasOwn(posts,u.id))&&Object.entries(posts).every(([id,post])=>['north','south','station'].includes(post)&&ground.some(u=>String(u.id)===id));
}
function validate(s,c){if(!c.late){if(s.operation!==undefined)throw Error('后期战役任务数据不匹配');return true;}c=scenarioConfig(c,s);const o=s.operation,fail=()=>{throw Error('后期法国战役任务数据无效');};if(!o||o.version!==1||o.kind!==c.missionType||o.combatRevision!==undefined&&(c.id!==ids[0]||![2,3].includes(o.combatRevision))||!(o.appliedChoice===null||c.choices.some(x=>x.id===o.appliedChoice))||o.appliedChoice!==s.choice||!Number.isFinite(o.nextOrder)||o.nextOrder<0||!Array.isArray(o.waves)||o.waves.length!==c.waves.length||new Set(o.waves.map(w=>w.id)).size!==c.waves.length||!o.sabotage||typeof o.sabotage!=='object'||Array.isArray(o.sabotage)||!Number.isFinite(o.stock)||o.stock<0||o.stock>(c.enemyStock||0)||typeof o.cut!=='boolean'||typeof o.withdrawal!=='boolean'||!Array.isArray(o.sortied)||new Set(o.sortied).size!==o.sortied.length||!Array.isArray(o.returned)||new Set(o.returned).size!==o.returned.length||!Array.isArray(o.checkpointFlags)||new Set(o.checkpointFlags).size!==o.checkpointFlags.length||o.checkpointFlags.some(x=>typeof x!=='string'))fail();
 const allIds=[];for(const w of o.waves){const spec=c.waves.find(x=>x.id===w.id);if(!spec||!['announced','called','arrived','repelled'].every(k=>typeof w[k]==='boolean')||w.arrived&&!w.called||w.repelled&&!w.arrived||!(w.arrival===null||Number.isFinite(w.arrival)&&w.arrival>=0)||w.called&&w.arrival===null||!Array.isArray(w.units)||w.units.length!==(w.arrived?spec.roles.length:0)||w.units.some(id=>!Number.isInteger(id)||!s.units.some(u=>u.id===id&&u.side==='DE'&&u.missionWave===w.id))||w.flankGoal!==undefined&&(!w.called||c.missionType!=='encirclement'||!w.flankGoal||![w.flankGoal.x,w.flankGoal.y].every(Number.isFinite)||w.flankGoal.x<20||w.flankGoal.x>980||w.flankGoal.y<20||w.flankGoal.y>680))fail();allIds.push(...w.units);}if(new Set(allIds).size!==allIds.length||s.units.some(u=>u.missionWave!==undefined&&!allIds.includes(u.id)))fail();
 if(o.waves.some(w=>w.fireWaitAt!==undefined&&(![2,3].includes(o.combatRevision)||!Number.isFinite(w.fireWaitAt)||w.fireWaitAt<0))||s.units.some(u=>u.verdunFlankStage!==undefined&&(![2,3].includes(o.combatRevision)||u.side!=='DE'||!u.missionWave||!Number.isInteger(u.verdunFlankStage)||u.verdunFlankStage<0||u.verdunFlankStage>2)))fail();
 if(o.sortied.some(id=>!s.units.some(u=>u.id===id&&u.side==='FR'))||o.returned.some(id=>!o.sortied.includes(id)||!s.units.some(u=>u.id===id&&u.side==='FR')))fail();if(c.missionType==='raid'){if(Object.keys(o.sabotage).length!==2||c.sabotageTargets.some(id=>{const j=o.sabotage[id];return !j||!Number.isFinite(j.progress)||j.progress<0||j.progress>c.sabotageSec||typeof j.paid!=='boolean'||typeof j.done!=='boolean'||j.progress>0&&!j.paid||j.done!==(j.progress===c.sabotageSec)||j.workerId!==undefined&&!s.units.some(u=>u.id===j.workerId&&u.side==='FR'&&u.role==='engineer');}))fail();}else if(Object.keys(o.sabotage).length||o.sortied.length||o.returned.length)fail();
 if(o.withdrawal&&(c.missionType!=='encirclement'||o.stock!==0)||o.nextWithdrawalOrder!==undefined&&(!Number.isFinite(o.nextWithdrawalOrder)||o.nextWithdrawalOrder<0)||!validFinale(s,c))fail();if(s.units.some(u=>u.operationRetreat!==undefined&&typeof u.operationRetreat!=='boolean'||u.batteryId!==undefined&&(c.missionType!=='raid'||u.side!=='DE'||u.role!=='artillery'||!c.sabotageTargets.includes(u.batteryId))))fail();return true;
}
return {createScenarios,scenarioConfig,setup,choose,tick,status,engineer,engineerState,validate,revisedVerdun,controlsFinale,rearSupply,canReplenish,ids,sources};
});
