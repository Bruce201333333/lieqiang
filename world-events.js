/* Political crises emerge from campaign conditions; dates provide context, never a compulsory result. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n));
D.worldNewsActions=['world-policy','world-observe','world-aid','world-pressure','world-report','world-rebuild','world-cooperate','world-autonomy'];
D.worldEventRules={russia:{earliest:1915,checkDays:14,triggerPressure:60,triggerChecks:3,foreignDecisionDays:21,reformReviewDays:45,governmentReviewDays:60},france:{earliest:1915,warDays:240,exhaustion:50,stability:55,triggerChecks:2},germany:{earliest:1916,warDays:365,exhaustion:65,stability:45,ships:3,triggerChecks:2},league:{minimumMajorParticipants:3,minimumWarDays:90,peaceDelay:30,pledgeDays:365}};
const sources={russia:'https://nzhistory.govt.nz/war/russian-empire-facts',france:'https://www.nam.ac.uk/explore/1917-year-stalemate',germany:'https://www.bundesarchiv.de/themen-entdecken/online-entdecken/dokumente-zur-zeitgeschichte/aufstand-der-matrosen-in-kiel/',league:'https://www.ungeneva.org/en/about/league-of-nations/overview'};
const history={russia:'现实历史中，1917 年俄国的社会动乱与军队哗变促使沙皇退位。临时政府继续参战；布尔什维克随后夺权，并推动停战与和约。本局是否发生类似转折，取决于实际战争压力和政府回应。',france:'现实历史中，1917 年法国攻势受挫、损失惨重，部分前线部队发生兵变。休整和改善军需成为重建军队信任的重要课题。',germany:'现实历史中，1918 年德国水兵反对不利局势下的最后出击。基尔的抗议扩大，成为德国革命的重要事件之一。',league:'现实历史中，国际联盟的盟约在大战后的和平谈判中形成，国联于 1920 年成立。通过国际协商维护和平，成为战后秩序的重要尝试。'};
const policies={
 unrest:[{policy:'reform',label:'让杜马参与治理，调整粮食配给',detail:'财政 −80（允许赤字）· 稳定 +12 · 厌战 −10 · 压力 −30；45 天后复查'},{policy:'repress',label:'维持紧急统治，优先保证前线',detail:'政治力 +25 · 陆军组织 +5 · 稳定 −8 · 压力 +18；危机可能扩大'}],
 abdication:[{policy:'provisional',label:'同意让位，由临时政府接手',detail:'转为临时政府 · 稳定 +10 · 厌战 −8；60 天后决定战争路线'},{policy:'constitutional',label:'保留王室，建立负责任的立宪内阁',detail:'转为君主立宪 · 稳定 +8 · 压力 −25；军备生产暂减 5%'}],
 provisional:[{policy:'peace',label:'优先寻求停战，召开土地与制宪会议',detail:'稳定 +8 · 压力 −25；仍在战争时开启仅涉及俄国的停战谈判，领土由会议决定'},{policy:'offensive',label:'继续履行军事承诺，维持战争动员',detail:'政治力 +30 · 装备 +60 · 厌战 +10 · 压力 +20；60 天后复查'}],
 dual:[{policy:'coalition',label:'组成广泛联合政府，推进制宪',detail:'转为共和国 · 稳定 +12 · 压力 −25；保留当前战争，半年重组期'},{policy:'soviet',label:'支持苏维埃接管，提出和平议程',detail:'苏维埃中央政府与反对武装发生内战 · 实际动员及战损；提出俄国停战议程，不自动更换军事阵营'}],
 french:[{policy:'rest',label:'轮换前线，改善军需与休假',detail:'稳定 +8 · 厌战 −10 · 陆军组织 +12；120 天内攻击 −8%、补给 +8%'},{policy:'persist',label:'维持攻势，加紧战争动员',detail:'政治力 +30 · 装备 +60 · 厌战 +8；45 天后复查军心'}],
 fleet:[{policy:'cancel',label:'取消冒险出击，协商海军改革',detail:'舰队改为港内待命 · 稳定 +8 · 厌战 −8；保留所有舰艇'},{policy:'sortie',label:'坚持出击，要求舰队履行命令',detail:'舰队在当前位置转为巡逻 · 政治力 +30 · 稳定 −8 · 厌战 +8；30 天后复查'}],
 kiel:[{policy:'republic',label:'接受共和改革，成立国民政府',detail:'转为共和国 · 稳定 +15；舰队回到待命，当前战争需另行谈判'},{policy:'compromise',label:'保留君主立宪，撤销出击命令',detail:'转为君主立宪 · 稳定 +8；舰队待命，陆军组织 −5'}]
};
D.worldEventPolicies=policies;
const countryOf={russia:'RU',france:'FR',germany:'DE'},chainStages={russia:['unrest','abdication','provisional','dual'],france:['french'],germany:['fleet','kiel']};
P.governmentSummary=function(id){return this.c(id).governmentLabel||'现行政府';};
P.setGovernment=function(id,type){const c=this.c(id),names={monarchy:'帝国政府',constitutional:'君主立宪政府',provisional:'临时政府',republic:'共和国政府',soviet:'苏维埃政府'};c.government=type;c.governmentLabel=names[type];if(id==='RU'){c.name={monarchy:'俄罗斯帝国',constitutional:'俄罗斯立宪帝国',provisional:'俄罗斯临时政府',republic:'俄罗斯共和国',soviet:'俄罗斯苏维埃共和国'}[type];c.leader={monarchy:'帝国政府',constitutional:'立宪内阁',provisional:'临时政府委员会',republic:'制宪政府',soviet:'人民委员会'}[type];}if(id==='DE'&&type==='republic'){c.name='德意志共和国';c.leader='国民政府';}if(id==='DE'&&type==='constitutional')c.leader='立宪内阁';};
P.politicalConditions=function(id){const c=this.c(id),land=this.sovereignLand(id),assets=this.controlledAssets()[id],retained=land.reduce((n,p)=>n+(assets.shares[p]||0),0),lost=land.length?clamp(1-retained/land.length,0,1):1,units=this.units(id),org=units.reduce((n,u)=>n+u.org,0)/Math.max(1,units.length),war=this.enemies(id).length>0;
 const pressure=clamp((65-c.stability)*.9+c.exhaustion*.55+(war?14:0)+(c.treasury<0?12:0)+(c.prosperity<40?8:0)+lost*30+(org<50&&war?10:0)-(c.completed.includes('national_'+id+'_0')?12:0));return {war,lost,org,pressure,warDays:c.warDays,stability:c.stability,exhaustion:c.exhaustion};};
P.addPoliticalModifier=function(id,key,days,effects){const c=this.c(id);c.politicalModifiers=c.politicalModifiers.filter(m=>m.key!==key);c.politicalModifiers.push({key,until:this.s.day+days,effects:{...effects}});};
P.politicalArmistice=function(id){if(this.pendingConference(id))return false;const wars=this.s.wars.filter(w=>w.a===id||w.b===id).map(w=>({...w}));if(!wars.length)return false;const parties=[...new Set(wars.flatMap(w=>[w.a,w.b]))],enemies=this.enemies(id),regions=Object.keys(this.s.provinces).filter(p=>(this.legalOwner(p)===id&&enemies.includes(this.s.provinces[p].owner)||this.s.provinces[p].owner===id&&enemies.includes(this.legalOwner(p))));this.s.wars=this.s.wars.filter(w=>w.a!==id&&w.b!==id);for(const enemy of enemies)this.s.truce[this.relKey(id,enemy)]=this.s.day+730;
 for(const b of [...this.s.battles])if(b.units?.some(uid=>this.s.armies.find(u=>u.id===uid)?.country===id))this.finishBattle(b);for(const u of this.units(id)){u.orders=[];u.engaged=false;this.clearRetreat?.(u);}this.recoverRetreats?.();this._supplyMaps=null;this.createPeaceConference(null,parties,regions,wars,{armistice:true});this.log('diplomacy',this.c(id).short+'政府提出停战议程，各方进入和平会议，其他国家之间的战争继续。');return true;};
P.worldDecision=function(chain,stage,title,context){const id=countryOf[chain],state=this.s.worldEvents[chain];state.phase=stage;state.policy=null;state.nextDay=id===this.s.player?0:this.s.day+21;const own=id===this.s.player,enemy=this.atWar(this.s.player,id),choices=own?policies[stage].map(x=>({...x,action:'world-policy'})):[{label:enemy?'通过外交渠道加大施压':'调拨军需，支持缓和危机',detail:enemy?'关系 −10 · 对方危机压力 +8；不能代替其决定政体':'装备 −40（需要库存）· 对方装备 +40、稳定 +3 · 关系 +8 · 缓和国内压力；其政府仍自行决定',action:enemy?'world-pressure':'world-aid'},{label:'保持不干预，观察其政府决定',detail:'本国政治力 +10；不代替该国选择政体、阵营或领土',action:'world-observe'}];return this.publishNews('world-'+chain+'-'+stage+(state.cycle?'-'+state.cycle:''),{title,section:'国际重大事件 · 国内危机',place:this.c(id).short,history:history[chain],source:sources[chain],context:context+' '+(own?'你正在领导该国，下面的选择将决定政府路线。':'这是该国的国内危机。你只能调整本国回应，该国政府将在约 21 天内按局势作出决定。'),worldEvent:{chain,stage,owner:id},choices});};
P.worldOutcome=function(chain,key,title,context){return this.publishNews('world-'+chain+'-'+key+(this.s.worldEvents[chain]?.cycle?'-'+this.s.worldEvents[chain].cycle:''),{title,section:'局势追踪 · 后续报道',place:countryOf[chain]?this.c(countryOf[chain]).short:'国际会议',history:history[chain],source:sources[chain],context,choices:[{label:'关注外交和解与民生恢复',detail:'本国稳定 +2；已作出的政府决定不被重置',action:'world-report'},{label:'研究新局势，调整重建计划',detail:'本国政治力 +10；继续按实际条约与阵营行动',action:'world-rebuild'}]});};
P.applyWorldPolicy=function(chain,stage,policy){const id=countryOf[chain],c=this.c(id),s=this.s.worldEvents[chain];s.policy=policy;s.nextDay=0;const reward=r=>this.reward(id,r),org=n=>{for(const u of this.units(id))u.org=clamp(u.org+n);},fleet=mission=>{for(const g of this.serviceGroups(id,'navy'))g.mission=mission;c.navalMission=mission;c.serviceDefaults.navy={zone:c.navalZone,mission};};
 if(chain==='russia'){
  if(stage==='unrest'){s.phase='review';s.nextDay=this.s.day+45;if(policy==='reform'){reward({money:-80,stability:12,exhaustion:-10});s.pressure=clamp(s.pressure-30);s.reformed=true;}else{reward({pp:25,stability:-8});org(5);s.pressure=clamp(s.pressure+18);}}
  if(stage==='abdication'){this.setGovernment(id,policy);reward({stability:policy==='provisional'?10:8,exhaustion:policy==='provisional'?-8:0});s.pressure=clamp(s.pressure-(policy==='provisional'?15:25));s.phase=policy==='provisional'?'government-review':'constitution-review';s.nextDay=this.s.day+60;if(policy==='constitutional')this.addPoliticalModifier(id,'constitutional-transition',120,{production:-.05});}
  if(stage==='provisional'){if(policy==='peace'){reward({stability:8});s.pressure=clamp(s.pressure-25);this.setGovernment(id,'republic');this.politicalArmistice(id);s.phase='settled';this.addPoliticalModifier(id,'land-and-constitution',180,{production:.04});this.worldOutcome(chain,'republic','俄国召开制宪与土地会议','俄国政府选择和平与制宪路线。停战会议决定占领地区的永久归属；盟友之间其他战争不受这项选择直接终止。');}else{reward({pp:30,equipment:60,exhaustion:10});s.pressure=clamp(s.pressure+20);s.phase='offensive-review';s.nextDay=this.s.day+60;}}
  if(stage==='dual'){this.setGovernment(id,policy==='soviet'?'soviet':'republic');reward({stability:policy==='soviet'?8:12});s.pressure=clamp(s.pressure-25);this.addPoliticalModifier(id,'government-reorganization',180,policy==='soviet'?{production:-.12,supply:-.06}:{production:-.06});if(policy==='soviet'){this.politicalArmistice(id);this.setAlignment(id,'neutral');}s.phase='settled';this.worldOutcome(chain,'new-government',policy==='soviet'?'俄国革命：苏维埃接管中央政府':'俄国组建联合制宪政府',policy==='soviet'?'新政府提出和平议程，原有阵营在停战与和谈完成后转向中立。各地反对力量和军队重组仍将使半年内的生产与补给承压。':'联合政府推进制宪，政体改为共和国。当前军事盟约和战争继续有效，政府需要通过实际外交结束战争。');}
 }
 if(chain==='france'){s.phase='review';s.nextDay=this.s.day+45;if(policy==='rest'){reward({stability:8,exhaustion:-10});org(12);this.addPoliticalModifier(id,'frontline-rotation',120,{attack:-.08,supply:.08});}else reward({pp:30,equipment:60,exhaustion:8});}
 if(chain==='germany'){if(stage==='fleet'){s.phase='review';s.nextDay=this.s.day+30;if(policy==='cancel'){fleet('port');reward({stability:8,exhaustion:-8});}else{fleet('patrol');reward({pp:30,stability:-8,exhaustion:8});}}if(stage==='kiel'){fleet('port');this.setGovernment(id,policy==='republic'?'republic':'constitutional');reward({stability:policy==='republic'?15:8});if(policy==='compromise')org(-5);this.addPoliticalModifier(id,'naval-political-transition',120,{production:-.04});s.phase='settled';this.worldOutcome(chain,'government','德国达成新的政府安排',this.c(id).governmentLabel+'成立，舰队停止冒险出击并保留现役装备。停战与领土仍需实际谈判，改革不自动把国家送入其他阵营。');}}
 if(id!==this.s.player)this.log('country',c.short+'政府回应：'+policies[stage].find(p=>p.policy===policy).label+'。');
};
P.chooseWorldAI=function(chain,stage){const id=countryOf[chain],c=this.c(id),s=this.s.worldEvents[chain],p=this.politicalConditions(id);if(stage==='unrest')return c.treasury>=0||c.stability>=35||c.completed.includes('national_RU_0')?'reform':'repress';if(stage==='abdication')return c.stability<38||s.pressure>=75?'provisional':'constitutional';if(stage==='provisional')return c.exhaustion>=65||p.lost>=.2||c.stability<40?'peace':'offensive';if(stage==='dual')return c.stability<32||s.pressure>=85?'soviet':'coalition';if(stage==='french')return c.exhaustion>=60||p.org<50?'rest':'persist';if(stage==='fleet')return c.stability<35||p.lost>=.2?'cancel':'sortie';if(stage==='kiel')return c.stability<30||p.lost>=.4?'republic':'compromise';};
// Fronts in separate treaties can belong to the same fighting, but campaigns years apart cannot.
function connectedFronts(fronts){
 const remaining=new Set(fronts),groups=[];
 while(remaining.size){
  const group=[remaining.values().next().value];remaining.delete(group[0]);
  for(const front of group)for(const other of remaining){
   if(front.start>=other.end||other.start>=front.end)continue;
   if(front.a!==other.a&&front.a!==other.b&&front.b!==other.a&&front.b!==other.b)continue;
   remaining.delete(other);group.push(other);
  }
  groups.push(group);
 }
 return groups;
}
function postwarSettlement(game){
 const s=game.s,rules=D.worldEventRules.league;
 if(!s.peaceConferences.some(c=>c.status==='signed'))return null;
 const byPair=new Map();
 for(const record of Object.values(s.warEffort)){
  if(!Number.isInteger(record.since)||record.since<0)continue;
  const key=game.relKey(record.a,record.b);
  if(!byPair.has(key))byPair.set(key,[]);
  byPair.get(key).push(record);
 }
 for(const records of byPair.values())records.sort((a,b)=>b.since-a.since);
 const fronts=s.wars.map(w=>({a:w.a,b:w.b,start:w.since,end:Infinity}));
 for(const treaty of s.peaceConferences)for(const [a,b] of treaty.warPairs||[]){
  const record=byPair.get(game.relKey(a,b))?.find(r=>r.since<=treaty.day);
  if(record){
   const fought=Object.values(record.entries).some(e=>e.damage>0||e.losses>0||e.occupation>0||e.navy>0||e.air>0);
   fronts.push({a,b,start:record.since,end:treaty.day,treaty,fought});
  }
 }
 const settled=[];
 for(const group of connectedFronts(fronts)){
  if(group.some(f=>f.treaty?.status!=='signed'))continue;
  const signed=Math.max(...group.map(f=>f.treaty.signedDay??f.end));
  if(s.day-signed<rules.peaceDelay)continue;
  // Count three majors on linked fronts with at least one common 90-day window.
  const starts=new Set(group.map(f=>f.start));
  for(const start of starts){
   const concurrent=group.filter(f=>f.start<=start&&f.end>=start+rules.minimumWarDays);
   const witness=connectedFronts(concurrent).filter(fronts=>fronts.some(f=>f.fought))
    .map(fronts=>D.playable.filter(id=>fronts.some(f=>f.a===id||f.b===id)))
    .find(majors=>majors.length>=rules.minimumMajorParticipants);
   if(witness){settled.push({signed,majors:witness});break;}
  }
 }
 return settled.sort((a,b)=>b.signed-a.signed)[0]||null;
}
P.processWorldEvents=function(){const w=this.s.worldEvents;if(!w||this.s.day<w.nextCheck)return;w.nextCheck=this.s.day+14;
 for(const chain of ['russia','france','germany']){const id=countryOf[chain],c=this.c(id),s=w[chain];if(c.surrendered||c.annexed||c.overlord||this.pendingConference(id))continue;const p=this.politicalConditions(id);
  if(s.phase==='quiet'){if(chain==='russia'){s.pressure=clamp(s.pressure*.6+p.pressure*.4);s.checks=this.year()>=1915&&s.pressure>=60?s.checks+1:0;if(s.checks>=3)this.worldDecision(chain,'unrest','俄国民生与军队危机','粮食供应、战争消耗和政治代表问题正在汇合。当前稳定 '+Math.round(c.stability)+'%、厌战 '+Math.round(c.exhaustion)+'%、危机压力 '+Math.round(s.pressure)+'。');}
   if(chain==='france'){s.checks=this.year()>=1915&&p.war&&c.warDays>=240&&c.exhaustion>=50&&c.stability<55&&(p.org<65||c.losses>=60)?s.checks+1:0;if(s.checks>=2)this.worldDecision(chain,'french','法国前线出现集体请愿','长期战争与军需压力使部分前线部队要求休整。实际平均组织度 '+Math.round(p.org)+'%，厌战 '+Math.round(c.exhaustion)+'%。');}
   if(chain==='germany'){const threatened=this.serviceGroups(id,'navy').some(g=>g.mission!=='port'&&this.seaControl(id,g.zone)<.35);s.checks=this.year()>=1916&&p.war&&c.warDays>=365&&c.exhaustion>=65&&c.stability<45&&c.ships>=3&&(p.lost>=.15||threatened)?s.checks+1:0;if(s.checks>=2)this.worldDecision(chain,'fleet','德国舰队的最后出击之争','不利战局下，海军内部对再次出击产生分歧。取消行动可以保留舰队，强行出击可能扩大政治危机。');}continue;}
  if(!s.nextDay||this.s.day<s.nextDay)continue;
  if(policies[s.phase]){if(id===this.s.player)continue;const stage=s.phase,policy=this.chooseWorldAI(chain,stage);this.applyWorldPolicy(chain,stage,policy);if(!this.s.newsSeen['world-'+chain+'-ai-'+stage])this.worldOutcome(chain,'ai-'+stage,c.short+'政府作出回应','政府选择：'+policies[stage].find(x=>x.policy===policy).label+'。这项选择已经生效；后续报道会继续追踪国内压力和战争走向。');continue;}
  if(chain==='russia'){s.pressure=clamp(s.pressure*.55+p.pressure*.45);if(s.phase==='review'){if(s.policy==='reform'&&c.stability>=45&&s.pressure<65){this.setGovernment(id,'constitutional');s.phase='settled';s.nextDay=0;this.worldOutcome(chain,'reforms','俄国改革暂时稳定局势','杜马参与治理与粮食安排缓解了政治危机。俄国沿立宪路线发展，没有因进入某个历史年份而被强制革命。');}else this.worldDecision(chain,'abdication','俄国政府面临权力重组','此前措施未能平息不满，政府需要重新安排权力。政体改变不会自动变更领土或军事阵营。');}
   else if(s.phase==='government-review')this.worldDecision(chain,'provisional','俄国临时政府的战争抉择','新政府必须在继续战争与优先停火之间作出决定。战场压力和此前国际援助仍在影响国内信任。');
   else if(s.phase==='offensive-review'){if(p.war&&(c.stability<50&&c.exhaustion>=55||s.pressure>=70))this.worldDecision(chain,'dual','俄国革命：双重政权的抉择','战争继续消耗临时政府的支持，苏维埃与制宪派正在争夺国家的未来。');else{s.phase='settled';s.nextDay=0;this.setGovernment(id,'republic');this.worldOutcome(chain,'constitutional-republic','俄国制宪进程继续','国内压力暂时得到控制，政府继续制宪。既有战争与条约按照当前战役处理。');}}
   else if(s.phase==='constitution-review'){s.phase='settled';s.nextDay=0;this.worldOutcome(chain,'constitution','俄国立宪内阁完成重组','立宪内阁保留王室，推进议会治理。现有盟约与战争没有因政体改革被清除。');}}
  if(chain==='france'&&s.phase==='review'){s.phase='settled';s.nextDay=0;if(s.policy==='persist'&&(c.stability<50||p.org<60)){for(const u of this.units(id))u.org=clamp(u.org-10);this.addPoliticalModifier(id,'army-trust-crisis',180,{attack:-.12,supply:-.1});this.worldOutcome(chain,'unrest','法军军心危机扩大','此前维持攻势的选择使部队信任下降。陆军组织降低，半年内攻击和补给受影响；部队、装备仍按实际战斗保留。');}else this.worldOutcome(chain,'recovery','法国前线逐步恢复秩序','部队经过调整后重新整顿，政府将继续承担此前选择的短期军事代价。');}
  if(chain==='germany'&&s.phase==='review'){if(s.policy==='sortie'&&p.war&&(c.stability<45||c.exhaustion>=70))this.worldDecision(chain,'kiel','基尔水兵抗议扩大','舰队出击争议扩大为政府危机。现役舰艇不会因这条新闻凭空消失，但政府需要回应改革要求。');else{s.phase='settled';s.nextDay=0;this.worldOutcome(chain,'naval-compromise','德国海军危机暂时平息','政府与海军代表达成安排，出击争议没有发展成必然的政权更替。');}}
 }
 const l=w.league;
 if(l.phase!=='waiting'||this.enemies(this.s.player).length||this.c().surrendered||this.pendingConference())return;
 const peaceful=Object.values(this.s.countries).filter(c=>D.playable.includes(c.id)&&!c.surrendered&&!c.annexed&&!c.overlord&&!this.enemies(c.id).length&&c.stability>=45);
 if(peaceful.length<3)return;
 const settlement=postwarSettlement(this);
 if(settlement){
  l.phase='proposal';l.settlementDay=settlement.signed;this.publishNews('world-league-proposal',{title:'战后国际合作组织提案',section:'国际重大事件 · 战后秩序',place:'国际和平会议',history:history.league,source:sources.league,context:settlement.majors.map(id=>this.c(id).short).join('、')+'曾卷入同一场大战。最后一份相关和约已于 '+this.date(settlement.signed).toISOString().slice(0,10)+' 签署。随着各国转入重建，代表们提议成立国际合作组织，通过协商化解新的争端。',choices:[{label:'加入合作框架，承诺一年优先外交',detail:'关系 +10 · 财政 +80 · 一年内不能主动准备或发动新战争；180 天生产 +5%',action:'world-cooperate'},{label:'保留外交行动自由，先参与观察',detail:'政治力 +30；不获得重建援助，也不承担这项一年承诺',action:'world-autonomy'}]});}
};
P.worldEventOverview=function(){const w=this.s.worldEvents;return ['russia','france','germany'].map(key=>{const id=countryOf[key],s=w[key],c=this.c(id),labels={quiet:'尚未形成重大危机',settled:'本轮危机已处理',unrest:'民生与军队危机',review:'等待政策后续',abdication:'权力重组抉择','government-review':'临时政府观察期',provisional:'战争路线抉择','offensive-review':'继续战争的后续','constitution-review':'立宪内阁重组',dual:'双重政权抉择',french:'前线不满',fleet:'舰队出击争议',kiel:'水兵与政府危机'};return {id,name:c.short,government:this.governmentSummary(id),phase:labels[s.phase]||s.phase,pressure:key==='russia'?Math.round(s.pressure):Math.round(this.politicalConditions(id).pressure),nextDay:s.nextDay};});};
const init=P.initializeCampaign,process=P.processInternationalNews,resolve=P.resolveNews,status=P.newsChoiceStatus,bonus=P.bonus,justify=P.justify,declare=P.declare,assessment=P.aiInvasionAssessment;
P.initializeCampaign=function(fresh=false){init.call(this,fresh);if(this.s.worldEventVersion!==undefined&&this.s.worldEventVersion!==1)throw Error('存档国际局势版本无效');this.s.worldEventVersion=1;const state=()=>({phase:'quiet',pressure:0,checks:0,nextDay:0,policy:null});this.s.worldEvents??={nextCheck:this.s.day+14,russia:state(),france:state(),germany:state(),league:{phase:'waiting',members:[]},majorParticipants:[...new Set(this.s.wars.flatMap(w=>[w.a,w.b]).filter(id=>D.playable.includes(id)))]};const w=this.s.worldEvents,phases=['quiet','unrest','review','abdication','government-review','constitution-review','provisional','offensive-review','dual','settled','french','fleet','kiel'];if(!w||!Number.isInteger(w.nextCheck)||w.nextCheck<0||!Array.isArray(w.majorParticipants)||w.majorParticipants.some(id=>!D.playable.includes(id))||!w.league||!['waiting','proposal','formed'].includes(w.league.phase)||!Array.isArray(w.league.members)||w.league.members.some(id=>!D.countries[id])||new Set(w.league.members).size!==w.league.members.length||['russia','france','germany'].some(k=>{const s=w[k];return !s||!phases.includes(s.phase)||!Number.isFinite(s.pressure)||s.pressure<0||s.pressure>100||!Number.isInteger(s.checks)||s.checks<0||!Number.isInteger(s.nextDay)||s.nextDay<0||s.policy!==null&&!Object.values(policies).flat().some(p=>p.policy===s.policy);}))throw Error('存档国际局势无效');
 if(w.league.phase==='proposal'&&w.league.settlementDay===undefined){
  const settlement=postwarSettlement(this);
  if(settlement)w.league.settlementDay=settlement.signed;
  else{
   const key='world-league-proposal',pending=this.s.newsFeed.find(n=>n.key===key&&n.status==='pending');
   if(pending){this.s.newsFeed=this.s.newsFeed.filter(n=>n!==pending);this.s.newsQueue=this.s.newsQueue.filter(id=>id!==pending.id);}
   delete this.s.newsSeen[key];w.league.phase='waiting';
  }
 }
 for(const c of Object.values(this.s.countries)){c.government??=['FR','CH'].includes(c.id)?'republic':D.playable.includes(c.id)&&c.id!=='GB'?'monarchy':'constitutional';c.governmentLabel??=c.government==='monarchy'?(['RU','DE','AH','OT'].includes(c.id)?'帝国政府':'君主制政府'):c.government==='republic'?'共和国政府':'君主立宪政府';c.politicalModifiers??=[];c.diplomaticRestraintUntil??=0;if(!['monarchy','constitutional','provisional','republic','soviet'].includes(c.government)||typeof c.governmentLabel!=='string'||!Number.isInteger(c.diplomaticRestraintUntil)||c.diplomaticRestraintUntil<0||!Array.isArray(c.politicalModifiers)||c.politicalModifiers.some(m=>!m||typeof m.key!=='string'||!Number.isInteger(m.until)||m.until<0||!m.effects||Object.entries(m.effects).some(([k,v])=>!['production','attack','supply'].includes(k)||!Number.isFinite(v)||v<-.5||v>.5)))throw Error('存档政府或政治修正无效');}
 for(const c of Object.values(this.s.countries))if(['RU','DE'].includes(c.id)&&c.government!=='monarchy')this.setGovernment(c.id,c.government);
 for(const n of this.s.newsFeed){if(n.choices.some(c=>['world-policy','world-aid','world-pressure','world-observe'].includes(c.action))&&!n.worldEvent)throw Error('存档国际事件缺少所属国家');if(n.worldEvent){const e=n.worldEvent;if(!countryOf[e.chain]||e.owner!==countryOf[e.chain]||!chainStages[e.chain].includes(e.stage)||n.choices.some(c=>c.action==='world-policy'&&!policies[e.stage].some(p=>p.policy===c.policy)))throw Error('存档国际事件决策无效');}}return this;};
P.bonus=function(id,key){return bonus.call(this,id,key)+(this.c(id)?.politicalModifiers||[]).filter(m=>m.until>this.s.day).reduce((n,m)=>n+(m.effects[key]||0),0);};
P.processInternationalNews=function(){process.call(this);this.processWorldEvents();};
P.newsChoiceStatus=function(item,index){const r=status.call(this,item,index);if(!r.available)return r;const choice=item.choices[index];if(choice.action==='world-aid'&&this.c().equipment<40)return {available:false,reason:'需要 40 装备库存；可选择保持观察'};if(choice.action==='world-policy'&&(!item.worldEvent||item.worldEvent.owner!==this.s.player||this.s.worldEvents[item.worldEvent.chain].phase!==item.worldEvent.stage))return {available:false,reason:'该国政府状态已变化，请查看后续报道'};return r;};
P.resolveNews=function(id,index){const item=this.pendingNews(),choice=item?.choices[index];if(!item||!choice)return this.fail('新闻选项无效');const r=resolve.call(this,id,index);if(!r.ok)return r;const e=item.worldEvent;
 if(choice.action==='world-policy')this.applyWorldPolicy(e.chain,e.stage,choice.policy);
 if(choice.action==='world-aid'){this.c().equipment-=40;this.reward(e.owner,{equipment:40,stability:3});this.s.worldEvents[e.chain].pressure=clamp(this.s.worldEvents[e.chain].pressure-10);this.s.relations[this.relKey(this.s.player,e.owner)]=clamp(this.relation(this.s.player,e.owner)+8,-100,100);}
 if(choice.action==='world-pressure'){this.s.worldEvents[e.chain].pressure=clamp(this.s.worldEvents[e.chain].pressure+8);this.reward(e.owner,{stability:-3});this.s.relations[this.relKey(this.s.player,e.owner)]=clamp(this.relation(this.s.player,e.owner)-10,-100,100);}
 if(['world-observe','world-rebuild'].includes(choice.action))this.reward(this.s.player,{pp:10});if(choice.action==='world-report')this.reward(this.s.player,{stability:2});
 if(['world-cooperate','world-autonomy'].includes(choice.action)){const l=this.s.worldEvents.league;l.phase='formed';const candidates=Object.values(this.s.countries).filter(c=>c.id!==this.s.player&&!c.surrendered&&!c.annexed&&!c.overlord&&!this.enemies(c.id).length&&c.stability>=55&&!c.aiWarPlan);l.members=candidates.map(c=>c.id);if(choice.action==='world-cooperate')l.members.push(this.s.player);else this.reward(this.s.player,{pp:30});for(const member of l.members){const c=this.c(member);c.diplomaticRestraintUntil=this.s.day+365;this.reward(member,{relations:10,money:80});this.addPoliticalModifier(member,'international-reconstruction',180,{production:.05});}this.worldOutcome('league','formed','国际合作框架成立','成员国：'+l.members.map(id=>this.c(id).short).join('、')+'。成员承诺一年内优先外交解决争端，仍可防御外来攻击；该框架不会自动组成军事同盟。');}return r;};
P.justify=function(id,target){if(this.c(id).diplomaticRestraintUntil>this.s.day)return this.fail('国际合作承诺期间优先外交，还需 '+(this.c(id).diplomaticRestraintUntil-this.s.day)+' 天才能准备主动战争');return justify.call(this,id,target);};
P.declare=function(id,target,scripted=false){if(this.c(id).diplomaticRestraintUntil>this.s.day)return this.fail('国际合作承诺期间不能主动宣战，受到攻击仍可防御');return declare.call(this,id,target,scripted);};
P.aiInvasionAssessment=function(id,target){if(this.c(id).diplomaticRestraintUntil>this.s.day)return {available:false,reason:'国际合作承诺优先外交'};return assessment.call(this,id,target);};
});
