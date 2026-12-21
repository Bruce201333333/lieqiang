/* Read-only staff briefing. Advice never executes a policy or spends resources. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WarStaff=api;})(typeof window==='object'?window:globalThis,()=>{
'use strict';
const thresholds={stability:40,equipment:20,organization:30};
function briefing(game,D){
 const c=game.c(),id=c.id,budget=game.budget(id),advice=[],timeline=[];
 const add=(key,level,title,detail,feature)=>advice.push({key,level,title,detail,feature});
 const eta=(q,rate=1)=>Math.max(1,Math.ceil((q.days-q.progress)/rate));
 const upcoming=(q,kind,name,rate,feature)=>timeline.push({key:kind+'-'+q.id,kind,name,days:eta(q,rate),progress:Math.max(0,Math.min(100,q.progress/q.days*100)),feature});
 if(c.annexed||c.surrendered){
  add('rebuilding','urgent','国家治理暂时受限','先处理停战与和平会议，恢复国家治理后再安排新计划。','peace');
  return {advice,timeline,budget};
 }
 if(c.treasury<0){
  const recovery=budget.net>0?'若每日净收入不变，约 '+Math.ceil(-c.treasury/budget.net)+' 天恢复正数。':'每日收支尚未转正，请检查经济政策、军队维护与贸易。';
  add('treasury',budget.net>0?'watch':'urgent','国库负债 '+Math.ceil(-c.treasury),recovery,'budget');
 }else if(budget.net<0){
  add('treasury','watch','每日财政赤字 '+(-budget.net).toFixed(1),'按当前收支，国库约能维持 '+Math.floor(c.treasury/-budget.net)+' 天；开支与收入变化会改变这个估计。','budget');
 }
 if(c.stability<thresholds.stability)add('stability','urgent','国内稳定度偏低 · '+Math.round(c.stability)+'%','查看派别支持、政府合法性与国内战线，避免在动荡中仓促推进改革。','political-reform');
 if(c.equipment<thresholds.equipment)add('equipment','watch','军备库存不足 · '+Math.floor(c.equipment),'装备低于 20 会拖慢训练并影响补给；检查军工配比、产能与部队消耗。','allocation');
 const tired=game.units(id).filter(u=>u.org<thresholds.organization);
 if(tired.length){add('organization','watch',tired.length+' 个师需要休整','这些本国师的组织度低于 30%。可定位查看补给与交战状态，再决定停止进攻或调整部署。','army-roster');advice.at(-1).unitIds=tired.map(u=>u.id);}
 const idle=Math.max(0,c.slots-c.research.length);
 if(idle&&D.techs.some(t=>(t.repeatable||!c.tech.includes(t.id))&&!c.research.some(r=>r.id===t.id)&&(!t.requires||c.tech.includes(t.requires))&&t.year<=game.year()+2))add('research','opportunity',idle+' 个科研槽位闲置','已有满足前置与年代条件的科技，可安排新的研究。','research');
 if(!c.focus&&game.availableFocuses(id).some(f=>game.focusStatus(id,f.id).available))add('focus','opportunity','尚未推行国策','当前有可启动的国策，打开全图选择国家的发展方向。','focus');
 if(!c.projects.length&&D.projects.some(p=>{const cost=game.projectCost(id,p.id);return (c.development[p.id]||0)<p.max&&c.treasury>=cost.money&&c.ip>=cost.ip;}))add('project','opportunity','可以启动国家建设','至少一项未达上限的建设项目已有足够财政与工业点，前往比较费用和效果。','projects');
 for(const q of c.research)upcoming(q,'科研',D.techs.find(t=>t.id===q.id)?.name||q.id,1+Math.min(.8,game.bonus(id,'research')),'research');
 if(c.focus)upcoming(c.focus,'国策',D.focuses.find(f=>f.id===c.focus.id)?.name||c.focus.id,D.countries[id].focus||1,'focus');
 for(const q of c.projects)upcoming(q,'建设',D.projects.find(p=>p.id===q.id)?.name||q.id,c.allocation.civil<20?.7:1,'projects');
 const rank={urgent:0,watch:1,opportunity:2};
 advice.sort((a,b)=>rank[a.level]-rank[b.level]);timeline.sort((a,b)=>a.days-b.days||a.key.localeCompare(b.key));
 return {advice,timeline,budget};
}
// Keep a fitted wide map inside the zoom range without reversing zoom direction.
function zoomWidth(width,factor,ratio){const limit=Math.max(2000,Math.max(1270,810*Math.max(.1,ratio))*1.6);return Math.min(Math.max(width,limit),Math.max(260,width*factor));}
return {briefing,thresholds,zoomWidth};
});
