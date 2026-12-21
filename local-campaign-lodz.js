/* November 1914: a compressed, fictional field command during the breakout near Brzeziny. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalLodz=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';

const FRIEND='FR',ENEMY='DE',NEEDED=7,RADIUS=105,LIMIT=24*60;
const shape=(x,y,rx,ry)=>({x,y,rx,ry});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const site=(id,name,kind,x,y,owner)=>({id,name,kind,x,y,owner,hp:100});

function createScenario(roles){
 return {
  id:'de-lodz',eastMission:'lodz',german:true,alternateHistory:true,route:'DE',theatre:'东线',
  missionType:'lodz-breakout',title:'罗兹：从包围圈归队',date:'1914年11月23—24日',place:'俄属波兰 · 罗兹以东、布热济内方向',
  fieldName:'德军第九集团军',enemyName:'俄军',enemyCountry:'RU',kindLabel:'被围部队突围',
  width:1000,height:700,cell:20,roles,riverEnabled:false,tanksAllowed:false,landscapeStyle:'rail-country',
  limitSec:LIMIT,secureSec:0,reserveCount:0,musterRadius:RADIUS,startingSupplies:48,formationSpacing:21,
  knownAtStart:['rear','depot'],
  brief:[
   '北面的接应哨还在，南面的纵队却与集团军失去联系。只有困在包围圈里的原部队算作归队人数。',
   '在24分钟内，10支原纵队中至少7支同时进入地图北端标出的接应区。接应哨须由我方控制。接应队可以南下救援，原纵队可以分路，炮队归队能提高评价。',
   '1号编队是原纵队步兵，2号是随队炮兵与工兵，3号是接应队。西侧林路弯曲，东侧土路较开阔，中央有一条横贯战场的铁路。'
  ],
  telegram:'南面的宿营地一整夜没有回电。刚刚一名骑手带来了军旗上的系绳：纵队还在，北边得有人去接他们。',
  constraints:'24分钟内，至少7支原纵队同时在我方接应区内。原纵队存活不足7支即失败。',
  choices:[
   {id:'lodz-guides',name:'派出接应骑兵',detail:'两支接应骑兵分赴西林与东路侦察，军需−12。'},
   {id:'lodz-wagons',name:'调拨纵队辎重',detail:'军需+24；原纵队8支步兵各恢复10点兵力。接应骑兵留在北方。'}
  ],
  victoryText:'点名册递回了北方接应哨。原来被划在包围圈里的几个番号，重新出现在第九集团军的序列中。',
  terrain:{
   towns:[shape(515,97,68,45),shape(460,585,78,44),shape(704,304,57,42)],
   hills:[shape(376,287,78,57),shape(651,520,85,38),shape(516,363,65,48)],
   forests:[shape(270,382,95,130),shape(182,236,59,69),shape(660,175,61,51),shape(846,500,63,109)],
   lakes:[],roads:[
    [[465,587],[341,530],[257,441],[267,318],[326,222],[434,144],[515,97]],
    [[465,587],[595,556],[704,430],[703,305],[635,205],[515,97]],
    [[264,318],[386,314],[510,349],[603,335],[703,305]],
    [[465,587],[483,466],[510,349],[531,241],[515,97]]
   ]
  },
  railway:[[49,331],[260,343],[510,350],[703,330],[952,268]],
  facilities:[
   site('rear','北方接应区','base',515,97,FRIEND),site('depot','纵队宿营地','depot',466,591,FRIEND),
   site('station','铁路道口','station',510,349,ENEMY),site('lookout','林边瞭望台','lookout',315,247,null),
   site('north','西林岔口','depot',267,318,null),site('south','东路村庄','depot',703,305,null),
   site('ford','结霜的马车道','depot',705,450,null)
  ],
  links:[['rear','lookout'],['lookout','north'],['north','depot'],['rear','south'],['south','ford'],['ford','depot']],
  labels:[{x:150,y:400,text:'西侧林路'},{x:800,y:220,text:'布热济内方向'}]
 };
}

function setup(b){
 const s=b.s;
 s.supplies=b.config.startingSupplies;s.spares=30;s.trenches=[];s.lodz={version:1,firstContact:false,reserveRoad:null};
 const column=[];
 const add=(role,x,y,hp)=>{
  const unit=b.spawn(FRIEND,role,x,y);
  unit.hp=hp;unit.lodzColumn=true;column.push(unit);return unit;
 };
 for(let i=0;i<8;i++)add('infantry',415+i%4*31,542+Math.floor(i/4)*32,78+i%3*3);
 add('engineer',423,606,84);add('artillery',483,604,84).ammo=11;
 const reception=[b.spawn(FRIEND,'cavalry',435,141),b.spawn(FRIEND,'cavalry',587,143),
  b.spawn(FRIEND,'infantry',486,115),b.spawn(FRIEND,'infantry',548,114)];
 s.groups={'1':column.filter(u=>u.role==='infantry').map(u=>u.id),'2':column.filter(u=>u.role!=='infantry').map(u=>u.id),'3':reception.map(u=>u.id)};
 const guards=(count,x,y,assignment,role='infantry')=>{
  for(let i=0;i<count;i++){
   const post={x:x+i%2*24,y:y+Math.floor(i/2)*24},unit=b.spawn(ENEMY,role,post.x,post.y);
   unit.lodzDuty=assignment;unit.guardPost=post;unit.entrench=assignment==='post' ? .3 : 0;
  }
 };
 guards(3,492,335,'post');guards(2,335,283,'post');guards(1,685,320,'post');guards(2,482,217,'post');
 guards(1,530,285,'post','artillery');
 guards(2,777,620,'pursuit');guards(2,490,416,'post');guards(2,174,590,'pursuit');
 guards(3,755,211,'reserve');guards(1,782,183,'reserve','cavalry');
}

function choose(b,id){
 if(id==='lodz-guides'){
  b.s.supplies-=12;
  const riders=b.units(FRIEND).filter(u=>u.role==='cavalry'&&!u.lodzColumn);
  Object.assign(riders[0],{x:304,y:255});Object.assign(riders[1],{x:667,y:234});
 }else if(id==='lodz-wagons'){
  b.s.supplies+=24;
  for(const u of b.units(FRIEND))if(u.lodzColumn&&u.role==='infantry')u.hp=Math.min(100,u.hp+10);
 }
}

function nearest(unit,targets,radius){
 let best=null;
 for(const target of targets){
  const d=distance(unit,target);
  if(d<radius){radius=d;best=target;}
 }
 return best;
}
function think(b){
 const op=b.s.lodz,seen=b.seen(ENEMY),screen=seen.filter(u=>u.y<470&&u.y>165&&u.role!=='cavalry');
 if(!op.reserveRoad&&screen.length>=2){
  op.reserveRoad=screen.filter(u=>u.x<430).length>=2?'north':screen.filter(u=>u.x>600).length>=2?'south':'station';
 }
 for(const u of b.units(ENEMY)){
  if(u.role==='artillery')continue;
  const guard=u.guardPost;
  if(u.hp<27){
   if(distance(u,guard)>20)b.aiOrder(u,guard,'retreat');
   continue;
  }
  const contact=nearest(u,seen,u.lodzDuty==='pursuit'?225:154);
  if(u.lodzDuty==='pursuit'){
   if(b.s.t>=75)b.aiOrder(u,contact||b.node('depot'),'attack');
  }else if(u.lodzDuty==='reserve'){
   if(op.reserveRoad)b.aiOrder(u,contact||b.node(op.reserveRoad),'attack');
  }else if(contact&&distance(u,guard)<120){
   b.aiOrder(u,contact,'attack');
  }else if(distance(u,guard)>20)b.aiOrder(u,guard,'defend');
 }
}

function muster(units,rear){
 const column=units.filter(u=>u.lodzColumn===true&&u.hp>0);
 const arrived=column.filter(u=>distance(u,rear)<=RADIUS);
 const friendly=rear.owner===FRIEND;
 return {column,arrived,friendly,ready:friendly&&arrived.length>=NEEDED,gun:friendly&&arrived.some(u=>u.role==='artillery')};
}
function tick(b){
 const {column,arrived,friendly,ready}=muster(b.s.units,b.node('rear'));
 if(ready){b.finish(true);return;}
 if(column.length<NEEDED||b.s.t>=LIMIT){b.finish(false);return;}
 if(!b.s.lodz.firstContact&&friendly&&arrived.length>=3){
  b.s.lodz.firstContact=true;b.log('接应哨来电：先头三支已经点到。其余纵队仍可沿两侧道路靠拢。');b.checkpoint();
 }
}
function status(b){
 const rear=b.node('rear'),{column,arrived,ready,gun}=muster(b.s.units,rear);
 const label='使7支原纵队同时抵达我方接应区';
 const count=Math.min(NEEDED,arrived.length);
 const failures=ready?[]:[label];
 if(column.length<NEEDED)failures.push('原纵队至少保全7支');
 if(rear.owner!==FRIEND)failures.push('接应区须由我方控制');
 return {
  objectives:[{id:'muster',label,met:ready,value:count+' / '+NEEDED+(rear.owner!==FRIEND?' · 接应区失守':''),ratio:ready?1:count/NEEDED}],
  optionalObjectives:[{id:'battery',label:'原炮队随队归建',met:gun,value:gun?'已归队':'尚未抵达',ratio:gun?1:0}],
  failures,stageLabel:ready?'突围会师':b.s.lodz.firstContact?'接应掉队部队':'原纵队向北突围',requirementsLabel:b.config.constraints
 };
}
function score(b){
 const {column,arrived,gun}=muster(b.s.units,b.node('rear'));
 return Math.min(100,60+2*column.length+Math.round(1.5*arrived.length)+(gun?10:0));
}
function validate(s,cfg){
 const op=s.lodz;
 if(cfg.eastMission!=='lodz'){if(op!==undefined)throw Error('战局出现了错误的罗兹记录');return;}
 const fail=()=>{throw Error('罗兹突围记录无效');};
 if(!op||op.version!==1||typeof op.firstContact!=='boolean'||![null,'north','south','station'].includes(op.reserveRoad))fail();
 const original=s.units.filter(u=>u.lodzColumn===true);
 if(original.length!==10||s.units.some(u=>u.lodzColumn!==undefined&&u.lodzColumn!==true))fail();
 for(let id=1;id<=10;id++){
  const unit=original.find(u=>u.id===id),role=id<=8?'infantry':id===9?'engineer':'artillery';
  if(!unit||unit.side!==FRIEND||unit.role!==role)fail();
 }
 const enemies=s.units.filter(u=>u.side===ENEMY);
 if(enemies.length!==19||enemies.some(u=>!['post','pursuit','reserve'].includes(u.lodzDuty)||
  !u.guardPost||!Number.isFinite(u.guardPost.x)||!Number.isFinite(u.guardPost.y)))fail();
 const rear=s.nodes.find(n=>n.id==='rear');
 if(!rear||s.phase==='won'&&!muster(s.units,rear).ready)fail();
}
return {createScenario,setup,choose,think,tick,status,score,validate};
});
