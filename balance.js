/* Current industrial sites and auditable national power, separate from historical war credit. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const originalLand=Object.fromEntries(Object.keys(D.countries).map(id=>[id,Object.values(D.provinces).filter(p=>p.owner===id)]));
P.syncIndustrialSites=function(){if(this.s.industryVersion!==1)return;for(const c of Object.values(this.s.countries)){if(c.industry===c.industryAccounted)continue;const previous=c.industryAccounted,delta=c.industry-previous,land=this.owned(c.id);if(delta>0&&land.length){const site=land.includes(c.capital)?c.capital:land.slice().sort((a,b)=>this.s.provinces[b].factories-this.s.provinces[a].factories||a.localeCompare(b))[0];this.s.provinces[site].factories+=delta;}else if(delta<0&&previous>0){const ratio=Math.max(0,c.industry/previous);for(const p of land)this.s.provinces[p].factories*=ratio;}c.industryAccounted=c.industry;}};
P.controlledAssets=function(){const stamp=this.s.day+'|'+(this._balanceRevision||0)+'|'+Object.entries(this.s.provinces).map(([p,s])=>p+':'+s.owner+':'+this.legalOwner(p)).join('|');if(this._controlledAssets?.stamp===stamp&&this._controlledAssets.control===this.s.control)return this._controlledAssets.rows;const rows=Object.fromEntries(Object.keys(D.countries).map(id=>[id,{regions:0,coastal:0,shares:{}}]));for(const [province,cells]of Object.entries(Game.operations.byProvince)){const counts={};for(const cell of cells){const owner=this.s.control[cell.key]||this.baseOwner(cell);counts[owner]=(counts[owner]||0)+1;}for(const [owner,n]of Object.entries(counts)){const fraction=n/cells.length;rows[owner].regions+=fraction;rows[owner].shares[province]=fraction;if(D.provinces[province].sea)rows[owner].coastal+=fraction;}}this._controlledAssets={stamp,control:this.s.control,rows};return rows;};
const oldIndustry=P.industry;
P.industryDetail=function(id){
 this.syncIndustrialSites();
 if(this.s.industryVersion!==1){
  const effective=oldIndustry.call(this,id);
  return {effective,physical:effective,home:0,occupied:0,civilIncome:0};
 }
 const c=this.c(id),shares=this.controlledAssets()[id].shares;
 let home=0,occupied=0,civilIncome=0;
 for(const [province,fraction] of Object.entries(shares)){
  const site=this.s.provinces[province],capacity=site.factories*fraction,sovereign=this.legalOwner(province)===id;
  if(sovereign)home+=capacity;else occupied+=capacity;
  civilIncome+=site.civilFactory*.20*fraction*(sovereign?1:.65);
 }
 const active=!c.annexed&&!c.surrendered;
 return {effective:active?Math.round(home+occupied*.65):0,physical:home+occupied,home,occupied,civilIncome:active?civilIncome:0};
};
P.industry=function(id=this.s.player){return this.industryDetail(id).effective;};
P.regionWorksCapacity=function(id,kind){
 const c=this.c(id);
 if(this.s.historical||!c||c.annexed||c.surrendered)return 0;
 const ownedShares=this.controlledAssets()[id].shares;
 return Object.entries(ownedShares).reduce((capacity,[province,share])=>{
  const efficiency=this.legalOwner(province)===id?1:.65;
  return capacity+this.provinceBuildingLevel(province,kind)*share*efficiency;
 },0);
};
P.countryBalance=function(id=this.s.player){const c=this.c(id),control=this.controlledAssets()[id],industry=this.industryDetail(id),active=!c.annexed&&!c.surrendered&&control.regions>.001,units=active?this.units(id):[],readyDivisions=units.reduce((n,u)=>n+clamp(u.strength/100,0,1)*(.25+.75*clamp(u.org/100,0,1))*(.35+.65*clamp(u.supply??1,0,1))*(u.retreating?.3:1)*(u.type==='armor'?clamp((u.tanks??40)/40,0,1):1),0);const port=active&&Object.keys(this.s.countries).some(other=>this.allies(id,other)&&this.controlledAssets()[other].coastal>.001);let ships=0,planes=0,navalPower=0,airPower=0;if(active)for(const kind of ['navy','air']){if(kind==='navy'&&!port)continue;this.reconcileServiceGroups(id,kind);for(const g of this.serviceGroups(id,kind)){const f=this.serviceForce(id,kind,[g]),readiness=g.destination?.5:['port','reserve'].includes(g.mission)?.5:1;if(kind==='navy'){ships+=f.count;navalPower+=f.power*readiness;}else{planes+=f.count;if(this.canUseAirBase(id,g.destination||g.base))airPower+=f.power*readiness;}}}const parts={industry:active?industry.effective*4:0,territory:active?control.regions*10:0,army:readyDivisions*10,navy:navalPower*.8,air:airPower*.5},stabilityFactor=active?.6+.4*clamp(c.stability/100,0,1):0,total=Math.round(Object.values(parts).reduce((n,v)=>n+v,0)*stabilityFactor);return {id,active,status:c.annexed?'已被吞并':c.surrendered?'已投降，等待和谈':!active?'无实际控制区':c.overlord?this.c(c.overlord).short+'附属国':'正常治理',regions:active?control.regions:0,administrativeRegions:active?this.owned(id).length:0,industry:active?industry.effective:0,physicalIndustry:active?industry.physical:0,occupiedIndustry:active?industry.occupied:0,divisions:units.length,readyDivisions,personnel:units.reduce((n,u)=>n+this.unitPersonnel(u)*clamp(u.strength/100,0,1),0),ships,planes,navalPower,airPower,parts,stabilityFactor,total};};
P.score=function(id){return this.countryBalance(id).total;};
P.worldBalance=function(){const all=Object.keys(this.s.countries).map(id=>this.countryBalance(id));return {active:all.filter(r=>r.active).sort((a,b)=>b.total-a.total||a.id.localeCompare(b.id)),inactive:all.filter(r=>!r.active).sort((a,b)=>a.id.localeCompare(b.id)),day:this.s.day};};
P.unitPersonnel=function(u){return (D.trainingCosts[u.type]?.manpower||10)*1000;};
// Keep national personnel losses and per-war attribution in the same units, including armor's 8,000 personnel.
const damage=P.damage;
P.damage=function(units,value){const before=units.map(u=>u.strength);damage.call(this,units,value);units.forEach((u,i)=>{const dealt=before[i]-u.strength;this.c(u.country).losses+=dealt*(this.unitPersonnel(u)/100000-.1);});};
P.recordCombat=function(victim,shares,loss){if(!(loss>0))return;const country=typeof victim==='string'?victim:victim.country,personnel=typeof victim==='string'?10000:this.unitPersonnel(victim),total=shares.reduce((n,e)=>n+e.power,0);for(const e of shares){const amount=loss/100*personnel/1000*e.power/Math.max(.001,total);this.recordWarEffort(e.country,country,'damage',amount);this.recordWarEffort(country,e.country,'losses',amount);}};
const init=P.initializeCampaign,serialize=P.serialize,refresh=P.refreshControl,intelligence=P.intelligence;
P.initializeCampaign=function(fresh=false){init.call(this,fresh);if(this.s.industryVersion===undefined){for(const [id,list]of Object.entries(originalLand)){const total=list.reduce((n,p)=>n+Math.max(0,p.industry),0)||list.length;for(const p of list)this.s.provinces[p.id].factories=Math.max(0,this.c(id).industry)*(Math.max(0,p.industry)||(!list.some(q=>q.industry>0)?1:0))/total;this.c(id).industryAccounted=this.c(id).industry;}this.s.industryVersion=1;}if(this.s.industryVersion!==1||Object.values(this.s.provinces).some(p=>!Number.isFinite(p.factories)||p.factories<0)||Object.values(this.s.countries).some(c=>!Number.isFinite(c.industryAccounted)||c.industryAccounted<0))throw Error('存档地区工业数据无效');this.syncIndustrialSites();this._controlledAssets=null;return this;};
P.refreshControl=function(){refresh.call(this);this._balanceRevision=(this._balanceRevision||0)+1;this._controlledAssets=null;};
P.serialize=function(){this.syncIndustrialSites();return serialize.call(this);};
P.intelligence=function(observer,target){const r=intelligence.call(this,observer,target),b=this.countryBalance(target),range=n=>r.exact?String(n):`${Math.max(0,Math.floor(n*.8))}–${Math.ceil(n*1.2)}`;return {...r,army:range(b.divisions),ships:range(b.ships),planes:range(b.planes),industry:b.industry};};
});
