/* Lake Naroch, March 1916. Each side uses the common local-battle side keys. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalNaroch=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';

const FRIEND='FR',ENEMY='DE',THAW=180,WARNING=135,RELIEF=720,BREACH_LIMIT=4;
const lanes=['north','south'];
const waves=[
 {time:0,north:3,south:2},
 {time:105,north:3,south:4},
 {time:285,main:7,other:2}
];
const exits={north:'station',south:'depot'};
const shape=(x,y,rx,ry)=>({x,y,rx,ry});
const site=(id,name,kind,x,y,owner=FRIEND)=>({id,name,kind,x,y,owner,hp:100});
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const constraints='守到12:00换防，或提前打退俄军最后一梯队。允许让出前沿；两条后方公路合计被4支俄步兵穿过或守军全损即败。';

function createScenario(roles){
 return {
  id:'de-naroch',eastMission:'naroch',route:'DE',german:true,alternateHistory:true,theatre:'东线',
  title:'纳罗奇湖：融雪阻击',date:'1916年3月18日',place:'纳罗奇湖畔 · 维尔纳以东',
  missionType:'german-naroch',kindLabel:'春融轮防',fieldName:'德军',enemyName:'俄军',enemyCountry:'RU',
  width:1000,height:700,cell:20,roles,riverEnabled:false,tanksAllowed:false,limitSec:RELIEF,
  secureSec:0,reserveCount:0,startingSupplies:50,formationSpacing:22,landscapeStyle:'river-valley',
  constraints,requirementsLabel:constraints,
  brief:['俄军在纳罗奇湖附近发动攻势，试图减轻凡尔登方面的压力。德军前哨沿湖分散，只有后方的高地能迅速把人调往任一岸。',
   constraints,'两条湖岸低地会在作战3:00解冻。当时留在低地的战壕会被淹，双方穿越泥地仅有平常55%的速度。涨水过后，工兵可在安全地点重筑战壕。史实中的数日天气变化压缩为一场作战，路口、分队和漏防限额为玩法设定。'],
  telegram:'湖岸的积雪开始渗水。北岸电话兵说，冰水已经漫进靴子，他仍能从岗亭看见后方公路上的换防车队。',
  choices:[
   {id:'naroch-works',name:'修整高地掩体',detail:'两条后方公路各增加一段不会被淹的战壕，开局军需50。'},
   {id:'naroch-reserve',name:'调来轮换步兵',detail:'动用15军需，在后方增派2支步兵，可自行分配。'}
  ],
  victoryText:'换防人员抵达，两条湖岸公路的缺口仍在守军可以收拢的范围内。俄军未能在这里打开通往西面的道路。',
  thawLowlands:[shape(530,178,145,60),shape(532,515,140,65)],
  terrain:{
   lakes:[shape(510,351,166,106),shape(688,59,95,43),shape(679,650,143,41)],
   forests:[shape(240,84,91,48),shape(337,379,48,84),shape(771,445,65,60),shape(211,628,82,42)],
   hills:[shape(267,351,62,123),shape(300,164,61,48),shape(298,530,63,47)],
   towns:[shape(146,172,46,35),shape(148,532,47,38)],
   roads:[
    [[55,351],[114,349],[145,172],[287,170],[467,177],[601,174],[772,161],[956,157]],
    [[114,349],[145,532],[285,530],[467,523],[592,514],[785,533],[957,536]],
    [[285,170],[244,264],[252,374],[285,530]]
   ]
  },
  facilities:[site('rear','湖西换防站','base',85,350),site('station','北岸后方路口','station',145,170),
   site('depot','南岸后方路口','depot',145,530),site('north','北岸前沿','depot',485,178),
   site('south','南岸前沿','depot',486,515),site('ford','轮换集结地','depot',260,350),site('lookout','湖西瞭望岗','lookout',300,267)],
  links:[['rear','station'],['rear','depot'],['rear','ford'],['ford','lookout'],['station','north'],['depot','south']],
  knownAtStart:['north','south','lookout','ford','station','depot'],
  railway:[],labels:[{x:509,y:355,text:'纳罗奇湖'},{x:760,y:114,text:'北岸湖道'},{x:786,y:604,text:'南岸湖道'}]
 };
}
function inLowland(cfg,p){
 return cfg.thawLowlands.some(e=>((p.x-e.x)/e.rx)**2+((p.y-e.y)/e.ry)**2<=1);
}
function movementFactor(b,u){
 return b.s.naroch.thawed && inLowland(b.config,u) ? 0.55 : 1;
}
function reserveAxis(b){
 const reports=Object.values(b.s.memory.DE).filter(m=>b.s.t-m.t<=90&&m.x<650);
 const north=reports.filter(m=>m.y<285).length,south=reports.filter(m=>m.y>416).length;
 return north<south?'north':'south';
}
function dispatch(b){
 const op=b.s.naroch,wave=waves[op.sent];
 if(wave.main)op.mainLane=reserveAxis(b);
 for(const lane of lanes){
  const count=wave[lane]??(lane===op.mainLane?wave.main:wave.other);
  const originY=lane==='north'?170:530,originX=op.sent===0?680:880;
  for(let i=0;i<count;i++){
   const u=b.spawn(ENEMY,'infantry',originX+Math.floor(i/3)*19,originY+(i%3-1)*22);
   u.narochLane=lane;u.narochResult='advancing';u.entrench=0;
  }
 }
 op.sent++;
}
function setup(b){
 b.s.naroch={version:1,sent:0,thawed:false,mainLane:null};
 b.s.supplies=b.config.startingSupplies;b.s.spares=40;
 b.s.trenches=lanes.map(lane=>{const p=b.node(lane);return {x:p.x,y:p.y,face:0,owner:FRIEND};});
 for(const [x,y] of [[483,178],[478,515],[251,308],[224,330],[258,345],[232,370],[261,397]])b.spawn(FRIEND,'infantry',x,y);
 b.spawn(FRIEND,'engineer',248,415);
 b.spawn(FRIEND,'artillery',220,345);
 dispatch(b);
 const gun=b.spawn(ENEMY,'artillery',706,193);gun.ammo=10;
}
function choose(b,id){
 if(id==='naroch-works'){
  for(const [x,y] of [[282,172],[280,529]])b.s.trenches.push({x,y,face:0,owner:FRIEND});
 }else if(id==='naroch-reserve'){
  b.s.supplies-=15;b.spawn(FRIEND,'infantry',162,304);b.spawn(FRIEND,'infantry',170,379);
 }
}
function think(b){
 for(const u of b.units(ENEMY)){
  if(u.role==='artillery'||u.narochResult==='through')continue;
  if(u.hp<=30)u.narochResult='retired';
  const exit=b.node(exits[u.narochLane]);
  if(u.narochResult==='retired'){
   if(u.x<914)b.aiOrder(u,{x:930,y:exit.y},'retreat');
  }else b.aiOrder(u,exit,'attack');
 }
}
function breaches(b){
 const count={north:0,south:0};
 for(const u of b.s.units)if(u.narochResult==='through')count[u.narochLane]++;
 return count;
}
function tick(b,dt=0.5){
 const op=b.s.naroch,t=b.s.t;
 if(t>=WARNING&&t-dt<WARNING)b.log('湖岸来电：冰面正在松动，45秒后前沿低地的战壕将进水。');
 if(!op.thawed&&t>=THAW){
  op.thawed=true;b.s.trenches=b.s.trenches.filter(trench=>!inLowland(b.config,trench));
  b.log('湖岸春融。前沿低地的战壕已进水，双方涉泥速度降至55%。');b.checkpoint();
 }
 if(op.sent<waves.length&&t>=waves[op.sent].time){
  dispatch(b);b.log(op.sent===2?'后方电话：第二梯队已开出。湖西仍有调动时间。':'截获呼号：俄军预备队已经离开集结区，进路仍须现场观察。');
 }
 for(const u of b.units(ENEMY)){
  if(u.narochResult!=='advancing')continue;
  const exit=b.node(exits[u.narochLane]);
  if(Math.hypot(u.x-exit.x,u.y-exit.y)<=31){
   u.narochResult='through';u.path=[];u.target=null;u.mode='defend';
   b.log(exit.name+'报告一支俄步兵越过路口。');
  }
 }
 const lost=breaches(b);
 if(!b.units(FRIEND).length||lost.north+lost.south>=BREACH_LIMIT)b.finish(false);
 else if(t>=RELIEF||op.sent===waves.length&&!b.units(ENEMY).some(u=>u.narochResult==='advancing'))b.finish(true);
}
function status(b){
 const op=b.s.naroch,counts=breaches(b),leaks=counts.north+counts.south;
 const won=b.s.phase==='won',failures=[];
 if(leaks>=BREACH_LIMIT)failures.push('穿过后方公路的俄步兵须少于4支');
 if(!b.units(FRIEND).length)failures.push('至少保留一支守军');
 return {stageLabel:won?'湖岸换防完成':op.thawed?'春融 · 湖岸泥泞':b.s.t>=WARNING?'前沿积水 · 春融将至':'冰冻湖岸',
  requirementsLabel:constraints,failures,objectives:[{id:'contain',label:'拦住俄军，守到换防',met:won,
   value:won?'完成换防':'剩余 '+clock(Math.max(0,RELIEF-b.s.t)),ratio:won?1:b.s.t/RELIEF},
   {id:'roads',label:'两条公路合计少于4支敌军穿过',met:leaks<BREACH_LIMIT,
   value:'北 '+counts.north+' · 南 '+counts.south,ratio:Math.max(0,1-leaks/BREACH_LIMIT)}],
  optionalObjectives:[{id:'sealed',label:'两处后方路口均无部队漏过',met:leaks===0,value:leaks?'已有突破':'完整',ratio:leaks?0:1}]};
}
function score(b){
 const passed=breaches(b);
 return Math.max(60,Math.min(100,80-5*(passed.north+passed.south)+Math.round(20*b.units(FRIEND).length/b.s.units.filter(u=>u.side===FRIEND).length)));
}
function validate(s,cfg){
 const op=s.naroch;
 if(cfg.eastMission!=='naroch'){if(op!==undefined)throw Error('纳罗奇战况与关卡不符');return true;}
 const fail=()=>{throw Error('纳罗奇湖战况无效');};
 if(!op||op.version!==1||op.thawed!==(s.t>=THAW)||op.sent!==waves.filter(w=>s.t>=w.time).length||
  (op.sent===waves.length?!lanes.includes(op.mainLane):op.mainLane!==null))fail();
 const attackers=s.units.filter(u=>u.side===ENEMY&&u.role==='infantry');
 for(const lane of lanes){
  const total=waves.slice(0,op.sent).reduce((n,w)=>n+(w[lane]??(lane===op.mainLane?w.main:w.other)),0);
  if(attackers.filter(u=>u.narochLane===lane).length!==total)fail();
 }
 if(attackers.some(u=>!lanes.includes(u.narochLane)||!['advancing','retired','through'].includes(u.narochResult))||
  s.units.some(u=>(u.side!==ENEMY||u.role!=='infantry')&&(u.narochLane!==undefined||u.narochResult!==undefined)))fail();
 const leaks=attackers.filter(u=>u.narochResult==='through').length,dead=s.units.every(u=>u.side!==FRIEND||u.hp<=0);
 if(s.phase==='won'&&(dead||leaks>=BREACH_LIMIT||s.t<RELIEF&&(op.sent!==waves.length||attackers.some(u=>u.hp>0&&u.narochResult==='advancing'))))fail();
 if(s.phase==='lost'&&!dead&&leaks<BREACH_LIMIT)fail();
 return true;
}
return {createScenario,setup,choose,think,tick,status,score,validate,movementFactor};
});
