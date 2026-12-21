/* Sandbox government mandates and limited programmes; public support never changes a regime by itself. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
const bonus=P.bonus,tick=P.tick,init=P.initializeCampaign,economy=P.aiEconomy,government=P.setGovernment;
D.governanceRules={legitimacy:40,royalLoyalty:40,workerSupport:45,decreeLegitimacy:4,decreeStability:2};
D.governanceActions={
 royal_council:{name:'御前协商',regime:'crown',pp:40,money:0,days:0,cooldown:180,group:'royal_council',legitimacy:8,loyalty:5,description:'协调王室与军方，恢复敕令所需的政治授权。',effects:['合法性 +8','军队忠诚 +5']},
 worker_congress:{name:'全国工人代表会议',regime:'socialist',pp:40,money:0,days:0,cooldown:180,group:'worker_congress',legitimacy:8,support:4,description:'协商劳动与治理议程，争取工人代表支持。',effects:['合法性 +8','工人派支持 +4']},
 industrial_drive:{name:'工业动员',regime:'socialist',pp:40,money:80,days:90,cooldown:120,group:'labour_programme',production:.12,dailyStability:-.04,description:'集中军工生产，劳动压力持续损耗稳定。与劳动保障共用冷却。',effects:['90 天军工生产加成 +12 个百分点','每日稳定 −0.04']},
 labour_protection:{name:'劳动保障',regime:'socialist',pp:40,money:80,days:90,cooldown:120,group:'labour_programme',production:-.08,dailyStability:.04,description:'改善劳动条件与社会稳定，暂时让出部分军工产能。与工业动员共用冷却。',effects:['90 天军工生产加成 −8 个百分点','每日稳定 +0.04']}
};
const regime=c=>c.government==='soviet'?'socialist':c.government==='monarchy'?'crown':'liberal';
const fresh=()=>({active:null,cooldowns:{}});
const state=(g,id,create=false)=>g.c(id).governance||(create?(g.c(id).governance=fresh()):fresh());
const escalation=(kind,value)=>kind==='declare'||kind==='policy'&&['partial','war'].includes(value)||kind==='tax'&&value==='emergency';
function normalReasons(g,id){const c=g.c(id),reasons=[];if(g.s.historical)reasons.push('历史战役不使用国家治理行动');if(c.surrendered||c.annexed)reasons.push('国家尚未恢复正常治理');if(c.politics.civilWar)reasons.push('内战期间请先处理国内战线');if(g.pendingConference(id))reasons.push('请先完成停战谈判');return reasons;}
P.governanceAuthorization=function(id,kind,value){
 const c=this.c(id),reasons=[],consequences=[];
 if(this.s.historical||!escalation(kind,value))return {reasons,consequences};
 const r=regime(c),p=c.politics,R=D.governanceRules;if(r==='liberal')return {reasons,consequences};
 reasons.push(...normalReasons(this,id));
 if(p.legitimacy<R.legitimacy)reasons.push(`政府合法性需达到 ${R.legitimacy}，当前 ${p.legitimacy.toFixed(1)}`);
 if(r==='crown'){
  if(p.militaryLoyalty<R.royalLoyalty)reasons.push(`军队忠诚需达到 ${R.royalLoyalty}，当前 ${p.militaryLoyalty.toFixed(1)}`);
  consequences.push('敕令立即执行；成功后额外合法性 −4、稳定 −2');
 }else if(p.support.socialist<R.workerSupport)reasons.push(`工人派支持需达到 ${R.workerSupport}%，当前 ${p.support.socialist.toFixed(1)}%`);
 return {reasons,consequences};
};
P.governanceConsequences=function(id,kind,value){if(this.s.historical||!escalation(kind,value)||regime(this.c(id))!=='crown')return;const c=this.c(id);c.politics.legitimacy=clamp(c.politics.legitimacy-D.governanceRules.decreeLegitimacy);c.stability=clamp(c.stability-D.governanceRules.decreeStability);this.log('politics',`${c.short}以王室敕令执行重大决策：合法性 −4，稳定 −2。`);};
function programmeReasons(g,id,a){const reasons=normalReasons(g,id),c=g.c(id);if(c.government!==a.government||regime(c)!=='socialist')reasons.push('政府制度已经改变');if(c.politics.legitimacy<40||c.politics.support.socialist<45)reasons.push('工人代表授权不足（合法性 40、工人派支持 45%）');return reasons;}
function actionStatus(g,id,ref){const d=D.governanceActions[ref],c=g.c(id),s=state(g,id),reasons=normalReasons(g,id);if(!d)return {available:false,reasons:['未知治理行动']};if(regime(c)!==d.regime)reasons.push('当前政府不使用这一治理行动');const cooldown=Math.max(0,(s.cooldowns[d.group]||0)-g.s.day);if(cooldown)reasons.push(`还需等待 ${cooldown} 天`);if(d.days&&s.active)reasons.push('已有劳动方案正在执行');if(d.days)reasons.push(...g.governanceAuthorization(id,'policy','war').reasons.filter(x=>!reasons.includes(x)));if(c.pp<d.pp)reasons.push(`需要 ${d.pp} 政治力`);if(d.money&&c.treasury<d.money)reasons.push(`需要 ${d.money} 财政`);return {id:ref,name:d.name,description:d.description,cost:{pp:d.pp,money:d.money},available:!reasons.length,reasons,cooldown,days:d.days,effects:[...d.effects]};}
P.governanceStatus=function(id=this.s.player){
 const c=this.c(id),p=c.politics,r=regime(c),s=state(this,id),a=s.active,d=a&&D.governanceActions[a.id],problems=a?programmeReasons(this,id,a):[],running=!!a&&!problems.length&&this.s.day<=a.ends;
 const names={crown:['王室与军方','重大命令可立即颁布，但依赖合法性与军队忠诚，并消耗王室权威。'],liberal:['议会政治','重大决策经派系审议；主动宣战还须完成跨派协商。'],socialist:['工人代表与劳动治理','重大决策需要工人代表授权；军工动员与劳动保障需要取舍。']};
 const requirements=r==='crown'?['升级性决策：合法性至少 40，军队忠诚至少 40','敕令成功后额外：合法性 −4，稳定 −2']:r==='socialist'?['升级性决策与劳动方案：合法性至少 40，工人派支持至少 45%','工业动员与劳动保障同时仅一项，共用 120 天冷却']:['按各派民意折算议席，50 票通过','主动宣战须先完成一次跨派协商'];
 return {regime:r,title:names[r][0],description:names[r][1],legitimacy:p.legitimacy,loyalty:p.militaryLoyalty,support:p.support[r],requirements,active:a?{id:a.id,name:d.name,remaining:Math.max(0,a.ends-this.s.day),production:running?d.production:0,dailyStability:running?d.dailyStability:0,available:running,reasons:problems}:null,actions:Object.keys(D.governanceActions).filter(ref=>D.governanceActions[ref].regime===r).map(ref=>actionStatus(this,id,ref))};
};
P.governanceAction=function(id,ref){const check=actionStatus(this,id,ref);if(!check.available)return this.fail(check.reasons.join('；'));const c=this.c(id),p=c.politics,d=D.governanceActions[ref],s=state(this,id,true);c.pp-=d.pp;c.treasury-=d.money;s.cooldowns[d.group]=this.s.day+d.cooldown;
 if(d.days)s.active={id:ref,government:c.government,started:this.s.day,ends:this.s.day+d.days,appliedDay:this.s.day};else{p.legitimacy=clamp(p.legitimacy+(d.legitimacy||0));p.militaryLoyalty=clamp(p.militaryLoyalty+(d.loyalty||0));if(d.support)this.shiftPoliticalSupport(id,'socialist',d.support);}
 this.log('politics',`${c.short}实施${d.name}：${d.effects.join('，')}。`);return this.ok(`${d.name}${d.days?'已开始':'已完成'}`);
};
P.bonus=function(id,key){const base=bonus.call(this,id,key),c=this.c(id),a=c?.governance?.active;if(key!=='production'||this.s.historical||!a||this.s.day>a.ends||programmeReasons(this,id,a).length)return base;return base+D.governanceActions[a.id].production;};
P.processGovernance=function(){if(this.s.historical)return;for(const c of Object.values(this.s.countries)){const a=c.governance?.active;if(!a)continue;const reason=programmeReasons(this,c.id,a);if(reason.length){c.governance.active=null;this.log('politics',`${c.short}的${D.governanceActions[a.id].name}中止：${reason.join('；')}。`);continue;}if(this.s.day<=a.ends&&this.s.day>a.appliedDay){c.stability=clamp(c.stability+D.governanceActions[a.id].dailyStability);a.appliedDay=this.s.day;}if(this.s.day>=a.ends){c.governance.active=null;this.log('politics',`${c.short}的${D.governanceActions[a.id].name}已结束。`);}}};
P.aiGovernance=function(){if(this.s.historical||this.s.day%30)return;for(const c of Object.values(this.s.countries)){if(c.id===this.s.player||c.overlord||normalReasons(this,c.id).length)continue;const r=regime(c),p=c.politics;let ref=null;if(r==='crown'&&(p.legitimacy<48||p.militaryLoyalty<45))ref='royal_council';if(r==='socialist'){if(p.legitimacy<48||p.support.socialist<50)ref='worker_congress';else if(!c.governance?.active)ref=c.stability<65?'labour_protection':this.enemies(c.id).length||c.equipment<200?'industrial_drive':null;}if(ref&&actionStatus(this,c.id,ref).available)this.governanceAction(c.id,ref);}};
P.aiEconomy=function(...args){economy.apply(this,args);this.aiGovernance();};
P.tick=function(){const day=this.s.day;tick.call(this);if(this.s.day!==day)this.processGovernance();};
P.setGovernment=function(id,type){government.call(this,id,type);const c=this.c(id),a=c.governance?.active;if(!this._initializingGovernance&&a&&type!==a.government){c.governance.active=null;this.log('politics',`${c.short}的劳动方案因政府制度改变而中止。`);}};
P.initializeCampaign=function(freshStart=false){this._initializingGovernance=true;try{init.call(this,freshStart);}finally{this._initializingGovernance=false;}for(const c of Object.values(this.s.countries)){
 const s=c.governance;if(s===undefined)continue;const bad=()=>{throw Error('存档国家治理行动数据无效');},integer=n=>Number.isSafeInteger(n)&&n>=0;
 if(!s||Array.isArray(s)||!s.cooldowns||typeof s.cooldowns!=='object'||Array.isArray(s.cooldowns)||Object.entries(s.cooldowns).some(([k,v])=>!['royal_council','worker_congress','labour_programme'].includes(k)||!integer(v)||v>this.s.day+180))bad();
 const a=s.active;if(a!==null){const d=a&&D.governanceActions[a.id];if(!d?.days||a.government!=='soviet'||!integer(a.started)||a.started>this.s.day||!integer(a.ends)||a.ends!==a.started+d.days||!integer(a.appliedDay)||a.appliedDay<a.started||a.appliedDay>Math.min(this.s.day,a.ends)||s.cooldowns.labour_programme!==a.started+d.cooldown)bad();}
 }return this;};

// One optional, player-directed undertaking. Count qualifying days, never render calls.
{
 const {initializeCampaign:init,tick}=P;
 const rules=D.cabinetRules={fee:25,window:90,goal:60,cycle:120};
 const plans=D.cabinetProgrammes={
  homes:{name:'工人住宅',goal:'民用工业占比至少 65%，国库无赤字',feature:'allocation',link:'分配工业',
   story:'城郊工人挤在厂房旁的棚屋里。各市愿意出地，条件是铁厂优先供给建筑用料。',
   rewards:[{stability:7,prestige:5},{prosperity:8,money:110}]},
  reserves:{name:'前线储备',goal:'军工占比至少 55%，平均补给至少 60%',feature:'allocation',link:'分配工业',
   story:'军需处想在边境储备军械。铁路若连现役部队都供应不上，再多的出厂订单也无济于事。',
   rewards:[{equipment:360},{manpower:55,exhaustion:-4}]},
  harbours:{name:'商港复航',goal:'船坞占比至少 25%，维持至少一份贸易协定',feature:'diplomacy',link:'查看外交',
   story:'商船队愿意重开远洋航线。先找到愿意通商的伙伴，再让船厂腾出修船能力。',
   rewards:[{money:280,prestige:8},{ships:2,pp:40}]},
  schools:{name:'国立工学院',goal:'至少两项科研和一项国策同时推进',feature:'research',link:'安排科研',
   story:'工程师们提出在各省开设夜校。大学需要持续的研究经费，也需要政府给出长期方向。',
   rewards:[{pp:85,prestige:12},{prosperity:5,stability:4}]}
 };
 function conditions(g,c,id){
  const a=c.allocation;
  switch(id){
   case 'homes':return [a.civil>=65&&c.treasury>=0,'民用 '+a.civil+'% · 财政 '+Math.floor(c.treasury)];
   case 'reserves':{
    const supply=g.overallSupply(c.id);
    return [a.military>=55&&supply>=.6,'军工 '+a.military+'% · 补给 '+Math.floor(supply*100)+'%'];
   }
   case 'harbours':{
    const trades=g.activeTreaties(c.id,'trade').length;
    return [a.naval>=25&&trades>=1,'船坞 '+a.naval+'% · 贸易 '+trades+' 份'];
   }
   case 'schools':return [c.research.length>=2&&!!c.focus,'科研 '+c.research.length+' 项 · 国策'+(c.focus?'推进中':'空闲')];
  }
 }
 P.cabinetStatus=function(id=this.c().cabinet?.id){
  if(!Object.hasOwn(plans,id))return null;
  const c=this.c(),a=c.cabinet,elapsed=a?this.s.day-a.start:0;
  const blocked=!!(this.s.historical||this.s.ended||c.surrendered||c.annexed);
  const [ready,current]=conditions(this,c,id);
  const active=!!a&&elapsed<rules.window;
  const earned=!!a&&!active&&a.met>=rules.goal;
  const pending=earned&&a.choice===null;
  const wait=a?Math.max(0,rules.cycle-elapsed):0;
  const reason=blocked?'政府目前无法批准':active?'已有议程':pending?'先决定上期成果':wait?'下次会议还需 '+wait+' 天':c.pp<rules.fee?'政治力不足':'';
  return {ready:!blocked&&ready,current,blocked,active,earned,pending,wait,reason,remaining:Math.max(0,rules.window-elapsed)};
 };
 P.startCabinet=function(id){
  const status=this.cabinetStatus(id);
  if(!status||status.reason)return this.fail(status?.reason||'议程不存在');
  const c=this.c();c.pp-=rules.fee;c.cabinet={id,start:this.s.day,met:0,choice:null};
  this.log('country','内阁批准「'+plans[id].name+'」，90 天后验收。');
  return this.ok('议程已启动，次日开始考核');
 };
 P.claimCabinet=function(index){
  const c=this.c(),a=c.cabinet,status=this.cabinetStatus();
  if(!status?.pending||status.blocked||![0,1].includes(index))return this.fail('没有可分配的成果');
  this.reward(c.id,plans[a.id].rewards[index]);a.choice=index;
  c.treasury=Math.min(99999,c.treasury);c.manpower=Math.min(4000,c.manpower);c.pp=Math.min(3000,c.pp);
  this.log('country','内阁已落实「'+plans[a.id].name+'」的成果。');
  return this.ok('成果已计入国库与国家储备');
 };
 P.tick=function(){
  const day=this.s.day;
  tick.call(this);
  if(this.s.day===day||this.s.historical)return;
  const a=this.c().cabinet;
  if(!a||this.s.day-a.start>rules.window)return;
  if(this.cabinetStatus().ready)a.met++;
  if(this.s.day-a.start===rules.window)this.log('country','内阁验收「'+plans[a.id].name+'」达标 '+a.met+' 天，'+(a.met>=rules.goal?'可在指挥部选择成果。':'未能完成议程。'));
 };
 P.initializeCampaign=function(...args){
  init.apply(this,args);
  for(const c of Object.values(this.s.countries)){
   const a=c.cabinet;
   if(a===undefined)continue;
   if(!a||typeof a.id!=='string'||!Object.hasOwn(plans,a.id)||!Number.isSafeInteger(a.start)||a.start<0||a.start>this.s.day||
    !Number.isInteger(a.met)||a.met<0||a.met>Math.min(rules.window,this.s.day-a.start)||
    a.choice!==null&&(![0,1].includes(a.choice)||this.s.day-a.start<rules.window||a.met<rules.goal))throw Error('内阁议程存档无效');
  }
  return this;
 };
}
});
