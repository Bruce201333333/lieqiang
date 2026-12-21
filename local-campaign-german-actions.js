/* Independent German campaign actions, using the local battlefield engine. */
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WarLocalGermanActions = factory();
})(typeof window === 'undefined' ? globalThis : window, function() {
'use strict';

const friendly='FR', enemy='DE';
const city='city-hold', relief='trench-relief';
const sectors=['north','center','south'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ellipse=([x,y,rx,ry])=>({x,y,rx,ry});
const cityOrders=[{at:10,sector:'center',count:8},{at:85,sector:'north',count:8},
  {at:180,sector:'south',count:8},{at:215,count:9}];
const reliefOrders=[{at:10,sector:'center',count:8},{at:45,sector:'north',count:8},
  {at:75,sector:'south',count:8},{at:130,count:7}];
const shelterRadius=120;
const lineRadius=73;
const reliefDuration=45;
const exposedLimit=35;
const verticalStreets=[70,210,330,490,630,730,870,970];
const horizontalStreets=[70,150,250,350,450,550,650];

function cityLayout(){
  const blocksBetween=(centres,limit)=>{
    const edges=[0,...centres.flatMap(n=>[n-10,n+10]),limit];
    return edges.flatMap((start,i)=>i%2===0&&i<edges.length-1?[[start,edges[i+1]-start]]:[]);
  };
  const blocks=blocksBetween(horizontalStreets,700).flatMap(([y,h])=>
    blocksBetween(verticalStreets,1000).map(([x,w])=>({x,y,w,h})));
  return urbanBlocks(blocks);
}

// Buildings in the brief, the battlefield and its 20-unit observation grid share these bounds.
function urbanBlocks(blocks){
  const blockCells=Array.from({length:50*35},(_,i)=>{
    const x=i%50*20+10,y=Math.floor(i/50)*20+10;
    return blocks.some(block=>x>=block.x&&x<block.x+block.w&&y>=block.y&&y<block.y+block.h)?'1':'0';
  }).join('');
  return {blocks,blockCells};
}

function makeScenario(roles,spec){
  const {sites,shapes,ways,...scenario}=spec;
  const facilities=sites.map(([id,name,kind,x,y,owner,description])=>({id,name,kind,x,y,owner,description,hp:100}));
  const p=id=>sites.find(site=>site[0]===id).slice(3,5);
  const terrain=Object.fromEntries(['towns','forests','lakes','hills','mountains'].map(type=>[type,(shapes[type]||[]).map(ellipse)]));
  terrain.roads=ways.map(way=>way.map(point=>typeof point==='string'?p(point):point));
  if(scenario.sideAction===city)Object.assign(terrain,cityLayout());
  return {width:1000,height:700,cell:20,roles,route:'DE',theatre:'西线',german:true,alternateHistory:true,
    enemyCountry:'GB',enemyName:'英军',prerequisites:[],nextScenarioId:null,riverEnabled:false,knownAtStart:['rear',...sectors],
    tanksAllowed:false,formationSpacing:20,landscapeStyle:'chalk-front',railway:[],labels:[],
    secureSec:0,reserveCount:0,reserveEntry:{x:950,y:350},terrain,facilities,...scenario};
}

function createScenarios(roles){
  return [makeScenario(roles,{
    id:'de-city-hold',sideAction:city,missionType:'german-city-hold',
    title:'里尔：守住街区',date:'1918年10月15—16日',place:'里尔市区 · 架空历史',kindLabel:'城市防御',
    startingSupplies:48,limitSec:720,
    brief:['利斯河的走廊仍握在德军手中，但英军已逼近里尔。街区指挥所留守，掩护接防部队进城。',
      '守住指挥所直至换班。守军可以利用两翼街道调动预备队。',
      '城镇建筑会阻挡视线和减慢移动，街口便于调动。敌军能从多个方向接近。'],
    telegram:'指挥所必须撑到换班。北街口、市场和南侧工棚都可用作防御据点。',
    constraints:'连续守住指挥所，直到12分钟换班。',
    requirementsLabel:'唯一任务 · 守住街区指挥所直至交班。',
    victoryText:'指挥所完成交接。守军沿西街归队，司令部将下一批列车调往巴黎外环。',
    choices:[{id:'street-reserve',name:'抽调街区预备队',detail:'南街营房增派3支步兵，军需−15。'},
      {id:'street-stores',name:'接收仓库物资',detail:'军需+35、工程物资+20，沿用现有兵力。'}],
    sites:[['rear','街区指挥所','base',330,350,friendly,'失守即判定行动失败'],
      ['north','北街口','depot',490,150,friendly,'沿北街接应街区预备队'],
      ['center','市场路口','depot',490,350,friendly,'连接两翼与指挥所'],
      ['south','南侧工棚','depot',490,550,friendly,'南侧街道的防御据点'],
      ['station','东城集结点','station',870,350,enemy,'敌军东侧补给点'],
      ['east-north','东北车站','depot',850,150,enemy,'北街尽头'],
      ['east-south','东南厂场','depot',850,552,enemy,'南街尽头']],
    links:[['rear','center'],['north','center'],['center','south']],
    ways:[...horizontalStreets.map(y=>[[0,y],[1000,y]]),...verticalStreets.map(x=>[[x,0],[x,700]])],
    shapes:{},
    labels:[{x:374,y:234,text:'北居住区'},{x:521,y:449,text:'市场仓库'},{x:459,y:632,text:'南侧工厂'},{x:214,y:477,text:'南街营房'}]
  }),makeScenario(roles,{
    id:'de-trench-relief',sideAction:relief,missionType:'german-trench-relief',
    title:'阿图瓦：战壕换防',date:'1916年春',place:'阿图瓦前线 · 架空历史',kindLabel:'双线换防',
    startingSupplies:55,limitSec:960,
    brief:['双方在阿图瓦一带长期对峙。前沿的老守军急需撤回休整。',
      '把至少8支原守军撤到后方集合地，三个战壕段各部署至少4支接替步兵，保持换防条件45秒。',
      '原守军开局位于战壕中。交接时切忌同时从三段撤出老守军，敌军可能向较空的一段施压。'],
    telegram:'换防令已到。调接替步兵进入三段战壕，把疲惫的原守军带回集合地。',
    constraints:`至少8支原守军抵达集合地。三段各至少4支接替步兵，坚持换防条件45秒。至少两段须有两支步兵驻守，缺员满${exposedLimit}秒即失败。`,
    requirementsLabel:`三段至少两段各有2支驻守步兵；缺员满${exposedLimit}秒即失败。`,
    victoryText:'老守军归队了。接替部队守着阿图瓦的三段壕线，南面索姆河传来的炮声却越来越密。',
    relief:{sectors,lineRadius,shelterRadius,minimumReturned:8,minimumRelief:4,secureSec:reliefDuration},
    trenchBands:[{side:friendly,x:455,from:60,to:636},{side:enemy,x:575,from:60,to:636}],
    choices:[{id:'forward-relief',name:'前推接替先梯队',detail:'每段各两支接替步兵前置约100距离，军需−20。'},
      {id:'relief-stores',name:'储备换防军需',detail:'保留所有接替步兵原位置，军需+30。'}],
    sites:[['rear','换防集合地','base',138,350,friendly,'原守军到达120范围，计入撤回进度'],
      ['north','北段战壕','depot',453,142,friendly,'需要4支接替步兵驻守'],
      ['center','中央战壕','depot',453,348,friendly,'需要4支接替步兵驻守'],
      ['south','南段战壕','depot',453,553,friendly,'需要4支接替步兵驻守'],
      ['station','英军联络线','station',680,348,enemy,'位于敌军战壕后方'],
      ['east-north','英军北段后方','depot',660,142,enemy,'敌北段补给线'],
      ['east-south','英军南段后方','depot',660,553,enemy,'敌南段补给线']],
    links:[['rear','north'],['rear','center'],['rear','south'],['north','center'],['center','south']],
    ways:[['rear',[280,135],'north'],['rear',[280,345],'center'],['rear',[280,558],'south'],
      [[280,135],[280,345],[280,558]],['east-north','station','east-south']],
    shapes:{towns:[[135,350,70,50],[752,346,71,43]],hills:[[515,75,70,42],[513,633,74,42]],
      forests:[[338,34,85,27],[312,669,90,25],[670,47,75,33],[682,664,71,28]]},
    labels:[{x:507,y:349,text:'战壕间隙'}]
  })];
}

function infantry(b,side,count,x,y,hp=100,columns=3){
  return Array.from({length:count},(_,i)=>{
    const unit=b.spawn(side,'infantry',x+Math.floor(i/columns)*23,y+(i%columns-(columns-1)/2)*21);
    unit.hp=hp;
    return unit;
  });
}

function setup(b){
  const s=b.s,kind=b.config.sideAction,action=s.germanAction={kind,groups:[],dispatches:[],reliefIds:[],reliefHold:0,exposedSec:0};
  s.supplies=b.config.startingSupplies;
  s.spares=kind===city?42:0;
  s.trenches=[];
  if(kind===city){
    for(const id of sectors){
      const site=b.node(id);
      infantry(b,friendly,3,site.x-36,site.y,97);
      b.spawn(friendly,'engineer',site.x-124,site.y+19);
    }
    infantry(b,friendly,3,351,349);
    const battery=b.spawn(friendly,'artillery',330,310);
    battery.ammo=10;
    action.groups=cityOrders.map((push,i)=>infantry(b,enemy,push.count,i===3?874:719,[350,150,550,350][i],90,4).map(u=>u.id));
    return;
  }
  for(const band of b.config.trenchBands){
    for(let y=band.from;y<=band.to;y+=48)s.trenches.push({x:band.x,y,face:band.side===friendly?0:Math.PI,owner:band.side,fixedLine:true});
  }
  for(const id of sectors){
    const site=b.node(id);
    const tired=infantry(b,friendly,4,440,site.y,59,4);
    for(const unit of tired)unit.entrench=.55;
    action.reliefIds.push(...tired.map(u=>u.id));
    infantry(b,friendly,11,246,site.y,100,4);
    b.spawn(friendly,'engineer',224,site.y+24);
    for(const unit of infantry(b,enemy,7,584,site.y,91,5))unit.entrench=.45;
  }
  action.groups=reliefOrders.map((push,i)=>infantry(b,enemy,push.count,i===3?708:623,[349,140,550,350][i],94,4).map(u=>u.id));
}

function choose(b,id){
  if(id==='street-reserve'){
    infantry(b,friendly,3,210,450);
    b.s.supplies-=15;
  }else if(id==='street-stores'){
    b.s.supplies+=35;
    b.s.spares+=20;
  }else if(id==='forward-relief'){
    const reliefIds=new Set(b.s.germanAction.reliefIds);
    for(const sector of sectors){
      const site=b.node(sector);
      const ready=b.units(friendly).filter(u=>u.role==='infantry'&&!reliefIds.has(u.id)&&Math.abs(u.y-site.y)<48).slice(0,2);
      for(const [slot,unit] of ready.entries())Object.assign(unit,{x:site.x-106,y:site.y+(slot?18:-18)});
    }
    b.s.supplies-=20;
  }else if(id==='relief-stores')b.s.supplies+=30;
}

function chooseApproach(b,contacts,ordinal){
  const {cell,width}=b.config;
  const observed=sectors.map(id=>b.node(id)).filter(p=>b.visible[enemy].has(Math.floor(p.y/cell)*(width/cell)+Math.floor(p.x/cell)));
  if(!observed.length)return sectors[ordinal%sectors.length];
  const pressure=site=>contacts.filter(u=>u.role!=='artillery'&&distance(u,site)<105).length;
  observed.sort((a,c)=>pressure(a)-pressure(c));
  return observed[0].id;
}

function cityReserveOrder(b,unit,site,slot){
  // The last city group takes parallel streets. Player-visible units still have to walk the route.
  const rear=b.node('rear'),street=site.id==='south'?450:site.id==='north'?250:slot%2?250:450;
  const offset=((slot%3)-1)*12;
  const route=[{x:730+offset,y:street},{x:490+offset,y:street},{x:330+offset,y:street}];
  const stage=unit.streetStage||0;
  if(stage<route.length){
    const waypoint=route[stage];
    if(distance(unit,waypoint)<22)unit.streetStage=stage+1;
    else b.aiOrder(unit,waypoint,'move');
  }else b.aiOrder(unit,{x:rear.x+slot%2*14,y:rear.y+offset},'attack');
}

function think(b){
  const action=b.s.germanAction,cityAttack=action.kind===city,clock=b.s.t;
  const orders=cityAttack?cityOrders:reliefOrders;
  const contacts=b.seen(enemy),units=b.units(enemy);
  const next=orders[action.dispatches.length];
  if(next&&clock>=next.at){
    const sector=next.sector||chooseApproach(b,contacts,action.dispatches.length);
    action.dispatches.push({sector,at:clock});
  }
  for(const [wave,dispatch] of action.dispatches.entries()){
    const site=b.node(dispatch.sector);
    for(const [slot,id] of action.groups[wave].entries()){
      const unit=units.find(u=>u.id===id);
      if(!unit)continue;
      if(unit.hp<27){
        b.aiOrder(unit,{x:Math.min(975,unit.x+100),y:site.y+(slot-3)*14},'retreat');
        continue;
      }
      if(unit.mode==='retreat')continue;
      if(cityAttack&&wave===cityOrders.length-1){cityReserveOrder(b,unit,site,slot);continue;}
      if(cityAttack&&distance(unit,site)<80&&!unit.streetThrough)unit.streetThrough=true;
      const destination=cityAttack&&unit.streetThrough?b.node('rear'):site;
      b.aiOrder(unit,{x:destination.x+(slot%2)*17,y:destination.y+((slot%5)-2)*16},'attack');
    }
  }
}

function occupying(b){
  const original=new Set(b.s.germanAction.reliefIds),living=b.units(friendly).filter(u=>u.role==='infantry');
  const rear=b.node('rear');
  const returned=living.filter(u=>original.has(u.id)&&distance(u,rear)<=shelterRadius).length;
  const available=living.filter(u=>original.has(u.id)).length;
  const holding=living.filter(u=>u.hp>25&&u.mode!=='retreat');
  const bracing=sectors.map(id=>{
    const site=b.node(id),near=holding.filter(u=>distance(u,site)<=lineRadius);
    const count=near.filter(u=>!original.has(u.id)).length;
    return {site,count,staffed:site.owner===friendly&&near.length>=2,ready:site.owner===friendly&&count>=b.config.relief.minimumRelief};
  });
  return {returned,available,bracing};
}

function goal(id,label,value,total,suffix=''){
  return {id,label,met:value>=total,value:Math.floor(Math.min(total,value))+' / '+total+suffix,ratio:Math.min(1,value/total)};
}

function cityFacts(b){
  const headquarters=b.node('rear').owner===friendly;
  const progress=goal('hold','守住街区指挥所至交班',b.s.t,b.config.limitSec,'秒');
  const objectives=[headquarters?progress:{...progress,met:false,value:'指挥所已失守',ratio:0}];
  const failures=objectives.filter(o=>!o.met).map(o=>o.label);
  return {objectives,failures,stageLabel:'街区防御',over:!headquarters};
}

function reliefFacts(b,formation){
  const {minimumReturned,minimumRelief}=b.config.relief;
  const objectives=[goal('returned','原守军撤回集合地',formation.returned,minimumReturned),
    ...formation.bracing.map(({site,count,ready})=>{
      const progress=goal(site.id,site.name+' · 接替步兵',count,minimumRelief);
      return ready||site.owner===friendly?progress:{...progress,met:false,value:'暂时失守',ratio:0};
    }),goal('handover','保持换防条件',b.s.germanAction.reliefHold,reliefDuration,'秒')];
  const failures=objectives.filter(o=>!o.met).map(o=>o.label);
  const exposed=b.s.germanAction.exposedSec;
  const over=b.node('rear').owner!==friendly||formation.available<minimumReturned||exposed>=exposedLimit;
  if(b.node('rear').owner!==friendly)failures.push('保住换防集合地');
  if(exposed>=exposedLimit)failures.push('至少两段始终留有守军');
  if(b.s.t>=b.config.limitSec&&failures.length)failures.push('在16分钟内完成换防');
  const stageLabel=exposed?'多处阵地缺员 · '+Math.floor(exposed)+' / '+exposedLimit+'秒':
    formation.returned>=minimumReturned?'完成阵地交接':'调遣接替部队';
  return {objectives,failures,over,stageLabel};
}

function tick(b,dt){
  let facts;
  if(b.config.sideAction===city)facts=cityFacts(b);
  else{
    const formation=occupying(b),action=b.s.germanAction;
    action.reliefHold=formation.returned>=b.config.relief.minimumReturned&&formation.bracing.every(s=>s.ready)
      ?Math.min(reliefDuration,action.reliefHold+dt):0;
    action.exposedSec=formation.bracing.filter(s=>s.staffed).length>=2?0:Math.min(exposedLimit,action.exposedSec+dt);
    facts=reliefFacts(b,formation);
  }
  if(facts.over)b.finish(false);
  else if(facts.objectives.every(o=>o.met))b.finish(true);
  else if(b.s.t>=b.config.limitSec)b.finish(false);
}

function status(b){
  const {over,...facts}=b.config.sideAction===city?cityFacts(b):reliefFacts(b,occupying(b));
  if(b.s.phase==='briefing')facts.stageLabel='战前部署';
  if(b.s.phase==='won')facts.stageLabel='行动完成';
  if(b.s.phase==='lost')facts.stageLabel='行动结束';
  return {...facts,requirementsLabel:b.config.requirementsLabel};
}

function score(b){
  const casualties=b.s.losses[friendly],surviving=b.units(friendly).length;
  if(b.config.sideAction===city)return Math.round(60+40*surviving/Math.max(1,surviving+casualties));
  const {returned}=occupying(b);
  return Math.round(60+2*returned+16*surviving/Math.max(1,surviving+casualties));
}

function validate(s,cfg){
  const action=s.germanAction,cityAttack=cfg.sideAction===city,orders=cityAttack?cityOrders:reliefOrders;
  const fail=()=>{throw Error('德国西线任务记录无效');};
  if(s.germanOperation!==undefined||!action||action.kind!==cfg.sideAction||!Array.isArray(action.groups)||action.groups.length!==orders.length||
    !Array.isArray(action.dispatches)||action.dispatches.length>orders.length||!Array.isArray(action.reliefIds)||
    action.reliefIds.length!==(cityAttack?0:12)||!Number.isFinite(action.reliefHold)||action.reliefHold<0||action.reliefHold>(cityAttack?0:reliefDuration)||
    !Number.isFinite(action.exposedSec)||action.exposedSec<0||action.exposedSec>(cityAttack?0:exposedLimit))fail();
  const valid=(id,side)=>s.units.some(u=>u.id===id&&u.side===side&&u.role==='infantry');
  if(action.groups.some((ids,index)=>!Array.isArray(ids)||ids.length!==orders[index].count||ids.some(id=>!valid(id,enemy)))||
    new Set(action.groups.flat()).size!==orders.reduce((n,w)=>n+w.count,0)||
    new Set(action.reliefIds).size!==action.reliefIds.length||action.reliefIds.some(id=>!valid(id,friendly))||
    action.dispatches.some((d,i)=>!d||!sectors.includes(d.sector)||orders[i].sector&&orders[i].sector!==d.sector||
      !Number.isFinite(d.at)||d.at<orders[i].at||d.at>s.t||i>0&&d.at<=action.dispatches[i-1].at))fail();
  const cityUnits=new Set(cityAttack?action.groups.flat():[]),lastCityGroup=cityAttack?action.groups.at(-1):[];
  if(s.units.some(u=>(!cityAttack&&u.role==='artillery')||u.streetThrough!==undefined&&
    (typeof u.streetThrough!=='boolean'||!cityUnits.has(u.id))||u.streetStage!==undefined&&
    (!Number.isInteger(u.streetStage)||u.streetStage<1||u.streetStage>3||!lastCityGroup.includes(u.id))))fail();
}

return {urbanBlocks,createScenarios,setup,choose,think,tick,status,score,validate};
});
