/* Subjects build self-government, secure a domestic mandate and negotiate with their actual master. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';const P=Game.prototype,clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
D.autonomyRules={petitionYears:3,petitionDays:1095,warDays:1460,autonomy:80,support:75,stability:60,petitionPP:150,responseDays:60,refusalDays:365,actionDays:90};
D.autonomyFocuses=[['aut_local','建立地方自治机构',120,0,0,10,6],['aut_economy','建立自主财政与产业',180,25,30,12,8],['aut_defense','建立本国国防机构',180,45,45,12,10],['aut_mandate','取得独立谈判授权',180,65,65,8,10]];
D.autonomyFocuses.forEach(([id,name,days,level,support,gain,mandate],i)=>D.focuses.push({id,name,days,requires:i?D.autonomyFocuses[i-1][0]:'unity',effect:`自治 +${gain} · 独立支持 +${mandate}；不能直接解除附属关系。`,desc:'地方机构、经济能力、军政自主和国内授权逐项建立。',reward:{},group:'autonomy',icon:'flag',autonomyStage:i,repeatable:true}));
D.worldNewsActions.push('autonomy-response');
P.ensureAutonomy=function(id){const c=this.c(id),a=c.autonomy;if(a.master===c.overlord)return a;if(a.petition?.status==='pending'){for(const n of this.s.newsFeed)if(n.status==='pending'&&n.autonomyEvent?.subject===id){n.status='read';n.choice=1;n.resolvedDay=this.s.day;this.s.newsQueue=this.s.newsQueue.filter(key=>key!==n.id);}}Object.assign(a,{master:c.overlord||null,level:c.overlord?15:0,support:c.overlord?20:0,steps:[],petition:null,refusals:0,nextPetition:0,cooldowns:{},war:null});return a;};
const signTreaty=P.signPeaceTreaty;P.signPeaceTreaty=function(...args){const r=signTreaty.apply(this,args);if(r.ok)for(const c of Object.values(this.s.countries))this.ensureAutonomy(c.id);return r;};
P.autonomyLabel=function(id){const a=this.c(id).autonomy;return !this.c(id).overlord?'独立国家':a.level>=75?'准独立自治政府':a.level>=50?'自治领':a.level>=25?'自治政府':'附属政府';};
P.tributeRate=function(id){const c=this.c(id);return c.overlord ? .15*(1-(c.autonomy?.master===c.overlord?c.autonomy.level:15)/200) : 0;};
// Keep fiscal transfers balanced as autonomy reduces the base fifteen-percent tribute.
const budget=P.budget;
P.budget=function(id=this.s.player){const r=budget.call(this,id);let incomingReduction=0,outgoingReduction=0;for(const c of Object.values(this.s.countries)){if(!c.overlord||c.surrendered)continue;const raw=c.id===id?r:budget.call(this,c.id),base=raw.income-(raw.transfersIn||0),delta=base*(.15-this.tributeRate(c.id));if(c.overlord===id)incomingReduction+=delta;if(c.id===id)outgoingReduction+=delta;}return {...r,income:r.income-incomingReduction,net:r.net-incomingReduction+outgoingReduction,transfersIn:r.transfersIn-incomingReduction,transfersOut:r.transfersOut-outgoingReduction};};
D.autonomyActions={
 institutions:{name:'建设自治机构',role:'subject',pp:40,treasury:80,level:6,support:2,relation:0},
 assembly:{name:'争取独立授权',role:'subject',pp:35,treasury:0,level:2,support:6,relation:0},
 concede:{name:'给予自治',role:'master',pp:60,treasury:100,level:10,support:-8,relation:10},
 tighten:{name:'收紧管治',role:'master',pp:50,treasury:0,level:-8,support:10,relation:-10}
};
P.autonomyActionStatus=function(actor,id,action){const c=this.c(id),a=this.ensureAutonomy(id),spec=Object.hasOwn(D.autonomyActions,action)?D.autonomyActions[action]:null,reasons=[],payer=this.s.countries[actor],remaining=Math.max(0,(a.cooldowns[action]||0)-this.s.day);
 if(!c.overlord)reasons.push('该国不是附属国');
 if(!payer||actor!==id&&actor!==c.overlord)reasons.push('无权决定该国自治事务');
 if(!spec||spec.role==='subject'&&actor!==id||spec.role==='master'&&actor!==c.overlord)reasons.push('当前身份不能执行该自治行动');
 if(c.surrendered||c.annexed||this.pendingConference(id)||c.overlord&&this.pendingConference(c.overlord))reasons.push('先恢复治理并完成和谈');
 if(remaining)reasons.push(`此行动冷却中，还需 ${remaining} 天`);
 if(spec&&payer){if(payer.pp<spec.pp)reasons.push(`政治力不足：需要 ${spec.pp}，现有 ${Math.floor(payer.pp)}`);if(payer.treasury<spec.treasury&&spec.treasury>0)reasons.push(`财政不足：需要 ${spec.treasury}，现有 ${Math.floor(payer.treasury)}`);}
 return {available:!reasons.length,reasons,remaining};
};
P.autonomyAction=function(actor,id,action){const status=this.autonomyActionStatus(actor,id,action);if(!status.available)return this.fail(status.reasons.join('；'));const a=this.c(id).autonomy,payer=this.c(actor),spec=D.autonomyActions[action];payer.pp-=spec.pp;payer.treasury-=spec.treasury;a.level=clamp(a.level+spec.level);a.support=clamp(a.support+spec.support);if(spec.relation)this.s.relations[this.relKey(actor,id)]=clamp(this.relation(actor,id)+spec.relation,-100,100);a.cooldowns[action]=this.s.day+D.autonomyRules.actionDays;return this.ok('自治与国内支持已变化，附属关系仍保留');};
P.independenceStatus=function(id,armed=false){const c=this.c(id),a=this.ensureAutonomy(id),conditions=[],age=this.s.day-(c.subjectSince??this.s.day),days=armed?1460:1095;
 const add=(key,label,met,current,required,reason,numeric=false)=>conditions.push({key,label,met,current,required,reason,numeric});
 add('subject','附属关系',!!c.overlord,c.overlord?'仍属宗主国':'独立国家','仍为附属国','当前已是独立国家');
 const governing=!(c.surrendered||c.annexed||this.pendingConference(id)||c.overlord&&this.pendingConference(c.overlord));
 add('governing','治理与和谈',governing,governing?'正常':'待恢复','双方无待处理和谈，本国未投降或被吞并','治理或和谈尚未恢复');
 add('age','自治建设时间',age>=days,Math.max(0,age)+' 天',days+' 天',`自治建设至少 ${armed?4:3} 年，还需 ${days-age} 天`,true);
 add('steps','建设国策',a.steps.length>=4,a.steps.length+' / 4 阶段','全部 4 阶段','地方机构、经济、国防、独立授权四项国策尚未全部完成',true);
 const val=n=>String(Math.floor(n*10)/10);
 add('level','自治水平',a.level>=(armed?70:80),val(a.level),String(armed?70:80),'自治水平至少 '+(armed?70:80),true);
 add('support','独立支持',a.support>=(armed?85:75),val(a.support)+'%',(armed?85:75)+'%','独立支持至少 '+(armed?85:75)+'%',true);
 add('stability','国内稳定',c.stability>=(armed?50:60),val(c.stability)+'%',(armed?50:60)+'%','稳定度至少 '+(armed?50:60),true);
 add('civil','国内战线',!c.politics.civilWar,c.politics.civilWar?'内战中':'无内战','无内战','先解决本国内战');
 add('petition','独立请求',a.petition?.status!=='pending',a.petition?.status==='pending'?'待宗主国回应':'无待回应请求','无待回应请求','独立请求等待宗主国正式回应');
 if(!armed){const wait=Math.max(0,a.nextPetition-this.s.day);add('recovery','谈判恢复期',!wait,wait?'剩余 '+wait+' 天':'可再次申请','恢复期结束','上次谈判后尚在恢复期');const wars=this.enemies(id).length;add('wars','对外战争',!wars,wars?'与 '+wars+' 国交战':'和平','本国无对外战争','请先结束本国对外战争');}
 add('pp','可用政治力',c.pp>=(armed?200:150),val(c.pp),String(armed?200:150),'政治力至少 '+(armed?200:150),true);
 if(armed){add('refusals','独立申请未获准次数',a.refusals>=2,a.refusals+' 次','至少 2 次','须有两次独立申请未获准，直接拒绝和扩大自治均计入',true);add('resources','动员军需',c.equipment>=100&&c.manpower>=30,val(c.equipment)+' 装备 / '+val(c.manpower)+'k 人力','100 装备 / 30k 人力','独立战争需要 100 装备与 30k 动员人力',true);}
 const reasons=conditions.filter(r=>!r.met).map(r=>r.reason);return {available:!reasons.length,reasons,conditions};
};
P.negotiateIndependence=function(id){const s=this.independenceStatus(id);if(!s.available)return this.fail(s.reasons.join('；'));const c=this.c(id),a=c.autonomy,master=c.overlord;c.pp-=150;a.petition={master,since:this.s.day,ready:this.s.day+60,status:'pending'};const own=this.s.player===master;this.publishNews('independence-petition-'+id+'-'+this.s.day,{title:c.short+'提出正式独立请求',place:c.name,section:'国际大事件 · 自治与独立',context:`${c.name}已经历至少三年自治建设，完成地方、经济、国防与独立授权四阶段，独立支持 ${a.support.toFixed(1)}%、自治 ${a.level.toFixed(1)}。独立并未自动生效，${this.c(master).short}必须正式回应；拒绝可能增加分离倾向。`,autonomyEvent:{subject:id,master},choices:own?[{label:'承认独立，协商和平分离',detail:'解除附属关系与贡赋，双向部队核查通行权，两年停战',action:'autonomy-response',policy:'recognize'},{label:'拒绝请求，保留宗主权',detail:'独立支持 +10，拒绝次数 +1；至少一年后可再谈，长期强硬可能引发独立战争',action:'autonomy-response',policy:'refuse'}]:[{label:'关注和平协商与地区局势',detail:'稳定 +2；不能代宗主国作决定',action:'world-report'},{label:'研究新的外交动向',detail:'政治力 +10；宗主国约 60 天后自行回应',action:'world-rebuild'}]});return this.ok('已提交独立请求，等待宗主国决定，尚未独立');};
P.respondIndependence=function(master,id,policy){const c=this.c(id),a=c.autonomy,q=a.petition;if(c.overlord!==master||q?.master!==master||q.status!=='pending')return this.fail('该独立请求已失效');if(!['recognize','refuse','autonomy'].includes(policy))return this.fail('无效回应');if(policy==='recognize'){const r=this.releaseSubject(master,id);if(!r.ok)return r;q.status='recognized';a.master=null;a.war=null;}else{q.status=policy;a.refusals++;a.nextPetition=this.s.day+365;if(policy==='refuse'){a.support=clamp(a.support+10);this.s.relations[this.relKey(master,id)]=clamp(this.relation(master,id)-15,-100,100);}else{a.level=clamp(a.level+8);a.support=clamp(a.support-15);this.reward(id,{stability:3});}}for(const n of this.s.newsFeed)if(n.status==='pending'&&n.autonomyEvent?.subject===id&&n.autonomyEvent.master===master){n.status='read';n.choice=policy==='recognize'?0:1;n.resolvedDay=this.s.day;this.s.newsQueue=this.s.newsQueue.filter(key=>key!==n.id);}
 this.publishNews('independence-response-'+id+'-'+this.s.day,{title:c.short+(policy==='recognize'?'获得和平独立':policy==='autonomy'?'获得扩大自治安排':'的独立请求被拒绝'),place:c.name,section:'独立谈判 · 后续',context:policy==='recognize'?'宗主国正式承认独立，附属关系和贡赋解除，既有国际战争仍分别处理。':policy==='autonomy'?'宗主国同意扩大自治，本次正式独立申请未获准，累计次数加一。365 天后可再次申请和平独立。':'宗主国拒绝独立请求，独立申请未获准次数加一，国内独立支持上升。附属关系保留，新的谈判或武装反抗需另满足准备条件。',choices:[{label:'关注政治协商',detail:'稳定 +2',action:'world-report'},{label:'评估安全局势',detail:'政治力 +10',action:'world-rebuild'}]});return this.ok('宗主国回应已生效');};
P.startIndependenceWar=function(id){const check=this.independenceStatus(id,true);if(!check.available)return this.fail(check.reasons.join('；'));const c=this.c(id),a=c.autonomy,master=c.overlord;c.pp-=200;c.equipment-=100;c.manpower-=30;c.overlord=null;c.faction=null;c.pendingAlignment=null;c.commander=null;c.airCommander=null;c.foreignPolicy='independent';c.routeChoice??='independent';for(const kind of ['air','navy'])for(const g of this.serviceGroups(id,kind))g.commander=null;delete this.s.truce[this.relKey(id,master)];this.s.treaties=this.s.treaties.filter(t=>!([t.a,t.b].includes(id)&&[t.a,t.b].includes(master)));a.master=null;a.war={master,since:this.s.day};a.petition=null;this.addWar(id,master);this.pruneArmyGroups();this.reconcileMilitaryAccess();this._supplyMaps=null;this.publishNews('independence-war-'+id+'-'+this.s.day,{title:c.short+'发动独立战争',place:c.name,section:'国际大事件 · 独立战争',context:`在长期自治建设、至少两次独立请求遭拒及军事动员后，${c.short}与${this.c(master).short}进入真实战争。部队保留当前位置与战损，不因解除附属关系传送；胜负与领土由实际作战、投降和和平会议决定。`,choices:[{label:'关注战区与民生',detail:'稳定 +2；战争继续',action:'world-report'},{label:'研究新的军事格局',detail:'政治力 +10；不自动加入',action:'world-rebuild'}]});return this.ok('独立战争已经爆发，需通过实际作战和谈判决定结果');};
P.autonomyAIFocuses=function(id){const a=this.ensureAutonomy(id);return ['unity',...D.autonomyFocuses.filter((_,i)=>!a.steps.includes(i)).map(f=>f[0])];};
P.processAutonomy=function(){if(this.s.day<this.s.nextAutonomyCheck)return;this.s.nextAutonomyCheck=this.s.day+30;for(const c of Object.values(this.s.countries)){if(!c.overlord||c.surrendered||c.annexed)continue;const a=this.ensureAutonomy(c.id),m=this.c(c.overlord),age=this.s.day-(c.subjectSince??this.s.day);a.support=clamp(a.support+.5+m.exhaustion*.008+(this.relation(c.id,m.id)<0?.5:0));a.level=clamp(a.level+.3+(this.enemies(c.id).length&&this.enemies(m.id).length?.3:0));
 const q=a.petition;if(q?.status==='pending'&&m.id!==this.s.player&&this.s.day>=q.ready){const ratio=this.strategicStrength(c.id)/Math.max(1,this.strategicStrength(m.id)),policy=(a.level>=90&&a.support>=85&&(m.stability<50||m.exhaustion>60||ratio>=.5))?'recognize':this.relation(c.id,m.id)>=30&&m.stability>=50?'autonomy':'refuse';this.respondIndependence(m.id,c.id,policy);continue;}
 if(c.id===this.s.player||q?.status==='pending')continue;if(a.level<85)this.autonomyAction(c.id,c.id,'institutions');if(a.support<90)this.autonomyAction(c.id,c.id,'assembly');if(this.independenceStatus(c.id).available)this.negotiateIndependence(c.id);else if(age>=1460&&this.independenceStatus(c.id,true).available&&(m.stability<45||m.exhaustion>65)&&this.strategicStrength(c.id)>=this.strategicStrength(m.id)*.55)this.startIndependenceWar(c.id);
 }};
const release=P.releaseSubject;P.releaseSubject=function(master,id){const r=release.call(this,master,id);if(r.ok&&this.c(id).autonomy){const a=this.c(id).autonomy;a.master=null;if(a.petition?.status==='pending')a.petition.status='recognized';for(const n of this.s.newsFeed)if(n.status==='pending'&&n.autonomyEvent?.subject===id){n.status='read';n.choice=0;n.resolvedDay=this.s.day;this.s.newsQueue=this.s.newsQueue.filter(x=>x!==n.id);}}return r;};
const init=P.initializeCampaign,status=P.focusStatus,newsStatus=P.newsChoiceStatus,resolve=P.resolveNews;
P.focusStatus=function(id,ref){const r=status.call(this,id,ref);if(!r.available)return r;const f=D.focuses.find(f=>f.id===ref);if(f.autonomyStage===undefined)return r;const c=this.c(id),a=this.ensureAutonomy(id),row=D.autonomyFocuses[f.autonomyStage];let reason='';if(!c.overlord)reason='仅附属国可推进自治与独立国策';else if(a.steps.includes(f.autonomyStage))reason='本次附属关系下此阶段已完成';else if(f.autonomyStage&& !a.steps.includes(f.autonomyStage-1))reason='先完成本次附属关系下的前一阶段';else if(a.level<row[3]||a.support<row[4])reason=`自治至少 ${row[3]}，独立支持至少 ${row[4]}%`;else if(c.politics.civilWar||this.pendingConference(id))reason='先恢复国内治理与完成和谈';return {available:!reason,reason};};
P.completeAutonomyFocus=function(id,f){if(f.autonomyStage===undefined)return;const c=this.c(id),a=this.ensureAutonomy(id);if(!c.overlord||a.steps.includes(f.autonomyStage))return;const row=D.autonomyFocuses[f.autonomyStage];a.steps.push(f.autonomyStage);a.level=clamp(a.level+row[5]);a.support=clamp(a.support+row[6]);};
P.newsChoiceStatus=function(item,index){const r=newsStatus.call(this,item,index);if(!r.available)return r;if(item.choices[index].action==='autonomy-response'){const e=item.autonomyEvent;if(!e||e.master!==this.s.player||this.c(e.subject).overlord!==e.master||this.c(e.subject).autonomy.petition?.status!=='pending')return {available:false,reason:'独立谈判状态已变化，请查看后续报道'};}return r;};
P.resolveNews=function(id,index){const item=this.pendingNews(),choice=item?.choices[index];const r=resolve.call(this,id,index);if(r.ok&&choice.action==='autonomy-response')this.respondIndependence(item.autonomyEvent.master,item.autonomyEvent.subject,choice.policy);return r;};
// Before 8.28.7 the stored counter covered only outright refusals.
function recoverPetitionCount(state,c){
 const a=c.autonomy;
 if(!c.overlord||a.master!==c.overlord)return;
 const prefix='independence-response-'+c.id+'-';
 const responses=new Set(),compromises=new Set();
 const dayOf=key=>{
  if(typeof key!=='string'||!key.startsWith(prefix))return null;
  const day=Number(key.slice(prefix.length));
  return Number.isInteger(day)&&key===prefix+day&&day>c.subjectSince&&day<=state.day?day:null;
 };
 // Recognition ends a tenure. Each formal response strictly within the current
 // uninterrupted tenure was therefore unsuccessful, even if its article expired.
 for(const key of Object.keys(state.newsSeen)){
  const day=dayOf(key);
  if(day!==null)responses.add(day);
 }
 for(const item of state.newsFeed){
  const day=dayOf(item.key);
  if(day===null||item.day!==day)continue;
  responses.add(day);
  if(item.title.endsWith('获得扩大自治安排'))compromises.add(day);
 }
 const petition=a.petition;
 if(petition?.status==='autonomy'&&petition.master===c.overlord&&petition.since>=c.subjectSince){
  compromises.add(a.nextPetition-D.autonomyRules.refusalDays);
 }
 a.refusals=Math.max(responses.size,a.refusals+compromises.size);
}
P.initializeCampaign=function(fresh=false){init.call(this,fresh);this.s.nextAutonomyCheck??=this.s.day+30;if(!Number.isInteger(this.s.nextAutonomyCheck)||this.s.nextAutonomyCheck<0)throw Error('存档自治评估日期无效');for(const c of Object.values(this.s.countries)){c.autonomy??={master:c.overlord||null,level:c.overlord?15:0,support:c.overlord?20:0,steps:[],petition:null,refusals:0,nextPetition:0,cooldowns:{},war:null};const a=c.autonomy;if(a.master!==null&&!D.countries[a.master]||!['level','support'].every(k=>Number.isFinite(a[k])&&a[k]>=0&&a[k]<=100)||!Array.isArray(a.steps)||new Set(a.steps).size!==a.steps.length||a.steps.some(n=>!Number.isInteger(n)||n<0||n>3)||!['refusals','nextPetition'].every(k=>Number.isInteger(a[k])&&a[k]>=0)||!a.cooldowns||Array.isArray(a.cooldowns)||Object.values(a.cooldowns).some(n=>!Number.isInteger(n)||n<0))throw Error('存档自治与独立进度无效');const q=a.petition;if(q&&(!D.countries[q.master]||!Number.isInteger(q.since)||q.since<0||q.since>this.s.day||!Number.isInteger(q.ready)||q.ready<q.since+60||!['pending','recognized','refuse','autonomy'].includes(q.status)))throw Error('存档独立请求无效');if(a.war&&(!D.countries[a.war.master]||!Number.isInteger(a.war.since)||a.war.since<0||a.war.since>this.s.day))throw Error('存档独立战争无效');}
 for(const n of this.s.newsFeed)if(n.choices.some(c=>c.action==='autonomy-response')&&(!n.autonomyEvent||!D.countries[n.autonomyEvent.subject]||!D.countries[n.autonomyEvent.master]||n.choices.some(c=>!['recognize','refuse'].includes(c.policy))))throw Error('存档独立新闻无效');
 if(this.s.autonomyReplyVersion===undefined){
  if(!fresh)for(const c of Object.values(this.s.countries))recoverPetitionCount(this.s,c);
  this.s.autonomyReplyVersion=1;
 }else if(this.s.autonomyReplyVersion!==1)throw Error('存档独立申请计数版本无效');
 return this;};
});
