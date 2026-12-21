/* Sandbox national legislation. Combat orders and scripted defensive treaties remain immediate. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)),clone=o=>JSON.parse(JSON.stringify(o));
const governments=['republic','constitutional','provisional'],currents=['crown','liberal','socialist'];
const declare=P.declare,policy=P.setPolicy,budget=P.budget,tick=P.tick,init=P.initializeCampaign,government=P.setGovernment;
D.taxPolicies={normal:{name:'常规税收',multiplier:1,cost:0,stabilityPerDay:0},emergency:{name:'紧急附加税',multiplier:1.2,cost:30,stabilityPerDay:-.02}};
D.parliamentRules={threshold:50,lobbyCost:25,lobbyBonus:12,lobbyStabilityCost:2,campaignCost:18,campaignMoney:80,campaignDays:7,campaignBonus:10,campaignLimit:3,rejectionCooldown:30,taxCooldown:90,historyLimit:12};
const fresh=()=>({nextId:1,active:null,history:[],cooldowns:{},tax:'normal',taxChanged:-999});
const state=(g,id,create=false)=>g.c(id).parliament||(create?(g.c(id).parliament=fresh()):fresh());
const valid=(kind,value)=>kind==='declare'?!!D.countries[value]:kind==='policy'?!!D.policies[value]:kind==='tax'?!!D.taxPolicies[value]:false;
const title=(g,kind,value)=>kind==='declare'?`对${g.c(value)?.short||value}宣战`:kind==='policy'?D.policies[value]?.name||'经济动员':D.taxPolicies[value]?.name||'税收调整';
const key=(kind,value)=>`${kind}:${value}`;
P.requiresParliament=function(id=this.s.player){return !this.s.historical&&governments.includes(this.c(id)?.government);};
function votes(g,id,kind,value,lobbied=false,campaignEnds=[]){
 const c=g.c(id),war=g.enemies(id).length>0,threat=g.s.tension>=60||kind==='declare'&&D.countries[value]&&g.enemies(value).some(e=>g.allies(id,e));
 let rates=kind==='declare'?[78,42,14]:kind==='tax'?(value==='emergency'?[42,52,35]:[68,78,84]):value==='civil'?[35,80,85]:value==='partial'?[72,63,40]:[80,48,23];
 let adjustment=kind==='declare'?(threat?20:0)-c.exhaustion*.3:kind==='tax'&&value==='emergency'?(war?18:c.treasury<0?15:0):kind==='policy'&&value!=='civil'?(war?12:0)-c.exhaustion*.15:0;
 const factions=currents.map((f,i)=>{const seats=c.politics.support[f],approval=clamp(rates[i]+adjustment);return {id:f,name:D.politicalCurrents[f].name,seats,approval,votes:seats*approval/100};});
 const base=factions.reduce((n,f)=>n+f.votes,0),campaignCompleted=campaignEnds.filter(day=>day<=g.s.day).length;
 const negotiated=base+(lobbied?D.parliamentRules.lobbyBonus:0),bonus=D.parliamentRules.campaignBonus;
 return {factions,support:clamp(negotiated+campaignCompleted*bonus),baseSupport:base,campaignCompleted,projectedSupport:clamp(negotiated+campaignEnds.length*bonus)};
}
const voteDay=a=>Math.max(a.ends,a.campaignEnds?.at(-1)||0);
const activeVotes=(g,id,a)=>votes(g,id,a.kind,a.value,a.lobbied,a.campaignEnds);
function negotiation(g,id,kind,lobbied=false,ends=null){const required=g.requiresParliament(id)&&kind==='declare',pending=required&&!lobbied;return {negotiationRequired:required,negotiationPending:pending,awaitingNegotiation:pending&&ends!==null&&g.s.day>=ends,negotiationNote:required?'宣战必须先完成一次跨派协商，再按当日票数表决；协商不保证通过。':''};}
function eligibility(g,id,kind,value){
 const c=g.c(id),reasons=[],war=g.enemies(id).length>0,s=state(g,id);
 if(!valid(kind,value))return {cost:0,reasons:['未知国家议案']};
 if(c.surrendered||c.annexed)reasons.push('停止正常治理期间不能调整国家政策');
 if(c.politics.civilWar)reasons.push('国内战争期间无法举行议会表决');
 const cost=kind==='declare'?40:kind==='policy'?(value==='civil'?0:value==='partial'?35:60):D.taxPolicies[value].cost;
 if(c.pp<cost)reasons.push(`需要 ${cost} 政治力，表决通过时支付`);
 if(kind==='declare'){
  const target=g.c(value);
  if(id===value||g.allies(id,value))reasons.push('不能向本国或盟友宣战');
  if(g.atWar(id,value))reasons.push('双方已经处于战争状态');
  if(target.surrendered||target.annexed)reasons.push('目标已停止抵抗');
  if(c.overlord)reasons.push('附属国不能独立宣战');
  if(g.pendingConference(id)||g.pendingConference(value))reasons.push('请先完成正在进行的停战谈判');
  if(g.s.day<g.s.peaceUntil)reasons.push('当前处于和平建设保护期');
  if(g.hasTreaty(id,value,'pact')||g.truceDays(id,value)>0)reasons.push('条约保护期内不能宣战');
  if(c.diplomaticRestraintUntil>g.s.day)reasons.push('国际合作承诺期间不能主动宣战');
  if(!c.justifications.some(j=>j.target===value&&j.ready<=g.s.day&&j.expires>g.s.day))reasons.push('请先完成 90 天战争准备');
 }else if(kind==='policy'){
  if(c.policy===value)reasons.push('当前已实行这一政策');
  if(g.s.day-c.policyChanged<90)reasons.push('经济政策调整至少间隔 90 天');
  if(value==='partial'&&g.s.tension<30&&!war)reasons.push('世界紧张度达到 30% 或参战后可有限动员');
  if(value==='war'&&g.s.tension<75&&!war)reasons.push('参战或紧张度达到 75% 后可实行战时经济');
 }else{
  if(s.tax===value)reasons.push('当前已实行这一税收政策');
  if(g.s.day-s.taxChanged<D.parliamentRules.taxCooldown)reasons.push('税收调整至少间隔 90 天');
 }
 reasons.push(...(g.governanceAuthorization?.(id,kind,value)?.reasons||[]));
 return {cost,reasons};
}
P.parliamentPreview=function(id=this.s.player,kind,value){
 const required=this.requiresParliament(id),s=state(this,id),check=eligibility(this,id,kind,value),v=votes(this,id,kind,value),reasons=[...check.reasons];
 if(this.s.historical)reasons.push('历史战役不使用国家议会与税收制度');
 if(required&&s.active)reasons.push('请先处理当前议案');
 const until=s.cooldowns[key(kind,value)]||0;if(required&&until>this.s.day)reasons.push(`同一议案还需等待 ${until-this.s.day} 天`);
 return {kind,value,title:title(this,kind,value),required,available:!reasons.length,reasons,reason:reasons.join('；'),days:required?(v.support>=70?7:v.support>=55?14:21):0,cost:check.cost,...v,...D.parliamentRules,...negotiation(this,id,kind),consequences:this.governanceAuthorization?.(id,kind,value)?.consequences||[]};
};
P.parliamentStatus=function(id=this.s.player){
 const c=this.c(id),s=state(this,id),a=s.active;let active=null;
 if(a){const v=activeVotes(this,id,a),check=eligibility(this,id,a.kind,a.value),ends=voteDay(a),campaigns=a.campaignEnds?.length||0;let lobbyReason=a.lobbied?'本议案已经协商过':c.pp<D.parliamentRules.lobbyCost?'需要 25 政治力':c.stability<12?'稳定度不足以承担协商让步':!this.requiresParliament(id)?'政府已不实行议会制':'';
  const r=D.parliamentRules;
  const campaignReason=!this.requiresParliament(id)||c.government!==a.government||c.surrendered||c.annexed||c.politics.civilWar?'当前国家状态无法宣传':campaigns>=r.campaignLimit?'本议案的宣传已达上限':c.pp<r.campaignCost+check.cost?'政治力不足，须留出表决通过后的执行费用':c.treasury<r.campaignMoney?'财政不足':'';
  active={...clone(a),title:title(this,a.kind,a.value),voteDay:ends,remaining:Math.max(0,ends-this.s.day),...v,cost:check.cost,...r,canLobby:!lobbyReason,lobbyReason,campaigns,canCampaign:!campaignReason,campaignReason,executionReasons:check.reasons,...negotiation(this,id,a.kind,a.lobbied,ends)};}
 const tax=D.taxPolicies[s.tax];return {required:this.requiresParliament(id),government:c.government,governmentLabel:this.governmentSummary(id),factions:currents.map(f=>({id:f,name:D.politicalCurrents[f].name,seats:c.politics.support[f]})),active,history:s.history.map(h=>({...clone(h),title:title(this,h.kind,h.value)})),tax:s.tax,taxChanged:s.taxChanged,taxMultiplier:tax.multiplier,taxStabilityPerDay:tax.stabilityPerDay};
};
function applyTax(g,id,value){const check=eligibility(g,id,'tax',value);if(check.reasons.length)return g.fail(check.reasons.join('；'));const c=g.c(id),s=state(g,id,true);c.pp-=check.cost;s.tax=value;s.taxChanged=g.s.day;g.log('country',`${c.short}实行${D.taxPolicies[value].name}。`);return g.ok(`已实行${D.taxPolicies[value].name}`);}
function execute(g,id,kind,value){const reasons=g.governanceAuthorization?.(id,kind,value)?.reasons||[];if(reasons.length)return g.fail(reasons.join('；'));const result=kind==='declare'?declare.call(g,id,value,false):kind==='policy'?policy.call(g,id,value):applyTax(g,id,value);if(result.ok)g.governanceConsequences?.(id,kind,value);return result;}
P.parliamentProposal=function(id,kind,value){
 const p=this.parliamentPreview(id,kind,value);if(!p.available)return this.fail(p.reason);
 if(!p.required)return execute(this,id,kind,value);
 const s=state(this,id,true);s.cooldowns=Object.fromEntries(Object.entries(s.cooldowns).filter(([,day])=>day>this.s.day));
 s.active={id:s.nextId++,kind,value,started:this.s.day,ends:this.s.day+p.days,lobbied:false,government:this.c(id).government};
 this.log('country',`${this.c(id).short}提交「${p.title}」议案，${p.days} 天审议期${p.negotiationRequired?'，宣战前须完成一次跨派协商':''}。`);
 return {...this.ok(`已提交议会，${p.days} 天审议期${p.negotiationRequired?'；宣战前必须跨派协商':''}`),pending:true};
};
P.parliamentaryLobby=function(id=this.s.player){const info=this.parliamentStatus(id),a=info.active;if(!a)return this.fail('当前没有待审议案');if(!a.canLobby)return this.fail(a.lobbyReason);const c=this.c(id);c.pp-=D.parliamentRules.lobbyCost;c.stability=Math.max(10,c.stability-D.parliamentRules.lobbyStabilityCost);state(this,id,true).active.lobbied=true;this.log('country',`${c.short}就「${a.title}」达成一次议会让步：支持票 +12，稳定度 −2。`);return this.ok('跨派协商已达成；本议案不能重复协商');};
P.parliamentaryCampaign=function(id=this.s.player){
 const info=this.parliamentStatus(id).active;
 if(!info)return this.fail('当前没有待审议案');
 if(!info.canCampaign)return this.fail(info.campaignReason);
 const c=this.c(id),a=state(this,id).active,r=D.parliamentRules;
 const rounds=a.campaignEnds??=[];
 const ready=Math.max(this.s.day,rounds.at(-1)||0)+r.campaignDays;
 c.pp-=r.campaignCost;
 c.treasury-=r.campaignMoney;
 rounds.push(ready);
 this.log('country',`${c.short}为「${info.title}」安排第 ${rounds.length} 轮宣传。`);
 return this.ok(`宣传已安排，${ready-this.s.day} 天后增加 ${r.campaignBonus} 张预计赞成票。`);
};
function record(g,id,a,result,reason,support){const s=state(g,id,true);s.active=null;s.history.unshift({id:a.id,kind:a.kind,value:a.value,started:a.started,day:g.s.day,result,support,reason});s.history=s.history.slice(0,D.parliamentRules.historyLimit);s.cooldowns=Object.fromEntries(Object.entries(s.cooldowns).filter(([,day])=>day>g.s.day));if(result!=='passed')s.cooldowns[key(a.kind,a.value)]=g.s.day+D.parliamentRules.rejectionCooldown;g.log('country',`${g.c(id).short}议会：${title(g,a.kind,a.value)} · ${reason}`);}
P.cancelParliamentProposal=function(id=this.s.player){const a=state(this,id).active;if(!a)return this.fail('当前没有待审议案');record(this,id,a,'cancelled','政府撤回议案；协商和宣传费用不退还',activeVotes(this,id,a).support);return this.ok('议案已撤回，同一议案 30 天后可重新提交');};
P.processParliament=function(){
 if(this.s.historical)return;
 for(const c of Object.values(this.s.countries)){const a=c.parliament?.active;if(!a)continue;
  let v=activeVotes(this,c.id,a);
  if(!this.requiresParliament(c.id)||c.government!==a.government||c.surrendered||c.annexed||c.politics.civilWar){record(this,c.id,a,'invalid','政府或国家状态改变，议案终止',v.support);continue;}
  if(c.id!==this.s.player&&!a.lobbied&&(a.kind==='declare'||v.support<50)&&v.support+12>=50&&c.pp>=eligibility(this,c.id,a.kind,a.value).cost+25&&c.stability>=40&&!eligibility(this,c.id,a.kind,a.value).reasons.length){this.parliamentaryLobby(c.id);v=activeVotes(this,c.id,a);}
  if(this.s.day<voteDay(a))continue;
  const check=eligibility(this,c.id,a.kind,a.value);
  if(check.reasons.length){record(this,c.id,a,'invalid',check.reasons.join('；'),v.support);continue;}
  if(a.kind==='declare'&&!a.lobbied){
   if(c.id!==this.s.player&&v.support+D.parliamentRules.lobbyBonus<D.parliamentRules.threshold){record(this,c.id,a,'cancelled','跨派协商仍无法形成足够支持，政府撤回宣战议案',v.support);c.aiWarPlan=null;c.aiStrategicCooldown=this.s.day+180;}
   continue;
  }
  if(v.support<D.parliamentRules.threshold){record(this,c.id,a,'rejected',`赞成 ${v.support.toFixed(1)} 票，未达 ${D.parliamentRules.threshold} 票`,v.support);continue;}
  // Clear before execution; load, repeated ticks and nested war hooks cannot execute the bill twice.
  c.parliament.active=null;const result=execute(this,c.id,a.kind,a.value);
  if(result.ok&&a.kind==='declare'&&c.id!==this.s.player){c.aiWarPlan=null;c.aiStrategicCooldown=this.s.day+365;this.s.nextAIConflict=this.s.day+60;}
  record(this,c.id,a,result.ok?'passed':'invalid',result.ok?`支持票 ${v.support.toFixed(1)}%，通过并生效`:result.message,v.support);
 }
};
P.declare=function(id,target,scripted=false){if(scripted||this.s.historical)return declare.call(this,id,target,scripted);return this.requiresParliament(id)?this.parliamentProposal(id,'declare',target):execute(this,id,'declare',target);};
P.setPolicy=function(id,value){if(this.s.historical)return policy.call(this,id,value);return this.requiresParliament(id)?this.parliamentProposal(id,'policy',value):execute(this,id,'policy',value);};
P.setTaxPolicy=function(id,value){return this.parliamentProposal(id,'tax',value);};
P.budget=function(id=this.s.player){const b=budget.call(this,id);if(this.s.historical||state(this,id).tax!=='emergency')return b;const taxIncome=Math.max(0,b.income-(b.transfersIn||0))*(D.taxPolicies.emergency.multiplier-1);return {...b,taxIncome,income:b.income+taxIncome,net:b.net+taxIncome};};
P.tick=function(){const day=this.s.day;tick.call(this);if(this.s.historical||this.s.day===day)return;for(const c of Object.values(this.s.countries))if(c.parliament?.tax==='emergency'&&!c.surrendered&&!c.annexed)c.stability=clamp(c.stability+D.taxPolicies.emergency.stabilityPerDay,10,100);this.processParliament();};
P.setGovernment=function(id,type){government.call(this,id,type);const a=this.c(id).parliament?.active;if(!this._initializingParliament&&a&&type!==a.government)record(this,id,a,'invalid','政府制度改变，议案终止',activeVotes(this,id,a).support);};
P.initializeCampaign=function(freshStart=false){this._initializingParliament=true;try{init.call(this,freshStart);}finally{this._initializingParliament=false;}for(const c of Object.values(this.s.countries)){
 const s=c.parliament;if(s===undefined)continue;
 const integer=n=>Number.isSafeInteger(n)&&n>=0,knownKey=k=>{const [kind,value,...rest]=k.split(':');return !rest.length&&valid(kind,value);};
 const bad=()=>{throw Error('存档议会或税收数据无效');};
 if(!s||!Number.isSafeInteger(s.nextId)||s.nextId<1||!D.taxPolicies[s.tax]||!Number.isSafeInteger(s.taxChanged)||s.taxChanged< -999||s.taxChanged>this.s.day||s.tax==='emergency'&&s.taxChanged<0||!s.cooldowns||Array.isArray(s.cooldowns)||Object.keys(s.cooldowns).length>Object.keys(D.countries).length+5||Object.entries(s.cooldowns).some(([k,d])=>!knownKey(k)||!integer(d)||d>this.s.day+30)||!Array.isArray(s.history)||s.history.length>12)bad();
 const ids=[];
 for(const h of s.history){if(!h||!integer(h.id)||h.id<1||h.id>=s.nextId||!valid(h.kind,h.value)||!integer(h.started)||!integer(h.day)||h.started>h.day||h.day>this.s.day||!['passed','rejected','invalid','cancelled'].includes(h.result)||!Number.isFinite(h.support)||h.support<0||h.support>100||typeof h.reason!=='string'||h.reason.length>300)bad();ids.push(h.id);}
 const a=s.active;if(a!==null){if(!a||!integer(a.id)||a.id<1||a.id>=s.nextId||!valid(a.kind,a.value)||!integer(a.started)||a.started>this.s.day||!integer(a.ends)||![7,14,21].includes(a.ends-a.started)||typeof a.lobbied!=='boolean'||!governments.includes(a.government))bad();ids.push(a.id);}
 if(a?.campaignEnds!==undefined){const r=D.parliamentRules,rounds=a.campaignEnds;if(!Array.isArray(rounds)||rounds.length>r.campaignLimit||rounds.some((day,i)=>!integer(day)||day<(rounds[i-1]??a.started)+r.campaignDays||day>this.s.day+(i+1)*r.campaignDays))bad();}
 if(new Set(ids).size!==ids.length)bad();
 }return this;};
});
