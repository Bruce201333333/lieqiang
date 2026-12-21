/* Local-campaign tactics. Decisions consume German observations, never hidden player orders. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WarLocalTactics=factory();})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cell=p=>clamp(Math.floor(p.y/20),0,34)*50+clamp(Math.floor(p.x/20),0,49);
const point=p=>({x:clamp(p.x,25,975),y:clamp(p.y,25,675)});
const offsets=[[0,0],[-40,0],[40,0],[0,-40],[0,40]];

function lanes(b){
 if(b.config.scoutRoutes?.length)return b.config.scoutRoutes;
 return ['north','south'].map(id=>{const n=b.node(id),rear=b.node('rear'),dx=rear.x-n.x,dy=rear.y-n.y,d=Math.hypot(dx,dy)||1;
  const probe=point({x:n.x+dx/d*65,y:n.y+dy/d*65}),target=point({x:n.x+dx/d*140,y:n.y+dy/d*140});
  return {id,probe,target,points:[point({x:n.x-dx/d*70,y:n.y-dy/d*70}),probe,target]};
 });
}
function state(b){return b.s.ai.tactics||=( {version:1,surveys:{},scouts:{},regroups:{},flank:null,lastWarning:-1000} );}
function contacts(b){const observed=b.seen('DE'),recent=Object.values(b.s.memory.DE).filter(m=>b.s.t-m.t<=70),out=new Map();for(const m of recent)out.set(m.id,m);for(const u of observed)out.set(u.id,u);return [...out.values()];}
function protectedDuty(u){return u.rearRaider||u.missionWave||u.operationRetreat||u.duty==='rear-guard'||u.duty==='counter'||u.fireSector;}
function issue(b,u,p,mode='attack'){
 if(!p)return false;
 // aiOrder deliberately avoids recomputing stable routes. The tactical layer still
 // changes the mode when a previous retreat follows exactly the same route.
 const before=u.target;b.aiOrder(u,point(p),mode);
 if(u.path.length&&u.target&&distance(u.target,point(p))<35){u.mode=mode;return true;}
 if(distance(u,p)<22){u.path=[];u.target=null;u.mode=mode==='retreat'?'retreat':'defend';return true;}
 return !!u.target&&u.target!==before;
}
function fallback(b,u){const safe=b.s.nodes.filter(n=>n.owner==='DE'&&['station','depot','base'].includes(n.kind));return safe.sort((a,c)=>distance(a,u)-distance(c,u))[0]||point(b.config.reserveEntry||{x:940,y:350});}
function survey(b,t,observed,allLanes){
 for(const lane of allLanes){const samples=offsets.map(([x,y])=>point({x:lane.probe.x+x,y:lane.probe.y+y})),covered=samples.filter(p=>b.visible.DE.has(cell(p))).length;
  if(covered<4)continue;
  const nearby=observed.filter(u=>distance(u,lane.probe)<155);
  t.surveys[lane.id]={at:b.s.t,covered,contacts:nearby.length};
 }
}
function scout(b,t,de,seen,known,allLanes){
 const scouts=de.filter(u=>u.role==='cavalry'&&!protectedDuty(u)&&u.hp>=42);
 for(let i=0;i<scouts.length;i++){
  const u=scouts[i];if(seen.some(e=>distance(e,u)<140))continue;
  let assignment=t.scouts[u.id],lane=assignment&&allLanes.find(l=>l.id===assignment.lane);
  if(!lane){const ordered=allLanes.slice().sort((a,c)=>known.filter(e=>distance(e,a.probe)<220).length-known.filter(e=>distance(e,c.probe)<220).length);lane=ordered[i%ordered.length];assignment=t.scouts[u.id]={lane:lane.id,index:0};}
  assignment.index%=lane.points.length;
  if(distance(u,lane.points[assignment.index])<30)assignment.index=(assignment.index+1)%lane.points.length;
  issue(b,u,lane.points[assignment.index],'recon');
 }
}
function planFlank(b,t,known,allLanes){
 const ai=b.s.ai;
 if(t.flank){const fresh=t.surveys[t.flank.id];if(b.s.t>t.flank.expires||fresh&&fresh.at>t.flank.observed&&fresh.contacts>=3)t.flank=null;}
 if(t.flank||ai.breachNode)return;
 const candidates=allLanes.filter(lane=>{const s=t.surveys[lane.id];if(!s||b.s.t-s.at>35||s.contacts>1)return false;
  // An unseen flank is not an empty flank: at least four probe cells must have
  // been observed, and a concentration must actually have been seen elsewhere.
  return known.filter(u=>distance(u,lane.probe)>220).length>=3;
 });
 candidates.sort((a,c)=>t.surveys[a.id].contacts-t.surveys[c.id].contacts);
 const lane=candidates[0];if(!lane)return;
 t.flank={id:lane.id,point:{...lane.probe},target:{...lane.target},created:b.s.t,observed:t.surveys[lane.id].at,expires:b.s.t+150};
 ai.mode='scouted-flank';
 if(!ai.reserveCalled&&(b.config.reserveCount||0)>0){ai.reserveCalled=true;ai.arrival=b.s.t+70;ai.flankTarget={...lane.probe};}
}
function regroup(b,t,de,seen){
 const held=new Set();
 for(const u of de){if(protectedDuty(u)||u.role==='artillery')continue;
  const local=seen.filter(e=>distance(e,u)<145),friends=de.filter(a=>distance(a,u)<150&&a.role!=='artillery'),enemyPower=local.reduce((s,e)=>s+(e.hp??70),0),ownPower=friends.reduce((s,a)=>s+a.hp,0);
  if(!t.regroups[u.id]&&(u.hp<35||u.hp<62&&local.length>=3&&enemyPower>ownPower*1.7))t.regroups[u.id]={until:b.s.t+45,post:point(fallback(b,u))};
  const order=t.regroups[u.id];if(!order)continue;
  if(b.s.t>=order.until&&u.hp>=40&&local.length<2){delete t.regroups[u.id];u.mode='defend';continue;}
  held.add(u.id);issue(b,u,order.post,'retreat');
 }
 return held;
}
function protectGuns(b,de,seen,held){
 for(const gun of de.filter(u=>u.role==='artillery')){
  const threat=seen.filter(e=>e.role!=='artillery'&&distance(e,gun)<130).sort((a,c)=>distance(a,gun)-distance(c,gun))[0];if(!threat)continue;
  const guards=de.filter(u=>u.role==='infantry'&&!protectedDuty(u)&&!held.has(u.id)&&u.hp>=45&&u.duty!=='guard'&&distance(u,gun)<210).sort((a,c)=>distance(a,gun)-distance(c,gun)).slice(0,2);
  for(const u of guards){issue(b,u,{x:(gun.x+threat.x)/2,y:(gun.y+threat.y)/2});held.add(u.id);}
 }
}
function exploit(b,t,de,seen,held){
 if(!t.flank)return;
 const plan=t.flank,force=de.filter(u=>!protectedDuty(u)&&!held.has(u.id)&&u.hp>=42&&u.role!=='artillery'&&(u.reserve||u.duty==='mobile')).sort((a,c)=>(c.reserve?1:0)-(a.reserve?1:0)||distance(a,plan.point)-distance(c,plan.point)).slice(0,Math.max(2,b.config.reserveCount||0));
 for(const u of force){if(seen.some(e=>distance(e,u)<105))continue;const forward=(u.x-plan.point.x)*(plan.target.x-plan.point.x)+(u.y-plan.point.y)*(plan.target.y-plan.point.y),target=distance(u,plan.point)<55||forward>=0?plan.target:plan.point;issue(b,u,target);}
 // No surprise popup from knowledge only the enemy possesses. A short warning
 // appears only after the player actually observes this attacking force.
 if(force.some(u=>b.visible.FR.has(cell(u)))&&b.s.t-t.lastWarning>=80){b.log('侧翼警报：侦察发现敌军正在侧向展开。');t.lastWarning=b.s.t;}
}
function fortressFire(b,de,seen){
 if(b.config.id!=='verdun-lifeline'||!(b.s.operation?.combatRevision>=2))return;
 const objectives=b.s.operation.waves.filter(w=>w.arrived&&!w.repelled).map(w=>b.node(b.config.waves.find(c=>c.id===w.id).target));
 for(const gun of de.filter(u=>u.role==='artillery'&&u.hp>=38&&u.ammo>0&&u.mode!=='retreat'&&!u.operationRetreat)){
  if(gun.aiGunState==='evade'&&gun.path.length)continue;
  if(seen.some(e=>e.role!=='artillery'&&distance(e,gun)<110))continue;
  const candidates=seen.filter(e=>distance(e,gun)>=85&&distance(e,gun)<520);
  const score=e=>seen.filter(v=>distance(v,e)<38).length*30+(e.role==='artillery'?45:0)+(b.s.trenches.some(t=>t.owner==='FR'&&distance(t,e)<35)?80:0)+(objectives.some(n=>distance(n,e)<105)?65:0)-distance(gun,e)*.14;
  candidates.sort((a,c)=>score(c)-score(a));const target=candidates[0];
  if(!target){if(gun.mode==='bombard'){gun.mode='defend';gun.target=null;}continue;}
  if(distance(gun,target)>300){const d=distance(gun,target),ideal=point({x:target.x+(gun.x-target.x)/d*270,y:target.y+(gun.y-target.y)/d*270}),positions=[];
   for(const road of b.config.terrain.roads)for(let i=1;i<road.length;i++){const a=road[i-1],c=road[i],steps=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/20));for(let j=0;j<=steps;j++){const p={x:a[0]+(c[0]-a[0])*j/steps,y:a[1]+(c[1]-a[1])*j/steps};if(p.x>=620&&distance(p,target)>=180&&distance(p,target)<=290&&!seen.some(e=>e.role!=='artillery'&&distance(e,p)<145)&&b.passable(p,'artillery'))positions.push(p);}}
   positions.sort((a,c)=>distance(a,ideal)+distance(a,gun)*.2-distance(c,ideal)-distance(c,gun)*.2);issue(b,gun,positions[0]||ideal,'move');gun.aiGunState='support-approach';continue;}
  // Retarget only from current shared sight. Losing sight reverts to automatic
  // fire; it does not keep tracking a defender hidden behind woods.
  gun.path=[];gun.mode='bombard';gun.target={x:target.x,y:target.y};gun.support=[];gun.autoFollow=false;gun.fireArea=null;gun.aiGunState='fortress-fire';
 }
}
function augment(b){
 if(b.s.phase!=='active')return;
 const de=b.units('DE');
 if(de.some(u=>b.controlsFinale?.(u)))return;
 const t=state(b),seen=b.seen('DE'),known=contacts(b),allLanes=lanes(b);
 if(!allLanes.length)return;
 survey(b,t,known,allLanes);
 scout(b,t,de,seen,known,allLanes);
 planFlank(b,t,known,allLanes);
 const held=regroup(b,t,de,seen);protectGuns(b,de,seen,held);exploit(b,t,de,seen,held);fortressFire(b,de,seen);
}
function validate(s){
 const t=s.ai?.tactics;if(t===undefined)return;
 const isPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=700;
 if(!t||t.version!==1||!t.surveys||!t.scouts||!t.regroups||!Number.isFinite(t.lastWarning)||Array.isArray(t.surveys)||Array.isArray(t.scouts)||Array.isArray(t.regroups))throw Error('战术情报存档无效');
 if(Object.values(t.surveys).some(v=>!v||!Number.isFinite(v.at)||!Number.isInteger(v.covered)||v.covered<4||v.covered>5||!Number.isInteger(v.contacts)||v.contacts<0)||Object.values(t.scouts).some(v=>!v||typeof v.lane!=='string'||!Number.isInteger(v.index)||v.index<0||v.index>100)||Object.values(t.regroups).some(v=>!v||!Number.isFinite(v.until)||!isPoint(v.post)))throw Error('战术情报存档无效');
 if(t.flank!==null&&(!t.flank||typeof t.flank.id!=='string'||!isPoint(t.flank.point)||!isPoint(t.flank.target)||!['created','observed','expires'].every(k=>Number.isFinite(t.flank[k]))))throw Error('侧翼行动存档无效');
}
return {augment,validate,lanes};
});
