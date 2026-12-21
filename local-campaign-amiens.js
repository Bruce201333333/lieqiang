/* Allied army frontage east of Amiens. All unit counts are game-scale detachments. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalCampaignAmiens=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const AXES=[
 {end:'north',mid:'lookout',y:140,nation:'AU',name:'北翼',town:'北部高地'},
 {end:'station',mid:'ford',y:350,nation:'CA',name:'中央',town:'东部铁路台地'},
 {end:'south',mid:'depot',y:560,nation:'FR',name:'南翼',town:'南部公路高地'}
];
const FRIEND='FR',ENEMY='DE',HOLD=45,LIMIT=45*60;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shape=(x,y,rx,ry)=>({x,y,rx,ry});
const site=(id,name,kind,x,y,owner)=>({id,name,kind,x,y,owner,hp:100});
function createScenario(roles){
 return {
  id:'fr-amiens-1918',title:'亚眠：百日攻势',date:'1918年8月8日',place:'亚眠以东 · 索姆河与阿夫尔河之间',
  amiens:true,missionType:'amiens-front',fieldName:'协约国联军',enemyName:'德军',enemyCountry:'DE',theatre:'法国西线',
  kindLabel:'军团级联合攻势',width:1000,height:700,cell:20,riverEnabled:false,roles,tanksAllowed:true,
  limitSec:LIMIT,secureSec:HOLD,startingSupplies:95,reserveCount:0,formationSpacing:19,
  brief:[
   '苏瓦松之后，战线的主动权正在易手。8月8日清晨，英国第四集团军和法国第一集团军由亚眠以东发起联合攻势。北部澳军、中部加军、南部法军的行动在本图压缩为三个纵队。',
   '选择两翼主攻，或让中央带动其中一翼。两路各控制一处东部目标，并在目标100范围保持3支有效步兵。其余一路至少派2支有效步兵抵达中线以东，掩护全线。保持45秒，后方集结区安全，即可完成。',
   '三个纵队已经编组，数字1、2、3可直接选择。坦克帮助穿过开阔地；村庄与铁路沿线适合步兵展开。德军有一支已在地图上的总预备队，发现突破的迹象后才决定投入方向。'
  ],
  telegram:'从炮位望出去，索姆河以南的旷野仍在晨雾中。三个军团已经就位；今天的战斗，是要把战争一步步推离亚眠。',
  constraints:'45分钟内稳住两处东部目标，每处100范围驻3支步兵；其余一路在中线以东展开2支步兵，持续45秒。仅兵力高于25%且未撤退的步兵计入阵线。集结区失守或全军不足8支兵力高于25%的步兵即失败。',
  choices:[
   {id:'amiens-sustain',name:'前送补给车队',detail:'军需+40，工程物资+20。三个纵队从原集结线出发。'},
   {id:'amiens-tempo',name:'前置装甲和先遣步兵',detail:'每路2支坦克与3支步兵前出90地图单位；每队炮兵多4发；军需−20。'}
  ],
  victoryText:'东部阵线已稳住。亚眠以东的突破打开了百日攻势，联军得以继续向前。',
  terrain:{
   towns:[shape(398,210,59,38),shape(648,380,52,39),shape(785,562,50,47),shape(194,469,51,38)],
   hills:[shape(685,100,145,54),shape(481,292,106,43),shape(802,318,96,49),shape(553,628,120,57)],
   forests:[shape(190,47,89,43),shape(538,204,45,53),shape(386,492,45,56),shape(692,672,76,25)],
   lakes:[],
   roads:[[[86,352],[224,219],[395,210],[500,140],[690,148],[820,140],[967,118]],
    [[86,352],[275,351],[497,350],[644,380],[820,350],[972,340]],
    [[86,352],[194,469],[353,563],[500,560],[684,519],[820,560],[965,583]],
    [[395,210],[497,350],[500,560]],[[690,148],[644,380],[684,519]]]
  },
  railway:[[70,302],[292,314],[465,332],[623,360],[820,350],[969,332]],
  facilities:[
   site('rear','联军集结区','base',90,350,FRIEND),
   ...AXES.map(a=>site(a.mid,a.name+'展开线',a.mid==='lookout'?'lookout':'depot',500,a.y,null)),
   ...AXES.map(a=>site(a.end,a.town,a.end==='station'?'station':'depot',820,a.y,ENEMY))
  ],
  links:AXES.flatMap(a=>[['rear',a.mid],[a.mid,a.end]]).concat([['lookout','ford'],['ford','depot']]),
  labels:[{x:110,y:588,text:'亚眠方向'},{x:566,y:70,text:'索姆河以南'},{x:723,y:478,text:'桑泰尔平原'}]
 };
}
function setup(b){
 b.s.amiens={version:1,secure:0,reserveAxis:null,reserveAt:null,firstFoothold:false};
 b.s.spares=50;b.s.trenches=[];
 for(let k=0;k<AXES.length;k++){
  const a=AXES[k],group=[];
  const add=(role,x,y)=>{const u=b.spawn(FRIEND,role,x,y);u.contingent=a.nation;group.push(u.id);return u;};
  for(let i=0;i<15;i++)add('infantry',341-(i%3)*32,a.y+(Math.floor(i/3)-2)*23);
  add('tank',376,a.y-36);add('tank',376,a.y+36);
  add('engineer',264,a.y-57);add('cavalry',292,a.y+60);add('artillery',235,a.y).ammo=18;
  b.s.groups[String(k+1)]=group;
  for(let i=0;i<12;i++){
   const x=i<5?592:i<9?697:795,y=a.y+((i<5?i:i<9?i-5:i-9)-1.5)*29;
   const u=b.spawn(ENEMY,'infantry',x,y);
   u.amiensAxis=k;u.guardPost={x,y};u.entrench=.28;
  }
  const gun=b.spawn(ENEMY,'artillery',763,a.y+45);gun.amiensAxis=k;gun.ammo=13;
  const engineer=b.spawn(ENEMY,'engineer',724,a.y-46);engineer.amiensAxis=k;engineer.guardPost={x:724,y:a.y-46};
  const horse=b.spawn(ENEMY,'cavalry',665,a.y-72);horse.amiensAxis=k;horse.guardPost={x:650,y:a.y-60};
  b.s.trenches.push({x:592,y:a.y+15,face:Math.PI,owner:ENEMY});
 }
 for(let i=0;i<7;i++){
  const u=b.spawn(ENEMY,i<6?'infantry':'cavalry',906+i%3*22,281+Math.floor(i/3)*56);
  u.amiensReserve=true;u.entrench=0;
 }
}
function choose(b,id){
 if(id==='amiens-sustain'){b.s.supplies+=40;b.s.spares+=20;}
 if(id==='amiens-tempo'){
  b.s.supplies-=20;
  for(const a of AXES){
   const units=b.units(FRIEND).filter(u=>u.contingent===a.nation);
   for(const u of [...units.filter(v=>v.role==='tank'),...units.filter(v=>v.role==='infantry').slice(0,3)])u.x+=90;
   for(const u of units.filter(v=>v.role==='artillery'))u.ammo=Math.min(40,u.ammo+4);
  }
 }
}
function nearest(u,candidates,r){
 let nearest=null;
 for(const c of candidates){const d=distance(u,c);if(d<r){nearest=c;r=d;}}
 return nearest;
}
function think(b){
 const op=b.s.amiens,seen=b.seen(ENEMY);
 if(op.reserveAxis===null){
  const pressure=AXES.map(a=>seen.filter(u=>u.x>=560&&Math.abs(u.y-a.y)<102&&u.role!=='artillery').length);
  const largest=Math.max(...pressure);
  if(largest>=3){op.reserveAxis=pressure.indexOf(largest);op.reserveAt=b.s.t;}
 }
 for(const u of b.units(ENEMY)){
  if(u.role==='artillery')continue;
  if(u.amiensReserve&&op.reserveAxis===null)continue;
  const a=AXES[u.amiensReserve?op.reserveAxis:u.amiensAxis];
  if(u.hp<28){b.aiOrder(u,{x:962,y:a.y},'retreat');continue;}
  if(u.amiensReserve){
   const target=nearest(u,seen.filter(v=>Math.abs(v.y-a.y)<120),175);
   b.aiOrder(u,target||b.node(a.mid),'attack');continue;
  }
  const target=nearest(u,seen,u.role==='cavalry'?170:119);
  if(target&&distance(u,u.guardPost)<110)b.aiOrder(u,target,'attack');
  else if(distance(u,u.guardPost)>19)b.aiOrder(u,u.guardPost,'defend');
 }
}
function frontage(b){
 const own=b.units(FRIEND).filter(u=>u.role==='infantry'&&u.hp>25&&u.mode!=='retreat');
 return AXES.map(a=>{
  const node=b.node(a.end),present=own.filter(u=>distance(u,node)<=100).length;
  const cover=own.filter(u=>u.x>=500&&Math.abs(u.y-a.y)<=100).length;
  return {a,present,cover,held:node.owner===FRIEND&&present>=3};
 });
}
function ready(front){return front.filter(x=>x.held).length>=2&&front.every(x=>x.cover>=2);}
function tick(b,dt){
 if(b.node('rear').owner!==FRIEND||b.units(FRIEND).filter(u=>u.role==='infantry'&&u.hp>25).length<8){b.finish(false);return;}
 const op=b.s.amiens,front=frontage(b);
 op.secure=ready(front)?Math.min(HOLD,op.secure+dt):0;
 if(!op.firstFoothold&&front.some(x=>x.held)){
  op.firstFoothold=true;b.checkpoint();
  b.log('前方已立住第一个阵脚。纵队进展已记入检查点。');
 }
 if(op.secure>=HOLD)b.finish(true);
 else if(b.s.t>=LIMIT)b.finish(false);
}
function status(b){
 const front=frontage(b),op=b.s.amiens,held=front.filter(x=>x.held).length,covered=front.filter(x=>x.cover>=2).length;
 const goals=[
  {id:'east-line',label:'稳住至少两处东部目标',met:held>=2,value:Math.min(held,2)+' / 2',ratio:Math.min(1,held/2)},
  {id:'front',label:'三路都有步兵展开',met:covered===3,value:covered+' / 3',ratio:covered/3},
  {id:'consolidate',label:'保持整条阵线45秒',met:op.secure>=HOLD,value:Math.floor(op.secure)+' / '+HOLD+'秒',ratio:op.secure/HOLD}
 ];
 const failures=goals.filter(g=>!g.met).map(g=>g.label);
 if(b.node('rear').owner!==FRIEND)failures.push('守住联军集结区');
 if(b.units(FRIEND).filter(u=>u.role==='infantry'&&u.hp>25).length<8)failures.push('保留至少8支有效步兵');
 if(b.s.t>=LIMIT&&b.s.phase!=='won')failures.push('45分钟内完成');
 return {objectives:goals,failures,stageLabel:b.s.phase==='won'?'完成首日推进':op.secure?'巩固联合阵线':held?'接应邻翼':'三个纵队向东展开',
  requirementsLabel:front.map(x=>x.a.name+'：'+(x.held?'已稳住':x.cover>=2?'已展开':'待展开')).join(' · '),
  optionalObjectives:[{id:'all-three',label:'三路都稳住东部目标',met:held===3,value:held+' / 3',ratio:held/3}]};
}
function score(b){return Math.min(100,60+Math.round(30*b.units(FRIEND).length/b.s.units.filter(u=>u.side===FRIEND).length)+(frontage(b).every(x=>x.held)?10:0));}
function validate(s,cfg){
 const op=s.amiens,fail=()=>{throw Error('亚眠联合战役数据无效');};
 if(!cfg.amiens){if(op!==undefined)fail();return true;}
 if(!op||op.version!==1||typeof op.firstFoothold!=='boolean'||!Number.isFinite(op.secure)||op.secure<0||op.secure>HOLD||
  (op.reserveAxis===null?op.reserveAt!==null:!Number.isInteger(op.reserveAxis)||op.reserveAxis<0||op.reserveAxis>=3||
   !Number.isFinite(op.reserveAt)||op.reserveAt<0||op.reserveAt>s.t))fail();
 const de=s.units.filter(u=>u.side===ENEMY);
 if(de.length!==52||de.filter(u=>u.amiensReserve===true).length!==7||
  de.some(u=>u.amiensReserve!==true&&(!Number.isInteger(u.amiensAxis)||!AXES[u.amiensAxis]||
   u.role!=='artillery'&&(!u.guardPost||!Number.isFinite(u.guardPost.x)||!Number.isFinite(u.guardPost.y))))||
  AXES.some(a=>s.units.filter(u=>u.side===FRIEND&&u.contingent===a.nation).length!==20)||
  s.phase==='won'&&op.secure!==HOLD)fail();
 return true;
}
return {createScenario,setup,choose,think,tick,status,score,validate};
});
