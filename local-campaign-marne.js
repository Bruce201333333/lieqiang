/* Allied river defence, July 1918. The theatre map is rotated, with the north bank on the right. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalCampaignMarne=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';

const FRIEND='FR',ENEMY='DE',RELIEF=12*60,BREACH=60;
const phases=[
 {at:0,slots:['north','north','north','south','south']},
 {at:135,slots:['north','south','south','south','north']},
 {at:325,slots:['main','main','main','other','other','main','other']}
];
const sectors={north:{entry:{x:820,y:170}},south:{entry:{x:845,y:546}}};
const shape=(x,y,rx,ry)=>({x,y,rx,ry});
const site=(id,name,kind,x,y,owner)=>({id,name,kind,x,y,owner,hp:100});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

function createScenario(roles){
 return {
  id:'marne-rock',title:'马恩磐石',date:'1918年7月15日',place:'马恩河南岸 · 梅济与穆兰',theatre:'法国西线',
  marne:true,missionType:'marne-defense',fieldName:'法美联军',enemyName:'德军',enemyCountry:'DE',roles,
  width:1000,height:700,cell:20,kindLabel:'河岸纵深防御',landscapeStyle:'river-valley',riverEnabled:true,
  limitSec:RELIEF,secureSec:0,formationSpacing:24,reserveCount:0,startingSupplies:55,
  brief:[
   '德军渡过马恩河，舒尔默兰河谷正对着南岸的缺口。在法国战线上，美军第3师的防守将为身后的部队争取整队时间。',
   '守住穆兰谷口直到12:00接防。两处船渡和铁路前哨都可以让出。谷口失守后有60秒可以夺回，接防时须由我方控制。',
   '左侧为南岸纵深，右侧为德军来岸。前哨能看清渡点，村里的驻兵可以就近补给。敌军分批渡河，最后一批打散后可以提前接防。位置、兵力与时间均经游戏压缩。'
  ],
  constraints:'守住穆兰谷口至12:00。谷口连续失守60秒、接防时失守，或我军全损即失败。击退全部进攻步兵可提前接防。',
  telegram:'前沿电话又通了。梅济的守军还听得到对岸的动静，穆兰谷口是他们身后的集合点。',
  choices:[
   {id:'marne-reserve',name:'留下轮换步兵',detail:'后方增派2支步兵。炮队维持原有14发，军需55。'},
   {id:'marne-stores',name:'留下军需车队',detail:'军需增加25，唯一炮队多8发炮弹。步兵按原编制守备。'}
  ],
  victoryText:'接防部队抵达时，穆兰谷口仍在联军手中。马恩河畔的抵抗为随后苏瓦松方向的反攻争取了时间。',
  terrain:{
   forests:[shape(358,97,104,64),shape(421,545,72,86),shape(718,414,81,59),shape(825,73,84,55)],
   hills:[shape(210,295,79,106),shape(350,620,111,49),shape(701,324,80,53)],
   towns:[shape(286,350,67,55),shape(391,224,49,36),shape(388,427,50,33)],
   lakes:[],roads:[
    [[90,348],[166,365],[285,350],[390,222],[500,191],[660,147],[820,170],[970,110]],
    [[285,350],[383,421],[439,455],[500,495],[640,492],[727,540],[845,546],[970,570]],
    [[390,222],[404,308],[383,421]],[[166,365],[168,475],[304,508],[383,421]]
   ]
  },
  facilities:[
   site('rear','南岸接防站','base',96,348,FRIEND),
   site('station','穆兰谷口','station',285,350,FRIEND),
   site('lookout','梅济铁路前哨','lookout',390,222,FRIEND),
   site('ford','河谷果园','depot',383,421,FRIEND),
   site('north','上游船渡','ford',500,191,null),site('south','下游船渡','ford',500,495,null),
   site('depot','北岸集结场','depot',755,356,ENEMY)
  ],
  links:[['rear','station'],['station','lookout'],['station','ford'],['lookout','north'],['ford','south']],
  railway:[[440,65],[406,183],[400,285],[405,385],[386,517],[400,650]],
  labels:[{x:512,y:346,text:'马恩河'},{x:175,y:491,text:'舒尔默兰河谷'},{x:769,y:615,text:'北岸'}]
 };
}

// Reserves only react to reports from their own troops; no inspection of live hidden positions.
function reserveAxis(b){
 const reports=Object.values(b.s.memory.DE).filter(m=>b.s.t-m.t<=90&&m.x<565);
 const counts={north:0,south:0};
 for(const m of reports)counts[m.y<345?'north':'south']++;
 return counts.south<counts.north?'south':'north';
}
function dispatch(b){
 const op=b.s.marne,phase=phases[op.sent],main=reserveAxis(b);
 phase.slots.forEach((slot,i)=>{
  const lane=slot==='main'?main:slot==='other'?(main==='north'?'south':'north'):slot;
  const entry=sectors[lane].entry;
  const x=entry.x+(op.sent===0?-115:60)+(i%3)*20;
  const y=entry.y+(i-2)*17;
  const u=b.spawn(ENEMY,'infantry',x,y);
  u.marneLane=lane;u.marneCrossed=false;u.entrench=0;
 });
 op.sent++;
}
function setup(b){
 b.s.marne={version:1,sent:0,breach:0,everLost:false};
 b.s.spares=40;
 b.s.trenches=[{x:396,y:222,face:0,owner:FRIEND},{x:386,y:425,face:0,owner:FRIEND}];
 for(const [x,y] of [[396,222],[270,182],[386,425],[228,517],[124,365],[118,406],[117,323]])b.spawn(FRIEND,'infantry',x,y);
 const gun=b.spawn(FRIEND,'artillery',110,270);gun.ammo=14;
 b.spawn(FRIEND,'engineer',265,389);
 dispatch(b);
 const enemyGun=b.spawn(ENEMY,'artillery',635,326);enemyGun.ammo=12;
}
function choose(b,id){
 if(id==='marne-reserve'){
  b.spawn(FRIEND,'infantry',120,291);b.spawn(FRIEND,'infantry',117,399);
 }else if(id==='marne-stores'){
  b.s.supplies+=25;
  for(const u of b.units(FRIEND).filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+8);
 }
}
function think(b){
 const station=b.node('station');
 for(const u of b.units(ENEMY)){
  if(u.role==='artillery')continue; // Battery holds its own bank and fires only on spotted targets.
  if(u.hp<=28||u.mode==='retreat'){
   if(u.mode!=='retreat'||!u.path.length&&u.x<820){
    b.aiOrder(u,sectors[u.marneLane].entry,'retreat');u.mode='retreat';
   }
   continue;
  }
  const landing=b.node(u.marneLane);
  if(!u.marneCrossed&&u.x<477)u.marneCrossed=true;
  const dest=u.marneCrossed?station:{x:464,y:landing.y};
  if(distance(u,dest)>14)b.aiOrder(u,dest,'attack');
 }
}
function allRepelled(b){
 return b.s.marne.sent===phases.length&&!b.units(ENEMY).some(u=>u.role==='infantry'&&u.hp>28&&u.mode!=='retreat');
}
function tick(b,dt){
 const op=b.s.marne,station=b.node('station');
 if(op.sent<phases.length&&b.s.t>=phases[op.sent].at){
  dispatch(b);
  b.log(op.sent===2?'团部通报：上游电话线断续，接防部队仍在途中。':'无线电截报：北岸预备队接到开拔令。渡河方向有待前哨确认。');
  b.checkpoint();
 }
 if(station.owner===ENEMY){
  if(!op.breach)b.log('穆兰谷口失守！60秒内恢复控制，可以守住阵线。');
  op.breach=Math.min(BREACH,op.breach+dt);op.everLost=true;
 }else{
  if(op.breach)b.log('谷口重新接通了。接防部队仍在路上。');
  op.breach=0;
 }
 if(!b.units(FRIEND).length||op.breach>=BREACH)b.finish(false);
 else if(b.s.t>=RELIEF)b.finish(station.owner===FRIEND);
 else if(station.owner===FRIEND&&allRepelled(b))b.finish(true);
}
function status(b){
 const op=b.s.marne,held=b.node('station').owner===FRIEND,won=b.s.phase==='won';
 const value=held?'我方控制 · '+clock(Math.max(0,RELIEF-b.s.t))+'后接防':'谷口失守 · '+Math.ceil(BREACH-op.breach)+'秒内夺回';
 const objective={id:'valley',label:'守住穆兰谷口，等候接防',met:won,value:won?'已接防':value,ratio:won?1:Math.min(1,b.s.t/RELIEF)};
 const failures=[];
 if(!held)failures.push(op.breach>=BREACH?'穆兰谷口连续失守60秒':'接防时须控制穆兰谷口');
 if(!b.units(FRIEND).length)failures.push('至少保留一支守军');
 return {stageLabel:won?'南岸完成接防':!held?'谷口失守':op.sent===1?'渡河先头部队':op.sent===2?'河岸争夺':'最后的压力',
  requirementsLabel:b.config.constraints,objectives:[objective],failures,
  optionalObjectives:[{id:'unbroken',label:'谷口始终掌握在我方手中',met:!op.everLost,value:op.everLost?'曾经失守':'阵线完整',ratio:op.everLost?0:1}]};
}
function score(b){
 return Math.max(60,Math.min(100,70+(!b.s.marne.everLost?10:0)+Math.round(20*b.units(FRIEND).length/b.s.units.filter(u=>u.side===FRIEND).length)));
}
function validate(s,cfg){
 if(!cfg.marne){if(s.marne!==undefined)throw Error('马恩河防守数据与关卡不符');return true;}
 const op=s.marne;
 const fail=()=>{throw Error('马恩河防守数据无效');};
 if(!op||op.version!==1||op.sent!==phases.filter(p=>s.t>=p.at).length||
   typeof op.everLost!=='boolean'||!Number.isFinite(op.breach)||op.breach<0||op.breach>BREACH||op.breach>0&&!op.everLost)fail();
 const attackers=s.units.filter(u=>u.side===ENEMY&&u.role==='infantry');
 if(attackers.length!==phases.slice(0,op.sent).reduce((n,p)=>n+p.slots.length,0)||
  attackers.some(u=>!Object.hasOwn(sectors,u.marneLane)||typeof u.marneCrossed!=='boolean')||
  s.units.some(u=>(u.side!==ENEMY||u.role!=='infantry')&&(u.marneLane!==undefined||u.marneCrossed!==undefined)))fail();
 if(s.phase==='won'&&(s.nodes.find(n=>n.id==='station')?.owner!==FRIEND||
   s.t<RELIEF&&(op.sent!==phases.length||attackers.some(u=>u.hp>28&&u.mode!=='retreat'))))fail();
 return true;
}
return {createScenario,setup,choose,think,tick,status,score,validate};
});
