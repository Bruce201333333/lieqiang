/* Diplomatic requirements, government responses and July Crisis dispatches. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,copy=x=>JSON.parse(JSON.stringify(x));
const stages={waiting:'危机尚未开始',sarajevo:'刺杀后的政府回应',diplomacy:'外交与调查', 'ultimatum-pending':'等待最后通牒回应',ultimatum:'奥匈评估是否开战',regional:'奥塞冲突与列强回应','berlin-pending':'等待德国政府决定','petersburg-pending':'等待俄国政府决定',settled:'本轮危机已结束'};
const source='https://www.bundesarchiv.de/themen-entdecken/online-entdecken/themenbeitraege/deutsche-politik-nach-dem-attentat-von-sarajevo/';
D.worldNewsActions.push('russian-war','russian-talks','ack-july','balkan-intervention','balkan-restraint');
const sarajevoContext='维也纳向贝尔格莱德施压，柏林支持奥匈，俄国则准备支援塞尔维亚。沿历史路线继续，德奥盟约和宣战条件不变，奥塞冲突将引发第一次世界大战。主动调停可以改变结局。';
const outcomeTitles={peace:'七月危机和平结束',regional:'七月危机结束：冲突未扩大',major:'七月危机升级为大国战争',changed:'七月危机未发生'};
function outcomeNotice(outcome,reason){return {title:outcomeTitles[outcome],section:'七月危机结果',julyOutcome:outcome,context:reason,choices:[{label:'知道了',detail:'',action:'ack-july'}]};}
D.julyReadiness={AH:{stability:50,exhaustion:35,treasury:0,ratio:.9},DE:{stability:60,exhaustion:25,treasury:100,ratio:.9},RU:{stability:45,exhaustion:50,treasury:-150,ratio:.75}};
const row=(id,label,met,value,required,temporary=false)=>({id,label,met:!!met,value:String(value),required:String(required),temporary});
P.julyWarConditions=function(a,b){const x=this.c(a),y=this.c(b),truce=this.truceDays(a,b),conference=this.pendingConference(a)||this.pendingConference(b);return [
 row('active',`${x.short}与${y.short}仍可参战`,!x.surrendered&&!x.annexed&&!y.surrendered&&!y.annexed,[x,y].map(c=>c.short+'：'+(c.annexed?'已吞并':c.surrendered?'已投降':'仍可参战')).join('；'),'双方仍存在且未投降'),
 row('independent',`${x.short}具有独立外交权`,!x.overlord,x.overlord?this.c(x.overlord).short+'的附属国':'独立国家','宣战国独立'),
 row('opponents','双方外交关系允许开战',!this.allies(a,b)&&!this.atWar(a,b),this.atWar(a,b)?'已经交战':this.allies(a,b)?'同一阵营 / 盟友':'非盟友、尚未交战','双方非盟友且尚未交战'),
 row('policy',`${x.short}未选择武装中立`,x.foreignPolicy!=='neutral'&&x.pendingAlignment!=='neutral',x.foreignPolicy==='neutral'||x.pendingAlignment==='neutral'?'武装中立路线':'允许对外战争','没有当前或待生效中立路线'),
 row('pact','互不侵犯条约',!this.hasTreaty(a,b,'pact'),this.hasTreaty(a,b,'pact')?'有效':'无','没有有效互不侵犯条约'),
 row('truce','停战保护',!truce,truce?`剩余 ${truce} 天`:'无','没有停战保护'),
 row('restraint','国际合作承诺',!(x.diplomaticRestraintUntil>this.s.day),x.diplomaticRestraintUntil>this.s.day?`剩余 ${x.diplomaticRestraintUntil-this.s.day} 天`:'无','没有禁止主动战争的国际承诺'),
 row('conference','和谈状态',!conference,conference?'正在处理和平会议':'没有待处理会议','双方完成待处理和谈',true)
 ];};
P.crisisWarAllowed=function(a,b){return this.julyWarConditions(a,b).every(r=>r.met);};
P.julyInterventionConditions=function(country){const target=country==='DE'?'RU':'AH',rows=this.julyWarConditions(country,target);if(this.allies('DE','AH')){const pair=country==='DE'?['RU','AH']:['RU','DE'];if(!this.c(pair[1]).surrendered&&!this.c(pair[1]).annexed){const blockers=this.julyWarConditions(...pair).filter(r=>['pact','truce','conference','restraint'].includes(r.id)&&!r.met);rows.push(row('allied-protection','盟约涉及的'+this.c(pair[0]).short+'—'+this.c(pair[1]).short+'保护条件',!blockers.length,blockers.length?blockers.map(r=>r.label+'：'+r.value).join('；'):'无额外条约或和谈约束','不借盟约绕过有效条约与和谈',blockers.some(r=>r.temporary)));}}return rows;};
// The historical route overrides economic hesitation only. Never waive a treaty or a government decision.
function historicalJuly(g){
 return g.legalOwner('bosnia')==='AH'&&g.allies('DE','AH')&&!g.atWar('RU','RS')&&
  ['AH','DE','RU'].every(id=>{const c=g.c(id);return !c.surrendered&&!c.annexed&&!c.overlord&&c.foreignPolicy!=='neutral'&&c.pendingAlignment!=='neutral';})&&
  ['DE','RU'].every(id=>g.julyInterventionConditions(id).every(r=>r.met));
}
P.julyAssessment=function(country,target){const c=this.c(country),t=D.julyReadiness[country],ours=this.coalitionStrength(country),theirs=this.coalitionStrength(target),ratio=ours/Math.max(1,theirs);const rows=[...(country==='AH'?this.julyWarConditions(country,target):this.julyInterventionConditions(country)),
 row('pressure','危机升级压力',this.s.julyCrisis.pressure>=(country==='AH'?2:3),this.s.julyCrisis.pressure,country==='AH'?'至少 2':'至少 3'),
 row('stability',`${c.short}稳定度`,c.stability>=t.stability,Math.round(c.stability)+'%',`至少 ${t.stability}%`),
 row('exhaustion',`${c.short}厌战`,c.exhaustion<t.exhaustion,Math.round(c.exhaustion)+'%',`低于 ${t.exhaustion}%`),
 row('treasury',`${c.short}财政存款`,c.treasury>=t.treasury,Math.floor(c.treasury),`至少 ${t.treasury}`),
 row('strength',`${c.short}联盟实力比`,ratio>=t.ratio,ratio.toFixed(2),`至少 ${t.ratio.toFixed(2)}`)
 ];if(country==='RU')rows.push(row('serbian-interest','俄国仍将塞尔维亚视为可支持的一方',!this.atWar('RU','RS')&&!this.allies('RU','AH'),this.atWar('RU','RS')?'俄塞敌对':this.allies('RU','AH')?'俄奥已结盟':'未与塞尔维亚交战、未与奥匈结盟','俄塞非敌对且俄奥非盟友；不要求塞尔维亚加入协约国'));
 const committed=country!=='RU'&&historicalJuly(this);
 const applicable=committed?rows.filter(r=>!['stability','exhaustion','treasury','strength'].includes(r.id)):rows;
 if(committed)applicable.push(row('commitment','七月危机的军事承诺',true,'德奥盟约有效，俄国仍支持塞尔维亚','按历史路线响应，不受短期国力波动影响'));
 return {country,target,title:`${c.short}对${this.c(target).short}的战争判断`,rows:applicable,ready:applicable.every(r=>r.met),temporary:applicable.some(r=>!r.met&&r.temporary)};};
P.finishJulyCrisis=function(outcome,reason,assessments=[],report=null){
 const j=this.s.julyCrisis;
 if(j.outcome)return false;
 j.phase='settled';j.nextDay=0;j.outcome=outcome;j.endReason=reason;j.endedDay=this.s.day;j.assessments=copy(assessments);
 this.publishNews(report?.key||'july-outcome',{...outcomeNotice(outcome,reason),...report});
 return true;
};
P.beginJulyRegional=function(record){if(!record)return;const j=this.s.julyCrisis;if(j.phase==='settled'||j.regionalWarId===record.id)return;j.regionalWarId=record.id;j.regionalWarDay=record.since;j.responseUntil=this.s.day+30;j.pressure=Math.max(3,j.pressure);j.phase='regional';j.nextDay=this.s.day+4;j.outcome=null;j.endReason='';j.assessments=[];};
P.julyRegionalRecord=function(){const j=this.s.julyCrisis;return this.s.warEffort[j.regionalWarId]||null;};
P.crisisSettlement=function(reason='调停降低了危机压力，各方继续调查与谈判。',assessments=[]){
 const ended=this.finishJulyCrisis('peace',reason,assessments,{key:'july-settled',title:outcomeTitles.peace,choices:[
  {label:'推动继续外交协商',detail:'各国关系 +3',action:'diplomatic-credit'},
  {label:'保持戒备，继续国内建设',detail:'政治力 +10',action:'preparedness'}
 ]});
 if(ended)this.s.tension=Math.max(8,this.s.tension-10);
};
P.julyRegionalConclusion=function(reason,assessments){
 this.finishJulyCrisis('regional',reason,assessments,{key:'july-limited',title:outcomeTitles.regional,choices:[
  {label:'承认当前外交结果',detail:'稳定度 +2 · 紧张度 −3',action:'nonintervention'},
  {label:'保留外交与军事戒备',detail:'政治力 +15',action:'watchful'}
 ]});
};
P.processJulyCrisis=function(){const j=this.s.julyCrisis;
 if(j.phase==='waiting'&&this.s.day>=this.dayForDate('1914-06-28')){if(this.c('AH').surrendered||this.c('AH').annexed||this.c('RS').surrendered||this.c('RS').annexed||this.legalOwner('bosnia')!=='AH'){const changes=['AH','RS'].filter(id=>this.c(id).surrendered||this.c(id).annexed).map(id=>this.c(id).short+(this.c(id).annexed?'已被吞并':'已投降'));if(this.legalOwner('bosnia')!=='AH')changes.push('波斯尼亚主权已不属于奥匈');this.finishJulyCrisis('changed','刺杀事件的前提已改变。'+changes.join('，')+'，萨拉热窝事件没有引发本轮危机。');return;}
  j.phase='sarajevo';this.s.tension=Math.min(100,this.s.tension+12);this.publishNews('sarajevo',{kind:'historical',date:'1914-06-28',title:'萨拉热窝事件',section:'国际重大事件',place:'萨拉热窝 · 波斯尼亚',history:'1914 年 6 月 28 日，奥匈帝国皇储弗朗茨·斐迪南与妻子索菲在萨拉热窝遇刺身亡。塞尔维亚主权、巴尔干安全与列强承诺随即成为外交焦点。',source,context:sarajevoContext,choices:[{label:'主动调停，平息危机',detail:'危机压力下降 · 紧张度 −8 · 稳定度 +2 · 关系 +5；本轮危机将和平结束',action:'mediate'},{label:'维持强硬立场，进入最后通牒阶段',detail:'危机压力上升 · 紧张度 +8 · 政治力 +20；仍需后续政府决定',action:'firm'}]});return;}
 if(j.phase==='settled'||!j.nextDay||this.s.day<j.nextDay)return;
 if(j.phase==='diplomacy'){
  if(j.pressure<1)return this.crisisSettlement('政府选择调查与调停，危机压力不足以发出战争最后通牒。');
  const law=this.julyWarConditions('AH','RS');if(law.some(r=>!r.met)){if(law.some(r=>!r.met&&r.temporary)){j.nextDay=this.s.day+1;return;}return this.crisisSettlement('奥塞宣战条件不满足：'+law.filter(r=>!r.met).map(r=>r.label+'（'+r.value+'）').join('；'),[{title:'奥塞宣战条件',rows:law}]);}
  j.phase='ultimatum-pending';j.nextDay=0;this.publishNews('july-ultimatum',{title:'维也纳的最后通牒',section:'七月危机 · 外交号外',history:'现实历史中，奥匈在七月发出最后通牒并对塞尔维亚宣战；本局是否开战取决于政府决定和外交条件。',source,context:'俄国希望遏制奥匈在巴尔干扩张，即使塞尔维亚未结盟也可能出兵。若维也纳开战，德奥盟约仍在且外交条件允许，大战将随之爆发。',choices:this.s.player==='AH'?[{label:'批准对塞尔维亚宣战',detail:'实际宣战；俄国与德国随后分别评估列强回应',action:'austrian-war',war:['AH','RS']},{label:'接受调查，延长外交谈判',detail:'结束本轮危机 · 稳定度 +3 · 紧张度 −12',action:'austrian-talks'}]:[{label:'支持召开列强调停会议',detail:'危机压力 −3 · 紧张度 −8；本轮危机将和平结束',action:'conference'},{label:'支持强硬立场，拒绝进一步让步',detail:'危机压力 +1 · 政治力 +15；历史条件不变，奥匈将在五天后开战',action:'reject-concessions'}]});return;
 }
 if(j.phase==='ultimatum'){const assessment=this.julyAssessment('AH','RS');if(assessment.temporary){j.nextDay=this.s.day+1;return;}if(!assessment.ready)return this.crisisSettlement('奥匈决定不开战：'+assessment.rows.filter(r=>!r.met).map(r=>r.label+'（'+r.value+'；要求'+r.required+'）').join('；'),[assessment]);const r=this.declare('AH','RS',true);if(!r.ok)return this.crisisSettlement(r.message,[assessment]);this.beginJulyRegional(this.warRecord('AH','RS'));return;}
 if(j.phase!=='regional')return;
 if(this.atWar('DE','RU')||this.atWar('RU','AH')){this.finishJulyCrisis('major',(this.atWar('DE','RU')?'德国与俄国':'俄国与奥匈')+'已经交战，巴尔干危机演变为大国战争。');return;}
 if(!this.julyRegionalRecord())return this.julyRegionalConclusion('没有可核对的奥塞冲突记录，不制造新的战争。',[]);
 const de=this.julyAssessment('DE','RU'),ru=this.julyAssessment('RU','AH');
 if(this.pendingConference('AH')||this.pendingConference('DE')||this.pendingConference('RU')){j.responseUntil=Math.max(j.responseUntil,this.s.day+7);j.nextDay=this.s.day+1;return;}
 if(this.s.day>j.responseUntil)return this.julyRegionalConclusion('列强回应窗口已结束，当前局势未升级为大国战争。',[de,ru]);
 if(this.s.player==='RU'){
  const law=this.julyInterventionConditions('RU');if(law.some(r=>!r.met))return this.julyRegionalConclusion('俄国受外交条件限制：'+law.filter(r=>!r.met).map(r=>r.label+'（'+r.value+'）').join('；'),[ru]);
  j.phase='petersburg-pending';j.nextDay=0;this.publishNews('petersburg-decision',{title:'俄国对巴尔干危机的决定',section:'政府抉择',context:'奥塞冲突已发生。即使塞尔维亚迅速战败，这次外交危机仍在列强回应窗口内；由你决定俄国是否介入。',choices:[{label:'对奥匈宣战，介入巴尔干冲突',detail:'俄国实际向奥匈宣战；现有盟约决定参战范围',action:'russian-war',war:['RU','AH']},{label:'保持克制，不扩大冲突',detail:'稳定度 +2；保留已有战争与条约',action:'russian-talks'}]});return;
 }
 if(this.s.player==='DE'&&this.allies('DE','AH')){
  const law=this.julyInterventionConditions('DE');if(law.some(r=>!r.met))return this.julyRegionalConclusion('德国受外交条件限制：'+law.filter(r=>!r.met).map(r=>r.label+'（'+r.value+'）').join('；'),[de,ru]);
  j.phase='berlin-pending';j.nextDay=0;this.publishNews('berlin-decision',{title:'柏林的最后决定',section:'欧洲危机 · 政府抉择',history:'现实历史中，俄国动员与德国最后通牒使危机升级；本局由政府选择与实际条约决定。',source,context:'奥塞冲突已发生。德国可决定是否把危机扩大为对俄战争。塞尔维亚迅速战败不会自动取消已经发生的外交危机。',choices:[{label:'批准对俄宣战，履行军事承诺',detail:'德国实际向俄国宣战，现有盟约决定列强参战',action:'german-war',war:['DE','RU']},{label:'拒绝扩大冲突，继续外交谈判',detail:'保持当前战争边界 · 稳定度 +2 · 关系 +3 · 紧张度 −10',action:'limit-war'}]});return;
 }
 if(this.allies('DE','AH')&&de.ready){const r=this.declare('DE','RU',true);if(r.ok){this.finishJulyCrisis('major','德国向俄国宣战，德奥盟约生效。第一次世界大战爆发。',[de,ru]);return;}}
 if(ru.ready){const r=this.declare('RU','AH',true);if(r.ok){this.finishJulyCrisis('major','俄国决定介入奥塞冲突，对奥匈宣战；塞尔维亚无需预先加入协约国。',[de,ru]);return;}}
 const decisions=[de,ru].map(a=>{
  if(a.country==='DE'&&!this.allies('DE','AH'))return '德国与奥匈没有盟约';
  const missing=a.rows.find(r=>!r.met);
  return missing?this.c(a.country).short+'未介入（'+missing.label+'：'+missing.value+'，要求'+missing.required+'）':this.c(a.country).short+'没有宣战';
 });
 this.julyRegionalConclusion(decisions.join('；')+'。本轮列强回应结束。',[de,ru]);
};
P.julyCrisisOverview=function(){const j=this.s.julyCrisis,terminal=j.phase==='settled',major=j.outcome==='major',peace=j.outcome==='peace',pending={sarajevo:'sarajevo','ultimatum-pending':'july-ultimatum','berlin-pending':'berlin-decision','petersburg-pending':'petersburg-decision'}[j.phase],story=this.s.newsFeed.find(n=>n.key===pending&&n.status==='pending');let assessments=[];
 if(terminal)assessments=copy(j.assessments||[]);else if(j.phase==='waiting')assessments=[{title:'刺杀危机的历史前提',rows:[row('states','奥匈与塞尔维亚仍存在',!this.c('AH').surrendered&&!this.c('AH').annexed&&!this.c('RS').surrendered&&!this.c('RS').annexed,this.c('RS').annexed||this.c('RS').surrendered?'塞尔维亚已经退出':this.c('AH').annexed||this.c('AH').surrendered?'奥匈已经退出':'双方仍存在','双方存在且未投降'),row('bosnia','波斯尼亚主权',this.legalOwner('bosnia')==='AH',this.c(this.legalOwner('bosnia')).short,'奥匈拥有合法主权')]}];else if(['diplomacy','ultimatum','ultimatum-pending'].includes(j.phase))assessments=[j.phase==='ultimatum'?this.julyAssessment('AH','RS'):{title:'奥塞宣战条件',rows:[...(j.phase==='diplomacy'?[row('pressure','进入最后通牒的危机压力',j.pressure>=1,j.pressure,'至少 1')]:[]),...this.julyWarConditions('AH','RS')]}];else if(['regional','berlin-pending','petersburg-pending'].includes(j.phase))assessments=[this.julyAssessment('DE','RU'),this.julyAssessment('RU','AH')];
 assessments=assessments.map(a=>a.country===this.s.player&&!terminal?{...a,title:this.c(a.country).short+'政府的宣战条件（由你决定）',rows:a.country==='AH'?this.julyWarConditions(a.country,a.target):this.julyInterventionConditions(a.country)}:a);
 const temporary=assessments.flatMap(a=>a.rows).filter(r=>!r.met&&r.temporary),nextDay=j.phase==='waiting'?this.dayForDate('1914-06-28'):j.nextDay,daysRemaining=Math.max(0,nextDay-this.s.day);let status=terminal?(major?'已升级为大国战争':peace?'已和平结束':j.outcome==='regional'?'列强回应已结束':'历史条件已改变'):story?'等待政府回应':temporary.length?'等待和谈完成':'等待后续评估';
 let summary=terminal?j.endReason:story?(story.id===this.pendingNews()?.id?'请处理当前危机新闻；时间不会代替政府作出选择。':'危机新闻已送达，请先处理排在前面的头条。'):temporary.length?'先完成待处理和平会议，再继续评估；不会因塞尔维亚迅速投降而静默取消危机。':j.phase==='waiting'?'事件到来前可以继续发展；触发仍要求奥匈、塞尔维亚及波斯尼亚的历史前提存在。':j.phase==='regional'?'奥塞冲突已记录；等待列强回应。塞尔维亚战败不会删除这次冲突的外交后果。':'推进到下次评估日期，政府会按下方真实条件处理后续。';
 const stageIndex=j.phase==='waiting'?0:j.phase==='sarajevo'?0:j.phase==='diplomacy'?1:['ultimatum','ultimatum-pending'].includes(j.phase)?2:terminal?4:3;
 return {phase:j.phase,title:stages[j.phase],status,summary,terminal,nextDay,daysRemaining,pressure:j.pressure,pendingNewsId:story?.id,regionalWarDay:j.regionalWarDay,responseUntil:j.responseUntil,steps:['刺杀与回应','外交调查','最后通牒','区域冲突与列强回应','本轮结果'].map((label,i)=>({label,state:i<stageIndex?'done':i===stageIndex?'current':'future'})),assessments,assessedDay:terminal?j.endedDay:null};
};
// A response to an actual Ottoman declaration, independent of the Sarajevo event chain.
const balkanCountries=new Set(['RS','BG','RO','GR','AL']);
const balkanInterest='俄国把巴尔干视为黑海出口的屏障，力图阻止奥斯曼向北扩张。即使当地国家未结盟，俄国也可单独出兵。';
P.balkanWarning=function(attacker,target){
 if(this.s.historical||attacker!=='OT'||!balkanCountries.has(target)||this.atWar('OT',target)||this.allies('OT',target)||this.c(target).annexed||this.c(target).surrendered||this.c('RU').annexed||this.c('RU').surrendered||this.atWar('RU','OT'))return '';
 if(this.allies('RU',target))return '潜在风险：俄国可能依盟约支援'+this.c(target).short+'，对奥斯曼参战。';
 const blocker=interventionBlocker(this,target);
 return '潜在风险：俄国可能参战，支援'+this.c(target).short+'。'+balkanInterest+
  (blocker?' 目前受限于'+blocker+'。':'')+' 宣战当天按条约、俄国内政和双方实力重新判断。';
};
function interventionBlocker(g,target,notice){
 if(!balkanCountries.has(target)||(notice&&notice.key!=='declaration-'+g.warRecord('OT',target)?.id))return '原来的入侵战争已经结束';
 if(g.c(target).surrendered||g.c(target).annexed||g.pendingConference(target))return '受援国已投降或正在和谈';
 if(g.atWar('RU',target))return '俄国正与受援国交战';
 if(g.s.day<g.s.peaceUntil||g.c('RU').neutralUntil>g.s.day)return '仍在和平或中立保护期内';
 if(g.c('RU').politics?.civilWar)return '俄国内战尚未结束';
 const blocked=g.julyWarConditions('RU','OT').find(condition=>!condition.met);
 return blocked?blocked.label+'（'+blocked.value+'）':'';
}
function intervene(g,target){
 g.addWar('RU','OT');
 g.s.treaties=g.s.treaties.filter(t=>!g.atWar(t.a,t.b));
 g.s.tension=Math.min(100,g.s.tension+8);
 g.reconcileMilitaryAccess();
 g.log('war',g.c('RU').short+'出兵支援'+g.c(target).short+'，已与'+g.c('OT').short+'交战。');
}
function reportBalkanResponse(g,target){
 const war=g.warRecord('OT',target);
 const notice=war&&g.s.newsFeed.find(item=>item.key==='declaration-'+war.id);
 if(!notice||g.atWar('RU','OT'))return;
 const ru=g.c('RU'),defender=g.c(target).short;
 notice.context+=' '+balkanInterest;
 notice.history='19 世纪巴尔干危机曾引发俄奥斯曼战争。本次回应依据沙盒局势推演。';
 if(g.s.player==='RU'){
  notice.balkanDefender=target;
  notice.context+=' '+defender+'请求俄国支援。政府可单独参战，或拒绝出兵。';
  notice.choices=[
   {label:'出兵支援'+defender,detail:'俄国加入防御一方，与奥斯曼交战；紧张度 +8。',action:'balkan-intervention'},
   {label:'拒绝出兵',detail:'俄国保持现有外交立场。',action:'balkan-restraint'}
  ];
  return;
 }
 const thresholds=D.julyReadiness.RU;
 const blocker=interventionBlocker(g,target,notice);
 const ready=ru.stability>=thresholds.stability&&ru.exhaustion<thresholds.exhaustion&&ru.treasury>=thresholds.treasury&&
  g.coalitionStrength('RU')>=thresholds.ratio*Math.max(1,g.coalitionStrength('OT'));
 if(blocker||!ready){notice.context+=' '+ru.short+'决定暂不介入。原因是'+(blocker||'国内动员条件或相对军力不足')+'。';return;}
 intervene(g,target);
 notice.context+=' '+ru.short+'已应援'+defender+'，与奥斯曼进入战争状态。';
}
const declare=P.declare,resolve=P.resolveNews,init=P.initializeCampaign,status=P.newsChoiceStatus;
P.newsChoiceStatus=function(item,index){const r=status.call(this,item,index),action=item?.choices[index]?.action;if(action==='balkan-intervention'){
 const reason=this.s.player==='RU'?interventionBlocker(this,item.balkanDefender,item):'仅限俄国政府答复';
 return {available:!reason,reason};
 }if(r.available&&['german-war','russian-war'].includes(action)){const rows=this.julyInterventionConditions(action==='german-war'?'DE':'RU').filter(r=>!r.met);if(rows.length)return {available:false,reason:rows.map(r=>r.label+'（'+r.value+'）').join('；')};}return r;};
P.declare=function(a,b,...args){const result=declare.call(this,a,b,...args),j=this.s.julyCrisis;if(result.ok&&!result.pending&&!this.s.historical&&a==='OT'&&balkanCountries.has(b))reportBalkanResponse(this,b);
 if(result.ok&&j&&a==='AH'&&b==='RS'&&this.s.day>=this.dayForDate('1914-06-28')&&this.s.day<=this.dayForDate('1914-09-01')){const record=this.warRecord(a,b);if(record)this.beginJulyRegional(record);}return result;};
P.resolveNews=function(id,index){const item=this.pendingNews(),action=item?.id===id?item.choices[index]?.action:null,regionalNext=this.s.julyCrisis.nextDay,result=resolve.call(this,id,index);if(!result.ok)return result;const j=this.s.julyCrisis;
 if(action==='balkan-intervention')intervene(this,item.balkanDefender);
 if(['mediate','firm'].includes(action)&&this.julyRegionalRecord()){j.phase='regional';j.nextDay=Math.max(this.s.day+1,regionalNext||this.s.day+4);}
 if(action==='austrian-war'){const record=this.warRecord('AH','RS');if(record)this.beginJulyRegional(record);}
 if(action==='austrian-talks')this.finishJulyCrisis('peace','奥匈政府选择接受调查与继续谈判，本轮危机已和平结束。');
 if(action==='german-war')this.finishJulyCrisis('major','德国政府批准对俄宣战，实际参战范围按本局盟约确定。');
 if(action==='limit-war')this.finishJulyCrisis('regional','德国政府明确拒绝扩大战争，本轮升级流程已经结束，既有战争继续。');
 if(action==='russian-war'){const r=this.declare('RU','AH',true);if(r.ok)this.finishJulyCrisis('major','俄国政府决定介入，对奥匈正式宣战。');else this.finishJulyCrisis('regional',r.message);}
 if(action==='russian-talks'){this.reward(this.s.player,{stability:2});this.finishJulyCrisis('regional','俄国政府选择保持克制，本轮列强回应结束。');}
 return result;};
P.initializeCampaign=function(fresh=false){init.call(this,fresh);const j=this.s.julyCrisis,migrate=j.trackerVersion===undefined;if(j.trackerVersion!==undefined&&j.trackerVersion!==1)throw Error('存档七月危机追踪版本无效');
 if(migrate){j.trackerVersion=1;j.outcome=null;j.endReason='';j.assessments=[];j.regionalWarId=null;j.regionalWarDay=null;j.responseUntil=0;j.endedDay=null;
  const actual=Object.values(this.s.warEffort).filter(r=>r.a==='AH'&&r.b==='RS'||r.a==='RS'&&r.b==='AH').sort((a,b)=>b.since-a.since)[0];
  const oldResult=this.s.newsFeed.find(n=>['july-settled','july-limited'].includes(n.key));
  const decision=this.s.newsFeed.slice().reverse().find(n=>n.status==='read'&&['austrian-talks','limit-war','german-war','russian-talks','russian-war'].includes(n.choices[n.choice]?.action));
  if((oldResult||decision)&&j.phase==='regional'){j.phase='settled';j.nextDay=0;}
  if(!oldResult&&!decision&&['settled','regional'].includes(j.phase)&&actual&&actual.since>=this.dayForDate('1914-06-28')&&actual.since<=this.dayForDate('1914-09-01')&&actual.since<=this.s.day&&this.s.newsSeen.sarajevo&&this.s.day-actual.since<=30){
   j.regionalWarId=actual.id;j.regionalWarDay=actual.since;j.responseUntil=Math.max(actual.since+30,this.s.day+7);j.phase='regional';j.nextDay=this.s.day+1;
  }else if(j.phase==='settled'){
   const actions={'austrian-talks':'peace','limit-war':'regional','russian-talks':'regional','german-war':'major','russian-war':'major'};
   const action=decision?.choices[decision.choice].action;
   j.outcome=actions[action]||(oldResult?.key==='july-settled'?'peace':oldResult?.key==='july-limited'?'regional':this.atWar('DE','RU')||this.atWar('RU','AH')?'major':'legacy');
   j.endReason=oldResult?.context||(decision?decision.title+'：'+decision.choices[decision.choice].label+'。':j.outcome==='major'?'此存档已记录大国交战，未留下本轮危机的决定过程。':'此存档未留下本轮危机的具体判断。');
   j.endedDay=decision?.resolvedDay??oldResult?.day??null;
  }
 }
 if(![null,'peace','regional','major','changed','legacy'].includes(j.outcome)||typeof j.endReason!=='string'||!Array.isArray(j.assessments)||j.assessments.length>3||j.assessments.some(a=>!a||typeof a.title!=='string'||!Array.isArray(a.rows)||a.rows.some(r=>!r||typeof r.label!=='string'||typeof r.met!=='boolean'||typeof r.value!=='string'||typeof r.required!=='string'))||!Number.isInteger(j.responseUntil)||j.responseUntil<0||j.regionalWarId!==null&&(!this.s.warEffort[j.regionalWarId]||typeof j.regionalWarId!=='string')||j.regionalWarDay!==null&&(!Number.isInteger(j.regionalWarDay)||j.regionalWarDay<0)||j.endedDay!==null&&(!Number.isInteger(j.endedDay)||j.endedDay<0))throw Error('存档七月危机追踪数据无效');
 const oldSarajevo=this.s.newsFeed.find(n=>n.key==='sarajevo');
 if(oldSarajevo?.context==='刺杀事件本身不宣战。后续进展、等待时间和每个开战条件，可在国际新闻档案上方的「七月危机」查看。')oldSarajevo.context=sarajevoContext;
 if(j.phase==='settled'&&outcomeTitles[j.outcome]){
  const existing=this.s.newsFeed.find(n=>n.key==='july-settled'||n.key==='july-limited');
  if(existing&&!existing.julyOutcome){
   existing.julyOutcome=existing.key==='july-settled'?'peace':'regional';
   if(existing.julyOutcome===j.outcome&&j.endReason)existing.context=j.endReason.replace('，未满足的判断条件已记录在下方','');
  }else if(!existing&&!this.s.newsSeen['july-settled']&&!this.s.newsSeen['july-limited']&&j.endedDay!==null&&j.endedDay<=this.s.day){
   this.publishNews('july-outcome',outcomeNotice(j.outcome,j.endReason),j.endedDay);
  }
 }
 return this;
};
});
