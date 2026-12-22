/* National development, measured escalation, sustainable armies and an open-ended world. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dayMs=86400000,clone=o=>JSON.parse(JSON.stringify(o));
D.policies={civil:{name:'民用经济',revenue:1.1,military:.7,maintenance:1,desc:'财政与民生优先，军需产出较低。'},partial:{name:'有限动员',revenue:1,military:1,maintenance:1.2,desc:'扩大备战，兼顾国内经济。'},war:{name:'战时经济',revenue:.9,military:1.22,maintenance:1.45,desc:'提高军需产出，承担更高军费与社会压力。'}};
D.projects=[
{id:'industrial',name:'扩建工业园区',icon:'industry',days:160,money:240,ip:80,desc:'增加 2 座工厂，提高长期产能。',max:12},
{id:'infrastructure',name:'铁路与运输网',icon:'train',days:140,money:180,ip:60,desc:'补给效率 +4%，降低军队维护费。',max:5},
{id:'education',name:'教育与科学基金',icon:'research',days:180,money:220,ip:50,desc:'科研速度 +4%，繁荣度 +4。',max:5},
{id:'welfare',name:'公共卫生与民生',icon:'people',days:90,money:150,ip:20,desc:'稳定度 +7、繁荣度 +6、厌战度 −5。',max:99}
];
D.provinceBuildings={
 civilFactory:{name:'民用工厂',category:'economy',desc:'本区工业容量 +1，每日另有 0.20 民用收入；占领与失地影响收益。',ip:70,treasury:140,days:110,max:3},
 militaryFactory:{name:'军工厂',category:'economy',desc:'每级增加 1 点专用军工产能，用于装备、火炮、坦克和飞机的生产。',ip:90,treasury:155,days:100,max:2},
 supplyHub:{name:'补给中心',category:'logistics',desc:'提高本地区的补给与部队承载，可为陆上连通的邻区提供前运。',ip:65,treasury:95,days:70,max:2},
 railway:{name:'铁路',category:'logistics',desc:'提高连通地区的运输效率，缓解部队集结造成的补给压力。',ip:45,treasury:70,days:50,max:2},
 navalBase:{name:'海军基地',category:'logistics',desc:'为沿岸驻军与海运补给提供支援，每级增加 1 点舰船生产容量。',ip:100,treasury:135,days:100,max:2},
 fort:{name:'碉堡',category:'defense',desc:'本区友军停止行军时，每级提高 12% 防御。',ip:70,treasury:30,days:50,max:3},
 antiAir:{name:'防空阵地',category:'defense',desc:'每级削弱本区敌军的制空和对地支援战力 20%，最高削弱 40%。',ip:55,treasury:65,days:55,max:2},
 airfield:{name:'空军基地',category:'defense',desc:'建成后，本国及有军事通行权的盟友可以驻扎和转场。',ip:80,treasury:110,days:75,max:1}
};
const startingAirfields=new Set([...Object.values(D.countries).filter(c=>c.planes>0).map(c=>c.capital),'rhineland','lorraine','petrograd','piedmont']);
const startingSupplyHubs=new Set(Object.values(D.countries).map(c=>c.capital));
const startingNavalBases=new Set([
 'london','scotland','brittany','marseille','hannover','pomerania','petrograd','odessa',
 'trieste','constantinople','naples','belgium','netherlands','barcelona','portugal','denmark',
 'norway','sweden','romania','bulgaria','greece'
]);
function regionalLimit(province,kind){
 const region=D.provinces[province];
 if(!region||!Object.hasOwn(D.provinceBuildings,kind))return 0;
 if(kind==='navalBase'&&!region.sea)return 0;
 const building=D.provinceBuildings[kind];
 if(kind!=='civilFactory')return building.max;
 return region.terrain==='urban'?3:['mountains','desert'].includes(region.terrain)?1:2;
}
function initializeProvinceBuildings(game){
 const version=game.s.provinceBuildingVersion;
 if(version!==undefined&&version!==1&&version!==2)throw Error('存档地区建设版本无效');
 for(const [province,v] of Object.entries(game.s.provinces)){
  if(version===undefined){
   v.fort??=0;
   v.airfield=startingAirfields.has(province)?1:0;
   v.civilFactory=0;
   v.construction=null;
  }
  if(version!==2){
   v.supplyHub=startingSupplyHubs.has(province)?1:0;
   v.navalBase=startingNavalBases.has(province)?1:0;
   v.railway=0;
   v.antiAir=0;
   v.militaryFactory=0;
  }
  for(const kind of Object.keys(D.provinceBuildings)){
   if(!Number.isInteger(v[kind])||v[kind]<0||v[kind]>regionalLimit(province,kind))throw Error('存档地区建筑等级无效');
  }
  const q=v.construction;
  if(q!==null&&(!q||!Object.hasOwn(D.provinceBuildings,q.kind)||!Object.hasOwn(D.countries,q.builder)||q.total!==D.provinceBuildings[q.kind].days||
   !Number.isInteger(q.remaining)||q.remaining<1||q.remaining>q.total||v[q.kind]>=regionalLimit(province,q.kind)))throw Error('存档地区工程无效');
 }
 game.s.provinceBuildingVersion=2;
}
P.provinceBuildingLevel=function(province,kind){return Object.hasOwn(D.provinceBuildings,kind)?this.s.provinces[province]?.[kind]||0:0;};
P.provinceConstructionStatus=function(id,province,kind){
 const c=this.c(id),v=this.s.provinces[province],building=Object.hasOwn(D.provinceBuildings,kind)&&D.provinceBuildings[kind];
 const level=this.provinceBuildingLevel(province,kind),max=regionalLimit(province,kind);
 let reason='';
 if(this.s.historical)reason='地区建设在沙盒模式开放';
 else if(!v||!building||!c)reason='请选择有效的地区和建筑';
 else if(v.owner!==id)reason='只能在本国控制的地区开工';
 else if(c.annexed||c.surrendered)reason='国家已停止抵抗';
 else if(kind==='navalBase'&&!max)reason='海军基地只能建在沿海地区';
 else if(v.construction)reason='本区已有在建工程';
 else if(level>=max)reason='已达本区建设上限';
 else if(c.treasury<building.treasury||c.ip<building.ip)reason='需要 '+building.treasury+' 财政与 '+building.ip+' 工业点';
 return {available:!reason,reason,level,max,treasury:building?.treasury??0,ip:building?.ip??0,days:building?.days??0};
};
P.startProvinceConstruction=function(id,province,kind){
 const status=this.provinceConstructionStatus(id,province,kind);
 if(!status.available)return this.fail(status.reason);
 const c=this.c(id);
 c.ip-=status.ip;c.treasury-=status.treasury;
 this.s.provinces[province].construction={kind,builder:id,remaining:status.days,total:status.days};
 const message=D.provinces[province].name+'已开工建设'+D.provinceBuildings[kind].name+'，工期 '+status.days+' 天';
 if(id===this.s.player)this.log('development',message);
 return this.ok(message);
};
P.interruptProvinceConstruction=function(province){
 const v=this.s.provinces[province],q=v.construction;
 if(!q||v.owner===q.builder&&!this.c(q.builder).surrendered&&!this.c(q.builder).annexed)return false;
 v.construction=null;
 if(q.builder===this.s.player)this.log('development',D.provinces[province].name+'的'+D.provinceBuildings[q.kind].name+'工程已中止。');
 return true;
};
P.processProvinceConstruction=function(){
 if(this.s.historical)return;
 for(const [province,v] of Object.entries(this.s.provinces)){
  const q=v.construction;
  if(!q||this.interruptProvinceConstruction(province))continue;
  q.remaining--;
  if(q.remaining>0)continue;
  v[q.kind]++;
  if(q.kind==='civilFactory'){
   // Account for other national factory gains first so this one stays on the chosen site.
   this.syncIndustrialSites();
   v.factories++;
   const c=this.c(q.builder);c.industry++;c.industryAccounted++;
  }
  v.construction=null;
  if(q.builder===this.s.player)this.log('development',D.provinces[province].name+'的'+D.provinceBuildings[q.kind].name+'已竣工。');
 }
};
P.planProvinceConstruction=function(id){
 const c=this.c(id),land=this.owned(id);
 if(this.s.historical||id===this.s.player||c.surrendered||!land.length||land.some(p=>this.s.provinces[p].construction))return;
 const enemies=this.enemies(id);
 const front=land.filter(p=>D.provinces[p].near.some(n=>enemies.includes(this.s.provinces[n].owner)));
 const rear=land.filter(p=>!front.includes(p));
 const has=(sites,kind)=>sites.some(p=>this.s.provinces[p][kind]>0);
 const unbuilt=(sites,kind)=>sites.filter(p=>!this.s.provinces[p][kind]);
 const choices=[];
 const aircraft=c.planes>0||c.tech.includes('recon');
 if(aircraft&&!has(land,'airfield'))choices.push(['airfield',land]);
 if(!has(land,'supplyHub'))choices.push(['supplyHub',rear.concat(front)]);
 if(front.length){
  if(!has(front,'supplyHub')&&land.length>=2)choices.push(['supplyHub',front]);
  if(aircraft&&!has(front,'airfield'))choices.push(['airfield',front]);
  if(enemies.some(enemy=>this.c(enemy).planes>0))choices.push(['antiAir',unbuilt(front.filter(p=>this.s.provinces[p].supplyHub||this.s.provinces[p].airfield),'antiAir')]);
  choices.push(['fort',unbuilt(front,'fort')],['railway',unbuilt(front,'railway')]);
  choices.push(['militaryFactory',rear],['fort',front]);
 }
 if(c.ships>=3&&!has(land,'navalBase'))choices.push(['navalBase',land.filter(p=>D.provinces[p].sea)]);
 choices.push(['civilFactory',rear],['railway',rear.filter(p=>this.s.provinces[p].supplyHub)]);
 for(const [kind,sites] of choices){
  const site=sites.find(p=>this.provinceConstructionStatus(id,p,kind).available);
  if(site&&c.treasury>=D.provinceBuildings[kind].treasury+150&&c.ip>=D.provinceBuildings[kind].ip+70){
   this.startProvinceConstruction(id,site,kind);
   return;
  }
 }
};
D.developmentGoals=[
{id:'scholars',name:'科学起步',desc:'完成 2 项科技',check:(g,c)=>c.tech.length>=2,reward:{pp:35,money:100,prestige:8}},
{id:'builder',name:'工业奠基',desc:'工业比开局增加 6 座',check:(g,c)=>g.industry(c.id)>=c.initialIndustry+6,reward:{pp:40,money:120,prestige:10}},
{id:'citizens',name:'安定与繁荣',desc:'稳定度 ≥85，繁荣度 ≥60',check:(g,c)=>c.stability>=85&&c.prosperity>=60,reward:{pp:40,money:100,prestige:10}},
{id:'partners',name:'贸易伙伴',desc:'同时维持 2 份贸易协定',check:(g,c)=>g.activeTreaties(c.id,'trade').length>=2,reward:{pp:35,money:100,prestige:10}},
{id:'prepared',name:'有备无患',desc:'完成 3 项国策，装备储备 ≥800',check:(g,c)=>c.completed.length>=3&&c.equipment>=800,reward:{pp:40,money:100,prestige:10}},
{id:'reconstruction',name:'和平建设者',desc:'完成 4 个国家建设项目',check:(g,c)=>c.finishedProjects>=4,reward:{pp:50,money:150,prestige:15}}
];
P.initializeCampaign=function(fresh=false){
 initializeProvinceBuildings(this);
 const migrating=this.s.campaignVersion!==3;this.s.startDate??='1914-07-01';if(!/^\d{4}-\d{2}-\d{2}$/.test(this.s.startDate)||!Number.isFinite(Date.parse(this.s.startDate)))throw Error('存档起始日期无效');
 this.s.treaties??=[];this.s.chronicle??=[];this.s.worldWarScheduled??=null;this.s.worldWarStarted??=false;this.s.nextCrisis??=Math.max(this.s.day+(fresh?1:30),this.dayForDate('1914-07-28'));this.s.nextDomesticEvent??=this.s.day+120;this.s.truce??={};this.s.peaceUntil??=this.year()<1913?this.dayForDate('1913-01-01'):0;this.s.ended=false;this.s.result=null;
 if(fresh){this.s.tension=12;this.s.logs=[];this.log('history',`${this.year()} 年，列强尚在和平中竞争。工业、外交与社会改革将决定未来。`);this.log('country',`你已接掌${this.c().name}。先规划国家建设、科研和国策；没有固定的战役终止年份。`);}
 for(const c of Object.values(this.s.countries)){
  c.treasury??=320;c.prosperity??=50;c.exhaustion??=this.enemies(c.id).length?8:0;c.prestige??=0;c.policy??='civil';c.policyChanged??=-999;c.projects??=[];c.development??={industrial:0,infrastructure:0,education:0,welfare:0};c.finishedProjects??=0;c.trainingUntil??=0;c.cooldowns??={};c.justifications??=[];c.intelMissions??=[];c.intelReports??={};c.technologyLevels??={};c.achievements??=[];c.initialIndustry??=D.countries[c.id].industry;c.initialArmy??=this.units(c.id).length||20;c.reserveTarget??=c.initialArmy;c.autoReserve??=true;c.autoPause??=true;c.occupationUntil??=c.surrendered?this.s.day+180:0;c.rebuilding??=false;
  if(fresh)c.allocation={military:35,civil:55,naval:10};
  if(!Number.isFinite(c.treasury)||!Number.isFinite(c.exhaustion)||!Number.isFinite(c.prosperity)||!D.policies[c.policy]||!Array.isArray(c.projects)||!Array.isArray(c.justifications)||!Array.isArray(c.achievements))throw Error('存档国家发展数据无效');
 }
 if(migrating&&!fresh&&this.s.wars.length){this.s.worldWarStarted=true;this.s.worldWarDay??=Math.max(0,this.s.day-5);}if(migrating&&this.s.crisis)this.s.nextCrisis=this.s.day+540;
 for(const u of this.s.armies)u.experience??=5;
 if(!Array.isArray(this.s.treaties)||this.s.treaties.some(t=>!['trade','pact'].includes(t.type)||!D.countries[t.a]||!D.countries[t.b]||!Number.isFinite(t.until)))throw Error('存档外交条约无效');
 for(const c of Object.values(this.s.countries)){if(c.projects.some(q=>!D.projects.some(p=>p.id===q.id)||!Number.isFinite(q.days)||q.days<=0||!Number.isFinite(q.progress)||q.progress<0)||c.justifications.some(j=>!D.countries[j.target]||!Number.isFinite(j.ready)||!Number.isFinite(j.expires))||!Array.isArray(c.intelMissions)||c.intelMissions.some(m=>!D.countries[m.target]||!Number.isFinite(m.remaining))||Object.values(c.development).some(v=>!Number.isFinite(v)||v<0)||Object.values(c.technologyLevels).some(v=>!Number.isInteger(v)||v<0))throw Error('存档建设或情报数据无效');}
 this.s.campaignVersion=3;return this;
};
P.date=function(day=this.s.day){return new Date(Date.parse(this.s.startDate||D.startDate)+day*dayMs);};
P.dayForDate=function(date){return Math.round((Date.parse(date)-Date.parse(this.s.startDate||D.startDate))/dayMs);};
P.phase=function(){if(this.enemies(this.s.player).length)return '战争与动员';if(this.year()<1913)return '和平建设';if(this.year()<1914)return '武装和平';if(this.year()<1919)return '危机时代';return '战后新世界';};
P.activeTreaties=function(id,type){
 return this.s.treaties.filter(t=>(!type||t.type===type)&&(t.a===id||t.b===id)&&t.until>this.s.day&&
  !this.atWar(t.a,t.b)&&(t.type!=='trade'||!this.c(t.a).annexed&&!this.c(t.b).annexed));
};
P.hasTreaty=function(a,b,type){return this.activeTreaties(a,type).some(t=>t.a===b||t.b===b);};
P.truceDays=function(a,b){return Math.max(0,(this.s.truce[this.relKey(a,b)]||0)-this.s.day);};
P.budget=function(id=this.s.player){const c=this.c(id),industry=this.industryDetail(id),ind=industry.effective,war=this.enemies(id).length>0,p=D.policies[c.policy],trades=this.activeTreaties(id,'trade').length,income=ind*.032*(.65+c.prosperity/160)*(.8+c.allocation.civil/200)*p.revenue+trades*.45+(industry.civilIncome||0);const upkeep=(this.units(id).length*(war?.036:.012)+c.ships*.003+c.planes*.002)*p.maintenance*(1-Math.min(.15,c.development.infrastructure*.025));return {income,upkeep,net:income-upkeep};};
P.productionRate=function(id=this.s.player){const base=this.tankCapacity(id);return {equipment:base*.34,artillery:base*.036,ip:this.industry(id)*.11};};
P.projectCost=function(id,project){const p=D.projects.find(p=>p.id===project),level=this.c(id).development[project]||0;return p?{money:Math.round(p.money*(1+level*.22)),ip:p.ip,days:p.days+level*15}:null;};
P.startProject=function(id,project){const c=this.c(id),p=D.projects.find(p=>p.id===project),cost=this.projectCost(id,project);if(!p)return this.fail('未知建设计划');if(c.surrendered)return this.fail('停战重建准备中，暂不能开工');if(c.projects.length)return this.fail('请先完成正在进行的国家建设项目');if((c.development[project]||0)>=p.max)return this.fail('这项长期建设已完成');if(c.treasury<cost.money||c.ip<cost.ip)return this.fail(`需要 ${cost.money} 财政资金与 ${cost.ip} 工业点`);c.treasury-=cost.money;c.ip-=cost.ip;c.projects.push({id:project,progress:0,days:cost.days});this.log('development',`${c.short}启动「${p.name}」，预计 ${cost.days} 天。`);return this.ok('国家建设项目已开工');};
P.setPolicy=function(id,policy){const c=this.c(id);if(!D.policies[policy])return this.fail('未知经济政策');if(c.policy===policy)return this.fail('当前已实行这一政策');if(this.s.day-c.policyChanged<90)return this.fail('政策调整至少间隔 90 天');if(policy==='partial'&&this.s.tension<30&&!this.enemies(id).length)return this.fail('世界紧张度达到 30% 或参战后可有限动员');if(policy==='war'&&this.s.tension<75&&!this.enemies(id).length)return this.fail('参战或紧张度达到 75% 后可实行战时经济');const cost=policy==='civil'?0:policy==='partial'?35:60;if(c.pp<cost)return this.fail(`需要 ${cost} 政治力`);c.pp-=cost;c.policy=policy;c.policyChanged=this.s.day;if(policy==='war')c.stability=Math.max(10,c.stability-3);return this.ok(`已实行${D.policies[policy].name}`);};
P.nationalDecision=function(id,type){const c=this.c(id);if((c.cooldowns[type]||0)>this.s.day)return this.fail(`还需等待 ${c.cooldowns[type]-this.s.day} 天`);if(type==='exercise'){if(c.pp<20||c.treasury<80)return this.fail('演习需要 20 政治力与 80 财政资金');c.pp-=20;c.treasury-=80;c.trainingUntil=this.s.day+45;c.cooldowns.exercise=this.s.day+180;return this.ok('开始 45 天联合演习，和平部队将积累训练经验');}if(type==='bonds'){if(!this.enemies(id).length)return this.fail('战争期间才能发行战争公债');if(c.pp<50)return this.fail('需要 50 政治力');c.pp-=50;c.treasury+=350;c.exhaustion=clamp(c.exhaustion+3,0,100);c.cooldowns.bonds=this.s.day+365;return this.ok('战争公债募集 350 财政资金，社会压力略有上升');}if(type==='reform'){if(c.pp<45)return this.fail('改革需要 45 政治力');c.pp-=45;c.prosperity=clamp(c.prosperity+5,0,100);c.stability=clamp(c.stability+4,0,100);c.cooldowns.reform=this.s.day+240;return this.ok('行政改革：繁荣度 +5、稳定度 +4');}return this.fail('未知国家决议');};
P.tradeStatus=function(id,target){
 const c=this.c(id),other=this.c(target),own=this.activeTreaties(id,'trade'),partner=this.activeTreaties(target,'trade');
 const treaty=own.find(t=>t.a===target||t.b===target),limit=3;
 const slots=(country,list)=>country.id===this.s.player?`${country.short} ${list.length}/${limit}`:`${country.short} ${list.length} 份（不限）`;
 const usage=slots(c,own)+' · '+slots(other,partner);
 let reason='';
 if(id===target||this.atWar(id,target)||c.annexed||other.surrendered||other.annexed)reason='请选择一个和平国家开展贸易';
 else if(treaty)reason='贸易协定已在生效';
 else if(id===this.s.player&&own.length>=limit||target===this.s.player&&partner.length>=limit)reason=this.c(this.s.player).short+'的贸易名额已满';
 else if(this.relation(id,target)<0)reason='关系达到 0 后才愿意签订贸易协定';
 else if(c.pp<30)reason='需要 30 政治力';
 return {available:!reason,reason,treaty,usage};
};
P.trade=function(id,target){
 const status=this.tradeStatus(id,target);
 if(!status.available)return this.fail(`${status.reason}（${status.usage}）`);
 const c=this.c(id);
 c.pp-=30;this.s.treaties.push({type:'trade',a:id,b:target,until:this.s.day+1095});c.prestige+=3;this.s.relations[this.relKey(id,target)]=clamp(this.relation(id,target)+8,-100,100);this.log('diplomacy',`${c.short}与${this.c(target).short}签订三年贸易协定，双方获得持续贸易收入。`);return this.ok('贸易协定生效，双方每日财政收入 +0.45');
};
P.nonaggression=function(id,target){const c=this.c(id);if(id===target||this.atWar(id,target)||this.c(target).surrendered)return this.fail('请选择和平国家签订条约');if(this.hasTreaty(id,target,'pact'))return this.fail('互不侵犯条约已生效');if(this.relation(id,target)<20)return this.fail('关系达到 +20 才能签署互不侵犯条约');if(c.pp<35)return this.fail('需要 35 政治力');c.pp-=35;this.s.treaties.push({type:'pact',a:id,b:target,until:this.s.day+730});return this.ok('两年互不侵犯条约已生效，双方无法主动宣战');};
P.justify=function(id,target){const c=this.c(id);if(id===target||this.allies(id,target)||this.atWar(id,target)||this.c(target).surrendered)return this.fail('请选择尚未交战的非盟友国家');if(this.s.day<this.s.peaceUntil)return this.fail(`和平建设保护期持续至 1913 年，尚有 ${this.s.peaceUntil-this.s.day} 天`);if(this.hasTreaty(id,target,'pact')||this.truceDays(id,target)>0)return this.fail('互不侵犯或停战条约尚未到期');if(c.justifications.some(j=>j.target===target&&j.expires>this.s.day))return this.fail('对该国的战争准备已在进行或已经完成');if(c.pp<35)return this.fail('需要 35 政治力开展 90 天战争准备');c.pp-=35;c.justifications.push({target,ready:this.s.day+90,expires:this.s.day+450});this.s.tension=clamp(this.s.tension+5,0,100);this.log('diplomacy',`${c.short}开始对${this.c(target).short}进行 90 天战争准备。`);return this.ok('战争准备已开始，90 天后获得宣战理由');};
const originalDeclare=P.declare,originalAlliance=P.alliance;
P.declare=function(id,target,scripted=false){if(!scripted){if(this.s.day<this.s.peaceUntil)return this.fail('当前处于和平建设保护期，可先发展经济与外交');if(this.hasTreaty(id,target,'pact')||this.truceDays(id,target)>0)return this.fail('条约保护期内不能宣战');if(!this.c(id).justifications.some(j=>j.target===target&&j.ready<=this.s.day&&j.expires>this.s.day))return this.fail('请先完成 90 天战争准备');}const r=originalDeclare.call(this,id,target,scripted);if(r.ok){this.c(id).justifications=this.c(id).justifications.filter(j=>j.target!==target);this.s.treaties=this.s.treaties.filter(t=>!this.atWar(t.a,t.b));for(const c of Object.values(this.s.countries))if(this.enemies(c.id).length&&c.id!==this.s.player){c.policy='partial';c.allocation={military:65,civil:20,naval:15};}}return r;};
const originalAddWar=P.addWar;
P.addWar=function(a,b){if(this.hasTreaty(a,b,'pact')||this.truceDays(a,b)>0)return;originalAddWar.call(this,a,b);};
P.peace=function(id,target){const c=this.c(id);if(!this.atWar(id,target))return this.fail('双方并未交战');if(c.pp<60)return this.fail('需要 60 政治力');const wars=this.s.wars.filter(w=>w.a===id||w.b===id),since=Math.min(...wars.map(w=>w.since));if(this.s.day-since<90)return this.fail('战事持续 90 天后可提出停战');if(this.score(id)<this.score(target)*.85&&this.c(target).exhaustion<40)return this.fail('对方拒绝谈判，需要更多战略筹码或等待双方厌战');c.pp-=60;const a=Object.keys(this.s.countries).filter(x=>this.allies(id,x)),b=Object.keys(this.s.countries).filter(x=>this.allies(target,x));this.s.wars=this.s.wars.filter(w=>{const ending=a.includes(w.a)&&b.includes(w.b)||a.includes(w.b)&&b.includes(w.a);if(ending)this.s.truce[this.relKey(w.a,w.b)]=this.s.day+730;return !ending;});this.s.battles=[];for(const x of [...a,...b])if(!this.enemies(x).length){this.c(x).policy='civil';this.c(x).exhaustion=Math.max(0,this.c(x).exhaustion-10);for(const u of this.units(x)){u.orders=[];u.engaged=false;this.clearRetreat?.(u);}}this.s.tension=Math.max(10,this.s.tension-20);this.log('diplomacy',`${c.short}与${this.c(target).short}达成停战，双方阵营获得两年停战保护。`);return this.ok('停战协议生效，开始恢复经济与民生');};
P.alliance=function(id,target){const r=originalAlliance.call(this,id,target);if(r.ok)this.c(id).prestige+=5;return r;};
P.sendIntelligence=function(id,target){const c=this.c(id);if(id===target)return this.fail('本国情报无需搜集');if(c.intelMissions.some(m=>m.target===target))return this.fail('情报搜集正在进行');if(c.pp<25||c.treasury<60)return this.fail('需要 25 政治力与 60 财政资金');c.pp-=25;c.treasury-=60;c.intelMissions.push({target,remaining:45});return this.ok('情报小组将在 45 天后提供半年有效的详细报告');};
P.intelligence=function(observer,target){const c=this.c(target),exact=observer===target||this.allies(observer,target)||(this.c(observer).intelReports[target]||0)>this.s.day,range=n=>exact?`${n}`:`${Math.max(0,Math.floor(n*.8))}–${Math.ceil(n*1.2)}`;return {exact,army:range(this.units(target).length),ships:range(c.ships),planes:range(c.planes),industry:this.industry(target),faction:this.factionName(c.faction,c.id),policy:D.policies[c.policy].name,stability:Math.round(c.stability),exhaustion:Math.round(c.exhaustion),tech:exact?c.tech.map(id=>D.techs.find(t=>t.id===id)?.name).filter(Boolean):[],relation:this.relation(observer,target)};};
P.research=function(id,techId){const c=this.c(id),t=D.techs.find(t=>t.id===techId);if(!t)return this.fail('未知科技');if(c.surrendered)return this.fail('停战准备期内暂不能立项');if(!t.repeatable&&c.tech.includes(techId)||c.research.some(r=>r.id===techId))return this.fail('该科技已研发或正在研究');if(c.research.length>=c.slots)return this.fail('科研槽位已满');if(t.requires&&!c.tech.includes(t.requires))return this.fail('需要先完成前置科技');if(t.year>this.year()+2)return this.fail(`该技术时代尚早，可在 ${t.year-2} 年起进行超前研究`);const level=c.technologyLevels[techId]||0,days=Math.ceil((t.days+level*60)*(1+Math.max(0,t.year-this.year())*.5));c.research.push({id:techId,progress:0,days});return this.ok(`研究已立项，基础耗时 ${days} 天`);};
D.trainingCosts={infantry:{money:70,manpower:10,equipment:60,artillery:8,ip:50,days:70},armor:{money:130,manpower:8,equipment:140,artillery:18,ip:100,days:100},navy:{money:140,manpower:2,equipment:60,artillery:12,ip:100,days:120},air:{money:90,manpower:1,equipment:45,artillery:0,ip:65,days:80}};
P.trainingStatus=function(id,type,province){const c=this.c(id),cost=D.trainingCosts[type],labels={money:'财政',manpower:'人力（k）',equipment:'步兵装备',artillery:'火炮',ip:'工业点'},shortages=[],reasons=[];if(!cost)return {available:false,reason:'未知兵种',shortages:[],cost:null};if(c.surrendered)reasons.push('请先完成和谈，恢复治理');if(c.queue.length>=5)reasons.push('训练队列已满（5 / 5）');if(type==='armor'&&!c.tech.includes('tank'))reasons.push('请先研发履带底盘与装甲工程');if(type==='air'&&!c.tech.includes('recon'))reasons.push('请先研发航空侦察');for(const key of Object.keys(labels)){const have=key==='money'?c.treasury:c[key],need=cost[key];if(have+1e-9<need)shortages.push({key,label:labels[key],have,need,missing:need-have});}reasons.push(...shortages.map(x=>`${x.label}不足：需要 ${x.need}，现有 ${Math.floor(x.have*10)/10}，还缺 ${Math.ceil(x.missing*10)/10}`));let p=province||c.capital;if(type==='navy'&&!D.provinces[p]?.sea)p=this.owned(id).find(p=>D.provinces[p].sea);if(!p||this.s.provinces[p]?.owner!==id)reasons.push('请选择有效的本国部署地'+(type==='navy'?'（海军需要沿岸）':''));return {available:!reasons.length,reason:reasons.join('；'),shortages,cost,province:p};};
P.recruit=function(id,type='infantry',province){const status=this.trainingStatus(id,type,province);if(!status.available)return this.fail(status.reason);const c=this.c(id),cost=status.cost;c.treasury-=cost.money;for(const k of ['manpower','equipment','artillery','ip'])c[k]-=cost[k];c.queue.push({type,province:status.province,progress:0,days:cost.days});return this.ok(`训练已安排，预计 ${cost.days} 天后服役`);};
D.armyCapacityRules={player:{peace:1.6,war:2,growth:.6},ai:{peace:1.18,war:1.4,growth:.35}};
P.armyCapacityBase=function(id){
 const c=this.c(id),war=this.enemies(id).length>0,player=id===this.s.player;
 const rule=player?D.armyCapacityRules.player:D.armyCapacityRules.ai;
 const multiplier=war?rule.war:rule.peace,growth=rule.growth;
 const industry=this.industry(id),base=c.initialArmy*multiplier;
 return {war,multiplier,growth,industry,base,limit:Math.round(base+Math.max(0,industry-c.initialIndustry)*growth)};
};
P.armyLimit=function(id,capacity=this.armyCapacityBase(id)){return capacity.limit;};
P.armyCapacity=function(id=this.s.player){
 const c=this.c(id),active=this.units(id).length,training=landDivisionsTraining(c),used=active+training;
 const capacity=this.armyCapacityBase(id),{war,multiplier,growth,industry,base}=capacity,limit=this.armyLimit(id,capacity);
 const nextIndustry=c.initialIndustry+Math.ceil((Math.max(used,limit)+.5-base)/growth-1e-9);
 const hint='有效工业达到 '+nextIndustry+' 可再招 1 师';
 return {war,multiplier,growth,industry,active,training,used,limit,nextIndustry,hint,
  shortage:used>=limit?'已达到陆军上限（'+used+' / '+limit+' 师）。'+hint+'。':''};
};
P.completeProject=function(c,q){const id=q.id;c.development[id]=(c.development[id]||0)+1;c.finishedProjects++;c.prestige+=3;if(id==='industrial')c.industry+=2;if(id==='infrastructure')c.bonuses.supply=(c.bonuses.supply||0)+.04;if(id==='education'){c.bonuses.research=(c.bonuses.research||0)+.04;c.prosperity=clamp(c.prosperity+4,0,100);}if(id==='welfare'){c.stability=clamp(c.stability+7,0,100);c.prosperity=clamp(c.prosperity+6,0,100);c.exhaustion=Math.max(0,c.exhaustion-5);}if(c.id===this.s.player)this.log('development',`建设完成：${D.projects.find(p=>p.id===id).name}。国家的长期实力得到提升。`);};
const baseReward=P.reward;
P.reward=function(id,reward){const c=this.c(id),rest={};for(const[k,v]of Object.entries(reward)){if(k==='money')c.treasury+=v;else if(['prosperity','prestige','exhaustion'].includes(k))c[k]+=v;else rest[k]=v;}baseReward.call(this,id,rest);c.prosperity=clamp(c.prosperity,0,100);c.exhaustion=clamp(c.exhaustion,0,100);};
P.season=function(){const m=this.date().getUTCMonth();return m===11||m<2?{name:'冬季',move:.8,combat:.93}:m<5?{name:'春季',move:.94,combat:1}:m<8?{name:'夏季',move:1,combat:1}:{name:'秋季',move:.94,combat:1};};
P.autoReserveEnabled=function(){const c=this.c();return c.overlord?c.subjectAutoReserve===true:c.autoReserve;};
P.toggleAutoReserve=function(){const c=this.c();c[c.overlord?'subjectAutoReserve':'autoReserve']=!this.autoReserveEnabled();};
function landDivisionsTraining(c){return c.queue.filter(q=>q.type==='infantry'||q.type==='armor').length+(c.divisionQueue?.length||0);}
P.tick=function(){
 this.s.ended=false;this.s.day++;this.processProvinceConstruction();
 for(const c of Object.values(this.s.countries)){
  if(c.surrendered){if(c.occupationUntil&&this.s.day>=c.occupationUntil)this.restoreCountry(c.id);else continue;}
  const id=c.id,ind=this.industry(id),war=this.enemies(id).length>0,budget=this.budget(id),rate=this.productionRate(id),production=1+Math.min(1.5,this.bonus(id,'production')),trades=this.activeTreaties(id,'trade').length;
  c.treasury=clamp(c.treasury+budget.net,-1000,99999);c.pp=Math.min(3000,c.pp+(c.stability>75?1.15:1));c.equipment=Math.min(5000+ind*70,c.equipment+rate.equipment);c.artillery=Math.min(1400+ind*15,c.artillery+rate.artillery);c.ip=Math.min(4000,c.ip+rate.ip);
  c.equipment=Math.max(0,c.equipment-this.units(id).length*(war?.075:.022));c.construction+=ind*c.allocation.civil/100*(D.countries[id].build||1)*(c.policy==='civil'?1.1:1)*(1+trades*.03);if(c.construction>=5000){c.construction-=5000;c.industry++;c.prestige+=2;if(id===this.s.player)this.log('production','一座新民用工厂竣工，国家工业能力 +1。');}
  if(this.processDockyards)this.processDockyards(c,ind,production);else{if(this.owned(id).some(p=>D.provinces[p].sea))c.shipProgress+=ind*c.allocation.naval/100*production*.6;if(c.shipProgress>=1600){c.shipProgress-=1600;c.ships++;if(id===this.s.player)this.log('production','船坞完成一艘新舰艇。');}}
  c.manpower=Math.min(4000,c.manpower+ind*.008*(D.countries[id].recruit||1)*(c.policy==='war'?1.2:1));const lossDelta=Math.max(0,c.losses-(c.lastLosses??c.losses));c.lastLosses=c.losses;
  if(war){c.warDays++;c.exhaustion=clamp(c.exhaustion+.035+lossDelta*.02+(c.treasury<0?.03:0),0,100);c.stability=clamp(c.stability-.012-c.exhaustion*.00015,10,100);}else{c.exhaustion=Math.max(0,c.exhaustion-(c.policy==='civil'?.12:.07));c.prosperity=clamp(c.prosperity+(c.policy==='civil'?.008:0),0,100);if(c.stability<75)c.stability+=.008;}
  c.research=c.research.filter(r=>{r.progress+=1+Math.min(.8,this.bonus(id,'research'));if(r.progress<r.days)return true;const t=D.techs.find(t=>t.id===r.id),level=c.technologyLevels[r.id]||0;c.technologyLevels[r.id]=level+1;if(!c.tech.includes(r.id))c.tech.push(r.id);for(const[k,v]of Object.entries(t.bonus))c.bonuses[k]=(c.bonuses[k]||0)+v/(t.repeatable?1+level*.3:1);c.prestige+=3;if(id===this.s.player)this.log('research',`研究完成：${t.name}${t.repeatable?' · 第'+(level+1)+'阶':''}。`);return false;});
  if(c.focus){c.focus.progress+=(D.countries[id].focus||1);if(c.focus.progress>=c.focus.days){const f=D.focuses.find(f=>f.id===c.focus.id);const repeated=c.completed.includes(f.id);if(!repeated)c.completed.push(f.id);c.focus=null;this.reward(id,f.reward);this.completePoliticalFocus?.(id,f);this.completeAutonomyFocus?.(id,f);if(repeated&&f.repeatable&&id===this.s.player)this.notifyCompletion?.('focus',f.id);c.prestige+=5;if(id===this.s.player)this.log('focus',`国家方略完成：${f.name}。`);}}
  c.projects=c.projects.filter(q=>{q.progress+=c.allocation.civil<20?.7:1;if(q.progress<q.days)return true;this.completeProject(c,q);return false;});
  c.queue=c.queue.filter(q=>{q.progress+=c.equipment<20?.65:1;if(q.progress<q.days)return true;const p=this.s.provinces[q.province].owner===id?q.province:this.owned(id)[0];if(!p)return false;if(['navy','air'].includes(q.type)&&this.completePlatformTraining)this.completePlatformTraining(c,q);else if(q.type==='navy')c.ships+=2;else if(q.type==='air')c.planes+=4;else{const u={id:this.s.nextId++,country:id,province:p,strength:100,org:80,type:q.type,...(q.designId?{designId:q.designId,tanks:q.tanks}:{}),battle:null,moving:null,experience:5,retreating:false,engaged:false,supply:1};this.s.armies.push(u);this.positionUnit(u);}if(id===this.s.player)this.log('army',q.autoReserve?'自动补充的步兵师已完成训练。':`一支新的${q.type==='navy'?'舰艇编队':q.type==='air'?'航空编队':'陆军师'}完成训练。`);return false;});
  c.intelMissions=c.intelMissions.filter(m=>{m.remaining--;if(m.remaining>0)return true;c.intelReports[m.target]=this.s.day+180;if(id===this.s.player)this.log('intelligence',`${this.c(m.target).name}详细情报已送达，有效期 180 天。`);return false;});
  for(const u of this.units(id))if(c.trainingUntil>this.s.day&&!u.engaged&&!u.retreating)u.experience=Math.min(35,(u.experience||0)+.18);
  if(id===this.s.player&&this.s.day%30===0&&this.autoReserveEnabled()&&c.treasury>150&&this.units(id).length+landDivisionsTraining(c)<c.reserveTarget){
   if(this.recruit(id,'infantry').ok){
    const order=c.queue.at(-1);order.autoReserve=true;
    this.log('army',`自动补充损失已安排 1 个步兵师，训练期 ${order.days} 天。`);
   }
  }
 }
 this.stepOperations(1);if(this.s.day%14===0){this.navalCombat();this.airCombat();}this.scriptedEvents();if(this.s.day%10===0)this.aiEconomy();if(this.s.day%7===0)this.aiMilitary();this.checkCapitulation();if(this.s.day%30===0){this.checkEnd();this.autodiplomacy();this.s.history.push({day:this.s.day,score:this.score(this.s.player),treasury:Math.round(this.c().treasury),industry:this.industry(this.s.player)});if(this.s.history.length>240)this.s.history.shift();}
};
P.aiEconomy=function(){for(const c of Object.values(this.s.countries)){
 const id=c.id;if(id===this.s.player||c.surrendered)continue;const war=this.enemies(id).length>0;
 if(!war&&c.policy!=='civil')this.setPolicy(id,'civil');if(war&&c.policy==='civil')this.setPolicy(id,'partial');
 if(c.research.length<c.slots){const priority=['rifle','trench','logistics','industry','recon','artillery','dreadnought','submarine','fighter','tank','storm','radio','electric','motor'];let ts=D.techs.filter(t=>(t.repeatable||!c.tech.includes(t.id))&&!c.research.some(r=>r.id===t.id)&&(!t.requires||c.tech.includes(t.requires))&&t.year<=this.year()+1);ts.sort((a,b)=>(priority.indexOf(a.id)<0?99:priority.indexOf(a.id))-(priority.indexOf(b.id)<0?99:priority.indexOf(b.id)));if(ts.length)this.research(id,ts[0].id);}
 if(!c.focus){const order=war?[...(this.politicalAIFocuses?.(id)||[]),'mobilize','unity','staff','industrial','railway','offensive']:[...(this.politicalAIFocuses?.(id)||[]),'unity',...(c.aiAlignmentPlan?['diplomatic_review']:[]),'industrial','railway','laboratory','mobilize','diplomats'];const fs=D.focuses.filter(f=>(!c.completed.includes(f.id)||f.repeatable)&&(!f.requires||c.completed.includes(f.requires))&&(!this.focusStatus||this.focusStatus(id,f.id).available)&&(!f.routeEntry||f.route===c.foreignPolicy));fs.sort((a,b)=>(order.indexOf(a.id)<0?99:order.indexOf(a.id))-(order.indexOf(b.id)<0?99:order.indexOf(b.id)));if(fs.length)this.focus(id,fs[0].id);}
 if(this.s.day%90===0)this.planProvinceConstruction(id);
 if(!c.projects.length&&c.treasury>330){const type=c.stability<65?'welfare':c.development.education<1?'education':c.development.industrial<3?'industrial':c.development.infrastructure<2?'infrastructure':'welfare';this.startProject(id,type);}
 const target=Math.min(this.armyLimit(id),c.initialArmy+(war?12:6)),landQueue=landDivisionsTraining(c);
 if(this.units(id).length+landQueue<target&&c.queue.length<2&&c.manpower>100&&c.treasury>(war?100:230)){let p=c.capital;if(this.s.provinces[p].owner!==id)p=this.owned(id)[0];this.recruit(id,'infantry',p);}
 if(war&&c.tech.includes('recon')&&c.planes<24&&c.treasury>200&&c.queue.length<3)this.recruit(id,'air');
 if(war&&c.treasury<0&&c.pp>50&&(c.cooldowns.bonds||0)<=this.s.day)this.nationalDecision(id,'bonds');
 if(war){if(!c.airCommander||c.airCommander!==c.overlord){c.airTarget=this.enemies(id).slice().sort((a,b)=>this.units(b).length-this.units(a).length)[0];if(c.serviceGroups)c.serviceDefaults.air={zone:c.airTarget,mission:c.airMission};}}else if(this.s.day%180===0&&c.pp>80){const partner=Object.values(this.s.countries).find(t=>t.id!==id&&t.id!==this.s.player&&!t.surrendered&&!this.hasTreaty(id,t.id,'trade')&&this.relation(id,t.id)>=0);if(partner)this.trade(id,partner.id);}
 }};
P.navalCombat=function(){const spent=new Set();for(const w of this.s.wars){const a=this.c(w.a),b=this.c(w.b);if(spent.has(a.id)||spent.has(b.id)||a.navalZone!==b.navalZone||a.navalMission==='port'||b.navalMission==='port'||!a.ships||!b.ships)continue;spent.add(a.id);spent.add(b.id);const ratio=this.navalPower(a.id,a.navalZone)/Math.max(1,this.navalPower(b.id,b.navalZone)),la=this.random()<Math.min(.4,.13/ratio)?1:0,lb=this.random()<Math.min(.4,.13*ratio)?1:0;a.ships=Math.max(0,a.ships-la);b.ships=Math.max(0,b.ships-lb);if(this.recordWarEffort){this.recordWarEffort(a.id,b.id,'navy',lb);this.recordWarEffort(b.id,a.id,'navy',la);}if((la||lb)&&(a.id===this.s.player||b.id===this.s.player))this.log('navy',`${D.seas[a.navalZone].name}海战：${a.short}损失 ${la} 艘，${b.short}损失 ${lb} 艘。`);}};
P.airCombat=function(){for(const w of this.s.wars){const a=this.c(w.a),b=this.c(w.b);if(!a.planes||!b.planes||!(a.airTarget===b.airTarget||a.airTarget===b.id&&b.airTarget===a.id))continue;const ratio=a.planes*(1+Math.min(1,this.bonus(a.id,'air')))/Math.max(1,b.planes*(1+Math.min(1,this.bonus(b.id,'air')))),la=this.random()<Math.min(.25,.1/ratio)?1:0,lb=this.random()<Math.min(.25,.1*ratio)?1:0;a.planes=Math.max(0,a.planes-la);b.planes=Math.max(0,b.planes-lb);if(this.recordWarEffort){this.recordWarEffort(a.id,b.id,'air',lb);this.recordWarEffort(b.id,a.id,'air',la);}if((la||lb)&&(a.id===this.s.player||b.id===this.s.player))this.log('air',`空战：${a.short}损失 ${la} 架，${b.short}损失 ${lb} 架。`);}};
P.scriptedEvents=function(){
 if(this.s.day>=this.s.nextDomesticEvent){this.s.nextDomesticEvent=this.s.day+240;if(this.s.events.length===0&&!this.c().surrendered){const variants=[{title:'国家工业展览',text:'新工艺与公共教育正在吸引社会关注。政府可以投入资金推广成果，也可以先充实财政储备。',options:[{label:'资助教育与技术推广',detail:'花费 80 财政 · 科研速度 +3% · 繁荣度 +3',cost:80,reward:{research:.03,prosperity:3}},{label:'鼓励民间投资',detail:'财政 +60 · 政治力 +15',reward:{money:60,pp:15}}]},{title:'城市与工人',text:'工业扩张也带来了住房和卫生压力。如何在增长与公共服务之间分配资源？',options:[{label:'改善公共卫生',detail:'花费 70 财政 · 稳定度 +6 · 繁荣度 +4',cost:70,reward:{stability:6,prosperity:4}},{label:'组织劳资协商',detail:'花费 20 政治力 · 稳定度 +4',ppCost:20,reward:{stability:4}},{label:'暂缓追加预算',detail:'财政 +30',reward:{money:30}}]},{title:'国际商贸使团',text:'商人希望改善与邻国的经济联系，军方则希望安排一次后备军演习。',options:[{label:'接待国际商贸使团',detail:'各国关系 +8 · 财政 +40',reward:{relations:8,money:40}},{label:'增加国防教育',detail:'装备 +100 · 人力 +30k',reward:{equipment:100,manpower:30}}]}];const ev=clone(variants[Math.floor(this.s.day/240)%variants.length]);ev.id='domestic';ev.subtitle='国家建设议程';this.s.events.push(ev);}}
};
P.eventOptionStatus=function(option,id=this.s.player){
 if(!option)return {available:false,reason:'无效的决议',cost:0,ppCost:0};const c=this.c(id),cost=Number(option.cost??0),ppCost=Number(option.ppCost??0);if(!Number.isFinite(cost)||!Number.isFinite(ppCost)||cost<0||ppCost<0)return {available:false,reason:'决议费用无效',cost,ppCost};
 const reasons=[];if(cost>0&&c.treasury<cost)reasons.push(`财政不足：需要 ${cost}，现有 ${Math.floor(c.treasury)}`);if(ppCost>0&&c.pp<ppCost)reasons.push(`政治力不足：需要 ${ppCost}，现有 ${Math.floor(c.pp)}`);return {available:!reasons.length,reason:reasons.join('；'),cost,ppCost};
};
P.resolveEvent=function(index){const e=this.s.events[0],o=e?.options?.[index],c=this.c(),status=this.eventOptionStatus(o);if(!status.available)return this.fail(status.reason);c.treasury-=status.cost;c.pp-=status.ppCost;this.reward(c.id,o.reward||{});if(o.action==='mediate'){this.s.tension=Math.max(5,this.s.tension-20);this.s.nextCrisis=this.s.day+730;}if(o.action==='escalate')this.s.tension=Math.max(50,this.s.tension);if(o.action==='neutral'){c.faction=null;c.neutralUntil=this.s.day+730;}if(o.action==='rebuild')c.occupationUntil=this.s.day+30;this.s.events.shift();this.log('country',`${e.title}：${o.label}。`);return this.ok('国家决议已生效');};
P.deferEvent=function(){const e=this.s.events[0];if(!e)return this.fail('没有待处理的决议');if((e.options||[]).some(o=>this.eventOptionStatus(o).available))return this.fail('当前仍有可执行选项，请选择一项决议');this.s.events.shift();this.log('country',`${e.title}：资源不足，暂缓决议，维持现状。`);return this.ok('已暂缓决议，无需支出，可以继续推进时间');};

P.autodiplomacy=function(){this.s.treaties=this.s.treaties.filter(t=>t.until>this.s.day);if(!this.s.wars.length)this.s.tension=Math.max(8,this.s.tension-.2);};
const oldCapitulation=P.checkCapitulation;
P.checkCapitulation=function(){const alive=Object.values(this.s.countries).filter(c=>!c.surrendered).map(c=>c.id);oldCapitulation.call(this);for(const id of alive){const c=this.c(id);if(!c.surrendered)continue;const winner=this.s.provinces[c.capital].owner;c.occupationUntil=this.s.day+180;c.faction=null;c.projects=[];c.queue=[];c.exhaustion=60;for(const other of Object.keys(this.s.countries))if(other!==id)this.s.truce[this.relKey(id,other)]=this.s.day+1460;if(winner!==id){this.c(winner).prestige+=30;this.c(winner).treasury+=200;}this.s.chronicle.push({day:this.s.day,text:`${c.name}停战，开始重建准备。`});if(id===this.s.player)this.s.events.push({id:'rebuild',subtitle:'停战后的国家',title:'战争结束，国家仍将延续',text:'政府已经接受停战。你的战役不会被强制终止；完成重建准备后，可以恢复内政、经济与外交。',options:[{label:'优先恢复国家机构',detail:'30 天后恢复主权与有限驻军，承担停战后的损失',action:'rebuild',reward:{}},{label:'遵循正常重建计划',detail:'180 天后恢复国家治理',reward:{stability:5}}]});}};
P.restoreCountry=function(id){const c=this.c(id),geometry=this.operationGeometry();for(const cell of geometry.cells.values())if(cell.original===id){if(this.s.control[cell.key]!==undefined)delete this.s.control[cell.key];}for(const p of Object.values(D.provinces))if(p.owner===id)this.s.provinces[p.id].owner=id;c.surrendered=false;c.occupationUntil=0;c.rebuilding=true;c.policy='civil';c.stability=Math.max(45,c.stability-8);c.prosperity=Math.max(25,c.prosperity-12);c.treasury=Math.max(80,c.treasury);c.industry=Math.max(5,Math.round(c.industry*.9));c.reserveTarget=Math.min(12,c.initialArmy);for(let i=0;i<Math.min(8,c.initialArmy);i++){const u={id:this.s.nextId++,country:id,province:c.capital,type:'infantry',strength:85,org:65,orders:[],experience:4,retreating:false,engaged:false,supply:1};this.s.armies.push(u);this.positionUnit(u);}this._supplyMaps=null;this.log('development',`${c.name}恢复国家治理。停战条约保护下，重建与外交重新开始。`);};
P.checkEnd=function(){this.s.ended=false;this.s.result=null;for(const c of Object.values(this.s.countries)){for(const goal of D.developmentGoals){if(!c.achievements.includes(goal.id)&&goal.check(this,c)){c.achievements.push(goal.id);this.reward(c.id,goal.reward);if(c.id===this.s.player)this.log('achievement',`发展里程碑达成：${goal.name}。财政、政治力与国际声望获得提升。`);}}}if(this.year()>=1919&&!this.s.chronicle.some(e=>e.era==='postwar')){this.s.chronicle.push({era:'postwar',day:this.s.day,text:'世界进入新的年代，战役继续。'});this.log('history','新的年代已经到来。发展、重建、科技与外交仍将继续，世界没有固定终局。');}};
P.advanceToAttention=function(days=30){let advanced=0;for(;advanced<days;advanced++){if(this.s.events.length||this.enemies(this.s.player).length||this.pendingConference?.())break;const c=this.c(),research=c.research.length,focus=c.focus?.id,projects=c.projects.length;this.tick();if(c.research.length<research||focus&&!c.focus||c.projects.length<projects){advanced++;break;}}return advanced;};
});
