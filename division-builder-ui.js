/* Sandbox management desks. Draft edits never change troops or consume stocks. */
(function(root){
'use strict';
let bridge={},draft=null,draftGame=null,pendingDelete=null,allocation=null,researchFilter='全部',researchSearch='',researchSelection=null;
const D=()=>root.WarData,g=()=>bridge.getGame?.(),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>(Number(x)||0).toLocaleString('zh-CN',{maximumFractionDigits:1}),clone=x=>JSON.parse(JSON.stringify(x));
const labels={money:'财政',manpower:'人力 · 千人',equipment:'步兵装备',artillery:'火炮',supportEquipment:'支援装备',trucks:'卡车',tanks:'坦克',ip:'工业点'},symbols={infantry:'×',artillery:'●',engineer:'⌁',cavalry:'╱',armor:'▰',motor:'↔'};
function allowed(){const game=g();return !!game&&!game.s.historical&&!root.WarLocalUI?.active?.();}
function btn(text,action,value='',disabled=false,cls=''){return `<button class="division-button ${cls}" data-division-action="${action}" data-value="${esc(value)}" ${action.startsWith('module-')?`aria-label="${action==='module-more'?'增加':'减少'}${esc(D().divisionModules[value]?.name)}"`:""} ${disabled?'disabled':''}>${text}</button>`;}
function header(title,subtitle,closeAction){return `<header class="division-desk-header"><div><span>${esc(g().c().name||g().c().short)} · 总参谋部</span><h2 id="modalTitle">${title}</h2><p>${subtitle}</p></div><button ${closeAction?`data-division-action="${closeAction}"`: 'data-action="close-modal"'} class="division-close" aria-label="关闭">×</button></header>`;}
function feedback(r){bridge.onMutation?.(r);return r?.ok;}
function show(html,kind){bridge.showModal(header(kind==='designer'?'师编制工坊':kind==='ordnance'?'军需生产分配':'科研全图',kind==='designer'?'可直接训练预设；修改后保存模板再训练或改编。采用游戏压缩营级编制。':kind==='ordnance'?'分配普通军需产能。设计装备的生产线在原生产页管理。':'连线从前置科技通向后续研究。选择科技可查看效果与立项条件。')+html,'division-desk-modal division-'+kind+'-modal');}
function badgeMarkup(subject){const id=g().divisionBadge(subject),info=D().divisionBadges[id];return `<span class="division-badge" data-division-badge="${esc(id)}" title="${esc(info.name)}军标">${bridge.badgeIcon?.(subject)||`<span aria-hidden="true">${esc(info.symbol)}</span>`}</span>`;}
function showDeleteTemplate(){const c=g().c(),t=c.divisionTemplates.find(t=>t.id===draft?.id);if(!t)return;pendingDelete={id:t.id,country:c.id,game:g()};bridge.showModal(header('删除编制设计','核对后删除已保存的设计。','delete-cancel')+`<section class="division-delete-confirm"><div class="division-delete-name">${badgeMarkup(t)}<h3>${esc(t.name)}</h3></div><p>只删除这份设计。已入役部队、训练队列和进行中的改编均保留，不退还已投入的资源。</p><div class="division-delete-actions">${btn('保留设计','delete-cancel')}${btn('确认删除设计','delete-confirm',t.id,false,'danger')}</div></section>`,'division-desk-modal division-template-delete-modal');}
function cancelDelete(){pendingDelete=null;renderDesigner();}
function costTable(cost,designId){const c=g().c();return `<table class="division-cost-table"><thead><tr><th>资源</th><th>需求</th><th>库存</th></tr></thead><tbody>${Object.entries(labels).filter(([k])=>cost[k]>0).map(([k,label])=>{const have=k==='money'?c.treasury:k==='tanks'?(c.tankStock[designId]||0):c[k]||0;return `<tr class="${have<cost[k]?'shortage':''}"><th>${label}</th><td>${num(cost[k])}</td><td>${num(have)}</td></tr>`;}).join('')}</tbody></table>`;}
function templateChanged(){const t=g().c().divisionTemplates.find(t=>t.id===draft.id);return !t||t.name!==draft.name||Object.keys(D().divisionModules).some(k=>(t.modules[k]||0)!==(draft.modules[k]||0))||(t.designId||'')!==(draft.designId||'')||g().divisionBadge(t)!==draft.badge;}
function loadPreset(id){const p=D().divisionPresets.find(p=>p.id===id)||D().divisionPresets[0];draft={id:null,presetId:p.id,badge:p.id,name:p.name,modules:clone(p.modules),designId:g().c().activeTankDesign||'',unitId:draft?.unitId||bridge.selectedUnits?.()[0]||'',province:g().c().capital};}
function loadTemplate(id){const c=g().c(),t=c.divisionTemplates.find(t=>t.id===id);if(!t)return false;draft={...clone(t),badge:g().divisionBadge(t),presetId:null,country:c.id,unitId:draft?.unitId||bridge.selectedUnits?.()[0]||'',province:draft?.province||c.capital};return true;}
function currentPreset(){const p=D().divisionPresets.find(p=>p.id===draft?.presetId);return !draft?.id&&p&&p.name===draft.name&&Object.keys(D().divisionModules).every(k=>(p.modules[k]||0)===(draft.modules[k]||0))?p:null;}
function showDesigner({presetId,templateId}={}){if(!allowed())return;const c=g().c();if(!draft||draft.country!==c.id||draftGame!==g()){loadPreset('standard');draft.country=c.id;draftGame=g();}if(presetId){loadPreset(presetId);draft.country=c.id;}else if(templateId)loadTemplate(templateId);renderDesigner();}
function renderDesigner(){const c=g().c(),owned=g().owned(c.id),units=g().units(c.id);show(`<div class="division-workspace"><aside class="division-library"><h3>预设编制</h3>${D().divisionPresets.map(p=>`<button class="division-library-entry ${currentPreset()?.id===p.id?'active':''}" data-division-action="preset" data-value="${p.id}"><span class="division-library-heading">${badgeMarkup({badge:p.id})}<strong>${esc(p.name)}</strong></span><small>${esc(p.desc)}</small></button>`).join('')}<h3>已保存模板 <small>${c.divisionTemplates.length}/20</small></h3>${c.divisionTemplates.map(t=>`<button class="division-library-entry ${draft.id===t.id?'active':''}" data-division-action="template" data-value="${esc(t.id)}"><span class="division-library-heading">${badgeMarkup(t)}<strong>${esc(t.name)}</strong></span><small>${Object.entries(t.modules).filter(([,n])=>n).map(([k,n])=>`${D().divisionModules[k].name} ${n}`).join(' · ')}</small></button>`).join('')||'<p class="division-muted">先从预设开始，调整后保存。</p>'}</aside><section class="division-editor"><div class="division-editor-title"><label>编制名称<input data-division-field="name" type="text" maxlength="32" value="${esc(draft.name)}"></label><div class="division-capacity" id="divisionCapacity"></div></div><div class="division-module-grid">${Object.entries(D().divisionModules).map(([id,m])=>{const locked=m.requires&&!c.tech.includes(m.requires);return `<article class="division-module ${locked?'locked':''}"><div class="division-module-heading"><span class="division-symbol">${symbols[id]}</span><h3>${m.name}</h3><small>${m.slots} 格 / 营</small></div><p>${esc(m.desc)}</p>${locked?`<p class="division-lock">需研发 ${esc(D().techs.find(t=>t.id===m.requires)?.name)}</p>`:''}<div class="division-stepper">${btn('−','module-less',id,false,'step')}<output id="divisionCount-${id}">${draft.modules[id]||0}</output>${btn('＋','module-more',id,false,'step')}</div></article>`;}).join('')}</div><label class="division-tank-select">坦克型号<select data-division-field="designId"><option value="">${c.activeTankDesign?'使用当前默认型号':'尚未指定'}</option>${(c.tankDesigns||[]).map(d=>`<option value="${esc(d.id)}" ${draft.designId===d.id?'selected':''}>${esc(d.name)} · 库存 ${num(c.tankStock[d.id])}</option>`).join('')}</select></label><div class="division-editor-actions">${btn('保存模板','save-template','','', 'primary')}${btn('另存为新模板','copy-template','',!draft.id)}${btn('删除设计','delete-template','',!draft.id,'danger')}<span>保存不改变现役部队。</span></div><div class="division-queue"><h3>整训进度</h3>${c.divisionQueue.map(q=>`<div><span>${esc(q.name)} · 训练</span><progress max="${q.days}" value="${q.progress}"></progress><small>${Math.ceil(q.days-q.progress)} 天</small></div>`).join('')}${units.filter(u=>u.divisionRefit).map(u=>`<div><span>${esc(g().unitName(u))} · 改编</span><progress max="${u.divisionRefit.days}" value="${u.divisionRefit.progress}"></progress><small>${Math.ceil(u.divisionRefit.days-u.divisionRefit.progress)} 天</small></div>`).join('')||(!c.divisionQueue.length?'<p class="division-muted">没有进行中的编制训练。</p>':'')}</div></section><aside class="division-preview"><div id="divisionPreview"></div><section><h3>新兵训练</h3><label>部署地点<select data-division-field="province">${owned.map(p=>`<option value="${p}" ${draft.province===p?'selected':''}>${esc(D().provinces[p].name)}</option>`).join('')}</select></label><div id="divisionTraining"></div></section><section><h3>现役改编</h3><label>选择现役师<select data-division-field="unitId"><option value="">选择本国部队</option>${units.map(u=>`<option value="${u.id}" ${String(draft.unitId)===String(u.id)?'selected':''}>${esc(g().unitName(u))} #${u.id}${u.divisionRefit?' · 改编中':''}</option>`).join('')}</select></label><div id="divisionRefit"></div></section></aside></div>`,'designer');updateDesigner();}
function updateDesigner(){if(!draft||!document.getElementById('divisionPreview'))return;const game=g(),c=game.c(),e=game.divisionEvaluation(c.id,draft.modules,draft.designId||undefined),dirty=templateChanged(),saved=!!draft.id&&!dirty;document.getElementById('divisionCapacity').innerHTML=`<strong>${e.slots} / 12</strong><span>编制容量</span><i style="--used:${Math.min(100,e.slots/12*100)}%" class="${e.slots>12?'over':''}"></i>`;for(const id of Object.keys(D().divisionModules)){document.getElementById('divisionCount-'+id).textContent=draft.modules[id]||0;const minus=document.querySelector(`[data-division-action="module-less"][data-value="${id}"]`),plus=document.querySelector(`[data-division-action="module-more"][data-value="${id}"]`);minus.disabled=!(draft.modules[id]>0);plus.disabled=e.slots+D().divisionModules[id].slots>12;}
document.getElementById('divisionPreview').innerHTML=`<div class="division-badge-summary">${badgeMarkup(draft)}<div><strong>${esc(D().divisionBadges[game.divisionBadge(draft)].name)}军标</strong><p>调整营数、另存设计时沿用。</p></div></div><h3>能力预览</h3><div class="division-metrics">${[['火力',e.attack.toFixed(2)+'×'],['防御',e.defense.toFixed(2)+'×'],['机动',e.speed.toFixed(2)],['补给需求',e.supply.toFixed(2)+'×']].map(([a,b])=>`<div><span>${a}</span><strong>${b}</strong></div>`).join('')}</div><p class="division-muted">火力、防御与补给以标准步兵师为基准。机动为地图移动系数。</p>${e.errors.length?`<p class="division-warning">${e.errors.map(esc).join('<br>')}</p>`:''}<h3>新建一师 · ${e.days} 天</h3>${costTable(e.cost,e.designId)}`;
const preset=currentPreset(),t=saved?game.divisionTrainingStatus(c.id,draft.id,draft.province):preset?game.divisionPresetStatus(c.id,preset.id,draft.province,draft.designId||undefined):{available:false,reason:'先保存当前修改，或还原预设后直接训练'};document.getElementById('divisionTraining').innerHTML=`<p class="division-status">${t.available?`支付上表资源，训练 ${t.days} 天${preset?'；不创建模板':''}。`:esc(t.reason)}</p>${btn(preset?'训练预设':'支付资源并训练',preset?'recruit-preset':'recruit',preset?.id||'',!t.available,'primary')}`;
const r=saved?game.divisionRefitStatus(c.id,draft.unitId,draft.id):{available:false,reason:'先保存当前模板'};document.getElementById('divisionRefit').innerHTML=`${draft.unitId&&r.cost?costTable(r.cost,r.designId):''}<p class="division-status">${r.available?`整训 ${r.days} 天。期间不能移动，战力减半；已有伤亡保留。`:esc(r.reason)}</p>${btn('支付资源并改编','refit','',!r.available)}`;
}
function showOrdnance(){if(!allowed())return;allocation=clone(g().c().ordnanceAllocation||{rifles:50,guns:50,support:0,trucks:0});renderOrdnance();}
const ordnanceInfo={rifles:['步兵装备','供步兵、骑兵及其他编制使用。','equipment'],guns:['火炮','供炮兵营及传统部队使用。','artillery'],support:['支援装备','工兵、运输与坦克营需要。','supportEquipment'],trucks:['军用卡车','运输营需要；先研发军用卡车。','trucks']};
function renderOrdnance(){const c=g().c();show(`<div class="division-ordnance-workspace"><section><div class="division-ordnance-title"><h3>普通军需产能</h3><div>${btn('步枪为主','ordnance-preset','rifles')}${btn('均衡军需','ordnance-preset','balanced')}</div></div><div class="division-production-lines">${Object.entries(ordnanceInfo).map(([key,[title,desc,stock]])=>`<article><header><h3>${title}</h3><span>库存 ${num(c[stock])}</span></header><p>${desc}</p><label>产能比例<input data-division-allocation="${key}" type="number" min="0" max="100" step="5" value="${allocation[key]}" ${key==='trucks'&&!c.tech.includes('truck_transport')?'disabled':''}>%</label><div class="division-output" id="divisionOutput-${key}"></div></article>`).join('')}</div></section><aside class="division-allocation-preview"><h3>生产计划</h3><div id="divisionAllocationSummary"></div><p>这里分配的是扣除自定义坦克与飞机产线后的普通军需产能；不改变已开工的装备设计。</p><p>新配比只影响后续日产，已有库存保留。</p>${btn('应用生产配比','ordnance-apply','','','primary')}<div id="divisionAllocationStatus" role="status"></div></aside></div>`,'ordnance');updateAllocation();}
function updateAllocation(){const game=g(),c=game.c(),current=game.productionRate(c.id),a=c.ordnanceAllocation;const base=a?(a.rifles?current.equipment/(.68*a.rifles/100):a.guns?current.artillery/(.072*a.guns/100):a.support?current.supportEquipment/(.2*a.support/100):current.trucks/(.09*a.trucks/100)):current.equipment/.34;const factors={rifles:.68,guns:.072,support:.2,trucks:.09},total=Object.values(allocation).reduce((s,v)=>s+v,0),valid=Object.values(allocation).every(v=>Number.isInteger(v)&&v>=0&&v<=100)&&total===100;for(const k of Object.keys(ordnanceInfo))document.getElementById('divisionOutput-'+k).textContent=`预计 +${num(base*factors[k]*allocation[k]/100)} / 日`;document.getElementById('divisionAllocationSummary').innerHTML=`<strong class="division-allocation-total ${valid?'':'shortage'}">${num(total)} / 100%</strong><div class="division-allocation-bar">${Object.keys(ordnanceInfo).map((k,i)=>`<i class="line-${i}" style="width:${Math.max(0,Math.min(100,allocation[k]))}%" title="${ordnanceInfo[k][0]} ${num(allocation[k])}%"></i>`).join('')}</div><p>${valid?'总产能已分配。':`还需${total<100?'分配':'减少'} ${num(Math.abs(100-total))}% 产能。`}</p>`;document.querySelector('[data-division-action="ordnance-apply"]').disabled=!valid;}
function techStatus(t){
 const game=g(),c=game.c(),q=c.research.find(r=>r.id===t.id);
 const done=c.tech.includes(t.id)&&!t.repeatable,level=c.technologyLevels?.[t.id]||0;
 const yearsAhead=Math.max(0,t.year-game.year()),days=Math.ceil((t.days+level*60)*(1+yearsAhead*.5));
 let state='available',reason='可研究';
 if(done){state='done';reason='已掌握';}
 else if(q){state='working';reason='研究中';}
 else if(c.surrendered){state='locked';reason='停战准备期内不能立项';}
 else if(t.requires&&!c.tech.includes(t.requires)){state='locked';reason='需前置科技';}
 else if(yearsAhead>2){state='locked';reason=`${t.year-2}年起可研究`;}
 else if(c.research.length>=c.slots){state='locked';reason='科研槽位已满';}
 return {q,done,days,available:state==='available',state,reason};
}
const researchBranches=['全部','陆军','海军','空军','工业'];
let researchZoom=1;
function showResearch(filter='全部'){
 if(!allowed())return;
 researchFilter=researchBranches.includes(filter)?filter:'全部';
 researchSearch='';
 researchZoom=1;
 if(!D().techs.some(t=>t.id===researchSelection))researchSelection=g().c().research[0]?.id||D().techs.find(t=>techStatus(t).available)?.id;
 renderResearch();
}
function researchSlots(){
 const game=g(),c=game.c();
 return Array.from({length:c.slots},(_,i)=>{
  const q=c.research[i],t=D().techs.find(item=>item.id===q?.id);
  return q?`<button data-division-action="research-locate" data-value="${esc(q.id)}"><span>${esc(t.name)}</span><progress aria-label="研究进度" max="${q.days}" value="${q.progress}"></progress><small>约 ${Math.ceil((q.days-q.progress)/(1+Math.min(.8,game.bonus(c.id,'research'))))} 天</small></button>`:'<div><span>空闲科研槽</span></div>';
 }).join('');
}
function renderResearch(){
 show(`<div class="division-research-tools"><nav aria-label="筛选科研军种">${researchBranches.map(f=>`<button class="division-button" data-division-action="research-filter" data-value="${f}" aria-pressed="${f===researchFilter}">${f}</button>`).join('')}</nav><label><span class="sr-only">查找科技</span><input type="search" data-division-research-search placeholder="查找科技" value="${esc(researchSearch)}"></label><div class="division-tree-controls"><button data-division-action="research-zoom-out" aria-label="缩小科技树">−</button><output id="divisionZoomLabel"></output><button data-division-action="research-zoom-in" aria-label="放大科技树">＋</button><button data-division-action="research-fit">全图</button></div></div>
 <div class="division-research-slots" aria-label="科研槽位">${researchSlots()}</div>
 <div class="division-research-workspace"><div class="division-research-scroll focus-chart-viewport" id="divisionResearchScroll" tabindex="0" aria-label="科技树。可滚动浏览或拖动图中空白处。"><div id="divisionResearchBoard"></div></div><aside id="divisionResearchDetail" class="division-research-detail" aria-label="所选科技"></aside></div>
 <footer class="division-research-key"><span id="divisionResearchCount" role="status"></span><span>${g().year()} 年 · 已掌握 ${g().c().tech.length} 项</span></footer>`,'research');
 bindResearchPan();
 updateResearchBoard();
}
function updateResearchBoard(){
 const techs=D().techs,byId=new Map(techs.map(t=>[t.id,t]));
 const query=researchSearch.trim().toLowerCase();
 const matches=techs.filter(t=>(researchFilter==='全部'||researchFilter===t.branch)&&(!query||[t.name,t.desc,t.effect].join(' ').toLowerCase().includes(query)));
 const matched=new Set(matches.map(t=>t.id)),visible=new Set(matched);
 // Keep real prerequisites visible, including the industrial roots of army technologies.
 for(const tech of matches){
  let parent=tech.requires;
  while(parent&&!visible.has(parent)){visible.add(parent);parent=byId.get(parent)?.requires;}
 }
 const board=document.getElementById('divisionResearchBoard'),detail=document.getElementById('divisionResearchDetail');
 document.getElementById('divisionResearchCount').textContent=query?`匹配 ${matches.length} 项`:`${matches.length} 项科技`;
 document.querySelectorAll('[data-division-action="research-filter"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.value===researchFilter)));
 if(!matches.length){
  board.removeAttribute('style');board.innerHTML='<p class="division-no-results">没有符合条件的科技。</p>';
  detail.replaceChildren();applyResearchZoom();return;
 }
 if(!matched.has(researchSelection))researchSelection=matches[0].id;
 const tree=root.WarFocusMap.layout(techs.filter(t=>visible.has(t.id)));
 // Turn the national-focus forest sideways. Parents share a row with their first child,
 // keeping the start of a large tree in view while the remaining branches fan down.
 const firstChild=new Map(),byNode=new Map(tree.nodes.map(n=>[n.id,n]));
 for(const n of tree.nodes)if(n.parent&&!firstChild.has(n.parent))firstChild.set(n.parent,n.id);
 function row(n){return firstChild.has(n.id)?row(byNode.get(firstChild.get(n.id))):Math.round((n.x-80)*.54);}
 const width=180,height=82;
 for(const n of tree.nodes){n.left=24+n.rank*230;n.top=24+row(n);}
 const chartWidth=Math.max(...tree.nodes.map(n=>n.left))+width+28,chartHeight=Math.max(...tree.nodes.map(n=>n.top))+height+28;
 const edges=tree.edges.map(({from,to})=>{
  const parent=byNode.get(from),child=byNode.get(to),x=parent.left+width,y=parent.top+height/2,mid=x+25,cy=child.top+height/2;
  return `<path class="focus-edge ${g().c().tech.includes(from)?'fulfilled':''}" data-tech-from="${esc(from)}" data-tech-to="${esc(to)}" d="M${x} ${y}H${mid}V${cy}H${child.left}"/>`;
 });
 const cards=tree.nodes.slice().sort((a,b)=>a.top-b.top||a.left-b.left).map(n=>{
  const t=byId.get(n.id),st=techStatus(t),state=st.done?'✓ 已掌握':st.q?'◷ 研究中 '+Math.floor(st.q.progress/st.q.days*100)+'%':st.reason;
  return `<button data-division-action="research-select" data-value="${esc(t.id)}" class="focus-map-node division-tech-node ${st.state}" style="left:${n.left}px;top:${n.top}px" aria-label="${esc(t.name+'，'+state)}"><span class="focus-map-medal" aria-hidden="true">${bridge.icon(t.icon)}</span><small>${esc(t.branch)} · ${t.year}${matched.has(t.id)?'':' · 前置'}</small><strong>${esc(t.name)}</strong><span class="focus-map-status">${esc(state)}</span></button>`;
 });
 board.innerHTML=`<div class="division-tech-chart" style="width:${chartWidth}px;height:${chartHeight}px"><svg class="focus-dependencies" aria-hidden="true" width="${chartWidth}" height="${chartHeight}">${edges.join('')}</svg>${cards.join('')}</div>`;
 applyResearchZoom();selectTech(researchSelection);centerResearch();
}
function applyResearchZoom(){
 const board=document.getElementById('divisionResearchBoard'),chart=board.querySelector('.division-tech-chart');
 document.getElementById('divisionZoomLabel').value=Math.round(researchZoom*100)+'%';
 if(!chart)return;
 chart.style.transform='scale('+researchZoom+')';
 board.style.width=Math.ceil(chart.offsetWidth*researchZoom)+'px';board.style.height=Math.ceil(chart.offsetHeight*researchZoom)+'px';
}
function centerResearch(){
 const vp=document.getElementById('divisionResearchScroll'),card=vp.querySelector('.division-tech-node.selected');
 if(!card)return;
 vp.scrollLeft=(card.offsetLeft+card.offsetWidth/2)*researchZoom-vp.clientWidth/2;
 vp.scrollTop=(card.offsetTop+card.offsetHeight/2)*researchZoom-vp.clientHeight/2;
}
function zoomResearch(action){
 const vp=document.getElementById('divisionResearchScroll'),chart=vp.querySelector('.division-tech-chart');
 if(!chart)return;
 const cx=(vp.scrollLeft+vp.clientWidth/2)/researchZoom,cy=(vp.scrollTop+vp.clientHeight/2)/researchZoom;
 researchZoom=action==='research-fit'?Math.min(1,(vp.clientWidth-2)/chart.offsetWidth,(vp.clientHeight-2)/chart.offsetHeight):Math.min(1.6,Math.max(.2,researchZoom*(action==='research-zoom-in'?1.25:.8)));
 applyResearchZoom();vp.scrollLeft=cx*researchZoom-vp.clientWidth/2;vp.scrollTop=cy*researchZoom-vp.clientHeight/2;
}
function bindResearchPan(){
 const vp=document.getElementById('divisionResearchScroll');let drag;
 vp.onpointerdown=e=>{
  if(e.pointerType==='touch'||e.button!==0||e.target.closest('button'))return;
  drag={x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop};vp.setPointerCapture(e.pointerId);vp.classList.add('dragging');
 };
 vp.onpointermove=e=>{if(drag)vp.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY);};
 vp.onlostpointercapture=()=>{drag=null;vp.classList.remove('dragging');};
}
function updateResearchDetail(){
 const t=D().techs.find(t=>t.id===researchSelection);
 if(!t)return;
 const st=techStatus(t),pre=D().techs.find(p=>p.id===t.requires),next=D().techs.filter(p=>p.requires===t.id);
 const startLabel=st.q?'研发进行中':st.done?'已经掌握':t.repeatable?'研究下一阶':'开始研究';
 document.getElementById('divisionResearchDetail').innerHTML=`
  <span class="division-detail-eyebrow">${esc(t.branch)} · ${t.year}</span>
  <h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p><div class="division-research-effect">${esc(t.effect)}</div>
  <dl><div><dt>立项研究量</dt><dd>${st.days} 天</dd></div>
   ${t.year>g().year()?`<div><dt>超前耗时</dt><dd>+${(t.year-g().year())*50}%</dd></div>`:''}
   ${t.repeatable?`<div><dt>已完成层级</dt><dd>${g().c().technologyLevels?.[t.id]||0}</dd></div>`:''}</dl>
  <p class="division-status">${esc(st.reason)}</p>${btn(startLabel,'research-start',t.id,!st.available,'primary')}
  <h4>前置路线</h4>${pre?btn(esc(pre.name),'research-parent',pre.id):'<p class="division-muted">无需前置科技</p>'}
  ${next.length?`<h4>后续科技</h4>${next.map(t=>btn(esc(t.name),'research-parent',t.id)).join('')}`:''}`;
}
function selectTech(id,locate=false){
 researchSelection=id;
 const board=document.getElementById('divisionResearchBoard');
 if(locate&&!board.querySelector('[data-value="'+id+'"]')){
  researchFilter='全部';researchSearch='';document.querySelector('[data-division-research-search]').value='';
  updateResearchBoard();return;
 }
 for(const el of board.querySelectorAll('.division-tech-node')){
  const selected=el.dataset.value===id;el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));
 }
 for(const edge of board.querySelectorAll('.focus-edge'))edge.classList.toggle('related',edge.dataset.techFrom===id||edge.dataset.techTo===id);
 updateResearchDetail();
 if(researchZoom<.65){researchZoom=.85;applyResearchZoom();locate=true;}
 if(locate)centerResearch();
}
root.WarDivisionUI={configure(options){bridge=options;},showDesigner,showOrdnance,showResearch};
document.addEventListener('click',e=>{const b=e.target.closest('[data-division-action]');if(!b||b.disabled||!b.closest('.division-desk-modal')||!allowed())return;const a=b.dataset.divisionAction,v=b.dataset.value,game=g(),c=game.c();if(a==='preset'){loadPreset(v);draft.country=c.id;renderDesigner();}else if(a==='template'){if(loadTemplate(v))renderDesigner();}else if(a==='module-less'||a==='module-more'){draft.modules[v]=Math.max(0,Math.min(12,(draft.modules[v]||0)+(a==='module-more'?1:-1)));updateDesigner();}else if(a==='save-template'||a==='copy-template'){const r=game.saveDivisionTemplate(c.id,draft.name,draft.modules,draft.designId||undefined,a==='copy-template'?undefined:draft.id,draft.badge);if(feedback(r)){draft.id=r.templateId;renderDesigner();}}else if(a==='delete-template'){showDeleteTemplate();}else if(a==='delete-cancel'){cancelDelete();}else if(a==='delete-confirm'){const target=pendingDelete;if(!target||target.game!==game||target.country!==c.id||target.id!==v)return;const r=game.deleteDivisionTemplate(c.id,target.id);pendingDelete=null;if(feedback(r)){if(draft.id===target.id){loadPreset('standard');draft.country=c.id;draftGame=game;}renderDesigner();}else renderDesigner();}else if(a==='recruit-preset'){const p=currentPreset();if(p&&p.id===v&&feedback(game.recruitDivisionPreset(c.id,p.id,draft.province,draft.designId||undefined)))renderDesigner();}else if(a==='recruit'){if(!templateChanged()&&feedback(game.recruitDivision(c.id,draft.id,draft.province)))renderDesigner();}else if(a==='refit'){if(!templateChanged()&&feedback(game.refitDivision(c.id,draft.unitId,draft.id)))renderDesigner();}else if(a==='ordnance-preset'){const unlocked=c.tech.includes('truck_transport');allocation=v==='rifles'?{rifles:70,guns:20,support:10,trucks:0}:{rifles:40,guns:30,support:unlocked?20:30,trucks:unlocked?10:0};renderOrdnance();}else if(a==='ordnance-apply'){if(feedback(game.setOrdnanceAllocation(c.id,allocation))){renderOrdnance();document.getElementById('divisionAllocationStatus').textContent='配比已应用';}}else if(a==='research-filter'){researchFilter=v;researchZoom=1;updateResearchBoard();}else if(a==='research-select')selectTech(v);else if(a==='research-parent'||a==='research-locate')selectTech(v,true);else if(['research-zoom-in','research-zoom-out','research-fit'].includes(a))zoomResearch(a);else if(a==='research-start'){if(feedback(game.research(c.id,v))){document.querySelector('.division-research-slots').innerHTML=researchSlots();updateResearchBoard();document.querySelector('.division-tech-node.selected')?.focus({preventScroll:true});}}});
document.addEventListener('input',e=>{if(!e.target.closest('.division-desk-modal')||!allowed())return;const f=e.target.dataset.divisionField;if(f==='name'){draft.name=e.target.value;updateDesigner();}if(e.target.hasAttribute('data-division-allocation')){allocation[e.target.dataset.divisionAllocation]=Number(e.target.value);updateAllocation();}if(e.target.hasAttribute('data-division-research-search')){researchSearch=e.target.value;updateResearchBoard();}});
document.addEventListener('change',e=>{if(!e.target.closest('.division-desk-modal')||!allowed())return;const f=e.target.dataset.divisionField;if(['designId','province','unitId'].includes(f)){draft[f]=e.target.value;updateDesigner();}});
})(typeof window!=='undefined'?window:globalThis);
