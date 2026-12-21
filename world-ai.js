/* Opportunistic diplomacy, preparations and military concentration. Uses player costs and treaties. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';const P=Game.prototype;
P.strategicStrength=function(id){const c=this.c(id);if(c.surrendered)return 0;return this.units(id).reduce((n,u)=>n+u.strength/100*(.3+.7*u.org/100)*(u.supply??1)*(u.retreating?.25:1)*(u.type==='armor'?1.25*Math.min(1,(u.tanks??40)/40):1),0)+this.industry(id)*.12+this.serviceForce(id,'air',this.serviceGroups(id,'air')).power*.035+this.serviceForce(id,'navy',this.serviceGroups(id,'navy')).power*.02;};
P.coalitionStrength=function(id){return Object.values(this.s.countries).filter(c=>!c.surrendered&&this.allies(id,c.id)).reduce((n,c)=>n+this.strategicStrength(c.id),0);};
// Reassess interests rather than joining a historical side on a fixed date.
P.currentAlignment=function(id){
 const c=this.c(id);
 if(c.faction==='central'||c.faction==='entente')return c.faction;
 if(c.faction)return 'independent';
 const ruler=c.overlord?this.c(c.overlord):c;
 return ruler?.foreignPolicy==='neutral'?'neutral':null;
};
P.aiAlignmentAssessment=function(id,powers=null){
 const c=this.c(id),current=this.currentAlignment(id),blocked=id===this.s.player||c.overlord||c.surrendered||c.annexed||this.enemies(id).length||this.pendingConference(id)||c.pendingAlignment||c.focus?.id.startsWith('align_');
 if(blocked)return {available:false,current,route:current,reason:'玩家、附属身份、战争、和谈或外交转向限制',scores:{}};
 const power=key=>powers?.get(key)??this.strategicStrength(key),strength=Math.max(1,power(id)),neighbors=new Set(this.owned(id).flatMap(p=>D.provinces[p].near.map(q=>this.s.provinces[q].owner))),others=Object.values(this.s.countries).filter(n=>n.id!==id&&!n.surrendered&&!n.annexed&&!n.overlord&&this.owned(n.id).length),threats=others.filter(n=>!this.allies(id,n.id)&&(n.aiWarPlan?.target===id||neighbors.has(n.id)&&this.relation(id,n.id)<-15)),danger=threats.reduce((n,t)=>n+power(t.id)/strength*(t.aiWarPlan?.target===id?1.5:.6),0),distress=(c.stability<55?16:0)+(c.exhaustion>25?12:0)+(c.treasury<0?10:0),currentMembers=others.filter(n=>c.faction&&n.faction===c.faction),hostileAlly=currentMembers.some(n=>this.relation(id,n.id)<-25),foreignWars=currentMembers.some(n=>this.enemies(n.id).length);
 const scores={neutral:12+distress+(foreignWars?10:0)-Math.min(40,danger*16),independent:7+(strength>=others.reduce((n,t)=>n+power(t.id),0)/Math.max(1,others.length)*1.5?8:0)+(hostileAlly?8:0)-Math.min(25,danger*10)};
 for(const route of ['central','entente']){const members=others.filter(n=>n.faction===route);if(!members.length){scores[route]=-999;continue;}const relations=members.map(n=>this.relation(id,n.id)),affinity=relations.reduce((n,x)=>n+x,0)/relations.length,hostile=relations.some(n=>n<-25),threatMember=members.some(n=>threats.some(t=>t.id===n.id||this.allies(t.id,n.id))),protection=threatMember?0:Math.min(3,members.reduce((n,t)=>n+power(t.id),0)/strength)*Math.min(1,danger)*18,warRisk=members.some(n=>this.enemies(n.id).length)?16:0;scores[route]=8+affinity*.45+protection-warRisk-distress*.5-(hostile?30:0)-(threatMember?60:0);if(current!==route&&affinity<10)scores[route]-=24;}
 // An unaligned government can keep its options open or formally adopt neutrality.
 if(current)scores[current]+=12;
 const stayingScore=current?scores[current]:24-Math.min(40,danger*16);
 const route=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]||a.localeCompare(b))[0],gain=scores[route]-stayingScore,reason=route==='neutral'?'国内财政、稳定与盟友战争负担促使政府避免卷入冲突':route==='independent'?'现有盟约缺乏互信，政府寻求独立外交':danger>0?'边境威胁上升，政府寻求关系良好的强国保护':'外交关系与盟友实力变化，使政府重新选择合作伙伴';
 return {available:route!==current&&gain>=14,current,route,reason,gain,stayingScore,scores};
};
P.aiAlignmentDiplomacy=function(){
 const powers=new Map(Object.keys(this.s.countries).map(id=>[id,this.strategicStrength(id)]));
 for(const c of Object.values(this.s.countries)){
  const a=this.aiAlignmentAssessment(c.id,powers),plan=c.aiAlignmentPlan;
  if(!a.available||c.aiAlignmentCooldown>this.s.day||c.foreignPolicy&&this.s.day-c.alignmentChanged<730){c.aiAlignmentPlan=null;continue;}
  if(!plan||plan.route!==a.route){c.aiAlignmentPlan={route:a.route,since:this.s.day,ready:this.s.day+90,reason:a.reason};continue;}
  if(this.s.day<plan.ready||this.s.day<this.s.nextAIAlignmentChange||!c.completed.includes('diplomatic_review')||c.pp<100)continue;
  const previous=this.factionName(c.faction,c.id),r=this.realign(c.id,plan.route);if(!r.ok)continue;
  c.aiAlignmentPlan=null;c.aiAlignmentCooldown=this.s.day+730;this.s.nextAIAlignmentChange=this.s.day+90;
  // Neutrality and a new bloc invalidate an offensive plan made under the old alignment.
  if(c.aiWarPlan){c.justifications=c.justifications.filter(j=>j.target!==c.aiWarPlan.target);c.aiWarPlan=null;}
  this.publishNews('alignment-'+c.id+'-'+this.s.day,{title:c.short+'调整外交阵营',section:'外交动向',place:c.name,context:`${c.name}从${previous}转向${D.alignments[plan.route].name}。${plan.reason}。经过至少 90 天评估、完成外交审视并支付 100 政治力后，新路线已生效；所属附属国同步调整，失去通行许可的部队按遣返规则回国。加入阵营不会自动参加成员已有的战争。`,history:'这是本战役中 AI 根据当前局势自主作出的外交决定，不是固定年份的历史入盟脚本。',choices:[{label:'保持对话，改善国际关系',detail:'与各国关系 +3；尊重本局新外交路线',action:'diplomatic-credit'},{label:'研究新的外交与安全形势',detail:'政治力 +10；不自动宣战或改变本国路线',action:'preparedness'}]});
 }
};
P.aiInvasionAssessment=function(id,target){
 const a=this.c(id),b=this.c(target);
 if(!a||!b||id===target||a.overlord||a.surrendered||a.annexed||b.surrendered||b.annexed||this.allies(id,target)||this.atWar(id,target)||
    a.foreignPolicy==='neutral'||a.pendingAlignment==='neutral'||a.neutralUntil>this.s.day||this.s.day<this.s.peaceUntil||
    this.pendingConference(id)||this.pendingConference(target)||this.hasTreaty(id,target,'pact')||this.truceDays(id,target)>0)
  return {available:false,reason:'外交、条约或和平保护限制'};
 const provinces=this.owned(id),border=provinces.some(p=>D.provinces[p].near.some(q=>this.s.provinces[q].owner===target));
 const coastal=this.owned(target).find(p=>D.provinces[p].sea);
 const ratio=this.coalitionStrength(id)/Math.max(1,this.coalitionStrength(target));
 if(!border&&!(coastal&&a.ships>=8&&ratio>1.8))return {available:false,reason:'没有相邻前线或足够的登陆能力'};
 const troops=this.units(id),org=troops.reduce((n,u)=>n+u.org,0)/Math.max(1,troops.length);
 const claim=Object.values(D.provinces).some(p=>p.owner===id&&this.legalOwner(p.id)===target),hostility=this.relation(id,target);
 const opponents=this.enemies(target),opportunity=opponents.some(e=>!this.allies(id,e));
 const allyUnderAttack=opponents.some(e=>this.allies(id,e));
 const localDispute=border&&(claim||hostility<=-25||allyUnderAttack&&hostility<25);
 const ambition=localDispute||claim||hostility<=-25||this.s.tension>=65&&border&&ratio>=1.6||this.year()>=1920&&hostility<=0&&border&&ratio>=1.7;
 const ready=a.stability>=55&&a.exhaustion<25&&a.treasury>=140&&a.equipment>=100&&a.manpower>=40&&troops.length>=4&&org>=65&&!this.enemies(id).length;
 return {available:ready&&ambition&&ratio>=(opportunity?1.2:1.35),ratio,border,localDispute,
  sea:coastal&&D.provinces[coastal].sea,reason:claim?'收复失地':allyUnderAttack?'援助交战盟友':opportunity?'利用对方多线作战':hostility<=-25?'边境敌对升级':'争夺地区优势'};
};
P.aiStrategicDiplomacy=function(){
 if(this.s.historical||this.s.day<this.s.peaceUntil||this.year()<1913)return;
 const calm=this.s.tension<(this.year()>=1920?25:50),july=this.s.julyCrisis;
 // Old archives can record a settlement without its date. Use the crisis summer as
 // their quiet-period baseline; keep any crisis still in play on its own event chain.
 const postCrisis=july?.phase==='settled'&&this.s.day-(july.endedDay??this.dayForDate('1914-09-01'))>=180;
 const eligible=assessment=>assessment.available&&(!calm||postCrisis&&assessment.localDispute);
 for(const c of Object.values(this.s.countries)){
  if(c.id===this.s.player||!c.aiWarPlan)continue;
  const plan=c.aiWarPlan,assessment=this.aiInvasionAssessment(c.id,plan.target);
  const justified=c.justifications.some(j=>j.target===plan.target&&j.expires>this.s.day);
  if(!justified||!eligible(assessment)){
   c.justifications=c.justifications.filter(j=>j.target!==plan.target);c.aiWarPlan=null;c.aiStrategicCooldown=this.s.day+180;
   this.log('diplomacy',`${c.short}重新评估战局，取消对${this.c(plan.target).short}的战争准备。`);continue;
  }
  if(plan.ready<=this.s.day&&this.s.day>=this.s.nextAIConflict){
   const result=this.declare(c.id,plan.target);
   if(result.ok&&!result.pending){
    c.aiWarPlan=null;c.aiStrategicCooldown=this.s.day+365;this.s.nextAIConflict=this.s.day+60;
    this.log('history',`${c.short}在完成战争准备后，主动对${this.c(plan.target).short}开战：${plan.reason}。`);return;
   }
  }
 }
 if(calm&&!postCrisis||this.s.day<this.s.nextAIPlanning||this.s.wars.length>24)return;
 const countries=Object.values(this.s.countries);
 if(countries.filter(c=>c.aiWarPlan).length>=(calm?1:2))return;
 if(calm){
  this.s.nextAIPlanning=this.s.day+90;
  if(this.random()>=.40)return;
 }
 const candidates=[];
 for(const c of countries){
  if(c.id===this.s.player||c.overlord||c.surrendered||c.annexed||c.aiWarPlan||c.aiStrategicCooldown>this.s.day||c.pp<75)continue;
  for(const t of countries){
   const a=this.aiInvasionAssessment(c.id,t.id);
   if(eligible(a))candidates.push({id:c.id,target:t.id,...a});
  }
 }
 candidates.sort((a,b)=>b.ratio-a.ratio||a.id.localeCompare(b.id)||a.target.localeCompare(b.target));
 const chosen=candidates[0];if(!chosen)return;
 const result=this.justify(chosen.id,chosen.target);
 if(result.ok){
  this.c(chosen.id).aiWarPlan={target:chosen.target,ready:this.s.day+90,reason:chosen.reason};
  this.s.nextAIPlanning=this.s.day+(calm?90:60);
  this.log('diplomacy',`${this.c(chosen.id).short}正在为${chosen.reason}集结军队，目标是${this.c(chosen.target).short}；战争准备需 90 天。`);
 }
};
P.aiServiceOrders=function(){for(const c of Object.values(this.s.countries)){
 if(c.id===this.s.player||c.surrendered)continue;const enemies=this.enemies(c.id),target=enemies.slice().sort((a,b)=>this.strategicStrength(b)-this.strategicStrength(a))[0]||c.aiWarPlan?.target;if(!target)continue;
 for(const kind of ['air','navy']){this.reconcileServiceGroups(c.id,kind);let groups=this.serviceGroups(c.id,kind);if(groups.length===1&&this.serviceCount(groups[0])>=12&&!groups[0].commander){const models=Object.fromEntries(Object.entries(groups[0].models).map(([id,n])=>[id,Math.floor(n*.4)]));this.createServiceGroup(c.id,c.id,kind,c.short+(kind==='air'?'前线航空集团军':'远征舰队'),groups[0].id,models);groups=this.serviceGroups(c.id,kind);for(const g of groups)if(g.commander===c.id)g.commander=null;}
 for(let i=0;i<groups.length;i++){const g=groups[i];if(g.commander===this.s.player&&c.overlord===this.s.player||c.airCommander===this.s.player&&kind==='air'||g.destination||!this.serviceCount(g))continue;
 if(kind==='air'){
  const regions=this.owned(target),score=p=>D.provinces[p].near.filter(q=>this.allies(c.id,this.s.provinces[q].owner)).length*15+this.units(c.id).filter(u=>u.province===p&&u.engaged).length*25+this.units(target).filter(u=>u.province===p).length*.5,ranked=regions.slice().sort((a,b)=>score(b)-score(a)),zone=i===0&&groups.length>1?c.capital:ranked[0]||target,mission=i===0&&groups.length>1?'superiority':'support',bases=this.availableAirBases(c.id);if(!bases.length)continue;const proposed=base=>({...g,base,destination:null,mission}),base=bases.slice().sort((a,b)=>this.airCoverage(c.id,proposed(b),zone)-this.airCoverage(c.id,proposed(a),zone)||Math.hypot(...D.provinces[a].label.map((x,j)=>x-D.provinces[D.provinces[zone]?zone:c.capital].label[j]))-Math.hypot(...D.provinces[b].label.map((x,j)=>x-D.provinces[D.provinces[zone]?zone:c.capital].label[j])))[0],coverage=this.airCoverage(c.id,proposed(base),zone);if(!coverage){g.mission='reserve';continue;}const keepBase=this.airCoverage(c.id,proposed(g.base),zone)>=coverage?g.base:base,changed=g.zone!==zone||g.mission!==mission||keepBase!==g.base;if(!changed||g.aiTaskDay!==undefined&&this.s.day-g.aiTaskDay<21&&this.airCoverage(c.id,g,g.zone)>0)continue;this.orderServiceGroup(c.id,c.id,kind,g.id,zone,mission,keepBase);
 }else{
  const coastal=this.owned(target).filter(p=>D.provinces[p].sea),seas=[...new Set(coastal.map(p=>D.provinces[p].sea))];if(!seas.length)continue;const ours=groups.filter(x=>!x.destination).reduce((n,x)=>n+this.serviceForce(c.id,kind,[x]).power,0)*(D.countries[c.id].navy||1)*(1+this.bonus(c.id,'navy')),zone=seas.sort((a,b)=>{const value=s=>coastal.filter(p=>D.provinces[p].sea===s).length*8+(this.owned(c.id).some(p=>D.provinces[p].sea===s)?12:0)-this.navalPower(target,s)/Math.max(1,ours)*4;return value(b)-value(a);})[0],hostile=enemies.reduce((n,id)=>n+this.navalPower(id,zone),0),currentHostile=enemies.reduce((n,id)=>n+this.navalPower(id,g.zone),0),home=this.homeSea(c.id),mission=Math.max(hostile,currentHostile)>ours*1.5?'port':i===0?'patrol':'blockade',destination=mission==='port'?home:zone;if(g.zone===destination&&g.mission===mission)continue;if(g.aiTaskDay!==undefined&&this.s.day-g.aiTaskDay<21&&mission!=='port')continue;this.orderServiceGroup(c.id,c.id,kind,g.id,destination,mission);
 }
 g.aiTaskDay=this.s.day;g.commander=null;
 }}
 const plan=c.aiWarPlan;if(plan&&!(c.overlord===this.s.player&&c.commander===this.s.player)){const front=this.owned(c.id).filter(p=>D.provinces[p].near.some(q=>this.s.provinces[q].owner===plan.target));let issued=0;const units=this.units(c.id),rotation=Math.floor(this.s.day/7)%Math.max(1,units.length);for(let i=0;i<units.length&&issued<4;i++){const u=units[(rotation+i)%units.length];if(u.orders.length||u.retreating||u.engaged||u.org<70||!front.length)continue;const goal=Game.operations.project(D.provinces[front[issued%front.length]].label);if(Math.hypot(u.x-goal.x,u.y-goal.y)>20&&this.commandUnits(c.id,[u.id],goal.x,goal.y).ok)issued++;}}
}};
const diplomacy=P.autodiplomacy,military=P.aiMilitary,init=P.initializeCampaign;
P.autodiplomacy=function(){diplomacy.call(this);this.aiAlignmentDiplomacy();this.aiStrategicDiplomacy();};
P.aiMilitary=function(){military.call(this);this.aiServiceOrders();};
P.initializeCampaign=function(fresh=false){init.call(this,fresh);this.s.nextAIAlignmentChange??=this.s.day;if(!Number.isInteger(this.s.nextAIAlignmentChange)||this.s.nextAIAlignmentChange<0)throw Error('存档 AI 阵营时间无效');this.s.nextAIConflict??=this.s.day;this.s.nextAIPlanning??=Math.max(this.s.day,this.s.peaceUntil);if(!Number.isInteger(this.s.nextAIConflict)||!Number.isInteger(this.s.nextAIPlanning))throw Error('存档战略时间无效');for(const c of Object.values(this.s.countries)){c.aiAlignmentPlan??=null;c.aiAlignmentCooldown??=0;const ap=c.aiAlignmentPlan;if(!Number.isInteger(c.aiAlignmentCooldown)||c.aiAlignmentCooldown<0||ap&&(!D.alignments[ap.route]||!Number.isInteger(ap.since)||ap.since<0||!Number.isInteger(ap.ready)||ap.ready<ap.since+90||typeof ap.reason!=='string'))throw Error('存档 AI 外交评估无效');c.aiWarPlan??=null;c.aiStrategicCooldown??=0;if(!Number.isInteger(c.aiStrategicCooldown)||c.aiStrategicCooldown<0||c.aiWarPlan&&(!D.countries[c.aiWarPlan.target]||!Number.isInteger(c.aiWarPlan.ready)||typeof c.aiWarPlan.reason!=='string'))throw Error('存档 AI 战争准备无效');}return this;};
});
