/* Pederobba sector, Italy. FR and DE are local team slots, not country identities. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalCampaignItaly=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';

const ALLIES='FR',OPPONENT='DE';
const routes=[
 {crossing:'north',beachhead:'station',entry:{x:952,y:205},floodAt:145},
 {crossing:'south',beachhead:'depot',entry:{x:952,y:490},floodAt:255}
];
const SECURE_SECONDS=75;
const REINFORCEMENT_DELAY=35;
const FLOOD_WARNING=25;
const FLOOD_DAMAGE=46;
const MIN_INFANTRY=3;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shape=(x,y,rx,ry)=>({x,y,rx,ry});
const facility=(id,name,kind,x,y,owner,hp=100)=>({id,name,kind,x,y,owner,hp});

function createScenario(roles){
 return {
  id:'piave-crossing',title:'皮亚韦河：洪流桥头堡',date:'1918年10月26—27日',place:'意大利战线 · 佩德罗巴河段',
  italy:true,enemyName:'奥匈军',enemyCountry:'AH',theatre:'意大利战线',fieldName:'意法联军',flag:'IT',
  missionType:'piave-crossing',width:1000,height:700,cell:20,roles,landscapeStyle:'river-valley',
  limitSec:2700,secureSec:SECURE_SECONDS,riverEnabled:true,formationSpacing:28,
  kindLabel:'舟桥与桥头反击',
  brief:[
   '维托里奥·韦内托攻势已经打响。意大利皇家第十二集团军的意法分队将在佩德罗巴附近强渡涨水的皮亚韦河。',
   '抢修北线或南线舟桥，夺取同一路线的东岸据点，并留下至少两支步兵。奥匈预备队接近或被提前击退后，保持桥头安全、与后方连通75秒。',
   '南端渡船可让步兵、工兵和骑兵先过河，不能运炮或维持补给。电报会预警两次洪峰。工兵可在安全时修桥，步兵可护桥或封锁对岸援军。'
  ],
  telegram:'佩德罗巴河段水势将涨。夺下一处东岸据点，并确保舟桥承受洪峰后的反击。',
  constraints:'守住西岸集结站，保留至少3支步兵。',
  choices:[
   {id:'piave-pontoons',name:'增派舟桥队',detail:'西岸增派1支工兵，工程物资+35。适合同时准备两处舟桥，修复被洪峰损坏的通道。'},
   {id:'piave-infantry',name:'先遣步兵与炮火',detail:'南线增派2支步兵，两支炮兵各多6发。工程物资维持原有75。适合以渡船先夺东岸，再启用南线舟桥。'}
  ],
  victoryText:'意法联军守住了皮亚韦河桥头，跨河补给已恢复。法国战役完成。',
  terrain:{
   forests:[shape(276,145,64,64),shape(630,335,51,58),shape(830,466,64,72)],
   hills:[shape(310,401,86,37),shape(743,114,101,38),shape(849,335,90,40)],
   towns:[shape(342,216,72,43),shape(670,220,47,33),shape(713,486,48,36)],
   lakes:[shape(400,325,46,44),shape(574,579,37,42)],
   roads:[
    [[120,350],[300,350],[350,225],[500,214],[670,220],[880,220],[975,145]],
    [[120,350],[300,425],[370,490],[500,490],[713,486],[940,480]],
    [[370,490],[420,648],[500,640],[642,606],[713,486]],
    [[670,220],[751,338],[713,486]],[[751,338],[878,308],[956,245]],[[342,216],[368,194],[428,200]]
   ]
  },
  facilities:[
   facility('rear','佩德罗巴集结站','base',120,350,ALLIES),
   facility('north','莫利内托北舟桥','bridge',500,214,ALLIES,28),
   facility('south','南线舟桥','bridge',500,490,ALLIES,30),
   {...facility('ford','南端渡船','ford',500,640,ALLIES),description:'仅步兵、工兵和骑兵可乘渡船过河。炮兵及补给须走舟桥'},
   facility('depot','河岸补给村','depot',713,486,OPPONENT),
   facility('lookout','河谷观察坡','lookout',751,338,null),
   facility('station','东岸公路站','station',670,220,OPPONENT)
  ],
  links:[['rear','north'],['rear','south'],['north','station'],['south','depot'],['station','lookout'],['depot','lookout']],
  labels:[{x:500,y:355,text:'皮亚韦河'},{x:350,y:243,text:'佩德罗巴'},{x:740,y:112,text:'前阿尔卑斯山麓'}]
 };
}

function setup(b){
 b.s.spares=75;
 b.s.piave={version:1,hold:{north:0,south:0},floodWarnings:[],flooded:[],counter:null};
 b.s.trenches=[
  {x:657,y:192,face:Math.PI,owner:OPPONENT},
  {x:683,y:247,face:Math.PI,owner:OPPONENT},
  {x:712,y:516,face:Math.PI,owner:OPPONENT}
 ];
 for(const p of [[358,160],[379,187],[362,239],[385,268],[366,451],[382,490],[360,525]])b.spawn(ALLIES,'infantry',...p);
 for(const [role,x,y]of [['artillery',374,205],['artillery',371,474],['engineer',421,215],['engineer',420,494],['cavalry',410,590]]){
  const u=b.spawn(ALLIES,role,x,y);
  if(role==='artillery')u.ammo=18;
 }
 for(const [role,x,y]of [
  ['infantry',657,192],['infantry',683,247],['infantry',703,175],
  ['infantry',699,452],['infantry',712,516],['infantry',781,495],
  ['artillery',796,234],['cavalry',807,355]
 ]){
  const u=b.spawn(OPPONENT,role,x,y);
  u.guardPost={x,y};
  u.hp=role==='artillery'?76:85;
  u.entrench=.35;
  if(role==='artillery')u.ammo=10;
 }
}

function choose(b,id){
 if(id==='piave-pontoons'){
  b.s.spares+=35;
  b.spawn(ALLIES,'engineer',377,397);
 }else if(id==='piave-infantry'){
  b.spawn(ALLIES,'infantry',389,569);
  b.spawn(ALLIES,'infantry',425,610);
  for(const u of b.units(ALLIES).filter(unit=>unit.role==='artillery'))u.ammo=Math.min(40,u.ammo+6);
 }
}

function nearest(unit,contacts,radius){
 return contacts.reduce((result,candidate)=>{
  const d=distance(unit,candidate);
  return d<radius&&(!result||d<distance(unit,result))?candidate:result;
 },null);
}

function keepAt(b,u,target,mode){
 if(distance(u,target)>10)b.aiOrder(u,target,mode);
 else{
  u.path=[];
  u.target=null;
  u.mode=mode;
 }
}

function think(b){
 const observed=b.seen(OPPONENT).filter(u=>u.x>525);
 const counter=b.s.piave.counter;
 const byFront=routes.find(r=>r.crossing===counter?.lane);
 for(const u of b.units(OPPONENT)){
  const target=nearest(u,observed,u.role==='cavalry'?180:130);
  if(u.hp<29){
   keepAt(b,u,{x:967,y:u.y},'retreat');
   continue;
  }
  if(u.reserve&&byFront){
    // Reserves advance along the selected sector if no nearby opponent has been seen.
   if(target)keepAt(b,u,target,'attack');
   else keepAt(b,u,b.node(byFront.beachhead),'attack');
   continue;
  }
  if(u.role==='artillery'){
   if(target&&distance(u,target)<88)keepAt(b,u,{x:Math.min(960,u.x+115),y:u.y},'move');
   continue;
  }
  if(u.role==='cavalry'&&!target){
   b.patrol(u,[{x:800,y:291},{x:604,y:304},{x:633,y:431},{x:795,y:464}]);
   continue;
  }
  if(target&&(u.role==='cavalry'||distance(u,u.guardPost)<105))keepAt(b,u,target,'attack');
  else keepAt(b,u,u.guardPost,'defend');
 }
}

function applyFlood(b){
 const state=b.s.piave;
 for(const route of routes){
  const bridge=b.node(route.crossing);
  if(b.s.t>=route.floodAt-FLOOD_WARNING&&!state.floodWarnings.includes(route.crossing)){
   state.floodWarnings.push(route.crossing);
   b.log('水情预警：'+bridge.name+'将在25秒后遇到洪峰。');
  }
  if(b.s.t>=route.floodAt&&!state.flooded.includes(route.crossing)){
   state.flooded.push(route.crossing);
   bridge.hp=Math.max(0,bridge.hp-FLOOD_DAMAGE);
   b.pathCache.clear();
   b.log(bridge.name+'遭洪峰冲损。工兵可在安全时抢修。');
  }
 }
}

function launchCounter(b){
 const state=b.s.piave;
 if(!state.counter){
  const ownPosts=routes.filter(route=>b.node(route.beachhead).owner===ALLIES);
  if(!ownPosts.length)return;
  const route=ownPosts[0];
  state.counter={lane:route.crossing,arrival:b.s.t+REINFORCEMENT_DELAY,units:[],contact:false};
  b.log('奥匈预备队开始向我军桥头集结，预计35秒后从东部道路抵达。');
 }
 const counter=state.counter;
 if(counter.units.length||b.s.t<counter.arrival)return;
 const route=routes.find(r=>r.crossing===counter.lane);
 for(const [i,role] of ['infantry','infantry','infantry','cavalry'].entries()){
  const p=route.entry,u=b.spawn(OPPONENT,role,p.x+(i%2)*19,p.y+(i-1.5)*19);
  u.reserve=true;
  u.hp=82;
  counter.units.push(u.id);
  b.aiOrder(u,b.node(route.beachhead),'attack');
 }
 b.log('前线报告：奥匈预备队已沿东部道路进入战区。守住舟桥和补给线。');
}

function updateContact(b){
 const counter=b.s.piave.counter;
 if(!counter?.units.length||counter.contact)return;
 const post=b.node(routes.find(r=>r.crossing===counter.lane).beachhead);
 const advancing=b.units(OPPONENT).filter(u=>counter.units.includes(u.id)&&u.hp>25&&u.mode!=='retreat');
 if(!advancing.length||advancing.some(u=>distance(u,post)<=170)){
  counter.contact=true;
  b.log('奥匈援军接近桥头或已被截退。可以稳固跨河补给。');
 }
}

function bridgeheads(b){
 const links=b.connected(),counter=b.s.piave.counter;
 return routes.map(route=>{
  const bridge=b.node(route.crossing),post=b.node(route.beachhead);
  const garrison=b.units(ALLIES).filter(u=>u.role==='infantry'&&u.hp>25&&u.mode!=='retreat'&&distance(u,post)<=105).length;
  const hostile=b.units(OPPONENT).some(u=>u.hp>25&&u.mode!=='retreat'&&u.role!=='artillery'&&distance(u,post)<=105);
  const supplied=bridge.owner===ALLIES&&bridge.hp>=60&&links.has(bridge.id)&&links.has(post.id);
  const secure=post.owner===ALLIES&&garrison>=2&&!hostile&&!!counter?.contact;
  return {...route,bridge,post,supplied,secure,garrison,hostile,hold:b.s.piave.hold[route.crossing]};
 });
}

function tick(b,dt){
 applyFlood(b);
 launchCounter(b);
 updateContact(b);
 const bridgeheadsNow=bridgeheads(b);
 for(const route of bridgeheadsNow)b.s.piave.hold[route.crossing]=route.secure&&route.supplied?
  Math.min(SECURE_SECONDS,route.hold+dt):0;
 if(b.s.t>=b.config.limitSec||b.node('rear').owner!==ALLIES||b.units(ALLIES).filter(u=>u.role==='infantry').length<MIN_INFANTRY)b.finish(false);
 else if(b.s.frenchOrder?.active)b.advanceFrenchOrder();
 else if(Object.values(b.s.piave.hold).some(value=>value>=SECURE_SECONDS))b.completeFrenchObjective();
}

function status(b){
 const op=b.s.piave,own=b.units(ALLIES),heads=bridgeheads(b);
 const best=heads.slice().sort((a,z)=>z.hold-a.hold||Number(z.supplied)-Number(a.supplied)||z.garrison-a.garrison)[0];
 const route=heads.some(head=>head.supplied),securedPost=heads.find(h=>h.post.owner===ALLIES);
 const openBridges=heads.filter(h=>h.bridge.owner===ALLIES&&h.bridge.hp>=60);
 const counter=op.counter;
 const goals=[
  {id:'bridge',label:'控制至少一座可通行舟桥',met:openBridges.length>0,value:openBridges.map(r=>r.bridge.name).join('、')||'北 '+Math.floor(heads[0].bridge.hp)+'% · 南 '+Math.floor(heads[1].bridge.hp)+'%',ratio:openBridges.length?1:0},
  {id:'link',label:'东岸据点与后方接通',met:route,value:route?'已连通':securedPost?'待接通舟桥':'尚未夺取东岸据点',ratio:route?1:0},
  {id:'hold',label:'两支步兵维持同一桥头75秒',met:best.hold>=SECURE_SECONDS,value:Math.floor(best.hold)+' / '+SECURE_SECONDS+'秒',ratio:best.hold/SECURE_SECONDS}
 ];
 const failures=goals.filter(g=>!g.met).map(g=>g.label),infantry=own.filter(u=>u.role==='infantry').length;
 if(infantry<MIN_INFANTRY)failures.push('保留至少3支步兵');
 if(b.node('rear').owner!==ALLIES)failures.push('守住佩德罗巴集结站');
 if(b.s.t>=b.config.limitSec)failures.push('45分钟内完成');
 const flood=routes.find(r=>op.floodWarnings.includes(r.crossing)&&!op.flooded.includes(r.crossing));
 let stageLabel='渡河与架桥';
 if(flood)stageLabel=b.node(flood.crossing).name+' · 洪峰 '+Math.ceil(flood.floodAt-b.s.t)+'秒';
 else if(counter&&!counter.units.length)stageLabel='奥匈反击预警 · '+Math.ceil(counter.arrival-b.s.t)+'秒';
 else if(best.hold>0)stageLabel='稳住'+best.post.name;
 else if(counter)stageLabel='巩固桥头';
 const detail=route?
  best.garrison<2?'留下两支兵力高于25%的步兵':best.hostile?'桥头附近仍有敌军活动':counter&&!counter.units.length?'注意东部道路，奥匈预备队即将抵达':!counter?.contact?'防备正在接近的奥匈预备队':'守住舟桥和补给通道'
  :'南端渡船仅供轻部队，补给必须经舟桥';
 return {route,secure:best.hold,stageLabel,requirementsLabel:detail,counterThreat:!!counter&&!counter.units.length,objectives:goals,
  optionalObjectives:[{id:'both-bridges',label:'同时维持两座舟桥',met:openBridges.length===2,value:openBridges.length+' / 2',ratio:openBridges.length/2}],failures};
}

function validate(s,cfg){
 if(!cfg.italy){
  if(s.piave!==undefined)throw Error('皮亚韦河任务数据不匹配');
  return true;
 }
 const op=s.piave,fail=()=>{throw Error('皮亚韦河任务数据无效');};
 const names=routes.map(r=>r.crossing);
 const validFlood=(list,key)=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(id=>names.includes(id)&&s.t>=routes.find(r=>r.crossing===id).floodAt-(key==='warning'?FLOOD_WARNING:0));
 if(!op||op.version!==1||!op.hold||!names.every(id=>Number.isFinite(op.hold[id])&&op.hold[id]>=0&&op.hold[id]<=SECURE_SECONDS)||
  !validFlood(op.floodWarnings,'warning')||!validFlood(op.flooded,'flood')||!op.flooded.every(id=>op.floodWarnings.includes(id)))fail();
 if(op.counter!==null){
  const c=op.counter;
  if(!c||!names.includes(c.lane)||!Number.isFinite(c.arrival)||c.arrival<REINFORCEMENT_DELAY||c.arrival>s.t+REINFORCEMENT_DELAY||
   typeof c.contact!=='boolean'||c.contact&&!c.units?.length||!Array.isArray(c.units)||![0,4].includes(c.units.length)||new Set(c.units).size!==c.units.length||
   c.units.some(id=>!s.units.some(u=>u.id===id&&u.side===OPPONENT&&u.reserve===true))||c.units.length&&s.t<c.arrival)fail();
 }
 if(s.units.some(u=>u.side===OPPONENT&&(!u.reserve&&(!u.guardPost||!Number.isFinite(u.guardPost.x)||!Number.isFinite(u.guardPost.y))||u.reserve&&!op.counter?.units.includes(u.id))))fail();
 return true;
}

return {createScenario,setup,choose,think,tick,status,validate,bridgeheads};
});
