/* Three connected 1914 French missions. All movement, combat and ground control use operations.js. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,copy=o=>JSON.parse(JSON.stringify(o)),near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cost=(pp,equipment=0,artillery=0)=>({pp,equipment,artillery});
const actions=[
 {id:'reserve',label:'调拨战略预备队',detail:'20 政治力、40 装备：后方集结点部署 1 个步兵师。本关一次。',cost:cost(20,40),limit:1,effects:{reinforcements:1}},
 {id:'supply',label:'优先军需列车',detail:'15 政治力：装备 +60、全体法军组织度 +12（上限100）。本关一次。',cost:cost(15),limit:1,effects:{equipment:60,readiness:12}},
 {id:'barrage',label:'集中炮兵支援',detail:'15 政治力、20 火炮：本关法军攻击加成 +15%。本关一次。',cost:cost(15,0,20),limit:1,effects:{attack:.15}}
];
const stages=[
 {id:'guise',title:'吉斯：掩护撤退',date:'1914年8月28—30日',startDate:'1914-08-28',place:'法国北部 · 瓦兹河一线',duration:3,endOnly:true,earliest:0,minOriginal:3,controlDepth:605,
  objectives:[{id:'corridor',type:'control',marker:'corridor',minimum:1,label:'截止时守住南撤通道'},{id:'preserve',type:'survivors',minimum:3,label:'保全原始部队（兵力≥35）'}],
  optional:[{id:'all',type:'survivors',minimum:'all',label:'保全全部原始师'}],enemyOrders:[{subset:'all',x:445,y:635}],
  events:[{id:'flank-warning',at:1,text:'侦察预警：12小时后德军右翼将向南撤通道西侧施压。'},{id:'flank',at:1.5,text:'德军右翼开始侧击，部队正沿陆路前进。',orders:[{subset:'last',x:435,y:635}]}],
  background:'边境战役失利后，法军第五集团军于吉斯实施反击，为协约国后撤争取时间。你以法国战时统帅身份分配国家预备队与军需，守住南撤通道。地图位置与师数均为战役尺度抽象，不是逐师战斗序列复原。',
  telegraph:['第五集团军报告：敌军逼近瓦兹河，北翼承受压力。','总司令部：8月30日结束前守住南撤通道，保全至少3个原始师。','德军右翼将在开战36小时后向通道西侧施压；届时之前会再次预警。'],
  choices:[{id:'reserves',label:'将国家预备队交给第五集团军',detail:'消耗20政治力、50装备，后方增加2个步兵师。',cost:cost(20,50),effects:{reinforcements:2}},{id:'entrench',label:'优先配置防御军需',detail:'消耗15政治力、30装备，本关防御 +15%、原始部队组织度 +10。',cost:cost(15,30),effects:{defense:.15,readiness:10}}],
  markers:[{id:'corridor',label:'南撤通道',x:445,y:635,radius:14,kind:'defend'}],rear:{x:445,y:645},
  french:[[445,615],[455,615],[435,625],[455,625]],german:[[455,595],[465,595],[475,605]],
  hint:'将部分师移至南撤通道附近固守；其他部队阻滞北侧德军。终局须有法军在标记14范围内，且无德军在14范围内。'},
 {id:'retreat',title:'大撤退：保存主力',date:'1914年8月31日—9月5日',startDate:'1914-08-31',place:'法国北部至马恩河后方',duration:6,endOnly:false,earliest:0,minOriginal:4,controlDepth:605,
  objectives:[{id:'withdraw',type:'withdraw',marker:'assembly',minimum:4,label:'原始部队抵达南方集结区（兵力≥35）'}],
  optional:[{id:'all',type:'withdraw',marker:'assembly',minimum:'all',label:'全部原始师撤至集结区'}],enemyOrders:[{subset:'all',x:445,y:645}],
  events:[{id:'pursuit-warning',at:2.5,text:'侦察预警：12小时后德军将扩大追击，继续向南撤离。'},{id:'pursuit',at:3,text:'德军扩大追击，向南方集结区推进。',orders:[{subset:'all',x:445,y:665}]}],
  background:'吉斯的反击未终止撤退。法国第五集团军与其左翼英国远征军继续向马恩河方向后撤。你的任务是保存原始主力并为下一次反击重新集结；增援不能替代必须撤出的原始部队。',
  telegraph:['协约国继续南撤，疲惫部队需要明确的集结方向。','9月5日结束前，将至少4个原始师撤至南方集结区，各师兵力须不低于35。','德军将在第三天扩大追击，司令部会提前12小时通报。'],
  choices:[{id:'rail',label:'铁路优先保障撤退军需',detail:'消耗15政治力，本关装备 +70、原始部队组织度 +15。',cost:cost(15),effects:{equipment:70,readiness:15}},{id:'rearguard',label:'调集国家后卫部队',detail:'消耗20政治力、50装备，在原始主力后方增加2个步兵师。',cost:cost(20,50),effects:{reinforcements:2}}],
  markers:[{id:'assembly',label:'南方集结区',x:445,y:665,radius:16,kind:'withdraw'}],rear:{x:445,y:645},
  french:[[445,615],[455,615],[465,615],[445,625],[455,625]],german:[[455,595],[465,595],[475,605]],
  hint:'圈选原始主力向南方集结区行军。增援可留作后卫；不必消灭追兵。所有计入撤出数的师必须在标记16范围内且兵力≥35。'},
 {id:'marne',title:'马恩河：集中反击',date:'1914年9月6—12日',startDate:'1914-09-06',place:'巴黎以东 · 马恩河方向',duration:7,endOnly:false,earliest:3,minOriginal:4,controlDepth:635,holdMarkers:['west','east'],
  objectives:[{id:'west',type:'control',marker:'west',minimum:1,label:'控制西翼关键阵地'},{id:'east',type:'control',marker:'east',minimum:1,label:'控制东翼关键阵地'},{id:'hold',type:'hold',minimum:1,label:'两处同时连续控制24小时'},{id:'preserve',type:'survivors',minimum:4,label:'保全原始主力（兵力≥35）'}],
  optional:[{id:'all',type:'survivors',minimum:'all',label:'保全全部原始师'}],enemyOrders:[{subset:'first2',x:435,y:635},{subset:'rest2',x:465,y:645}],
  events:[{id:'withdrawal-warning',at:3.5,text:'截获情报：德军预计12小时后北撤。及时集中兵力占据两翼关键阵地。'},{id:'withdrawal',at:4,text:'德军右翼开始有计划北撤，仍可能在沿途抵抗。',orders:[{subset:'first2',x:435,y:595},{subset:'rest2',x:475,y:595}]}],
  background:'德军右翼向巴黎以东转进，军团间出现空隙。法军与英国远征军的反击使战局逆转。你须调拨国家资源，集中兵力夺回两处关键阵地，并保住可继续作战的主力。',
  telegraph:['巴黎以东发现德军翼侧空隙，反击时机已到。','集中法军，夺回西翼与东翼阵地，连续控制两处24小时。','德军将先行反扑；第四天开始有计划后撤，情报会提前12小时到达。'],
  choices:[{id:'guns',label:'集中全国炮兵弹药',detail:'消耗20政治力、20火炮，本关攻击 +20%。',cost:cost(20,0,20),effects:{attack:.2}},{id:'mobilize',label:'增派战略预备队',detail:'消耗20政治力、50装备，后方增加2个步兵师。',cost:cost(20,50),effects:{reinforcements:2}}],
  markers:[{id:'west',label:'西翼关键阵地',x:435,y:625,radius:14,kind:'capture'},{id:'east',label:'东翼关键阵地',x:465,y:635,radius:14,kind:'capture'}],rear:{x:445,y:665},
  french:[[435,655],[445,655],[455,655],[435,645],[445,645],[455,645]],german:[[435,605],[465,615],[475,625],[455,605]],
  hint:'向西翼和东翼分别集中部队，追随敌军后撤夺回阵地。须连续控制两处24小时、至少4个原始师兵力≥35；最早第三天结算。'}
].map(s=>({...s,scale:'每次推进为6小时，调用原有行军与战斗结算1日（作战节奏压缩4倍）；地图标记为区域尺度示意。',actions:copy(actions),optional:[...s.optional,{id:'ready',type:'readiness',minimum:65,label:'原始主力平均组织度≥65'}],bounds:{x1:410,y1:580,x2:490,y2:685},setup:{french:s.french.length,german:s.german.length,strength:100,frenchOrg:75,germanOrg:80,pp:60,equipment:180,artillery:60,manpower:50,enemyEquipment:350,enemyArtillery:60,enemyManpower:30}}));
const rewards=[
 {id:'reserve',label:'常备预备队',detail:'每级使以后开局在后方增加1个步兵师；最多3级。',cap:3,effects:{reinforcements:1}},
 {id:'support',label:'炮兵协同',detail:'每级使以后各关法军防御加成 +5%；最多3级。',cap:3,effects:{defense:.05}},
 {id:'logistics',label:'军需制度',detail:'每级使以后开局装备 +30、所有开局法军组织度 +5（上限100）；最多3级。',cap:3,effects:{equipment:30,readiness:5}}
];
function validateLedger(value){
 const l=copy(value||{cleared:[false,false,false],best:[0,0,0],rewards:[null,null,null]});
 if(!l||!['cleared','best','rewards'].every(k=>Array.isArray(l[k])&&l[k].length===3)||l.cleared.some((v,i)=>typeof v!=='boolean'||v&&i>0&&!l.cleared[i-1])||l.best.some((v,i)=>!Number.isInteger(v)||v<0||v>100||l.cleared[i]&&v<60||!l.cleared[i]&&v!==0)||l.rewards.some((v,i)=>v!==null&&(!rewards.some(r=>r.id===v)||!l.cleared[i]))||l.cleared.some((v,i)=>v&&i>0&&!l.rewards[i-1]))throw Error('历史战役进度无效');
 return l;
}
function validStage(index,l){return Number.isInteger(index)&&index>=0&&index<3&&(index===0||l.cleared[index-1]&&l.rewards[index-1]);}
function level(l,key){return l.rewards.filter(r=>r===key).length;}
function spawn(g,country,point,org=85,strength=100){const cell=Game.operations.nearestCell(point.x,point.y,12);if(!cell)throw Error('历史战役部署位置无效');const u={id:g.s.nextId++,number:g.units(country).length+1,country,province:cell.province,x:cell.x,y:cell.y,strength,org:Math.min(100,org),type:'infantry',experience:5,battle:null,moving:null,orders:[],dugIn:0,retreating:false,engaged:false,supply:1,status:'就地防御'};g.s.armies.push(u);return u;}
function affordable(g,c){return Object.entries(c).every(([k,n])=>g.c('FR')[k]>=n);}
function pay(g,c){for(const [k,n]of Object.entries(c))g.c('FR')[k]-=n;}
function original(g){const ids=g.s.historical.originalIds;return g.units('FR').filter(u=>ids.includes(u.id)&&u.strength>=35);}
function controlled(g,m){return g.controlAt(m.x,m.y)==='FR'&&g.units('FR').some(u=>u.strength>=35&&!u.retreating&&near(u,m)<=m.radius)&&!g.units('DE').some(u=>u.strength>10&&!u.retreating&&near(u,m)<14);}
function issueOrders(g,orders=[]){const enemies=g.units('DE');for(const order of orders){const units=order.subset==='last'?enemies.slice(-1):order.subset==='first2'?enemies.slice(0,2):order.subset==='rest2'?enemies.slice(2):enemies;g.commandUnits('DE',units.map(u=>u.id),order.x,order.y,{formation:false});}}
function applyEffects(g,effects){for(let i=0;i<(effects.reinforcements||0);i++)spawn(g,'FR',stages[g.s.historical.stage].rear);for(const key of ['equipment','artillery','pp'])g.c()[key]+=effects[key]||0;for(const key of ['attack','defense'])if(effects[key])g.c().bonuses[key]=(g.c().bonuses[key]||0)+effects[key];if(effects.readiness)for(const u of g.units('FR'))u.org=Math.min(100,u.org+effects.readiness);}
function evaluateObjective(g,o,markers){const h=g.s.historical,survivors=original(g),marker=markers.find(m=>m.id===o.marker),target=o.minimum==='all'?h.originalIds.length:o.minimum;let current=0;
 if(o.type==='control')current=marker.controlled?1:0;
 if(o.type==='survivors')current=survivors.length;
 if(o.type==='withdraw')current=survivors.filter(u=>near(u,marker)<=marker.radius).length;
 if(o.type==='hold')current=h.hold;
 if(o.type==='readiness')current=survivors.reduce((n,u)=>n+u.org,0)/Math.max(1,survivors.length);
 return objective(o.id,o.label,o.type==='readiness'?Math.round(current):current,target,current>=target,h.phase==='lost');
}
function objective(id,label,current,target,met,lost){return {id,label,current,target,met,failed:!!lost&&!met};}
Game.historicalStages=stages;Game.historicalRewards=rewards;
Game.createHistorical=function(index=0,progress=null){
 const ledger=validateLedger(progress);if(!validStage(index,ledger))throw Error('请先通关上一关并领取奖励');
 const stage=stages[index],g=new Game('FR',19140828+index,{startDate:stage.startDate});
 g.s.armies=[];g.s.battles=[];g.s.wars=[{a:'FR',b:'DE',since:0}];g.s.events=[];g.s.logs=[];g.s.control={};g.s.armyGroups=[];g.s.history=[];g.s.day=0;g.s.ended=false;g.s.result=null;
 for(const c of Object.values(g.s.countries)){c.planes=0;c.ships=0;for(const kind of ['air','navy']){c.platformUnits[kind]={};for(const group of c.serviceGroups[kind]){group.models={};group.mission=kind==='air'?'reserve':'port';}}c.tech=[];c.research=[];c.queue=[];c.focus=null;c.projects=[];c.bonuses={};c.exhaustion=0;c.autoReserve=false;c.navalMission='port';}
 const setup=stage.setup,c=g.c('FR'),growth={};for(const r of rewards)for(const [key,n]of Object.entries(r.effects))growth[key]=(growth[key]||0)+n*level(ledger,r.id);Object.assign(c,{pp:setup.pp,equipment:setup.equipment+(growth.equipment||0),artillery:setup.artillery,manpower:setup.manpower,policy:'war',losses:0});c.bonuses.defense=growth.defense||0;Object.assign(g.c('DE'),{equipment:setup.enemyEquipment,artillery:setup.enemyArtillery,manpower:setup.enemyManpower,losses:0});
 g.s.historical={version:1,route:'france-west',stage:index,phase:'briefing',elapsed:0,choice:null,ledger,actions:Object.fromEntries(stage.actions.map(a=>[a.id,0])),originalIds:[],events:[],hold:0,reason:'',score:0,grade:null};
 for(const [x,y]of stage.french)g.s.historical.originalIds.push(spawn(g,'FR',{x,y},setup.frenchOrg+(growth.readiness||0),setup.strength).id);
 for(let i=0;i<(growth.reinforcements||0);i++)spawn(g,'FR',stage.rear,80+(growth.readiness||0),setup.strength);
 for(const [x,y]of stage.german)spawn(g,'DE',{x,y},setup.germanOrg,setup.strength);
 for(const cell of Game.operations.cells.values())if(cell.original==='FR'&&cell.x>=425&&cell.x<=505&&cell.y>=585&&(cell.y<=stage.controlDepth||cell.x>=475&&cell.y<=615))g.s.control[cell.key]='DE';
 g._supplyMaps=null;g._supplyDay=-1;g.refreshControl();g.initializeCampaign(false);g.log('history',`${stage.title}：${stage.date}。${stage.scale}`);return g;
};
P.historicalChoose=function(id){const h=this.s.historical,stage=stages[h?.stage],choice=stage?.choices.find(c=>c.id===id);if(!h||h.phase!=='briefing'||h.choice)return this.fail('战前决策只可选择一次');if(!choice)return this.fail('未知战前决策');if(!affordable(this,choice.cost))return this.fail('战前资源不足');pay(this,choice.cost);h.choice=id;
 applyEffects(this,choice.effects);
 this.log('country',`战前决策：${choice.label}。${choice.detail}`);return this.ok('战前决策已执行');
};
P.historicalBegin=function(){const h=this.s.historical;if(!h||h.phase!=='briefing'||!h.choice)return this.fail('请先完成唯一的战前国家决策');h.phase='active';issueOrders(this,stages[h.stage].enemyOrders);this.log('war','战役开始。每次推进6小时；请在地图上为部队下达行军或防御命令。');return this.ok('战役开始');};
P.historicalAction=function(id){const h=this.s.historical,a=stages[h?.stage]?.actions.find(a=>a.id===id);if(!h||h.phase!=='active'||!a)return this.fail('当前无法执行战场战略行动');if(h.actions[id]>=a.limit)return this.fail('本关使用次数已耗尽');if(!affordable(this,a.cost))return this.fail('战略行动资源不足');pay(this,a.cost);h.actions[id]++;
 applyEffects(this,a.effects);
 this.log('country',`${a.label}：${a.detail}`);return this.ok('战略行动已执行');
};
P.historicalStatus=function(){const h=this.s.historical;if(!h)return null;const stage=stages[h.stage],markers=stage.markers.map(m=>({...m,controlled:controlled(this,m)})),primary=stage.objectives.map(o=>evaluateObjective(this,o,markers)),optional=stage.optional.map(o=>evaluateObjective(this,o,markers));
 return {stage,phase:h.phase,elapsed:h.elapsed,remaining:Math.max(0,stage.duration-h.elapsed),primary,optional,markers,score:h.score,grade:h.grade,reason:h.reason,canClaim:h.phase==='won'&&!h.ledger.rewards[h.stage],canNext:h.phase==='won'&&!!h.ledger.rewards[h.stage]&&h.stage<2,actions:stage.actions.map(a=>({...a,used:h.actions[a.id],available:h.phase==='active'&&!h.actions[a.id]&&affordable(this,a.cost),reason:h.phase!=='active'?'仅战斗进行中可用':h.actions[a.id]?'本关次数已用完':!affordable(this,a.cost)?'资源不足':''}))};
};
function finish(g,win,reason){const h=g.s.historical,status=g.historicalStatus();h.phase=win?'won':'lost';h.reason=reason;h.score=win?60+status.optional.filter(o=>o.met).length*20:0;h.grade=win?(h.score>=100?'A':h.score>=80?'B':'C'):'未完成';if(win){h.ledger.cleared[h.stage]=true;h.ledger.best[h.stage]=Math.max(h.ledger.best[h.stage],h.score);}g.s.ended=true;g.s.result={win,title:win?'战役目标达成':'战役失利',text:reason};g.log('history',`${g.s.result.title}：${reason}`);}
function event(g,e){const h=g.s.historical;if(h.elapsed>=e.at&&!h.events.includes(e.id)){h.events.push(e.id);g.log('history',e.text);issueOrders(g,e.orders);}}
const previousTick=P.tick,previousDate=P.date,previousCommand=P.commandUnits;
P.date=function(day=this.s.day){return this.s.historical?new Date(Date.parse(this.s.startDate)+day*21600000):previousDate.call(this,day);};
P.commandUnits=function(country,ids,x,y,options){if(this.s.historical&&this.s.historical.phase!=='active')return this.fail('请先开始战役；已结束的战役不能再调动部队');return previousCommand.call(this,country,ids,x,y,options);};
P.tick=function(){const h=this.s.historical;if(!h)return previousTick.call(this);if(h.phase!=='active')return;this.s.day++;h.elapsed=this.s.day/4;
 const stage=stages[h.stage];for(const e of stage.events)event(this,e);
 this._supplyMaps=null;this._supplyDay=-1;this.stepOperations(1);this.pruneArmyGroups?.();
 if(stage.holdMarkers)h.hold=stage.holdMarkers.every(id=>controlled(this,stage.markers.find(m=>m.id===id)))?Math.min(stage.duration,h.hold+.25):0;
 const status=this.historicalStatus(),min=stage.minOriginal;
 if(original(this).length<min){finish(this,false,'可保全的原始部队已少于任务要求；可重试本关。');return;}
 const met=status.primary.every(o=>o.met);if(!stage.endOnly&&met&&h.elapsed>=stage.earliest){finish(this,true,'主要目标全部完成。任何通关评级均可继续。');return;}
 if(h.elapsed>=stage.duration)finish(this,met,met?'主要目标全部完成。任何通关评级均可继续。':'截止日期已到，主要目标未全部完成；可重试本关。');
};
P.historicalClaim=function(id){const h=this.s.historical;if(!h||h.phase!=='won'||h.ledger.rewards[h.stage])return this.fail('仅首次通关可领取一次奖励');if(!rewards.some(r=>r.id===id&&level(h.ledger,id)<r.cap))return this.fail('奖励无效或已达到上限');h.ledger.rewards[h.stage]=id;this.log('country',`已获得「${rewards.find(r=>r.id===id).label}」；以后开局生效。`);return this.ok('奖励已计入本战役进度；不会改变自由模式');};
P.historicalNext=function(){const h=this.s.historical;if(!h||!this.historicalStatus().canNext)return this.fail(h?.stage===2?'第一阶段三关已完成，暂无第四关':'请先通关并领取首次奖励');return Game.createHistorical(h.stage+1,h.ledger);};
P.historicalRetry=function(index=this.s.historical?.stage){const h=this.s.historical;if(!h||!validStage(index,h.ledger))return this.fail('只能重试当前关或已解锁关卡');if(h.ledger.cleared.some((done,i)=>done&&!h.ledger.rewards[i]))return this.fail('请先领取尚未领取的首次通关奖励');return Game.createHistorical(index,h.ledger);};
const initialize=P.initializeCampaign;
P.initializeCampaign=function(fresh=false,validatedTacticalCampaign){
 const h=this.s.historical;if(h!==undefined&&h!==validatedTacticalCampaign){
  if(!h||h.version!==1||h.route!=='france-west'||this.s.player!=='FR'||!['briefing','active','won','lost'].includes(h.phase))throw Error('历史战役存档无效');h.ledger=validateLedger(h.ledger);
  const st=stages[h.stage];if(!validStage(h.stage,h.ledger)||this.s.startDate!==st.startDate||this.s.day>st.duration*4||h.elapsed!==this.s.day/4||!Number.isInteger(this.s.day)||!Number.isFinite(h.hold)||h.hold<0||h.hold>st.duration||!Array.isArray(h.originalIds)||h.originalIds.length!==st.french.length||new Set(h.originalIds).size!==h.originalIds.length||h.originalIds.some(id=>!Number.isInteger(id)||id<=0)||!Array.isArray(h.events)||new Set(h.events).size!==h.events.length||h.events.some(e=>!st.events.some(event=>event.id===e))||!h.actions||st.actions.some(a=>!Number.isInteger(h.actions[a.id])||h.actions[a.id]<0||h.actions[a.id]>1)||!(h.choice===null||st.choices.some(c=>c.id===h.choice))||h.phase!=='briefing'&&!h.choice||h.phase==='briefing'&&this.s.day!==0||h.phase==='won'&&!h.ledger.cleared[h.stage]||!Number.isInteger(h.score)||h.score<0||h.score>100||typeof h.reason!=='string'||h.phase==='won'&&(h.score<60||h.ledger.best[h.stage]<h.score)||!([null,'A','B','C','未完成'].includes(h.grade)))throw Error('历史战役状态不完整');
 }
 initialize.call(this,fresh);if(h&&['won','lost'].includes(h.phase)){this.s.ended=true;this.s.result={win:h.phase==='won',title:h.phase==='won'?'战役目标达成':'战役失利',text:h.reason};}return this;
};
});
