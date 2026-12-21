/* Independent naval task forces and air commands with conserved deployed equipment. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';const P=Game.prototype,clone=o=>JSON.parse(JSON.stringify(o)),count=g=>Object.values(g.models).reduce((n,v)=>n+v,0),nameOf=s=>String(s||'').trim().slice(0,24),distance=(a,b)=>{const x=Game.operations.project(a),y=Game.operations.project(b);return Math.hypot(x.x-y.x,x.y-y.y)*4;};
D.serviceMissions={navy:{patrol:'制海巡逻',blockade:'海上封锁',port:'港内待命'},air:{support:'对地支援',superiority:'争夺制空',naval:'反舰巡航',reserve:'基地待命'}};
P.canCommandService=function(actor,owner){return !!this.c(owner)&&!this.c(owner).surrendered&&(actor===owner||this.c(owner).overlord===actor);};
P.serviceGroups=function(owner,kind){return this.c(owner).serviceGroups?.[kind]||[];};
P.serviceGroup=function(owner,kind,id){return this.serviceGroups(owner,kind).find(g=>g.id===id);};
P.serviceCount=function(g){return count(g);};
function pruneEmptyServiceGroups(country,kind){
 const groups=country.serviceGroups[kind];
 if(groups.length<2)return;
 const delivery=country.serviceDelivery[kind];
 const queued=new Set(country.queue.filter(order=>order.type===kind).map(order=>order.serviceGroupId));
 const kept=groups.filter((group,index)=>index===0||count(group)>0||group.id===delivery||queued.has(group.id));
 if(kept.length!==groups.length)country.serviceGroups[kind]=kept;
}
P.serviceLocation=function(g){if(g.kind==='navy')return D.seas[g.zone]?.pos;if(D.provinces[g.zone])return D.provinces[g.zone].label;if(D.seas[g.zone])return D.seas[g.zone].pos;return D.provinces[this.c(g.zone)?.capital||g.base]?.label;};
P.canUseAirBase=function(owner,province){
 const site=this.s.provinces[province],country=this.c(owner);
 if(!site||!country||country.surrendered||country.annexed)return false;
 return (this.s.historical||this.provinceBuildingLevel(province,'airfield')>0)&&this.allies(owner,site.owner);
};
P.availableAirBases=function(owner){
 const c=this.c(owner);
 if(!c||c.surrendered||c.annexed)return [];
 return Object.keys(this.s.provinces).filter(p=>this.canUseAirBase(owner,p));
};
P.nearestAirBase=function(owner,zone){
 const goal=D.provinces[zone]?.label||D.seas[zone]?.pos||D.provinces[this.c(zone)?.capital||this.c(owner).capital].label;
 let nearest=null,shortest=Infinity;
 for(const province of this.availableAirBases(owner)){
  const d=distance(D.provinces[province].label,goal);
  if(d<shortest){nearest=province;shortest=d;}
 }
 return nearest;
};
function transferAircraft(game,g,to,from=g.base){
 if(!to||g.destination===to)return;
 const origin=D.provinces[from]||D.provinces[game.c(g.owner).capital];
 g.destination=to;
 g.arrival=game.s.day+Math.max(1,Math.min(4,Math.ceil(distance(origin.label,D.provinces[to].label)/900)));
}
function reconcileAirBase(game,g,checkReserves){
 // Capitulated commands are inactive. Keep their last posting intact for treaties and restored countries.
 const owner=game.c(g.owner);
 if(owner.surrendered||owner.annexed)return;
 // Coverage is queried repeatedly during combat. Idle reserves look for a new field once per day.
 if(!g.base&&!g.destination&&g.mission==='reserve'&&!checkReserves)return;
 const stationed=game.canUseAirBase(g.owner,g.base);
 if(g.destination&&!game.canUseAirBase(g.owner,g.destination)){
  g.destination=null;g.arrival=0;
 }
 if(stationed)return;
 const previous=g.base;
 g.base=null;
 if(g.destination)return;
 const next=game.nearestAirBase(g.owner,previous||game.c(g.owner).capital);
 if(next)transferAircraft(game,g,next,previous);
 else{g.mission='reserve';g.arrival=0;}
}
P.newServiceGroup=function(owner,kind,name,models={}){const c=this.c(owner),g={id:'service-'+this.s.nextServiceGroup++,owner,kind,name:nameOf(name)||c.short+(kind==='navy'?'舰队':'航空集团军'),models:clone(models),zone:kind==='navy'?c.navalZone:c.airMission==='naval'?this.c(c.airTarget).navalZone:c.airTarget,mission:kind==='navy'?c.navalMission:c.airMission,base:kind==='air'?this.nearestAirBase(owner,c.airTarget):c.capital,destination:null,arrival:0,commander:null,color:D.armyGroupColors[this.serviceGroups(owner,kind).length%D.armyGroupColors.length]};this.serviceGroups(owner,kind).push(g);return g;};
P.reconcileServiceGroups=function(owner,kind,checkReserves=false){const c=this.c(owner);if(!c.serviceGroups)return;this.reconcilePlatforms(owner,kind);const groups=c.serviceGroups[kind],first=groups[0],old=c.serviceDefaults[kind],now=kind==='navy'?{zone:c.navalZone,mission:c.navalMission}:{zone:c.airTarget,mission:c.airMission};if(first&&old&&(old.zone!==now.zone||old.mission!==now.mission)){first.zone=kind==='air'&&now.mission==='naval'?this.c(c.airTarget).navalZone:now.zone;first.mission=now.mission;if(kind==='navy'){first.destination=null;first.arrival=0;}else if(old.zone!==now.zone){const next=this.nearestAirBase(owner,first.zone);if(next!==first.base)transferAircraft(this,first,next);else{first.destination=null;first.arrival=0;}}}c.serviceDefaults[kind]=now;
 for(const model of new Set([...Object.keys(c.platformUnits[kind]),...groups.flatMap(g=>Object.keys(g.models))])){let difference=(c.platformUnits[kind][model]||0)-groups.reduce((n,g)=>n+(g.models[model]||0),0);if(difference>0)first.models[model]=(first.models[model]||0)+difference;else if(difference<0)for(const g of groups){const loss=Math.min(g.models[model]||0,-difference);g.models[model]=(g.models[model]||0)-loss;difference+=loss;if(!difference)break;}}
 for(const g of groups){if(g.commander&&g.commander!==owner&&g.commander!==c.overlord)g.commander=null;if(kind==='air')reconcileAirBase(this,g,checkReserves);}
};
P.createServiceGroup=function(actor,owner,kind,name,sourceId,models){if(!['air','navy'].includes(kind)||!this.canCommandService(actor,owner))return this.fail('只能编组本国或当前附属国的海空军');this.reconcileServiceGroups(owner,kind);const source=this.serviceGroup(owner,kind,sourceId);name=nameOf(name);if(!name||!source||!models||Array.isArray(models)||!Object.values(models).some(n=>n>0)||Object.entries(models).some(([id,n])=>!this.platformDesign(owner,kind,id)||!Number.isInteger(n)||n<0||n>(source.models[id]||0)))return this.fail('请填写名称，并从来源编组选择实际存在的飞机或舰艇');if(this.serviceGroups(owner,kind).length>=12)return this.fail('每个国家每军种最多 12 个编组');const g=this.newServiceGroup(owner,kind,name,models);Object.assign(g,{zone:source.zone,base:source.base,mission:source.mission,destination:source.destination,arrival:source.arrival,commander:actor});for(const [id,n]of Object.entries(models))source.models[id]-=n;return {...this.ok(`已建立「${g.name}」，调入 ${count(g)} ${kind==='air'?'架飞机':'艘舰艇'}`),groupId:g.id};};
P.transferServiceUnits=function(actor,owner,kind,fromId,toId,models){const a=this.serviceGroup(owner,kind,fromId),b=this.serviceGroup(owner,kind,toId);if(!this.canCommandService(actor,owner)||!a||!b||a===b||!models||!Object.values(models).some(n=>n>0)||Object.entries(models).some(([id,n])=>!this.platformDesign(owner,kind,id)||!Number.isInteger(n)||n<0||n>(a.models[id]||0)))return this.fail('来源、目标或调动数量无效');if(a.zone!==b.zone||a.destination||b.destination||kind==='air'&&a.base!==b.base)return this.fail('调动装备前，两个编组需在同一海域或同一航空基地且不在转场');for(const[id,n]of Object.entries(models)){a.models[id]-=n;b.models[id]=(b.models[id]||0)+n;}return this.ok('装备已按实际型号调入目标编组');};
P.mergeServiceGroup=function(actor,owner,kind,id,targetId){const a=this.serviceGroup(owner,kind,id),b=this.serviceGroup(owner,kind,targetId);if(!a||!b||a===b)return this.fail('请选择另一个本国同军种编组');const r=count(a)?this.transferServiceUnits(actor,owner,kind,id,targetId,a.models):this.canCommandService(actor,owner)?this.ok('空编组已移除'):this.fail('没有指挥权');if(!r.ok)return r;this.c(owner).serviceGroups[kind]=this.serviceGroups(owner,kind).filter(g=>g!==a);if(this.c(owner).serviceDelivery[kind]===id)this.c(owner).serviceDelivery[kind]=targetId;for(const q of this.c(owner).queue)if(q.serviceGroupId===id)q.serviceGroupId=targetId;return this.ok('编组已合并，所有型号与现役数量保留');};
P.deleteEmptyServiceGroup=function(actor,owner,kind,id){
 if(!['air','navy'].includes(kind)||!this.canCommandService(actor,owner))return this.fail('没有该编组的指挥权');
 const group=this.serviceGroup(owner,kind,id);
 if(!group||count(group)>0)return this.fail('只能删除没有现役装备的编组');
 const alternatives=this.serviceGroups(owner,kind).filter(g=>g!==group);
 const recipient=alternatives.find(g=>count(g)>0)||alternatives[0];
 if(!recipient)return this.fail('至少保留一个编组接收入役装备');
 const result=this.mergeServiceGroup(actor,owner,kind,id,recipient.id);
 return result.ok?this.ok(`空编组已删除，原入役安排改至「${recipient.name}」`):result;
};
P.renameServiceGroup=function(actor,owner,kind,id,name,color){const g=this.serviceGroup(owner,kind,id);name=nameOf(name);if(!this.canCommandService(actor,owner)||!g||!name||!D.armyGroupColors.includes(color))return this.fail('名称、颜色或指挥权无效');g.name=name;g.color=color;return this.ok('编组名称和颜色已更新');};
P.orderServiceGroup=function(actor,owner,kind,id,zone,mission,base){const g=this.serviceGroup(owner,kind,id);if(!this.canCommandService(actor,owner)||!g||!D.serviceMissions[kind]?.[mission])return this.fail('编组、任务或指挥权无效');if(kind==='navy'&&!D.seas[zone]||kind==='air'&&!(D.seas[zone]||D.provinces[zone]||D.countries[zone]))return this.fail('请选择有效战区');if(kind==='air'&&(mission==='naval'&&!D.seas[zone]||mission!=='naval'&&mission!=='reserve'&&D.seas[zone]))return this.fail('反舰任务请选择海域，其他作战任务请选择陆地战区');base=base??g.destination??g.base;if(kind==='air'&&!this.canUseAirBase(owner,base))return this.fail('请选择本国或盟友控制的已建成空军基地；可在地区建设中修建基地');g.mission=mission;g.commander=actor;
 if(kind==='navy'&&g.zone!==zone){if(g.destination!==zone){g.destination=zone;g.arrival=this.s.day+Math.max(1,Math.min(14,Math.ceil(distance(D.seas[g.zone].pos,D.seas[zone].pos)/600)));}}else if(kind==='air'){if(base!==g.base){transferAircraft(this,g,base);}else{g.destination=null;g.arrival=0;}g.zone=zone;}else{g.destination=null;g.arrival=0;}
 if(g===this.serviceGroups(owner,kind)[0]){const c=this.c(owner);if(kind==='navy'){c.navalMission=mission;c.serviceDefaults.navy={zone:c.navalZone,mission};}else{if(D.countries[zone])c.airTarget=zone;else if(D.provinces[zone])c.airTarget=this.legalOwner(zone);if(mission!=='reserve')c.airMission=mission;c.serviceDefaults.air={zone:c.airTarget,mission:c.airMission};}}if(kind==='air'&&owner!==actor)this.c(owner).airCommander=actor;return this.ok(g.destination?`「${g.name}」正在转场，约 ${g.arrival-this.s.day} 天后抵达`:`「${g.name}」已在指定战区执行${D.serviceMissions[kind][mission]}`);};
P.setServiceDelivery=function(actor,owner,kind,id){if(!this.canCommandService(actor,owner)||!this.serviceGroup(owner,kind,id))return this.fail('编组或指挥权无效');this.c(owner).serviceDelivery[kind]=id;return this.ok('后续训练入役的该军种装备将编入所选部队');};
P.serviceForce=function(owner,kind,groups){const f={count:0,power:0,ground:0,range:0,naval:0,aa:0,detection:0,armor:0,piercing:0,submarines:0};for(const g of groups)for(const[model,n]of Object.entries(g.models)){const d=this.platformDesign(owner,kind,model);if(!d||!n)continue;f.count+=n;f.power+=n*(d.legacy?1:kind==='air'?d.stats.airPower:d.stats.navalPower);f.ground+=n*(d.legacy?1:d.stats.supportPower||0);f.range+=n*(d.legacy?(kind==='air'?1200:5000):d.stats.range);f.naval+=n*(d.legacy?.1:(d.stats.navalAttack||0)/20);for(const k of ['aa','detection','armor','piercing'])f[k]+=n*(d.stats[k]||0);if(d.config.base==='submarine')f.submarines+=n;}for(const k of ['range','aa','detection','armor','piercing'])f[k]=f.count?f[k]/f.count:0;return f;};
P.activeServiceGroups=function(owner,kind,zone){this.reconcileServiceGroups(owner,kind);if(this.c(owner).surrendered)return [];return this.serviceGroups(owner,kind).filter(g=>count(g)>0&&!g.destination&&(kind!=='air'||this.canUseAirBase(owner,g.base))&&(zone===undefined||g.zone===zone));};
P.hasOperationalFleet=function(owner,zone,min=1){return this.activeServiceGroups(owner,'navy',zone).filter(g=>g.mission!=='port').reduce((n,g)=>n+count(g),0)>=min;};
P.blockading=function(owner,zone){return this.activeServiceGroups(owner,'navy',zone).some(g=>g.mission==='blockade');};
P.navalPower=function(owner,zone){if(!Object.values(this.s.countries).some(c=>this.allies(owner,c.id)&&this.owned(c.id).some(p=>D.provinces[p].sea)))return 0;return this.activeServiceGroups(owner,'navy',zone).filter(g=>g.mission!=='port').reduce((n,g)=>n+this.serviceForce(owner,'navy',[g]).power*(g.mission==='blockade'?.85:1),0)*(D.countries[owner].navy||1)*(1+this.bonus(owner,'navy'));};
P.airRegions=function(zone){return D.provinces[zone]?[zone]:D.countries[zone]?Object.keys(this.s.provinces).filter(p=>this.legalOwner(p)===zone||this.s.provinces[p].owner===zone):[];};
P.airModelCoverage=function(owner,g,zone,model){if(g.destination||g.mission==='reserve'||!g.models[model]||!this.canUseAirBase(owner,g.base))return 0;const d=this.platformDesign(owner,'air',model),range=d?.legacy?1200:d?.stats.range||0,base=D.provinces[g.base].label,covered=p=>distance(base,p)<=range;if(D.countries[zone]){const regions=this.airRegions(zone);return regions.length?regions.filter(p=>covered(D.provinces[p].label)).length/regions.length:0;}const pos=D.provinces[zone]?.label||D.seas[zone]?.pos;return pos&&covered(pos)?1:0;};
P.antiAirProtection=function(attacker,province){
 const region=this.s.provinces[province];
 if(this.s.historical||!region||!this.atWar(attacker,region.owner))return 0;
 return this.provinceBuildingLevel(province,'antiAir')*.2;
};
P.airGroupPower=function(owner,g,zone,kind='power'){
 if(!this.s.historical&&D.countries[zone]){
  const regions=this.airRegions(zone);
  return regions.reduce((n,p)=>n+this.airGroupPower(owner,g,p,kind),0)/Math.max(1,regions.length);
 }
 let sum=0;
 for(const [model,n] of Object.entries(g.models)){
  const design=this.platformDesign(owner,'air',model);
  if(!design)continue;
  const stat=design.legacy?(kind==='naval'?.1:1):kind==='ground'?design.stats.supportPower:kind==='naval'?(design.stats.navalAttack||0)/20:design.stats.airPower;
  sum+=n*stat*this.airModelCoverage(owner,g,zone,model);
 }
 return sum*(1-this.antiAirProtection(owner,zone));
};
P.airCoverage=function(owner,g,zone){return Object.entries(g.models).reduce((n,[model,q])=>n+q*this.airModelCoverage(owner,g,zone,model),0)/Math.max(1,count(g));};
P.airGroupsAt=function(owner,zone,mission){return this.activeServiceGroups(owner,'air').filter(g=>(g.zone===zone||D.provinces[zone]&&D.countries[g.zone]&&(g.zone===this.legalOwner(zone)||g.zone===this.s.provinces[zone].owner))&&(!mission||g.mission===mission)&&this.airCoverage(owner,g,zone)>0);};
P.airPowerAt=function(owner,zone){if(D.countries[zone]){const regions=this.airRegions(zone);return regions.reduce((n,p)=>n+this.airPowerAt(owner,p),0)/Math.max(1,regions.length);}return this.airGroupsAt(owner,zone).reduce((n,g)=>n+this.airGroupPower(owner,g,zone)*(g.mission==='superiority'?1.2:.75),0)*(1+Math.min(1,this.bonus(owner,'air')));};
P.serviceAlliedSide=function(owner,other){return owner===other||this.allies(owner,other)&&(!this.enemies(owner).length||this.enemies(owner).some(id=>this.atWar(other,id)));};
P.serviceSituation=function(kind,owner,zone){const forces=Object.values(this.s.countries).map(c=>({id:c.id,power:kind==='navy'?this.navalPower(c.id,zone):this.airPowerAt(c.id,zone)})).filter(c=>c.power>0),enemies=forces.filter(c=>this.atWar(owner,c.id)),friends=forces.filter(c=>c.id===owner||this.serviceAlliedSide(owner,c.id)&&(!enemies.length||enemies.some(e=>this.atWar(c.id,e.id)))),ours=friends.reduce((n,c)=>n+c.power,0),theirs=enemies.reduce((n,c)=>n+c.power,0);return {ours,theirs,empty:ours+theirs===0,share:ours+theirs?ours/(ours+theirs):null,friends,enemies};};
P.seaSituation=function(owner,zone){const cache=this._operationNavalCache,key='s:'+owner+':'+zone;if(cache?.has(key))return cache.get(key);const s=this.serviceSituation('navy',owner,zone);cache?.set(key,s);return s;};
P.seaControl=function(owner,zone){return this.seaSituation(owner,zone).share??0;};
P.navalTransitStatus=function(owner,zone){const cache=this._operationNavalCache,key='t:'+owner+':'+zone;if(cache?.has(key))return cache.get(key);const s=this.seaSituation(owner,zone),blockaders=s.enemies.filter(c=>this.blockading(c.id,zone)),blocked=blockaders.length>0&&s.theirs/(s.ours+s.theirs)+1e-9>=.55;const result={available:!blocked,zone,control:s.share??0,blockaders,reason:blocked?D.seas[zone].name+'遭敌方优势舰队封锁，等待护航夺回通路':''};cache?.set(key,result);return result;};
P.airSituation=function(owner,zone){const cache=this._operationAirCache,key=owner+':'+zone;if(cache?.has(key))return cache.get(key);const s=this.serviceSituation('air',owner,zone);cache?.set(key,s);return s;};
P.airControl=function(owner,zone){return this.airSituation(owner,zone).share??0;};
P.airGroundEffects=function(owner,province){const s=this.airSituation(owner,province),disadvantage=s.theirs>0?Math.max(0,(s.theirs-s.ours)/(s.theirs+s.ours)):0;return {control:s.share,enemyPower:s.theirs,supplyPenalty:disadvantage*.3,movePenalty:disadvantage*.2,defensePenalty:disadvantage*.15};};
P.airSupportStatus=function(owner,zone,groups){if(D.countries[zone]){const regions=this.airRegions(zone),rows=regions.map(p=>this.airSupportStatus(owner,p,groups)),avg=k=>rows.reduce((n,r)=>n+r[k],0)/Math.max(1,rows.length);return {rate:avg('rate'),bonus:avg('bonus'),power:avg('power'),demand:avg('demand'),efficiency:avg('efficiency'),regions:rows.length};}const power=this.airGroupsAt(owner,zone,'support').filter(g=>!groups||groups.includes(g)).reduce((n,g)=>n+this.airGroupPower(owner,g,zone,'ground'),0),units=this.s.armies.filter(u=>u.province===zone&&u.strength>10&&!u.orders[0]?.naval&&this.serviceAlliedSide(owner,u.country)),fighting=units.filter(u=>(this._supportContactIds?this._supportContactIds.has(u.id):u.engaged)&&!u.retreating),demand=Math.max(1,(fighting.length||units.length))*3,control=this.airControl(owner,zone),efficiency=.15+.85*control,rate=Math.min(1,power/demand)*efficiency;return {power,demand,efficiency,rate,bonus:Math.min(.65,.5*(1+Math.max(0,this.bonus(owner,'air')))*rate)};};
P.airSupportMultiplier=function(owner,target,province){return 1+this.airSupportStatus(owner,province).bonus;};
// One simulation step shares read-only theatre calculations; UI queries always see current orders.
const stepOperations=P.stepOperations;
P.stepOperations=function(...args){const previous=this._operationAirCache,naval=this._operationNavalCache;this._operationAirCache=new Map();this._operationNavalCache=new Map();try{return stepOperations.apply(this,args);}finally{this._operationAirCache=previous;this._operationNavalCache=naval;this._supportContactIds=null;}};
const supply=P.supply;
P.supply=function(owner,province){return Math.max(.2,supply.call(this,owner,province)*(1-this.airGroundEffects(owner,province).supplyPenalty));};
P.warServiceSupport=function(owner,target,kind){if(kind==='navy')return this.activeServiceGroups(owner,'navy').some(g=>g.mission!=='port'&&(this.hasOperationalFleet(target,g.zone)||g.mission==='blockade'&&this.owned(target).some(p=>D.provinces[p].sea===g.zone)))?.25:0;return this.owned(target).some(p=>this.airGroupsAt(owner,p).some(g=>g.mission!=='naval'))?.25:0;};
P.serviceLoss=function(owner,kind,groups,amount,enemy,eligible){const c=this.c(owner);let lost=0,people=0;for(let i=0;i<amount;i++){const choices=groups.flatMap(g=>Object.entries(g.models).filter(([id,n])=>n>0&&(!eligible||eligible(g,id))).map(([model,n])=>({g,model,n}))),total=choices.reduce((n,x)=>n+x.n,0);if(!total)break;let pick=this.random()*total,chosen=choices.at(-1);for(const x of choices){pick-=x.n;if(pick<0){chosen=x;break;}}chosen.g.models[chosen.model]--;c.platformUnits[kind][chosen.model]--;c[kind==='navy'?'ships':'planes']--;const d=this.platformDesign(owner,kind,chosen.model);people+=kind==='navy'?(d.legacy?200:{destroyer:120,cruiser:650,battleship:1100,submarine:35}[d.config.base]):d.config.base==='bomber'?4:1;lost++;}if(lost&&enemy){this.recordWarEffort(enemy,owner,kind==='navy'?'navy':'air',lost);const rec=this.warRecord(owner,enemy);if(rec){this.s.serviceLossLedger[rec.id]??={};this.s.serviceLossLedger[rec.id][owner]??={navy:0,air:0};this.s.serviceLossLedger[rec.id][owner][kind]+=people;}}if(lost)pruneEmptyServiceGroups(c,kind);return lost;};
P.navalCombat=function(){const spent=new Set();for(const w of this.s.wars)for(const zone of Object.keys(D.seas)){const ga=this.activeServiceGroups(w.a,'navy',zone).filter(g=>g.mission!=='port'&&!spent.has(g.id)),gb=this.activeServiceGroups(w.b,'navy',zone).filter(g=>g.mission!=='port'&&!spent.has(g.id));if(!ga.length||!gb.length)continue;for(const g of [...ga,...gb])spent.add(g.id);const a=this.serviceForce(w.a,'navy',ga),b=this.serviceForce(w.b,'navy',gb),boost=(id,def)=>1+Math.min(.25,this.airGroupsAt(id,zone,'naval').reduce((n,g)=>n+this.airGroupPower(id,g,zone,'naval'),0)*.006)/(1+def.aa/30),match=(x,y)=>(y.armor>x.piercing?Math.max(.55,1-(y.armor-x.piercing)/180):1)*(1+Math.min(.25,x.submarines/Math.max(1,x.count)*.25)*(1-Math.min(1,y.detection/75))),ratio=a.power*(D.countries[w.a].navy||1)*(1+this.bonus(w.a,'navy'))*boost(w.a,b)*match(a,b)/Math.max(.1,b.power*(D.countries[w.b].navy||1)*(1+this.bonus(w.b,'navy'))*boost(w.b,a)*match(b,a)),la=this.serviceLoss(w.a,'navy',ga,this.random()<Math.min(.4,.13/ratio)?1:0,w.b),lb=this.serviceLoss(w.b,'navy',gb,this.random()<Math.min(.4,.13*ratio)?1:0,w.a);if((la||lb)&&[w.a,w.b].some(id=>this.canCommandService(this.s.player,id)))this.log('navy',`${D.seas[zone].name}海战：${this.c(w.a).short}损失 ${la} 艘，${this.c(w.b).short}损失 ${lb} 艘。`);}};
P.airCombat=function(){const spent=new Set();for(const w of this.s.wars){const ga=this.activeServiceGroups(w.a,'air').filter(g=>g.mission!=='reserve'),gb=this.activeServiceGroups(w.b,'air').filter(g=>g.mission!=='reserve');for(const a of ga){if(spent.has(a.id))continue;for(const b of gb){if(spent.has(b.id))continue;let zones=a.zone===b.zone?[a.zone]:this.airRegions(a.zone).filter(p=>this.airRegions(b.zone).includes(p));if(!zones.length&&a.zone===w.b&&b.zone===w.a)zones=[...this.airRegions(a.zone),...this.airRegions(b.zone)].filter(p=>D.provinces[p].near.some(q=>this.legalOwner(q)!==this.legalOwner(p)));const zone=zones.find(p=>this.airGroupPower(w.a,a,p)>0&&this.airGroupPower(w.b,b,p)>0);if(!zone)continue;spent.add(a.id);spent.add(b.id);const ratio=this.airGroupPower(w.a,a,zone)*(1+this.bonus(w.a,'air'))/Math.max(.1,this.airGroupPower(w.b,b,zone)*(1+this.bonus(w.b,'air'))),eligible=(owner)=>(g,model)=>this.airModelCoverage(owner,g,zone,model)>0,la=this.serviceLoss(w.a,'air',[a],this.random()<Math.min(.25,.1/ratio)?1:0,w.b,eligible(w.a)),lb=this.serviceLoss(w.b,'air',[b],this.random()<Math.min(.25,.1*ratio)?1:0,w.a,eligible(w.b));if((la||lb)&&[w.a,w.b].some(id=>this.canCommandService(this.s.player,id)))this.log('air',`${this.c(w.a).short}与${this.c(w.b).short}在${D.provinces[zone]?.name||D.seas[zone]?.name||this.c(zone).short}交战：损失 ${la} / ${lb} 架。`);break;}}}};
const fleet=P.fleet,air=P.air,mission=P.setAirMission,subjectFleet=P.commandSubjectFleet,subjectAir=P.commandSubjectAir,returnAir=P.returnSubjectAirAI;
P.fleet=function(owner,zone,task){const r=fleet.call(this,owner,zone,task);if(r.ok){this.reconcileServiceGroups(owner,'navy');this.serviceGroups(owner,'navy')[0].commander=owner;}return r;};
P.air=function(owner,target){if(!this.availableAirBases(owner).length)return this.fail('没有可供出动作战的空军基地');const r=air.call(this,owner,target);if(r.ok){this.reconcileServiceGroups(owner,'air');this.serviceGroups(owner,'air')[0].commander=owner;}return r;};
P.setAirMission=function(owner,task){if(!this.availableAirBases(owner).length)return this.fail('没有可供出动作战的空军基地');const r=mission.call(this,owner,task);if(r.ok)this.reconcileServiceGroups(owner,'air');return r;};
P.commandSubjectFleet=function(actor,owner,zone,task){const r=subjectFleet.call(this,actor,owner,zone,task);if(r.ok){this.reconcileServiceGroups(owner,'navy');this.serviceGroups(owner,'navy')[0].commander=actor;}return r;};
P.commandSubjectAir=function(actor,owner,zone){if(!this.availableAirBases(owner).length)return this.fail('附属国没有可供出动作战的空军基地');const r=subjectAir.call(this,actor,owner,zone);if(r.ok){this.reconcileServiceGroups(owner,'air');this.serviceGroups(owner,'air')[0].commander=actor;}return r;};
P.returnSubjectAirAI=function(actor,owner){const r=returnAir.call(this,actor,owner);if(r.ok)for(const g of this.serviceGroups(owner,'air'))g.commander=null;return r;};
const recruit=P.recruit,complete=P.completePlatformTraining;
P.recruit=function(owner,kind,...args){const r=recruit.call(this,owner,kind,...args);if(r.ok&&['air','navy'].includes(kind))this.c(owner).queue.at(-1).serviceGroupId=this.c(owner).serviceDelivery[kind];return r;};
P.completePlatformTraining=function(c,q){complete.call(this,c,q);const g=this.serviceGroup(c.id,q.type,q.serviceGroupId)||this.serviceGroups(c.id,q.type)[0];g.models[q.platformDesignId]=(g.models[q.platformDesignId]||0)+q.platformCount;};
const init=P.initializeCampaign;
P.initializeCampaign=function(fresh=false){init.call(this,fresh);this.s.nextServiceGroup??=1;this.s.serviceLossLedger??={};if(!Number.isInteger(this.s.nextServiceGroup)||this.s.nextServiceGroup<1||!this.s.serviceLossLedger||Array.isArray(this.s.serviceLossLedger))throw Error('存档海空指挥数据无效');const seen=new Set();for(const c of Object.values(this.s.countries)){c.serviceGroups??={air:[],navy:[]};c.serviceDefaults??={};c.serviceDelivery??={};for(const kind of ['air','navy']){if(!Array.isArray(c.serviceGroups[kind])||c.serviceGroups[kind].length>12)throw Error('存档海空编组无效');if(!c.serviceGroups[kind].length)this.newServiceGroup(c.id,kind,c.short+(kind==='air'?'第一航空集团军':'第一舰队'),c.platformUnits[kind]);for(const g of c.serviceGroups[kind]){if(!g||typeof g.id!=='string'||!/^service-[1-9]\d*$/.test(g.id)||seen.has(g.id)||Number(g.id.slice(8))>=this.s.nextServiceGroup||g.owner!==c.id||g.kind!==kind||typeof g.name!=='string'||!g.name.trim()||g.name.length>24||!D.armyGroupColors.includes(g.color)||!D.serviceMissions[kind][g.mission]||!(D.provinces[g.base]||kind==='air'&&g.base===null)||!(kind==='navy'?D.seas[g.zone]:D.seas[g.zone]||D.provinces[g.zone]||D.countries[g.zone])||!g.models||Array.isArray(g.models)||Object.entries(g.models).some(([id,n])=>!this.platformDesign(c.id,kind,id)||!Number.isInteger(n)||n<0)||!Number.isInteger(g.arrival)||g.arrival<0||g.aiTaskDay!==undefined&&(!Number.isInteger(g.aiTaskDay)||g.aiTaskDay<0||g.aiTaskDay>this.s.day)||g.destination&&!(kind==='navy'?D.seas[g.destination]:D.provinces[g.destination])||g.commander&&!D.countries[g.commander])throw Error('存档海空编制或部署无效');seen.add(g.id);}c.serviceDelivery[kind]??=c.serviceGroups[kind][0].id;if(!this.serviceGroup(c.id,kind,c.serviceDelivery[kind]))c.serviceDelivery[kind]=c.serviceGroups[kind][0].id;this.reconcileServiceGroups(c.id,kind);pruneEmptyServiceGroups(c,kind);}}for(const[rec,entries]of Object.entries(this.s.serviceLossLedger)){if(!this.s.warEffort[rec]||!entries||Object.entries(entries).some(([id,v])=>!D.countries[id]||!v||!Number.isInteger(v.air)||!Number.isInteger(v.navy)||v.air<0||v.navy<0))throw Error('存档海空伤亡数据无效');}this.s.theatreVersion=1;return this;};
const tick=P.tick;
P.tick=function(){const day=this.s.day;tick.call(this);if(this.s.day===day)return;for(const c of Object.values(this.s.countries))for(const kind of ['air','navy']){for(const g of this.serviceGroups(c.id,kind))if(g.destination&&g.arrival<=this.s.day&&!(kind==='air'&&(c.surrendered||c.annexed))){if(kind==='navy'){g.zone=g.destination;if(g===this.serviceGroups(c.id,kind)[0]){c.navalZone=g.zone;c.serviceDefaults.navy={zone:c.navalZone,mission:c.navalMission};}}else if(this.canUseAirBase(c.id,g.destination))g.base=g.destination;g.destination=null;g.arrival=0;}this.reconcileServiceGroups(c.id,kind,true);}for(const id of Object.keys(this.s.serviceLossLedger))if(!this.s.warEffort[id])delete this.s.serviceLossLedger[id];};
});
