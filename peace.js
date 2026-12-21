/* Contribution-based peace conferences, permanent borders and subject states. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,copy=o=>JSON.parse(JSON.stringify(o)),round=n=>Math.round(n*100)/100;
const resistanceRules=D.capitulationRules={capitalDays:21,capitalLoss:.65,overrunLoss:.9,collapseLoss:.6,collapseDays:7,armyShare:.05,minimumArmy:1,exhaustion:70,stability:25,overseasRegions:['morocco','algeria','tunisia','libya','egypt']};
const blank=()=>({damage:0,losses:0,occupation:0,navy:0,air:0,support:0,seen:{}});
// An annexed signatory cannot keep or revive an old trade agreement.
function settleTradeRegister(game){
 const latest=new Map();
 for(const t of game.s.treaties){
  if(t.type!=='trade'||t.a===t.b||game.c(t.a).annexed||game.c(t.b).annexed)continue;
  const key=game.relKey(t.a,t.b),prior=latest.get(key);
  if(!prior||t.until>prior.until)latest.set(key,t);
 }
 game.s.treaties=game.s.treaties.filter(t=>t.type!=='trade'||latest.get(game.relKey(t.a,t.b))===t);
}
const subjectSlot=id=>'subject-'+id;
const demandTarget=d=>d.kind==='transfer-subject'?d.subject:d.province;
P.legalOwner=function(province){return this.s.provinces[province]?.sovereign||D.provinces[province]?.owner;};
P.baseOwner=function(cell){return this.legalOwner(cell.province);};
P.sovereignLand=function(id){return Object.keys(this.s.provinces).filter(p=>this.legalOwner(p)===id);};
// Geographic homeland stays separate from overseas possessions and follows treaties.
P.capitulationLand=function(id){const sovereign=this.sovereignLand(id),mainland=sovereign.filter(p=>!resistanceRules.overseasRegions.includes(p)),home=mainland.length?mainland:sovereign;return {home,overseas:sovereign.filter(p=>!home.includes(p)),overseasOnly:!mainland.length&&sovereign.length>0};};
P.conference=function(id){return this.s.peaceConferences.find(c=>c.id===id);};
P.pendingConference=function(id=this.s.player){return this.s.peaceConferences.find(c=>c.status==='open'&&(c.participants.some(p=>p.id===id)||c.defeated===id));};
P.regionPrice=function(province){const p=D.provinces[province],owner=this.legalOwner(province);return 20+p.industry*12+(this.c(owner).capital===province?35:0)+(p.sea?5:0);};
// Allocate the fixed pool by real contribution, preserving already confirmed terms in migrated saves.
P.allocatePeacePoints=function(c){const scores=c.participants;for(const p of scores)p.score=this.effortScore(p.metrics);let total=scores.reduce((n,p)=>n+p.score,0);if(!total){for(const p of scores)p.score=1;total=scores.length;}for(const p of scores)p.share=p.score/total;let free=scores.slice(),pool=c.pool;const fixed=new Set();while(free.length){const weight=free.reduce((n,p)=>n+p.score,0),under=free.filter(p=>(weight?pool*p.score/weight:pool/free.length)<p.spent);if(!under.length)break;for(const p of under){p.points=p.spent;pool-=p.spent;fixed.add(p.id);}free=free.filter(p=>!fixed.has(p.id));}if(free.length){const weight=free.reduce((n,p)=>n+p.score,0),ideal=p=>weight?pool*p.score/weight:pool/free.length;for(const p of free)p.points=Math.floor(ideal(p));const order=free.slice().sort((a,b)=>(ideal(b)%1)-(ideal(a)%1)||b.score-a.score||a.id.localeCompare(b.id));let remaining=pool-free.reduce((n,p)=>n+p.points,0);for(let i=0;i<remaining;i++)order[i%order.length].points++;}return c;};
P.upgradePeacePoints=function(c){if(c.status!=='open'||c.scoringVersion===2)return;let refund=0;for(const [slot,d]of Object.entries(c.settled)){const outcome=c.history.flatMap(h=>h.results).find(r=>r.slot===slot);if(outcome&&outcome.losers.length===0){const price=this.peaceDemandCost(c,d.kind,demandTarget(d));if(d.bid>price){refund+=d.bid-price;d.bid=price;outcome.bid=price;}}}for(const p of c.participants)p.spent=Object.values(c.settled).filter(d=>d.actor===p.id).reduce((n,d)=>n+d.bid,0);const before=c.participants.map(p=>p.points).join(',');this.allocatePeacePoints(c);for(const p of c.participants){let budget=p.points-p.spent;const claims=[];for(const d of c.drafts[p.id]){if(!Object.values(c.drafts).flat().some(o=>o.actor!==d.actor&&o.slot===d.slot))d.bid=this.peaceDemandCost(c,d.kind,demandTarget(d));if(d.bid<=budget){claims.push(d);budget-=d.bid;}}c.drafts[p.id]=claims;}c.scoringVersion=2;c.pointsCorrected=refund>0||before!==c.participants.map(p=>p.points).join(',');if(c.reviewBackup)this.upgradePeacePoints(c.reviewBackup);};
P.annexAllStatus=function(confId,actor){const c=this.conference(confId),p=c?.participants.find(p=>p.id===actor);if(!c||c.status!=='open'||c.stage!=='bidding'||c.type!=='capitulation'||!p)return {available:false,reason:'仅胜方可在投降会议提出全部吞并',cost:0};const regions=c.regions.filter(r=>!c.settled[r]),cost=regions.reduce((n,r)=>n+c.prices[r],0),other=(c.drafts[actor]||[]).filter(d=>!regions.includes(d.slot)).reduce((n,d)=>n+d.bid,0),available=p.points-p.spent-other;return {available:regions.length>0&&cost<=available,regions,cost,points:available,reason:!regions.length?'全部地区已有确认条款':cost>available?`剩余领土需要 ${cost} 点，可用 ${available} 点；其他实际参战国也享有战功份额，或已有赔款等支出。`:'按基础价格提案，签署后才正式吞并。'};};
P.addFullAnnexation=function(confId,actor){const status=this.annexAllStatus(confId,actor);if(!status.available)return this.fail(status.reason);const c=this.conference(confId);c.drafts[actor]=[...c.drafts[actor].filter(d=>!status.regions.includes(d.slot)),...status.regions.map(province=>({actor,kind:'annex',province,slot:province,beneficiary:actor,bid:c.prices[province]}))];return this.ok(`已按基础价格提出 ${status.regions.length} 个地区的吞并要求，共 ${status.cost} 点；提交本轮后预览并签署和约`);};

// Restore friendly sovereign territory, including subject homelands liberated by their master.
P.restoreFriendlyControl=function(){let changed=false;for(const [key,controller]of Object.entries(this.s.control)){const cell=Game.operations.cells.get(key);if(!cell)continue;const home=this.baseOwner(cell),nation=this.c(home);if(controller!==home&&!nation.surrendered&&!nation.annexed&&this.allies(home,controller)&&!this.atWar(home,controller)){delete this.s.control[key];changed=true;}}if(changed){this.refreshControl();this._supplyMaps=null;}return changed;};
// More negotiating room without raising any demand's underlying price.
P.upgradePeaceBudget=function(c){if(c.status!=='open'||c.pointScale===2)return;this.upgradePeacePoints(c);c.pointScale=2;c.pool=c.regions.reduce((n,p)=>n+c.prices[p],0)*2;this.allocatePeacePoints(c);c.pointsBoosted=true;if(c.reviewBackup)this.upgradePeaceBudget(c.reviewBackup);};
const init=P.initializeCampaign;
P.initializeCampaign=function(fresh=false){init.call(this,fresh);this.s.peaceConferences??=[];this.s.warEffort??={};this.s.nextWarRecord??=1;this.s.nextPeaceConference??=1;this.s.reparations??=[];
 this.s.resistanceTimers??={};
 if(typeof this.s.resistanceTimers!=='object'||Array.isArray(this.s.resistanceTimers))throw Error('存档抵抗进度无效');
 for(const [id,t]of Object.entries(this.s.resistanceTimers))if(!D.countries[id]||!t||!Number.isInteger(t.lastDay)||t.lastDay<0||t.lastDay>this.s.day||['overrun','collapse'].some(k=>!Number.isInteger(t[k])||t[k]<0||t[k]>resistanceRules.collapseDays))throw Error('存档抵抗进度无效');
 for(const [p,state]of Object.entries(this.s.provinces)){state.sovereign??=D.provinces[p].owner;if(!D.countries[state.sovereign])throw Error('存档主权归属无效');}
 for(const c of Object.values(this.s.countries)){c.overlord??=null;c.annexed??=false;c.subjectSince??=0;c.defeats??=0;if(c.overlord&&(!D.countries[c.overlord]||c.overlord===c.id||this.c(c.overlord).overlord))throw Error('存档附属关系无效');}
 if(!Array.isArray(this.s.peaceConferences)||!Number.isInteger(this.s.nextWarRecord)||this.s.nextWarRecord<1||!Number.isInteger(this.s.nextPeaceConference)||this.s.nextPeaceConference<1||!this.s.warEffort||Array.isArray(this.s.warEffort)||!Array.isArray(this.s.reparations))throw Error('存档和谈数据无效');
 // Older peace treaties used a synthetic faction for a ruler and its subjects.
 const countries=Object.values(this.s.countries);
 for(const sphere of new Set(countries.map(c=>c.faction).filter(f=>typeof f==='string'&&f.startsWith('sphere_')))){
  const ruler=sphere.slice(7),members=countries.filter(c=>c.faction===sphere);
  const hasTreatyPartner=members.some(c=>c.id!==ruler&&c.overlord!==ruler);
  for(const c of members)c.faction=hasTreatyPartner?'league_'+ruler:null;
 }
 settleTradeRegister(this);
 for(const rec of Object.values(this.s.warEffort)){if(!rec||!D.countries[rec.a]||!D.countries[rec.b]||rec.a===rec.b||!rec.entries)throw Error('存档战争贡献无效');for(const id of [rec.a,rec.b]){const e=rec.entries[id];if(!e||Object.keys(blank()).some(k=>k!=='seen'&&(!Number.isFinite(e[k])||e[k]<0))||!e.seen||Array.isArray(e.seen))throw Error('存档战争贡献无效');}}
 for(const w of this.s.wars){if(!D.countries[w.a]||!D.countries[w.b]||w.a===w.b)throw Error('存档交战国家无效');const rec=this.ensureWarRecord(w,true);if(![rec.a,rec.b].includes(w.a)||![rec.a,rec.b].includes(w.b))throw Error('存档战争贡献对应关系无效');}
 for(const r of this.s.reparations)if(!r||!D.countries[r.from]||!D.countries[r.to]||r.from===r.to||!Number.isFinite(r.until))throw Error('存档赔款数据无效');
 if(new Set(this.s.peaceConferences.map(c=>c.id)).size!==this.s.peaceConferences.length)throw Error('存档和谈会议重复');
 for(const c of this.s.peaceConferences){this.validateConference(c);this.upgradePeacePoints(c);this.upgradePeaceBudget(c);this.validateConference(c);}
 for(const c of Object.values(this.s.countries))if(c.surrendered&&!c.annexed&&!this.s.peaceConferences.some(f=>f.status==='open'&&f.defeated===c.id)){
  const occupiers=[...new Set(this.sovereignLand(c.id).map(p=>this.s.provinces[p].owner).filter(id=>id!==c.id&&!this.c(id).surrendered))];if(occupiers.length)this.createPeaceConference(c.id,occupiers,this.sovereignLand(c.id),[],{legacy:true});
 }
 this.restoreFriendlyControl();this.s.events=this.s.events.filter(e=>e.id!=='rebuild'||!this.pendingConference(this.s.player));this.s.peaceVersion=1;return this;
};
P.validateConference=function(c,backup=false){
 const invalid=()=>{throw Error('存档和谈会议或点数无效');};
 if(!c||typeof c.id!=='string'||!['capitulation','armistice'].includes(c.type)||!['open','signed'].includes(c.status)||!['bidding','review','signed'].includes(c.stage)||(c.status==='signed')!==(c.stage==='signed')||!Array.isArray(c.regions)||new Set(c.regions).size!==c.regions.length||c.regions.some(p=>!D.provinces[p])||!Array.isArray(c.participants)||!c.participants.length||new Set(c.participants.map(p=>p.id)).size!==c.participants.length||c.participants.some(p=>!D.countries[p.id]||p.id===c.defeated||!Number.isInteger(p.points)||p.points<0||!Number.isInteger(p.spent)||p.spent<0||p.spent>p.points||!p.metrics||Object.entries(blank()).some(([k])=>k!=='seen'&&(!Number.isFinite(p.metrics[k])||p.metrics[k]<0)))||!c.prices||c.regions.some(p=>!Number.isInteger(c.prices[p])||c.prices[p]<=0)||!Number.isInteger(c.pool)||![1,2].includes(c.pointScale??1)||c.pool!==c.regions.reduce((n,p)=>n+c.prices[p],0)*(c.pointScale??1)||c.participants.reduce((n,p)=>n+p.points,0)!==c.pool||!c.originalOwners||c.regions.some(p=>!D.countries[c.originalOwners[p]])||!c.drafts||!c.settled||!Number.isInteger(c.round)||c.round<1||c.round>10000||!Array.isArray(c.history)||!Array.isArray(c.warPairs)||c.warPairs.some(pair=>!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||pair.some(id=>!D.countries[id])))invalid();
 if(c.type==='capitulation'&&(!D.countries[c.defeated]||!c.regions.includes(c.capital))||c.type==='armistice'&&(c.defeated!==null||c.capital!==null))invalid();
 if(c.subjectPrices!==undefined&&(c.type!=='capitulation'||!c.subjectPrices||typeof c.subjectPrices!=='object'||Array.isArray(c.subjectPrices)||Object.entries(c.subjectPrices).some(([id,price])=>!Object.hasOwn(D.countries,id)||id===c.defeated||c.participants.some(p=>p.id===id)||!Number.isSafeInteger(price)||price<20)))invalid();
 for(const p of c.participants){const claims=c.drafts[p.id];if(!Array.isArray(claims)||new Set(claims.map(d=>d.slot)).size!==claims.length||claims.some(d=>d.actor!==p.id||!this.validDemand(c,d)||c.settled[d.slot])||claims.reduce((n,d)=>n+d.bid,0)>p.points-p.spent)invalid();}
 if(Object.keys(c.drafts).some(id=>!c.participants.some(p=>p.id===id)))invalid();
 for(const [slot,d]of Object.entries(c.settled))if(!this.validDemand(c,d)||slot!==d.slot)invalid();
 for(const p of c.participants)if(!Number.isFinite(p.score)||p.score<0||!Number.isFinite(p.share)||p.share<0||p.share>1||p.spent!==Object.values(c.settled).filter(d=>d.actor===p.id).reduce((n,d)=>n+d.bid,0))invalid();
 if(Math.abs(c.participants.reduce((n,p)=>n+p.share,0)-1)>1e-6)invalid();
 if(c.stage==='review'){if(backup||!c.reviewBackup||c.reviewBackup.id!==c.id||c.reviewBackup.stage!=='bidding')invalid();this.validateConference(c.reviewBackup,true);}
};
P.ensureWarRecord=function(w,legacy=false){if(w.effortId&&this.s.warEffort[w.effortId])return this.s.warEffort[w.effortId];const id='war-'+this.s.nextWarRecord++;w.effortId=id;const rec={id,a:w.a,b:w.b,since:w.since,legacy,entries:{[w.a]:blank(),[w.b]:blank()}};this.s.warEffort[id]=rec;return rec;};
P.warRecord=function(a,b){const w=this.s.wars.find(w=>w.a===a&&w.b===b||w.a===b&&w.b===a);return w?this.ensureWarRecord(w):null;};
P.recordWarEffort=function(a,b,type,amount){if(!(amount>0)||!Number.isFinite(amount))return;const rec=this.warRecord(a,b);if(rec&&Object.hasOwn(rec.entries[a],type)&&type!=='seen')rec.entries[a][type]+=amount;};
P.recordOccupation=function(a,cell,previous){const rec=this.warRecord(a,previous);if(!rec)return;const e=rec.entries[a];if(!e.seen[cell.key]){e.seen[cell.key]=true;e.occupation+=this.regionPrice(cell.province)/Math.max(1,Game.operations.byProvince[cell.province].length);}};
P.recordCombat=function(victim,shares,loss){if(!(loss>0))return;const total=shares.reduce((n,e)=>n+e.power,0);for(const e of shares){const amount=loss*.1*e.power/Math.max(.001,total);this.recordWarEffort(e.country,victim,'damage',amount);this.recordWarEffort(victim,e.country,'losses',amount);}};
P.effortScore=function(e){const core=e.damage*8+e.losses*.8+e.occupation+e.navy*10+e.air*2;return core+(core>0?e.support*.2:0);};
P.warContribution=function(id,target){const e=this.warRecord(id,target)?.entries[id]||blank();return {...copy(e),score:round(this.effortScore(e))};};
const addWar=P.addWar;
P.addWar=function(a,b){if(this.pendingConference(a)||this.pendingConference(b))return;const n=this.s.wars.length,starting=[a,b].filter(id=>!this.enemies(id).length);addWar.call(this,a,b);if(this.s.wars.length>n){if(this.s.warEffort)this.ensureWarRecord(this.s.wars.at(-1));for(const id of starting){if(this.s.resistanceTimers)delete this.s.resistanceTimers[id];if(this.s.capitalDays)this.s.capitalDays[id]=0;}}};
const declare=P.declare,alliance=P.alliance,justify=P.justify;
P.justify=function(id,target){if(this.c(id).overlord)return this.fail('附属国需先争取独立，才能进行自主战争准备');if(this.pendingConference(id)||this.pendingConference(target))return this.fail('请先完成停战谈判');return justify.call(this,id,target);};
P.declare=function(id,target,scripted=false){if(this.c(id).overlord&&!scripted)return this.fail('附属国不能独立宣战，请先争取独立');if(this.pendingConference(id)||this.pendingConference(target))return this.fail('请先完成正在进行的停战谈判');return declare.call(this,id,target,scripted);};
P.alliance=function(id,target){if(this.c(id).overlord||this.c(target).overlord)return this.fail('附属国的军事外交由宗主国决定');return alliance.call(this,id,target);};
P.releaseSubject=function(id,target){const c=this.c(target);if(c.overlord!==id)return this.fail('该国不是你的附属国');c.overlord=null;c.faction=null;this.s.truce[this.relKey(id,target)]=this.s.day+730;this.log('diplomacy',`${this.c(id).name}承认${c.name}独立。`);return this.ok('附属国已恢复独立，双方获得两年停战保护');};
P.negotiateIndependence=function(id){const c=this.c(id);if(!c.overlord)return this.fail('当前国家已经独立');if(this.s.day-c.subjectSince<730)return this.fail('停战重建两年后可提出独立谈判');if(this.enemies(id).length||c.stability<65||c.pp<100)return this.fail('和平、稳定度 65% 和 100 政治力可换取独立');c.pp-=100;return this.releaseSubject(c.overlord,id);};
const budget=P.budget;
P.budget=function(id=this.s.player){const base=budget.call(this,id);let incoming=0,outgoing=0;for(const c of Object.values(this.s.countries)){if(c.surrendered)continue;if(c.overlord===id)incoming+=budget.call(this,c.id).income*.15;if(c.id===id&&c.overlord)outgoing+=base.income*.15;}
 for(const r of this.s.reparations){if(r.until<=this.s.day||this.c(r.from).surrendered||this.atWar(r.from,r.to))continue;const payment=budget.call(this,r.from).income*.12;if(r.from===id)outgoing+=payment;if(r.to===id)incoming+=payment;}return {...base,income:base.income+incoming,net:base.net+incoming-outgoing,transfersIn:incoming,transfersOut:outgoing};};
P.industry=function(id){let value=this.c(id).industry;for(const [p,s]of Object.entries(this.s.provinces)){const original=D.provinces[p].owner;if(original===id&&s.owner!==id)value-=D.provinces[p].industry;if(original!==id&&s.owner===id)value+=D.provinces[p].industry*(this.legalOwner(p)===id?1:.65);}return Math.max(2,Math.round(value));};
P.createPeaceConference=function(defeated,winners,regions,wars,options={}){
 const previous=this.s.peaceConferences.find(c=>c.status==='open'&&c.defeated===defeated&&defeated);if(previous)return previous;
 const participants=[...new Set(winners)].filter(id=>D.countries[id]&&!this.c(id).surrendered&&id!==defeated),type=options.armistice?'armistice':'capitulation';if(!participants.length)return null;
 const pool=regions.reduce((n,p)=>n+this.regionPrice(p),0)*2,scores=participants.map(id=>{const e=blank();for(const w of wars){const rec=this.s.warEffort[w.effortId],entry=rec?.entries[id];if(entry)for(const k of ['damage','losses','occupation','navy','air','support'])e[k]+=entry[k];}let holding=0;for(const p of regions){const cells=Game.operations.byProvince[p];holding+=cells.filter(cell=>(this.s.control[cell.key]||this.baseOwner(cell))===id).length/cells.length*this.regionPrice(p);}e.occupation=Math.max(e.occupation,holding);return {id,metrics:e,score:this.effortScore(e),holding,points:0,spent:0};});
 let total=scores.reduce((n,p)=>n+p.score,0);if(total===0){for(const p of scores)p.score=1;total=scores.length;}
 for(const p of scores){p.share=p.score/total;p.points=Math.floor(pool*p.share);}let remaining=pool-scores.reduce((n,p)=>n+p.points,0);const order=scores.slice().sort((a,b)=>(pool*b.share%1)-(pool*a.share%1)||b.score-a.score||a.id.localeCompare(b.id));for(let i=0;i<remaining;i++)order[i%order.length].points++;
 const c={id:'peace-'+this.s.nextPeaceConference++,day:this.s.day,type,defeated,status:'open',stage:'bidding',round:1,regions:regions.slice(),originalOwners:Object.fromEntries(regions.map(p=>[p,this.legalOwner(p)])),capital:defeated?this.c(defeated).capital:null,participants:scores,pool,pointScale:2,prices:Object.fromEntries(regions.map(p=>[p,this.regionPrice(p)])),drafts:Object.fromEntries(participants.map(id=>[id,[]])),settled:{},history:[],scoringVersion:2,legacy:!!options.legacy||wars.some(w=>this.s.warEffort[w.effortId]?.legacy),warPairs:wars.map(w=>[w.a,w.b])};
 if(type==='capitulation'&&!options.legacy){
  c.subjectPrices={};
  for(const subject of Object.values(this.s.countries)){
   if(subject.overlord!==defeated||subject.annexed||subject.surrendered||participants.includes(subject.id))continue;
   const land=this.sovereignLand(subject.id);
   if(land.length)c.subjectPrices[subject.id]=Math.max(20,Math.round(land.reduce((total,p)=>total+this.regionPrice(p),0)*.45));
  }
 }
 this.s.peaceConferences.push(c);if(defeated){this.c(defeated).occupationUntil=0;this.c(defeated).peacePending=c.id;}this.generatePeaceAI(c);this.log('diplomacy',`${defeated?this.c(defeated).name:'交战各方'}进入停战和谈，按战争贡献分配 ${pool} 点。`);return c;
};
P.beginCapitulation=function(id,occupier,reason){const c=this.c(id);if(c.surrendered)return;const wars=this.s.wars.filter(w=>w.a===id||w.b===id).map(copy),winners=wars.map(w=>w.a===id?w.b:w.a),regions=this.sovereignLand(id);if(!winners.length&&occupier&&occupier!==id)winners.push(occupier);const conf=this.createPeaceConference(id,winners,regions,wars);if(!conf)return;c.surrendered=true;c.annexed=false;delete this.s.resistanceTimers[id];c.defeats++;c.faction=null;c.projects=[];c.queue=[];c.exhaustion=60;this.s.armies=this.s.armies.filter(u=>u.country!==id);this.s.battles=this.s.battles.filter(b=>b.attacker!==id&&b.defender!==id);this.s.wars=this.s.wars.filter(w=>w.a!==id&&w.b!==id);
 for(const p of regions)for(const cell of Game.operations.byProvince[p])if((this.s.control[cell.key]||this.baseOwner(cell))===id)this.s.control[cell.key]=occupier;this.refreshControl();this._supplyMaps=null;if(this.recoverRetreats)this.recoverRetreats();this.s.chronicle.push({day:this.s.day,text:`${c.name}${reason?'因'+reason:''}投降，召开战后会议。`});this.log('capture',`${c.name}${reason?'因'+reason:''}停止抵抗，领土与政府处置等待和约签署。`);
};
// Public, read-only assessment: opening intelligence never advances surrender timers.
P.capitulationStatus=function(id){
 const c=this.c(id),enemies=this.enemies(id),enemy=new Set(enemies),land=this.capitulationLand(id),home=land.home,homeland=home.flatMap(p=>Game.operations.byProvince[p]||[]),occupation={};
 for(const cell of homeland){const owner=this.s.control[cell.key]||this.baseOwner(cell);if(enemy.has(owner))occupation[owner]=(occupation[owner]||0)+1;}
 const lost=Object.values(occupation).reduce((n,v)=>n+v,0),lostShare=lost/Math.max(1,homeland.length),capital=Game.operations.project(D.provinces[c.capital].label),capitalOwner=this.controlAt(capital.x,capital.y),capitalLost=enemy.has(capitalOwner),active=!c.surrendered&&!c.annexed&&enemies.length>0&&homeland.length>0;
 const strength=u=>Math.max(0,Math.min(100,u.strength||0))/100,ownStrength=this.units(id).reduce((n,u)=>n+strength(u),0);
 let alliedStrength=0;for(const u of this.s.armies){if(u.country===id||u.orders[0]?.naval||this.c(u.country).surrendered||!this.allies(id,u.country)||!enemies.some(e=>this.atWar(u.country,e)))continue;const p=Game.operations.provinceAt(u.x,u.y);if(p&&home.includes(p))alliedStrength+=strength(u);}
 const armyLimit=Math.max(resistanceRules.minimumArmy,(c.initialArmy||1)*resistanceRules.armyShare),armyCollapsed=ownStrength+alliedStrength<=armyLimit,domesticCrisis=c.exhaustion>=resistanceRules.exhaustion||c.stability<=resistanceRules.stability,timer=this.s.resistanceTimers?.[id],fresh=timer&&timer.lastDay>=this.s.day-1,capitalDays=capitalLost?(this.s.capitalDays[id]||0):0;
 const classicMissing=[...(!capitalLost?['首都尚未被交战敌国占领']:[]),...(lostShare<=resistanceRules.capitalLoss?['敌占主权本土需超过 65%']:[])],overrunMissing=lostShare<resistanceRules.overrunLoss?['敌占主权本土需至少 90%']:[],collapseMissing=[...(lostShare<resistanceRules.collapseLoss?['敌占主权本土需至少 60%']:[]),...(!armyCollapsed?['本国残余陆军及境内共同参战盟军仍能抵抗']:[]),...(!domesticCrisis?['厌战需至少 70%，或稳定不高于 25%']:[])];
 const instantMissing=[...(lost!==homeland.length||!homeland.length?['本土尚未全部被交战敌国占领']:[]),...(ownStrength+alliedStrength>0?['仍有本国陆军或本土共同参战盟军']:[])];
 const routes=[{id:'capital',name:'首都与本土失守',days:capitalDays,needed:resistanceRules.capitalDays,missing:classicMissing},{id:'overrun',name:'国土全面沦陷',days:active&&!overrunMissing.length&&fresh?timer.overrun:0,needed:resistanceRules.collapseDays,missing:overrunMissing},{id:'collapse',name:'军事与国内崩溃',days:active&&!collapseMissing.length&&fresh?timer.collapse:0,needed:resistanceRules.collapseDays,missing:collapseMissing},{id:'undefended',name:'本土尽失且无陆军',days:0,needed:0,immediate:true,missing:instantMissing}].map(r=>({...r,eligible:active&&!r.missing.length,ready:active&&!r.missing.length&&r.days>=r.needed}));
 return {id,active,homeRegions:home,overseasRegions:land.overseas,overseasOnly:land.overseasOnly,lost,lostShare,homeland:homeland.length,capitalOwner,capitalLost,capitalDays,ownStrength,alliedStrength,armyLimit,armyCollapsed,domesticCrisis,occupation,routes,ready:routes.find(r=>r.immediate&&r.ready)||routes.find(r=>r.ready)||null};
};
// The old capital route remains; terminal military defeats can also end a war.
P.scanCapitulations=function(){
 for(const c of Object.values(this.s.countries)){
  if(c.surrendered||c.annexed||!this.enemies(c.id).length){this.s.capitalDays[c.id]=0;delete this.s.resistanceTimers[c.id];continue;}
  const s=this.capitulationStatus(c.id);if(!s.active){this.s.capitalDays[c.id]=0;delete this.s.resistanceTimers[c.id];continue;}
  const immediate=s.routes.find(r=>r.immediate&&r.ready);if(immediate){const occupier=Object.entries(s.occupation).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];if(occupier)this.beginCapitulation(c.id,occupier,immediate.name);continue;}
  this.s.capitalDays[c.id]=s.capitalLost?s.capitalDays+1:0;
  const previous=this.s.resistanceTimers[c.id],continuous=previous&&previous.lastDay>=this.s.day-1;
  const timer=continuous?previous:{lastDay:-1,overrun:0,collapse:0};
  for(const key of ['overrun','collapse']){const eligible=s.routes.find(r=>r.id===key).eligible;if(!eligible)timer[key]=0;else if(timer.lastDay!==this.s.day)timer[key]=Math.min(resistanceRules.collapseDays,timer[key]+1);}
  timer.lastDay=this.s.day;this.s.resistanceTimers[c.id]=timer;
  const route=s.routes.find(r=>r.eligible&&(r.id==='capital'?this.s.capitalDays[c.id]:timer[r.id])>=r.needed);if(!route)continue;
  const occupier=route.id==='capital'?s.capitalOwner:Object.entries(s.occupation).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];
  if(occupier)this.beginCapitulation(c.id,occupier,route.name);
 }
};
P.checkCapitulation=function(){this.scanCapitulations();};
const peace=P.peace;
P.peace=function(id,target){const wars=this.s.wars.filter(w=>{const a=this.allies(id,w.a)&&this.allies(target,w.b),b=this.allies(id,w.b)&&this.allies(target,w.a);return a||b;}).map(copy);const parties=[...new Set(wars.flatMap(w=>[w.a,w.b]))],regions=Object.keys(this.s.provinces).filter(p=>parties.includes(this.legalOwner(p))&&parties.includes(this.s.provinces[p].owner)&&this.atWar(this.legalOwner(p),this.s.provinces[p].owner));const result=peace.call(this,id,target);if(result.ok){this.createPeaceConference(null,parties,regions,wars,{armistice:true});return this.ok('双方已停火，请进入会议商定占领地区的永久归属');}return result;};
P.peaceDemandCost=function(c,kind,target){if(kind==='transfer-subject')return c.subjectPrices?.[target]??Infinity;const value=c.regions.reduce((n,p)=>n+c.prices[p],0);if(kind==='reparations')return Math.max(20,Math.round(value*.2));const base=c.prices?.[target];if(!Number.isFinite(base))return Infinity;return kind==='puppet'?Math.max(base,Math.round(value*.45)):kind==='liberate'||kind==='return'?Math.ceil(base*.7):base;};
P.peaceSubjectTransferReason=function(c,id,beneficiary){
 if(c?.type!=='capitulation'||!c.subjectPrices||!Object.hasOwn(c.subjectPrices,id))return '该国不在本次会议的附属国名单';
 const receiver=this.s.countries[beneficiary],subject=this.c(id);
 if(!c.participants.some(p=>p.id===beneficiary)||!receiver||receiver.surrendered||receiver.annexed||receiver.overlord)return '接管方须是仍独立且正常治理的胜方参战国';
 if(subject.overlord!==c.defeated||subject.annexed||subject.surrendered)return '该国已经脱离战败国或停止正常治理';
 if(this.pendingConference(id))return '该国有自己的待签和谈';
 if(this.enemies(id).length||subject.politics?.civilWar)return '该国仍在交战，须先结束战争';
 const land=this.sovereignLand(id);
 if(!land.length||land.some(p=>Game.operations.byProvince[p].some(cell=>(this.s.control[cell.key]||this.baseOwner(cell))!==id)))return '该国必须实际控制现有主权领土';
 return '';
};
P.validDemand=function(c,d){if(!d||!c.participants.some(p=>p.id===d.actor)||!D.countries[d.beneficiary]||!['annex','puppet','liberate','return','reparations','transfer-subject'].includes(d.kind)||!Number.isInteger(d.bid)||d.bid<0)return false;if(d.kind==='transfer-subject')return c.type==='capitulation'&&!!c.subjectPrices&&Object.hasOwn(c.subjectPrices,d.subject)&&d.slot===subjectSlot(d.subject)&&d.province===null&&c.participants.some(p=>p.id===d.beneficiary)&&d.bid>=this.peaceDemandCost(c,d.kind,d.subject);if(d.kind==='reparations'){if(c.type!=='capitulation'||d.slot!=='reparations'||d.province!==null)return false;}else if(!c.regions.includes(d.province)||d.slot!==d.province)return false;if(d.bid<this.peaceDemandCost(c,d.kind,d.province))return false;if(['annex','puppet','reparations'].includes(d.kind)&&!c.participants.some(p=>p.id===d.beneficiary))return false;if(['puppet','liberate'].includes(d.kind)&&(c.type!=='capitulation'||d.province!==c.capital))return false;if(d.kind==='puppet'&&d.beneficiary===c.defeated)return false;if(d.kind==='liberate'&&d.beneficiary!==c.defeated||d.kind==='return'&&d.beneficiary!==D.provinces[d.province].owner)return false;return true;};

P.remainingPeacePoints=function(c,id,includeDrafts=true){const p=c.participants.find(p=>p.id===id);return p?p.points-p.spent-(includeDrafts?(c.drafts[id]||[]).reduce((n,d)=>n+d.bid,0):0):0;};
P.addPeaceDemand=function(confId,actor,kind,target,beneficiary=actor,bid){const c=this.conference(confId);if(!c||c.status!=='open'||c.stage!=='bidding'||!c.participants.some(p=>p.id===actor))return this.fail('你不能在此会议提出要求');const transfer=kind==='transfer-subject',slot=transfer?subjectSlot(target):kind==='reparations'?'reparations':target;if(c.settled[slot])return this.fail('该要求已在前一轮确认');if(kind==='liberate')beneficiary=c.defeated;if(kind==='return')beneficiary=D.provinces[target]?.owner;if(!D.countries[beneficiary]||kind==='annex'&&!c.participants.some(p=>p.id===beneficiary))return this.fail('请选择有效的受益国');if(transfer){const reason=this.peaceSubjectTransferReason(c,target,beneficiary);if(reason)return this.fail(reason);}const cost=this.peaceDemandCost(c,kind,target),d={actor,kind,province:transfer||kind==='reparations'?null:target,slot,beneficiary,bid:bid??cost,...(transfer?{subject:target}:{})};if(!this.validDemand(c,d)||kind==='puppet'&&this.c(beneficiary).overlord)return this.fail('这项要求在当前会议不可用');const draft=c.drafts[actor].filter(x=>x.slot!==slot);if(draft.reduce((n,x)=>n+x.bid,0)+d.bid>this.remainingPeacePoints(c,actor,false))return this.fail('谈判点不足，可降低报价、撤回其他提案或结束提案');c.drafts[actor]=[...draft,d];return this.ok('提案已加入本轮，提交前可以撤回');};
P.withdrawPeaceDemand=function(id,actor,slot){const c=this.conference(id);if(!c||c.stage!=='bidding'||!c.drafts[actor])return this.fail('无法撤回此提案');c.drafts[actor]=c.drafts[actor].filter(d=>d.slot!==slot);return this.ok('已撤回提案，预留谈判点已返还');};
P.generatePeaceAI=function(c){for(const p of c.participants){if(p.id===this.s.player)continue;let remaining=p.points-p.spent;const claims=[];const leader=c.participants.slice().sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))[0].id;let regions=c.regions.filter(r=>!c.settled[r]).sort((a,b)=>(b===c.capital)-(a===c.capital)||((c.originalOwners[b]===p.id)?1:0)-((c.originalOwners[a]===p.id)?1:0)||D.provinces[b].industry-D.provinces[a].industry||a.localeCompare(b));for(const region of regions){let kind='annex',beneficiary=p.id;if(c.type==='capitulation'&&region===c.capital){const puppetCost=this.peaceDemandCost(c,'puppet',region);if(p.id===leader&&!this.c(p.id).overlord&&remaining>=puppetCost&&(c.participants.length>1||c.defeated===this.s.player||this.c(p.id).ships>25))kind='puppet';else if(c.defeated===this.s.player)kind='liberate';}let cost=this.peaceDemandCost(c,kind,region);if(cost>remaining)continue;if(kind==='liberate')beneficiary=c.defeated;const bid=Math.min(remaining,cost+(c.round>1?Math.ceil(cost*.1):0));claims.push({actor:p.id,kind,province:region,slot:region,beneficiary,bid});remaining-=bid;if(claims.length>=2)break;}
 const subject=Object.keys(c.subjectPrices||{}).sort((a,b)=>c.subjectPrices[a]-c.subjectPrices[b]||a.localeCompare(b)).find(id=>!c.settled[subjectSlot(id)]&&c.subjectPrices[id]<=remaining&&!this.peaceSubjectTransferReason(c,id,p.id));
 if(subject){const cost=c.subjectPrices[subject],bid=Math.min(remaining,cost+(c.round>1?Math.ceil(cost*.1):0));claims.push({actor:p.id,kind:'transfer-subject',subject,province:null,slot:subjectSlot(subject),beneficiary:p.id,bid});}
 c.drafts[p.id]=claims;}};
function unavailableSubjectDemand(game,c,d){return d.kind==='transfer-subject'&&game.peaceSubjectTransferReason(c,d.subject,d.beneficiary);}
function refundUnavailableSubjects(game,c){
 if(!c.subjectPrices)return;
 for(const p of c.participants)c.drafts[p.id]=c.drafts[p.id].filter(d=>!unavailableSubjectDemand(game,c,d));
 for(const [slot,d] of Object.entries(c.settled)){
  if(!unavailableSubjectDemand(game,c,d))continue;
  c.participants.find(p=>p.id===d.actor).spent-=d.bid;
  delete c.settled[slot];
 }
}
P.resolvePeaceRound=function(id,actor=this.s.player){const c=this.conference(id);if(!c||c.stage!=='bidding'||c.status!=='open'||actor!==null&&!c.participants.some(p=>p.id===actor)&&actor!==c.defeated)return this.fail('无法推进这场会议');refundUnavailableSubjects(this,c);const slots=new Map();for(const p of c.participants){const claims=c.drafts[p.id]||[];if(claims.reduce((n,d)=>n+d.bid,0)>p.points-p.spent)return this.fail('本轮提案超出预算');for(const d of claims){if(!this.validDemand(c,d)||c.settled[d.slot])return this.fail('本轮存在无效要求');if(!slots.has(d.slot))slots.set(d.slot,[]);slots.get(d.slot).push(d);}}
 const results=[];for(const [slot,bids]of slots){bids.sort((a,b)=>b.bid-a.bid||c.participants.find(p=>p.id===b.actor).score-c.participants.find(p=>p.id===a.actor).score||a.actor.localeCompare(b.actor));const win=bids[0];const charged=bids.length>1?win.bid:this.peaceDemandCost(c,win.kind,demandTarget(win));c.settled[slot]={...copy(win),bid:charged};c.participants.find(p=>p.id===win.actor).spent+=charged;results.push({slot,winner:win.actor,bid:charged,offeredBid:win.bid,kind:win.kind,losers:bids.slice(1).map(d=>d.actor)});}c.history.push({round:c.round,results});c.round++;for(const p of c.participants)c.drafts[p.id]=[];if(c.round<20)this.generatePeaceAI(c);return this.ok(results.length?'本轮要求已确认，落选提案不扣谈判点':'本轮无人提出新要求，可预览最终和约');};
P.preparePeaceTreaty=function(id,actor=this.s.player){const c=this.conference(id);if(!c||c.status!=='open'||c.stage!=='bidding'||actor!==null&&!c.participants.some(p=>p.id===actor)&&actor!==c.defeated)return this.fail('无法预览这场会议');refundUnavailableSubjects(this,c);if(actor&&c.drafts[actor]?.length)return this.fail('请先提交或撤回本轮自己的提案');const backup=copy(c);for(let i=0;i<20&&Object.values(c.drafts).some(ds=>ds.length);i++){const r=this.resolvePeaceRound(id,null);if(!r.ok)return r;}c.stage='review';c.reviewBackup=backup;return this.ok('和约预览已生成，签署后才改变边界与附属关系');};
P.returnPeaceBidding=function(id){const c=this.conference(id);if(!c||c.stage!=='review'||!c.reviewBackup)return this.fail('无法返回谈判');const backup=c.reviewBackup;for(const key of Object.keys(c))delete c[key];Object.assign(c,backup);refundUnavailableSubjects(this,c);return this.ok('已返回预览前的谈判状态');};
P.projectedPeaceOwner=function(c,p){const d=c.settled[p];return d?d.kind==='annex'?d.beneficiary:d.kind==='return'?D.provinces[p].owner:c.originalOwners[p]:c.originalOwners[p];};
P.ensureCapital=function(id){const c=this.c(id),land=this.sovereignLand(id);if(land.length&&!land.includes(c.capital))c.capital=land.includes(D.countries[id].capital)?D.countries[id].capital:land.slice().sort((a,b)=>D.provinces[b].industry-D.provinces[a].industry||a.localeCompare(b))[0];};
P.restoreCountry=function(id){const c=this.c(id);if(c.annexed||this.s.peaceConferences.some(f=>f.status==='open'&&f.defeated===id)||!this.sovereignLand(id).length)return false;const was=c.surrendered;c.surrendered=false;c.occupationUntil=0;this.s.capitalDays[id]=0;c.rebuilding=true;c.policy='civil';this.ensureCapital(id);if(was){c.stability=Math.max(45,c.stability-8);c.prosperity=Math.max(25,c.prosperity-12);c.treasury=Math.max(80,c.treasury);c.industry=Math.max(5,Math.round(c.industry*.9));c.reserveTarget=Math.min(12,c.initialArmy);const restored=Math.min(8,c.initialArmy);for(let i=0;i<restored;i++){const u={id:this.s.nextId++,number:i+1,country:id,province:c.capital,type:'infantry',strength:85,org:65,orders:[],experience:4,retreating:false,engaged:false,supply:1};this.s.armies.push(u);this.positionUnit(u);}if(id===this.s.player&&restored)this.log('army',`恢复治理：${c.short}在首都重建了 ${restored} 个步兵师。`);}this._supplyMaps=null;return true;};
function setTreatyMaster(game,nation,master){
 if(nation.commander&&nation.commander!==master?.id)for(const u of game.units(nation.id))if(!u.retreating)u.orders=[];
 nation.commander=null;
 nation.airCommander=null;
 nation.overlord=master?.id??null;
 nation.subjectSince=game.s.day;
 if(master){
  nation.faction=master.faction;
  game.s.relations[game.relKey(nation.id,master.id)]=60;
 }else nation.faction=null;
}
P.signPeaceTreaty=function(id,actor=this.s.player){const c=this.conference(id);if(!c||c.status!=='open'||c.stage!=='review'||actor!==null&&!c.participants.some(p=>p.id===actor)&&actor!==c.defeated)return this.fail('请先预览有效的最终和约');this.validateConference(c);
 const stale=Object.values(c.settled).find(d=>unavailableSubjectDemand(this,c,d));
 if(stale)return this.fail(this.c(stale.subject).short+'：'+unavailableSubjectDemand(this,c,stale)+'。请返回谈判，取消失效条款并返还点数。');
 const affected=new Set(Object.values(c.originalOwners));for(const region of c.regions){const owner=this.projectedPeaceOwner(c,region);this.s.provinces[region].sovereign=owner;this.s.provinces[region].owner=owner;affected.add(owner);for(const cell of Game.operations.byProvince[region])delete this.s.control[cell.key];}
 const political=c.capital&&c.settled[c.capital],loser=c.defeated&&this.c(c.defeated);
 if(loser){
  const newMaster=political?.kind==='puppet'&&!this.c(political.beneficiary).surrendered?this.c(this.c(political.beneficiary).overlord||political.beneficiary):null;
  setTreatyMaster(this,loser,newMaster);loser.peacePending=null;
  for(const nation of Object.values(this.s.countries)){
   if(nation.overlord!==loser.id)continue;
   const term=c.settled[subjectSlot(nation.id)],master=term?this.c(term.beneficiary):c.subjectPrices?null:newMaster;
   setTreatyMaster(this,nation,master);
   if(term)this.log('diplomacy',`${nation.short}的宗主权按和约移交给${master.short}。`);
  }
 }
 const rep=c.settled.reparations;if(rep&&loser)this.s.reparations.push({from:loser.id,to:rep.beneficiary,until:this.s.day+1095,conference:c.id});
 for(const [a,b]of c.warPairs){this.s.truce[this.relKey(a,b)]=Math.max(this.s.truce[this.relKey(a,b)]||0,this.s.day+(loser?1460:730));for(const cell of Game.operations.cells.values()){const owner=this.s.control[cell.key],base=this.baseOwner(cell);if(owner&&(base===a&&owner===b||base===b&&owner===a))delete this.s.control[cell.key];}}
 c.status='signed';c.stage='signed';c.signedDay=this.s.day;delete c.reviewBackup;for(const country of affected){const nation=this.c(country);if(!this.sovereignLand(country).length){nation.annexed=true;nation.surrendered=true;nation.occupationUntil=0;nation.overlord=null;for(const subject of Object.values(this.s.countries))if(subject.overlord===country){subject.overlord=null;subject.faction=null;}this.s.armies=this.s.armies.filter(u=>u.country!==country);}else{nation.annexed=false;this.ensureCapital(country);if(nation.surrendered)this.restoreCountry(country);}}
 settleTradeRegister(this);
 for(const p of c.participants){const country=this.c(p.id);country.prestige+=Math.round(5+p.share*20);if(!this.enemies(p.id).length)country.policy='civil';}
 this.refreshControl();const affectedParties=new Set([...c.participants.map(p=>p.id),...c.warPairs.flat(),c.defeated]);for(const u of this.s.armies){if(affectedParties.has(u.country)){u.orders=[];u.engaged=false;}const cell=Game.operations.nearestCell(u.x,u.y,25);if(cell&&(affectedParties.has(u.country)||c.regions.includes(cell.province))&&!this.allies(u.country,this.s.control[cell.key]||this.baseOwner(cell))&&!this.atWar(u.country,this.s.control[cell.key]||this.baseOwner(cell))){u.province=this.c(u.country).capital;delete u.x;delete u.y;this.positionUnit(u);}}
 if(loser){this.pruneArmyGroups?.();this.reconcileMilitaryAccess?.();}
 this.recoverRetreats?.();this._supplyMaps=null;const activeWars=new Set(this.s.wars.map(w=>w.effortId));for(const rec of Object.values(this.s.warEffort))if(!activeWars.has(rec.id))for(const e of Object.values(rec.entries))e.seen={};this.s.peaceConferences=this.s.peaceConferences.filter((f,i)=>f.status==='open'||i>=this.s.peaceConferences.length-40);this.s.chronicle.push({day:this.s.day,text:`${loser?loser.name:'交战各方'}签署战后和约，边界与政府处置生效。`});this.log('diplomacy','战后和约已签署：领土、附属关系与赔款正式生效。');return this.ok('和约已经生效，可以继续发展国家');};
const tick=P.tick;
P.tick=function(){if(this.pendingConference())return;for(const w of this.s.wars){for(const [a,b]of [[w.a,w.b],[w.b,w.a]]){const c=this.c(a),deployed=this.units(a).filter(u=>this.legalOwner(u.province)===b).length,contact=this.s.battles.some(x=>x.attacker===a&&x.defender===b||x.attacker===b&&x.defender===a),navy=this.warServiceSupport?this.warServiceSupport(a,b,'navy'):c.ships>0&&c.navalMission!=='port'&&c.navalZone===this.c(b).navalZone?.25:0,air=this.warServiceSupport?this.warServiceSupport(a,b,'air'):c.planes>0&&c.airTarget===b?.25:0;this.recordWarEffort(a,b,'support',Math.min(1,deployed/8+(contact?.25:0)+navy+air));}}tick.call(this);for(const c of this.s.peaceConferences.filter(c=>c.status==='open'&&!c.participants.some(p=>p.id===this.s.player)&&c.defeated!==this.s.player)){if(c.stage==='bidding')this.preparePeaceTreaty(c.id,null);if(!this.signPeaceTreaty(c.id,null).ok&&c.stage==='review')this.returnPeaceBidding(c.id);}this.s.reparations=this.s.reparations.filter(r=>r.until>this.s.day);};
});
