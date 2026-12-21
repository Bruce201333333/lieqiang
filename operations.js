/* Continuous division manoeuvre and contact warfare. Administrative regions are economic metadata only. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';
const P=Game.prototype,STEP=10,NEIGH=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),project=([x,y])=>({x:(x+17)*22,y:(72-y)*27}),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const polygons=Object.values(D.provinces).flatMap(p=>(p.polygons||[p.points]).map(points=>({...p,polygon:points.map(project)})));
function inside(x,y,pts){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;}
for(const p of polygons){p.box={x1:Math.min(...p.polygon.map(p=>p.x)),x2:Math.max(...p.polygon.map(p=>p.x)),y1:Math.min(...p.polygon.map(p=>p.y)),y2:Math.max(...p.polygon.map(p=>p.y))};}
function provinceAt(x,y){return polygons.findLast(p=>x>=p.box.x1&&x<=p.box.x2&&y>=p.box.y1&&y<=p.box.y2&&inside(x,y,p.polygon))?.id||null;}
const cells=new Map(),byProvince={};
for(let r=0;r<122;r++)for(let c=0;c<150;c++){const x=c*STEP+STEP/2,y=r*STEP+STEP/2,p=provinceAt(x,y);if(p){const cell={key:`${c},${r}`,c,r,x,y,province:p,original:D.provinces[p].owner};cells.set(cell.key,cell);(byProvince[p]??=[]).push(cell);}}
function nearestCell(x,y,max=25){const direct=cells.get(`${Math.ceil(x/STEP)-1},${Math.ceil(y/STEP)-1}`);if(direct&&dist(direct,{x,y})<max)return direct;const c=Math.floor(x/STEP),r=Math.floor(y/STEP);let best=null,bd=max;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const n=cells.get(`${c+i},${r+j}`);if(n&&dist(n,{x,y})<bd){best=n;bd=dist(n,{x,y});}}return best;}
const adjacency=new Map(),homelands={};for(const cell of cells.values()){adjacency.set(cell.key,NEIGH.map(([dx,dy])=>cells.get(`${cell.c+dx},${cell.r+dy}`)).filter(n=>n&&[.25,.5,.75].every(t=>{const x=cell.x+(n.x-cell.x)*t,y=cell.y+(n.y-cell.y)*t;return provinceAt(x,y)&&!D.geography?.backgroundAt(x,y);})));(homelands[cell.original]??=[]).push(cell);}
function neighbours(cell){return adjacency.get(cell.key)||[];}
function groundContact(a,b){return [.25,.5,.75].every(t=>{const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;return provinceAt(x,y)&&!D.geography?.backgroundAt(x,y);});}
function spatialIndex(units){const buckets=new Map(),size=32;for(let i=0;i<units.length;i++){const u=units[i],key=Math.floor(u.x/size)+','+Math.floor(u.y/size);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({u,i});}return (point,radius=18)=>{const result=[];for(let y=Math.floor((point.y-radius)/size);y<=Math.floor((point.y+radius)/size);y++)for(let x=Math.floor((point.x-radius)/size);x<=Math.floor((point.x+radius)/size);x++){const bucket=buckets.get(x+','+y);if(bucket)result.push(...bucket);}return result;};}
class Heap{constructor(){this.a=[];}push(n){let i=this.a.push(n)-1;while(i){const p=(i-1)>>1;if(this.a[p].f<=n.f)break;this.a[i]=this.a[p];i=p;}this.a[i]=n;}pop(){const first=this.a[0],last=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].f<this.a[c].f)c++;if(this.a[c].f>=last.f)break;this.a[i]=this.a[c];i=c;}this.a[i]=last;}return first;}get size(){return this.a.length;}}
P.operationGeometry=function(){return {cells,byProvince,step:STEP,project,provinceAt,nearestCell};};
P.controlAt=function(x,y){const c=nearestCell(x,y,18);return c?(this.s.control[c.key]||this.baseOwner(c)):null;};
P.baseOwner=function(cell){return this.s.provinces[cell.province].sovereign||cell.original;};
P.unitName=function(u){return `第 ${u.number||u.id} ${u.type==='armor'?'装甲':'步兵'}师`;};
P.initializeOperations=function(){
 D.geography?.repairCaucasusState(this);
 D.geography?.remapState(this,cells,byProvince);
 const migrate=this.s.operationsVersion!==2;this.s.control??={};this.s.capitalDays??={};
 if(migrate){for(const [p,v]of Object.entries(this.s.provinces))if(v.owner!==D.provinces[p].owner)for(const cell of byProvince[p]||[])this.s.control[cell.key]=v.owner;this.s.battles=[];}
 const count={};for(const u of this.s.armies){count[u.country]=(count[u.country]||0)+1;u.number??=count[u.country];this.positionUnit(u);if(migrate){u.battle=null;u.moving=null;u.orders=[];}u.orders??=[];u.dugIn??=0;u.retreating??=false;u.engaged??=false;u.supply??=1;}
 this.s.operationsVersion=2;this._supplyMaps=null;this._supplyDay=-1;return this;
};
P.positionUnit=function(u){if(Number.isFinite(u.x)&&Number.isFinite(u.y))return;const p=D.provinces[u.province],list=byProvince[p.id],label=project(p.label),index=this.s.armies.filter(a=>a.id<u.id&&a.province===u.province).length;const candidates=list.slice().sort((a,b)=>dist(a,label)-dist(b,label));const target=candidates[Math.min(candidates.length-1,index*2)]||nearestCell(label.x,label.y,50);u.x=target.x;u.y=target.y;u.orders=[];u.dugIn=0;u.number??=Math.max(0,...this.s.armies.filter(a=>a.country===u.country&&a.id!==u.id).map(a=>a.number||0))+1;};
P.searchOperationRoute=function(country,start,end,friendlyOnly=false,withStraits=false,ignoreGuards=false){
 const a=nearestCell(start.x,start.y,35),z=nearestCell(end.x,end.y,20);if(!a||!z)return null;
 const crossingEdges=withStraits?this.straitConnections(country,ignoreGuards,friendlyOnly):new Map();
 const allowed=cell=>{const owner=this.s.control[cell.key]||this.baseOwner(cell);return this.allies(country,owner)||!friendlyOnly&&this.atWar(country,owner);};
 if(!allowed(z))return null;const heap=new Heap(),cost=new Map([[a.key,0]]),came=new Map();heap.push({cell:a,f:dist(a,z)});let visited=0;
 while(heap.size&&visited++<13000){const {cell}=heap.pop();if(cell.key===z.key){const route=[];let k=z.key;while(k!==a.key){const n=cells.get(k);route.push({x:n.x,y:n.y,key:k});const prev=came.get(k);if(prev?.crossing)route.at(-1).crossing=prev.crossing;k=prev?.key;if(!k)return null;}return route.reverse();}
  for(const edge of [...neighbours(cell).map(cell=>({cell})),...(crossingEdges.get(cell.key)||[])]){const n=edge.cell;if(!allowed(n))continue;const terrain=D.provinces[n.province].terrain,v=(cost.get(cell.key)||0)+dist(n,cell)*(terrain==='mountains'?1.6:terrain==='forest'?1.15:1)+(edge.crossing?25:0);if(v<(cost.get(n.key)??Infinity)){cost.set(n.key,v);came.set(n.key,{key:cell.key,crossing:edge.crossing});heap.push({cell:n,f:v+dist(n,z)});}}
 }return null;
};
P.landRoute=function(country,start,end,friendlyOnly=false){return this.searchOperationRoute(country,start,end,friendlyOnly);};
P.commandUnits=function(country,ids,x,y,{append=false,formation=true}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y))return this.fail('无效的地图坐标');const target=nearestCell(x,y,15);if(!target)return this.fail('请选择陆地；海上运输需要点击另一端的沿岸陆地');const owner=this.s.control[target.key]||this.baseOwner(target);if(!this.allies(country,owner)&&!this.atWar(country,owner))return this.fail(`请先向${this.c(owner).short}宣战，或取得军事同盟`);
 const units=this.s.armies.filter(u=>u.country===country&&ids.includes(u.id)&&u.strength>10);if(!units.length)return this.fail('请先选中本国部队');let issued=0,navalCount=0,reason='没有可以抵达目标的陆路或海运条件';
 for(let i=0;i<units.length;i++){const u=units[i];this.positionUnit(u);if(u.retreating){reason='部分部队正在撤退，恢复组织度后才能重新指挥';continue;}const previous=append&&u.orders.length?u.orders.at(-1):u;let goal=target;if(formation&&units.length>1){const angle=i*2.39996,r=Math.sqrt(i)*6,near=nearestCell(target.x+Math.cos(angle)*r,target.y+Math.sin(angle)*r,15);if(near&&dist(near,target)<30&&groundContact(target,near)&&(this.allies(country,this.s.control[near.key]||this.baseOwner(near))||this.atWar(country,this.s.control[near.key]||this.baseOwner(near))))goal=near;}
  let route=this.landRoute(country,previous,goal),naval=false;const detour=route&&route.length>12&&route.reduce((n,p,i)=>n+dist(p,i?route[i-1]:previous),0)>dist(previous,goal)*1.5,strait=(!route||detour)?this.planStraitMovement?.(country,previous,goal):null;if(strait?.available&&(!route||strait.orders.reduce((n,o)=>n+o.route.length,0)<route.length)){if(append)u.orders.push(...strait.orders);else u.orders=strait.orders;u.moving=null;u.battle=null;u.dugIn=0;u.status='前往海峡渡口';issued++;navalCount++;continue;}
  if(!route){const crossing=strait;if(crossing){if(!crossing.available){reason=crossing.reason;continue;}if(append)u.orders.push(...crossing.orders);else u.orders=crossing.orders;u.moving=null;u.battle=null;u.dugIn=0;u.status='前往海峡渡口';issued++;navalCount++;continue;}const fromP=provinceAt(previous.x,previous.y)||u.province,fromSea=D.provinces[fromP]?.sea,toSea=D.provinces[goal.province]?.sea,required=this.atWar(country,this.s.control[goal.key]||this.baseOwner(goal))?.55:.45;if(!fromSea||!toSea||(this.hasOperationalFleet?!this.hasOperationalFleet(country,toSea,3):this.c(country).ships<3||this.c(country).navalZone!==toSea||this.c(country).navalMission==='port')||this.seaControl(country,toSea)<required){reason='没有通路；海运需两端沿岸、目标海域舰队与制海权（运输45%，登陆55%）';continue;}const voyage=this.planSeaMovement(country,previous,goal);if(!voyage.available){reason=voyage.reason;continue;}if(append)u.orders.push(...voyage.orders);else u.orders=voyage.orders;u.moving=null;u.battle=null;u.dugIn=0;u.status=voyage.orders[0].naval?'海运中':'前往登船岸边';issued++;navalCount++;continue;}
  const order={x:goal.x,y:goal.y,province:goal.province,route,naval,kind:this.atWar(country,this.s.control[goal.key]||this.baseOwner(goal))?'attack':'move'};if(append)u.orders.push(order);else u.orders=[order];u.moving=null;u.battle=null;u.dugIn=0;u.status=naval?'海运中':'行军中';issued++;
 }
 if(!issued)return this.fail(reason);return {...this.ok(`${issued} 个师已收到${append?'连续行军':navalCount?'海运 / 登陆':'移动 / 接敌'}命令${issued<units.length?'，部分部队暂时无法执行（撤退中或无可用路线）':''}`),issued};
};
P.haltUnits=function(country,ids){let count=0;for(const u of this.s.armies)if(u.country===country&&ids.includes(u.id)&&!u.retreating){u.orders=[];u.status='就地防御';u.moving=null;count++;}return count?this.ok(`${count} 个师已停止行军，就地构筑阵地`):this.fail('请选择可指挥的部队');};
function legacyUnitSupply(u){
 if(!this._supplyMaps||this._supplyDay!==this.s.day){this._supplyMaps=new Map();this._supplyDay=this.s.day;}
 let reached=this._supplyMaps.get(u.country);if(!reached){reached=new Set();const cap=project(D.provinces[this.c(u.country).capital].label),start=nearestCell(cap.x,cap.y,40),q=[];if(start&&this.allies(u.country,this.s.control[start.key]||this.baseOwner(start))){q.push(start);reached.add(start.key);}for(let i=0;i<q.length;i++)for(const n of neighbours(q[i]))if(!reached.has(n.key)&&this.allies(u.country,this.s.control[n.key]||this.baseOwner(n))){reached.add(n.key);q.push(n);}this._supplyMaps.set(u.country,reached);}
 if(u.orders[0]?.crossing&&u.orders[0].embarked)return clamp((.85+this.bonus(u.country,'supply')),.2,1);
 const cell=nearestCell(u.x,u.y,25);let supply=cell&&reached.has(cell.key)?1:.38;const sea=D.provinces[u.province]?.sea;if(supply<.5&&sea&&(this.hasOperationalFleet?this.hasOperationalFleet(u.country,sea):this.c(u.country).navalZone===sea)&&this.seaControl(u.country,sea)>.55)supply=.72;if(sea&&this.enemies(u.country).some(id=>this.blockading?this.blockading(id,sea):this.c(id).navalZone===sea&&this.c(id).navalMission==='blockade'))supply-=.25*(1-this.seaControl(u.country,sea));if(this.c(u.country).equipment<20)supply-=.15;return clamp((supply+this.bonus(u.country,'supply'))*(1-(u.orders[0]?.naval?0:this.airGroundEffects?.(u.country,u.province).supplyPenalty||0)),.2,1);
}
// Region reference cells and genuine land borders use the same geometry as movement.
const supplyAnchors=new Map(),landBorders=new Map();
for(const province of Object.values(D.provinces)){
 const label=project(province.label);
 const anchor=(byProvince[province.id]||[]).reduce((closest,cell)=>!closest||dist(cell,label)<dist(closest,label)?cell:closest,null);
 supplyAnchors.set(province.id,anchor);
 landBorders.set(province.id,new Map());
}
for(const cell of cells.values())for(const neighbor of neighbours(cell)){
 if(cell.province===neighbor.province)continue;
 const borders=landBorders.get(cell.province);
 if(!borders.has(neighbor.province))borders.set(neighbor.province,[]);
 borders.get(neighbor.province).push([cell.key,neighbor.key]);
}
function supplyNetwork(game,owner){
 // Retain the ground graph through peaceful days; occupation may change it during war.
 const day=game.s.wars.length?game.s.day:-1;
 if(!game._supplyMaps||game._supplyDay!==day||game._supplyControl!==game.s.control){
  game._supplyMaps=new Map();
  game._supplyDay=day;
  game._supplyControl=game.s.control;
 }
 const cached=game._supplyMaps.get(owner);
 if(game._operationSupplyDemand&&cached?.pass===game._operationSupplyDemand)return cached;
 const capital=game.c(owner).capital;
 const friends=new Set(Object.keys(game.s.countries).filter(id=>game.allies(owner,id)));
 const access=capital+':'+[...friends].join(',');
 if(cached?.access===access){cached.pass=game._operationSupplyDemand;return cached;}
 const distances=new Map(),path=[],start=supplyAnchors.get(capital);
 const accessible=cell=>friends.has(game.s.control[cell.key]||game.baseOwner(cell));
 if(start&&accessible(start)){
  distances.set(start.key,0);
  path.push(start);
 }
 for(let index=0;index<path.length;index++){
  const here=path[index],hops=distances.get(here.key)+1;
  for(const next of neighbours(here)){
   if(distances.has(next.key)||!accessible(next))continue;
   distances.set(next.key,hops);
   path.push(next);
  }
 }
 const network={access,friends,distances,pass:game._operationSupplyDemand};
 game._supplyMaps.set(owner,network);
 return network;
}
function countSupplyDemand(armies){
 const counts=new Map();
 for(const unit of armies){
  if(unit.strength<=10||unit.orders[0]?.naval)continue;
  if(!counts.has(unit.province))counts.set(unit.province,new Map());
  const area=counts.get(unit.province),weight=(.35+.65*unit.strength/100)*(unit.type==='armor'?1.35:1);
  area.set(unit.country,(area.get(unit.country)||0)+weight);
 }
 return counts;
}
function supplyDetails(game,owner,province,cell,includeAir=true){
 const area=D.provinces[province],network=supplyNetwork(game,owner);
 const hops=cell?network.distances.get(cell.key):undefined,connected=hops!==undefined;
 const site=supplyAnchors.get(province);
 const friendlyCell=cell&&network.friends.has(game.s.control[cell.key]||game.baseOwner(cell));
 const descriptor=owner+':'+province+':'+connected+':'+(hops<9)+':'+!!friendlyCell+':'+includeAir;
 let local=game._operationSupplyRegions?.get(descriptor);
 if(!local){
  const usingSite=site&&network.friends.has(game.s.provinces[province].owner)&&network.friends.has(game.s.control[site.key]||game.baseOwner(site));
  const linkedSite=connected&&usingSite&&network.distances.has(site.key);
  const level=kind=>game.provinceBuildingLevel(province,kind);
  const hub=linkedSite?level('supplyHub'):0,rail=linkedSite?level('railway'):0;
  let nearby=0;
  if(connected)for(const [id,border] of landBorders.get(province)){
   const adjacentHub=game.provinceBuildingLevel(id,'supplyHub'),anchor=supplyAnchors.get(id);
   if(adjacentHub>nearby&&network.friends.has(game.s.provinces[id].owner)&&anchor&&network.distances.has(anchor.key)&&border.some(([a,b])=>network.distances.has(a)&&network.distances.has(b)))nearby=adjacentHub;
  }
  const hubBonus=(hub? .31+.14*(hub-1):0)+(nearby? .11+.04*(nearby-1):0);
  const railwayBonus=.09*rail;
  const sea=area.sea;
  const port=usingSite&&friendlyCell?level('navalBase'):0;
  const enemies=sea&&game.s.wars.length?game.enemies(owner):[],blocked=sea&&enemies.some(id=>game.blockading?.(id,sea));
  const escort=sea&&!connected&&game.hasOperationalFleet?.(owner,sea)&&game.seaControl(owner,sea)>.55;
  const navalSupply=escort ? .30+.18*port : 0;
  const blockadePenalty=blocked ? .25*(1-game.seaControl(owner,sea)) : 0;
  const airPenalty=includeAir&&game.s.wars.length?(game.airGroundEffects?.(owner,province).supplyPenalty||0):0;
  const capacity=(connected?7+(hops<9?6:0):3)+(area.terrain==='urban'?2:0)+hub*9+nearby*3+rail*5+(escort?3+port*6:0);
  const units=(game._operationSupplyDemand||countSupplyDemand(game.s.armies)).get(province);
  let demand=0;
  if(units)for(const [id,weight] of units)if(network.friends.has(id))demand+=weight;
  const delivery=1-Math.min(.62,.30*Math.max(0,demand/capacity-1));
  const nationalBonus=connected||escort?Math.min(.18,game.bonus(owner,'supply')):0;
  local={hubBonus,railwayBonus,navalSupply,capacity,demand,blockadePenalty,airPenalty,nationalBonus,delivery};
  game._operationSupplyRegions?.set(descriptor,local);
 }
 const capitalSupply=connected?Math.max(.31,.83-.019*hops):.20;
 const equipmentPenalty=game.c(owner).equipment<20 ? .15 : 0;
 const {hubBonus,railwayBonus,navalSupply,capacity,demand,blockadePenalty,airPenalty,nationalBonus,delivery}=local;
 const beforeCrowding=Math.min(1,capitalSupply+hubBonus+railwayBonus+navalSupply+nationalBonus);
 const ratio=clamp((beforeCrowding*delivery-equipmentPenalty-blockadePenalty)*(1-airPenalty),.2,1);
 return {ratio,connected,capitalSupply,hubBonus,railwayBonus,navalSupply,capacity,demand,equipmentPenalty,blockadePenalty,airPenalty};
}
P.provinceSupplyStatus=function(owner,province){
 return supplyDetails(this,owner,province,supplyAnchors.get(province));
};
const originalProvinceSupply=P.supply;
P.supply=function(owner,province){
 if(this.s.historical)return originalProvinceSupply.call(this,owner,province);
 // The theatre wrapper applies air penalties to region-level readings.
 return supplyDetails(this,owner,province,supplyAnchors.get(province),false).ratio;
};
P.supplyAtUnit=function(unit){
 if(this.s.historical)return legacyUnitSupply.call(this,unit);
 if(unit.orders[0]?.crossing&&unit.orders[0].embarked)return clamp(.60+this.bonus(unit.country,'supply'),.2,.85);
 if(unit.orders[0]?.naval)return clamp(.42+this.bonus(unit.country,'supply'),.2,.65);
 const cell=nearestCell(unit.x,unit.y,25);
 return supplyDetails(this,unit.country,cell?.province||unit.province,cell).ratio;
};
P.retreatUnit=function(u,foes){
 if(u.retreating)return;const threat=foes.reduce((a,b)=>({x:a.x+b.x/foes.length,y:a.y+b.y/foes.length}),{x:0,y:0}),away={x:u.x-threat.x,y:u.y-threat.y},length=Math.hypot(away.x,away.y)||1;
 const options=[...cells.values()].filter(c=>dist(c,u)>5&&dist(c,u)<75&&this.allies(u.country,this.s.control[c.key]||this.baseOwner(c))).sort((a,b)=>{const value=c=>dist(c,u)-((c.x-u.x)*away.x+(c.y-u.y)*away.y)/length*.8;return value(a)-value(b);});
 let goal=null,route=null;for(const c of options.slice(0,12)){route=this.landRoute(u.country,u,c,true);if(route){goal=c;break;}}
 if(!goal){if(this.trySeaRetreat?.(u)||this.holdBeachhead?.(u))return;const remaining=u.strength;this.damage([u],remaining/(u.type==='armor'?.75:1));u.strength=0;if(this.recordCombat)this.recordCombat(u,foes.map(e=>({country:e.country,power:1})),remaining);this.log('battle',`${this.c(u.country).short}${this.unitName(u)}被合围，失去建制。`);return;}
 u.retreating=true;u.orders=[{x:goal.x,y:goal.y,province:goal.province,route,kind:'retreat',naval:false}];u.dugIn=0;u.status='撤退中';if(u.country===this.s.player)this.log('battle',`${this.unitName(u)}组织度不足，正在向后方撤退。`);
};
P.captureGround=function(u){if(u.retreating||u.orders[0]?.naval)return;const base=nearestCell(u.x,u.y,20);if(!base)return;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const cell=cells.get(`${base.c+dx},${base.r+dy}`);if(!cell||dist(u,cell)>13||!groundContact(u,cell))continue;const owner=this.s.control[cell.key]||this.baseOwner(cell);if(!this.atWar(u.country,owner))continue;if((this._nearOperations?this._nearOperations(cell,this._nearRadius).map(e=>e.u):this.s.armies).some(e=>this.atWar(u.country,e.country)&&!e.retreating&&dist(e,cell)<14))continue;if(this.recordOccupation)this.recordOccupation(u.country,cell,owner);const home=this.baseOwner(cell),liberated=home!==u.country&&this.allies(u.country,home)&&!this.c(home).surrendered&&!this.c(home).annexed;if(liberated||home===u.country)delete this.s.control[cell.key];else this.s.control[cell.key]=u.country;this._supplyMapDirty=true;} };
P.refreshControl=function(){for(const [id,list]of Object.entries(byProvince)){const counts={};for(const c of list){const own=this.s.control[c.key]||this.baseOwner(c);counts[own]=(counts[own]||0)+1;}const winner=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];if(winner&&winner[1]>list.length*.55&&this.s.provinces[id].owner!==winner[0]){this.s.provinces[id].owner=winner[0];this._supplyMapDirty=true;}if(this.s.provinces[id].construction)this.interruptProvinceConstruction(id);}if(this._supplyMapDirty){this._supplyMaps=null;this._supplyMapDirty=false;}};
P.stepOperations=function(days=1){
 const historical=this.s.historical;
 this._operationSupplyDemand=historical?null:countSupplyDemand(this.s.armies);
 this._operationSupplyRegions=historical?null:new Map();
 if(!this.s.wars.length&&!this.s.armies.some(u=>u.orders?.length||u.retreating)){
  for(const u of this.s.armies){this.positionUnit(u);u.engaged=false;u.status='就地防御';u.dugIn=Math.min(1,(u.dugIn||0)+.035*days);u.supply=historical?1:this.supplyAtUnit(u);u.org=Math.min(100,u.org+1.4*u.supply*days);const c=this.c(u.country);if(u.strength<100&&c.manpower>.2&&c.equipment>1){const heal=Math.min(100-u.strength,.4*u.supply*days);u.strength+=heal;c.manpower-=heal*(u.division?this.unitPersonnel(u)/100000:.1);c.equipment-=heal*.25;}}this.s.battles=[];this._operationSupplyDemand=null;this._operationSupplyRegions=null;return;
 }
 const countriesAtWar=new Set(this.s.wars.flatMap(war=>[war.a,war.b]));
 const supplyPositions=new Map(),updateSupply=u=>{const old=supplyPositions.get(u.id),low=this.c(u.country).equipment<20;if(old&&old.x===u.x&&old.y===u.y&&old.low===low)return old.value;const value=this.supplyAtUnit(u);supplyPositions.set(u.id,{x:u.x,y:u.y,low,value});return value;};
 for(const u of this.s.armies){this.positionUnit(u);u.supply=updateSupply(u);}const speedScale={mountains:.58,hills:.8,forest:.82,desert:.72,urban:.9,plains:1};
 const airCache=new Map(),support=(id,target,province)=>{const key=id+target+province;if(!airCache.has(key))airCache.set(key,this.airSupportMultiplier?this.airSupportMultiplier(id,target,province):(this.c(id).airTarget===target?1+Math.min(.4,this.c(id).planes*.006)*(1+this.bonus(id,'air')):1));return airCache.get(key);};
 const unitCounts={};for(const u of this.s.armies)unitCounts[u.country]=(unitCounts[u.country]||0)+1;
 for(let step=0;step<4;step++){const dt=days/4,active=this.s.armies.filter(u=>u.strength>10),contacts=[],touching=new Set(),near=spatialIndex(active);this._nearOperations=near;this._nearRadius=14+5*days;
  for(let i=0;i<active.length;i++)for(const {u:b}of near(active[i],17).filter(entry=>entry.i>i).sort((a,b)=>a.i-b.i)){const a=active[i];if(!a.orders[0]?.naval&&!b.orders[0]?.naval&&this.atWar(a.country,b.country)&&dist(a,b)<17&&groundContact(a,b)){contacts.push([a,b]);touching.add(a.id);touching.add(b.id);}}
  airCache.clear();this._supportContactIds=touching;
  const attackers=new Map(),targetCounts=new Map();for(const [a,b]of contacts){if(!a.retreating){(attackers.get(b.id)||attackers.set(b.id,[]).get(b.id)).push(a);targetCounts.set(a.id,(targetCounts.get(a.id)||0)+1);}if(!b.retreating){(attackers.get(a.id)||attackers.set(a.id,[]).get(a.id)).push(b);targetCounts.set(b.id,(targetCounts.get(b.id)||0)+1);}}
  for(const u of active){const enemies=attackers.get(u.id)||[],inContact=touching.has(u.id);u.engaged=inContact&&!u.retreating;u.supply=updateSupply(u);if(enemies.length){let power=0;const shares=[];for(const e of enemies){const c=this.c(e.country),air=support(e.country,u.country,u.province);const attackPower=(e.strength/100)*(.45+.55*e.org/100)*e.supply*(.65+.35*Math.min(1,this.c(e.country).equipment/Math.max(100,unitCounts[e.country]*5)))*(1+Math.min(.65,this.bonus(e.country,'attack')))*(1+Math.min(.12,(e.experience||0)*.003))*(1-this.c(e.country).exhaustion*.002)*(D.countries[e.country].attack||1)*(this.unitAttackFactor?this.unitAttackFactor(e,u):(e.type==='armor'?1.4:1))*air/Math.max(1,targetCounts.get(e.id)||1);power+=attackPower;shares.push({country:e.country,power:attackPower});}
    const region=this.s.provinces[u.province],fort=region.fort&&this.allies(u.country,region.owner)?region.fort:0;
    const terrain=D.terrains[D.provinces[u.province].terrain].defense,defense=(u.orders.length?1:terrain*(1+u.dugIn*.75)*(1+fort*.12))*(1+Math.min(.65,this.bonus(u.country,'defense')))*(D.countries[u.country].defense||1)*(this.unitDefenseFactor?this.unitDefenseFactor(u,enemies):1)*(1-(this.airGroundEffects?.(u.country,u.province).defensePenalty||0)),flank=enemies.length>1&&enemies.some(a=>enemies.some(b=>(a.x-u.x)*(b.x-u.x)+(a.y-u.y)*(b.y-u.y)<0))?1.2:1,loss=Math.min(6,power/Math.sqrt(1+Math.max(0,enemies.length-3)*.12))/defense*flank*dt;const previousStrength=u.strength;this.damage([u],loss*.45);if(this.recordCombat)this.recordCombat(u,shares,previousStrength-u.strength);u.org=Math.max(0,u.org-loss*1.35);if(u.org<18&&!u.retreating)this.retreatUnit(u,enemies);}
    const order=u.orders[0];if(order?.naval)this.beginSeaMovement?.(u,order);let moving=false,navalBlocked='';if(order&&(!u.engaged||u.retreating||enemies.length&&((order.x-u.x)*(enemies[0].x-u.x)+(order.y-u.y)*(enemies[0].y-u.y)<0))){
     // A declaration/peace change invalidates the route at the next forbidden border.
     const next=order.route[0];if(next&&order.crossing&&!order.embarked){const passage=this.crossingStatus(u.country,order.crossing,cells.get(next.key));if(!passage.available){u.status='等待海峡护航：'+passage.reason;u.dugIn=Math.min(1,u.dugIn+.035*dt);u.org=Math.min(100,u.org+.8*u.supply*dt);continue;}order.embarked=true;}if(next){const cell=cells.get(next.key),owner=cell&&(this.s.control[cell.key]||this.baseOwner(cell));if(!order.naval&&!this.allies(u.country,owner)&&!this.atWar(u.country,owner)){u.orders=[];u.status='边境待命';continue;}let budget=(this.unitMoveSpeed?this.unitMoveSpeed(u):(u.type==='armor'?3.6:2.5))*1.4*(order.naval?4:historical||u.retreating||!countriesAtWar.has(u.country)?1:.65+.35*u.supply)*(order.naval?1:1-(this.airGroundEffects?.(u.country,u.province).movePenalty||0))*(u.retreating?1.3:1)*(this.season?this.season().move:1)*(speedScale[D.provinces[u.province].terrain]||1)*dt;while(order.route.length&&budget>0){const target=order.route[0],d=dist(u,target),passage=order.naval&&!order.crossing?this.seaMovementStatus?.(u.country,u,{x:u.x+(target.x-u.x)*Math.min(1,budget/(d||1)),y:u.y+(target.y-u.y)*Math.min(1,budget/(d||1))}):null;if(passage&&!passage.available){navalBlocked=passage.reason;break;}if(d<=budget){u.x=target.x;u.y=target.y;budget-=d;order.route.shift();}else{u.x+=(target.x-u.x)/d*budget;u.y+=(target.y-u.y)/d*budget;budget=0;}moving=true;}u.province=provinceAt(u.x,u.y)||u.province;}
     if(!order.route.length){this.completeSeaMovement?.(u,order);u.orders.shift();if(u.retreating){u.retreating=false;if(!order.seaReturn)u.org=Math.max(u.org,22);}u.status=u.orders.length?'行军中':'就地防御';}
    }
    if(moving){u.dugIn=0;u.org=Math.max(0,u.org-(order?.naval?(D.landingRules?.seaOrgLoss??.05):.25)*dt);}else if(!u.engaged){u.dugIn=Math.min(1,u.dugIn+.06*dt);u.org=Math.min(100,u.org+(countriesAtWar.has(u.country)?.8:1.4)*u.supply*dt);u.status=u.retreating?'撤退中':u.orders.length?'行军中':'就地防御';}else u.status='接敌交火';
    if(!u.engaged&&u.strength<100&&this.c(u.country).manpower>.2&&this.c(u.country).equipment>1){const heal=Math.min(100-u.strength,.3*u.supply*dt);u.strength+=heal;this.c(u.country).manpower-=heal*(u.division?this.unitPersonnel(u)/100000:.1);this.c(u.country).equipment-=heal*.25;}if(historical&&u.supply<.5)this.damage([u],.08*dt);else if(!historical&&countriesAtWar.has(u.country)&&u.supply<.4)this.damage([u],(.4-u.supply)*1.2*dt);this.captureGround(u);if(navalBlocked)u.status='海运受阻：'+navalBlocked;
  }
 }
 this._nearOperations=null;this._supportContactIds=null;this.s.armies=this.s.armies.filter(u=>u.strength>10);const contacts=[];for(const u of this.s.armies.filter(u=>u.engaged)){const e=this.s.armies.find(e=>this.atWar(u.country,e.country)&&dist(u,e)<18&&groundContact(u,e));if(e&&u.id<e.id)contacts.push({id:`${u.id}-${e.id}`,attacker:u.country,defender:e.country,origin:u.province,target:e.province,x:(u.x+e.x)/2,y:(u.y+e.y)/2,units:[u.id,e.id],days:1,progress:Math.round(u.org/(u.org+e.org||1)*100),lossA:0,lossD:0,contact:true});}this.s.battles=contacts;this._operationSupplyDemand=null;this._operationSupplyRegions=null;this.refreshControl();
};
P.finishBattle=function(b){for(const u of this.s.armies)if(b.units.includes(u.id))u.engaged=false;this.s.battles=this.s.battles.filter(x=>x.id!==b.id);};
P.aiMilitary=function(){
 const frontCache=new Map(),allUnits=this.s.armies,readiness=u=>Math.max(0,u.strength)/100*(.3+.7*u.org/100)*(u.supply??1)*(u.retreating?.2:1)*(u.type==='armor'?1.2*Math.min(1,(u.tanks??40)/40):1);
 const fronts=id=>{if(!frontCache.has(id)){const f=[];for(const cell of cells.values()){const owner=this.s.control[cell.key]||this.baseOwner(cell);if(owner!==id)continue;for(const n of neighbours(cell))if(this.atWar(id,this.s.control[n.key]||this.baseOwner(n)))f.push({home:cell,enemy:n});}frontCache.set(id,f);}return frontCache.get(id);};
 for(const c of Object.values(this.s.countries)){
  if(c.id===this.s.player||c.commander===this.s.player&&c.overlord===this.s.player||c.surrendered||!this.enemies(c.id).length)continue;
  const us=this.units(c.id),foes=allUnits.filter(u=>this.atWar(c.id,u.country)&&!u.orders[0]?.naval),friends=allUnits.filter(u=>this.allies(c.id,u.country)&&!u.retreating&&(u.country===c.id||this.enemies(c.id).some(e=>this.atWar(u.country,e)))),front=fronts(c.id),capital=project(D.provinces[c.capital].label),rotation=Math.floor(this.s.day/7)%Math.max(1,us.length),limit=Math.max(3,Math.min(8,Math.ceil(us.length/9)));let commands=0;
  for(let i=0;i<us.length&&commands<limit;i++){
   const u=us[(rotation+i)%us.length];if(u.retreating||u.engaged||u.orders.length)continue;const nearest=foes.slice().sort((a,b)=>dist(a,u)-dist(b,u)),foe=nearest[0],localEnemies=nearest.filter(e=>dist(e,u)<55),ownPower=friends.filter(f=>dist(f,u)<55).reduce((n,f)=>n+readiness(f),0),enemyPower=localEnemies.reduce((n,e)=>n+readiness(e),0);
   if(u.org<45||u.supply<(this.s.historical?.5:.34)||u.strength<35){if(foe&&dist(foe,u)<55){const rear=front.map(f=>f.home).filter(h=>dist(h,foe)>dist(u,foe)+18).sort((a,b)=>dist(a,u)-dist(b,u))[0];if(rear&&this.commandUnits(c.id,[u.id],rear.x,rear.y,{formation:false}).ok)commands++;}u.status='休整与补给';continue;}
   const capitalThreat=foes.find(e=>dist(e,capital)<75);if(capitalThreat&&dist(u,capital)>35&&i<Math.max(2,Math.ceil(us.length*.12))){if(this.commandUnits(c.id,[u.id],capital.x,capital.y,{formation:false}).ok)commands++;continue;}
   if((rotation+i)%8===0&&!capitalThreat&&dist(u,capital)<50)continue;
   if(foe&&dist(foe,u)<40){const terrain=D.terrains[D.provinces[foe.province].terrain].defense,needed=1.12*terrain*(1+(foe.dugIn||0)*.25);if(ownPower>enemyPower*needed&&u.org>=70&&u.supply>(this.s.historical?.7:.48)){if(this.commandUnits(c.id,[u.id],foe.x,foe.y,{formation:false}).ok)commands++;}else u.status='固守并等待优势';continue;}
   if(front.length){const candidates=front.filter(f=>dist(f.home,u)<160).sort((a,b)=>{const score=f=>{const defenders=foes.filter(e=>dist(e,f.enemy)<32).reduce((n,e)=>n+readiness(e),0),crowding=friends.filter(e=>dist(e,f.home)<22).length,cap=this.c(this.legalOwner(f.enemy.province)).capital;return dist(f.home,u)*.2+defenders*30+crowding*4-(f.enemy.province===cap?12:0);};return score(a)-score(b);}),choice=candidates[0]||front.slice().sort((a,b)=>dist(a.home,u)-dist(b.home,u))[0];if(!choice)continue;const defenders=foes.filter(e=>dist(e,choice.enemy)<32).reduce((n,e)=>n+readiness(e),0),nearSupport=friends.filter(f=>dist(f,choice.home)<55).reduce((n,f)=>n+readiness(f),0),advance=u.org>=70&&u.supply>(this.s.historical?.65:.44)&&(defenders===0||nearSupport>defenders*1.4),goal=advance?choice.enemy:choice.home;if(dist(u,goal)>8&&this.commandUnits(c.id,[u.id],goal.x,goal.y,{formation:false}).ok)commands++;}
   else if(foe&&this.s.day%28===0&&i<2&&c.ships>=8&&this.hasOperationalFleet(c.id,D.provinces[foe.province].sea,3)&&this.seaControl(c.id,D.provinces[foe.province].sea)>=.65){if(this.commandUnits(c.id,[u.id],foe.x,foe.y,{formation:false}).ok)commands++;}
  }
 }
};
P.checkCapitulation=function(){if(!this.s.wars.length)return;for(const c of Object.values(this.s.countries)){if(c.surrendered)continue;if(!this.enemies(c.id).length){this.s.capitalDays[c.id]=0;continue;}const cap=project(D.provinces[c.capital].label),owner=this.controlAt(cap.x,cap.y);if(owner&&this.atWar(c.id,owner))this.s.capitalDays[c.id]=(this.s.capitalDays[c.id]||0)+1;else this.s.capitalDays[c.id]=0;const homeland=Object.entries(byProvince).filter(([p])=>this.s.provinces[p].sovereign===c.id||!this.s.provinces[p].sovereign&&D.provinces[p].owner===c.id).flatMap(([,cs])=>cs),lost=homeland.filter(x=>!this.allies(c.id,this.s.control[x.key]||this.baseOwner(x))).length;if(this.s.capitalDays[c.id]>=21&&lost/Math.max(1,homeland.length)>.65){if(this.beginCapitulation){this.beginCapitulation(c.id,owner);continue;}c.surrendered=true;for(const cell of homeland)this.s.control[cell.key]=owner;for(const p of this.owned(c.id))this.s.provinces[p].owner=owner;this.s.armies=this.s.armies.filter(u=>u.country!==c.id);this.s.wars=this.s.wars.filter(w=>w.a!==c.id&&w.b!==c.id);this.log('capture',`${c.name}首都与主要国土失守，宣布停止抵抗。`);}}
};
P.scanCapitulations=P.checkCapitulation;
// Older command methods remain available only as save/tool compatibility adapters; all warfare uses positions.
P.move=function(country,from,to,count){const goal=project(D.provinces[to].label);return this.commandUnits(country,this.freeUnits(country,from).slice(0,count).map(u=>u.id),goal.x,goal.y);};
P.attack=function(country,to,from,count){if(!this.atWar(country,this.s.provinces[to]?.owner))return this.fail('请先宣战');const goal=project(D.provinces[to].label),us=from?this.freeUnits(country,from):this.units(country).filter(u=>!u.retreating).sort((a,b)=>dist(a,goal)-dist(b,goal));return this.commandUnits(country,us.slice(0,count||1).map(u=>u.id),goal.x,goal.y);};
Game.operations={cells,byProvince,step:STEP,project,provinceAt,nearestCell,neighbours};
});
