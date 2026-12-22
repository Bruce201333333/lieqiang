/* The national legislature desk reads live state; previewing never submits an order. */
(function(root){
'use strict';
let bridge={},selection=null,selectionGame=null,cancelReview=false;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>(Number(x)||0).toLocaleString('zh-CN',{maximumFractionDigits:1}),g=()=>bridge.getGame?.(),taxName=t=>t==='emergency'?'紧急附加税':'常规税制';
const labels={passed:'已通过',rejected:'未通过',invalid:'已中止',cancelled:'已撤回'},colors={crown:'#b29a66',liberal:'#719ba7',socialist:'#ba7770'};
function allowed(){const game=g();return !!game?.parliamentStatus&&!game.s.historical&&!root.WarLocalUI?.active?.();}
function btn(label,act,attrs='',disabled=false,primary=false){return `<button type="button" class="parliament-button ${primary?'primary':''}" data-parliament="${act}" ${attrs} ${disabled?'disabled':''}>${label}</button>`;}
function deskTitle(state,gov){return state.required?'国家议会':gov?.regime==='crown'?'王室政务':gov?.regime==='socialist'?'工人代表会议':'国家决策';}
function waiting(a){return a.awaitingNegotiation?'等待宣战协商':`还需 ${num(a.remaining)} 天`;}
function consequence(v){return v.consequences?.length?`<p class="parliament-warning" data-governance-consequences>${v.consequences.map(esc).join('；')}</p>`:'';}
function summary(game,id,{tax=false}={}){
 if(game.s.historical||!game.parliamentStatus)return '';const state=game.parliamentStatus(id),gov=game.governanceStatus?.(id),p=state.active,last=state.history[0];
 return `<section class="parliament-summary" data-parliament-summary><div><strong>${deskTitle(state,gov)}</strong><span>${p?`${esc(p.title)} · ${waiting(p)}`:state.required?'宣战先协商，重大决策经表决':gov?.regime==='crown'?'敕令消耗权威，需合法性与军队忠诚':gov?.regime==='socialist'?'工人授权决定动员与劳动方案':'当前政府批准国家决策'}</span>${gov?.active?`<small>${esc(gov.active.name)} · ${gov.active.available?`剩余 ${num(gov.active.remaining)} 天`:'授权不足，已停止效果'}</small>`:''}${last&&!p?`<small>最近议案：${esc(last.title)} · ${labels[last.result]||esc(last.result)}</small>`:''}${tax?`<small>${taxName(state.tax)}${state.tax==='emergency'?' · 国内税收 +20% · 稳定 −0.02/日':''}</small>`:''}</div><button class="action-button secondary small" data-action="parliament-room">${p?'查看议案':'查看与管理'}</button></section>`;
}
function seats(state,vote){
 const rows=vote?.factions||state.factions,total=rows.reduce((n,f)=>n+f.seats,0)||100;
 return `<section class="parliament-seats"><h3>${state.required?'议席分布':'国内派系'}</h3><div class="parliament-seat-bar" aria-label="${rows.map(f=>`${f.name} ${num(f.seats)}%`).join('，')}">${rows.map(f=>`<i style="width:${f.seats/total*100}%;background:${colors[f.id]}" title="${esc(f.name)} ${num(f.seats)}%"></i>`).join('')}</div><table><thead><tr><th>政治派系</th><th>${state.required?'折算席位':'支持度'}</th>${vote&&state.required?'<th>预计赞成</th>':''}</tr></thead><tbody>${rows.map(f=>`<tr><th><i style="background:${colors[f.id]}"></i>${esc(f.name)}</th><td>${num(f.seats)}${state.required?'':'%'}</td>${vote&&state.required?`<td>${num(f.votes)} 票</td>`:''}</tr>`).join('')}</tbody></table><p class="parliament-note">${state.required?'按民意折算为100席。各派对不同议案态度不同，支持度变化会影响表决。':'支持度领先不等于已执政。需完成制度改革，才会改变重大决策的批准程序。'}</p></section>`;
}
function voteMeter(vote){return `<div class="parliament-vote"><div><span>当前预计赞成</span><strong>${num(vote.support)} <small>/ 100 票</small></strong></div><div class="parliament-vote-track"><i style="width:${Math.max(0,Math.min(100,vote.support))}%"></i><b style="left:${vote.threshold}%" aria-hidden="true"></b></div><p>达到 ${vote.threshold} 票可通过；最终以表决当天的支持和国家条件为准。</p></div>`;}
function effect(kind,value){if(kind==='declare')return '通过后正式宣战，原有宣战代价为稳定 −4，并按原有规则处理盟友、条约与战争准备。';if(kind==='policy')return (root.WarData.policies[value]?.desc||'')+(value==='war'?' 实施时稳定 −3。':'');return value==='emergency'?'国内财政收入增加20%，稳定度每天降低0.02；贡赋与赔款等外交收入不加成。':'取消紧急附加税的收入加成与每日稳定损失。';}
function declarationRisk(proposal){
 const warning=proposal.kind==='declare'&&g().balkanWarning(g().s.player,proposal.value);
 return warning?`<p class="parliament-warning">${esc(warning)}</p>`:'';
}
function pending(state){
 const a=state.active;if(!a)return '';
 const nextCampaign=a.campaignEnds?.find(day=>day>g().s.day),campaignHint=nextCampaign?`下一轮 ${num(nextCampaign-g().s.day)} 天后生效。按当前席位预计 ${num(a.projectedSupport)} 票。`:a.campaignCompleted?`已增加 ${num(a.campaignCompleted*a.campaignBonus)} 张预计赞成票。`:'';
 return `<section class="parliament-proposal" data-parliament-pending><div class="parliament-statusline"><span>${a.awaitingNegotiation?'审议期已满':'议会审议中'}</span><strong>${waiting(a)}</strong></div><h3>${esc(a.title)}</h3><p>${esc(effect(a.kind,a.value))}</p>${declarationRisk(a)}<progress aria-label="审议进度" max="${Math.max(1,a.voteDay-a.started)}" value="${Math.max(0,g().s.day-a.started)}"></progress>
 ${a.negotiationRequired?`<p class="parliament-negotiation" data-parliament-negotiation>${a.negotiationPending?'未完成宣战协商：即使票数足够，也不会自动开战。':'宣战协商已完成；仍需通过正式表决。'}</p>`:''}${voteMeter(a)}
 <div class="parliament-cost-line"><span>通过时支付</span><strong>${num(a.cost)} 政治力</strong></div>${a.executionReasons?.length?`<p class="parliament-warning" data-parliament-execution-warning>当前执行条件不足：${a.executionReasons.map(esc).join('；')}。表决时重新检查，未满足则议案失效。</p>`:''}
 <p class="parliament-note">${a.awaitingNegotiation?'完成协商后再推进日期，议会才会表决。':'审议期间尚未生效。关闭本页并推进日期，继续讨论。'}</p>
 <div class="parliament-actions">${btn(a.lobbied?'已完成一次协商':a.negotiationRequired?'进行宣战协商':'争取跨派支持','lobby','',!a.canLobby,a.negotiationPending)}${btn('撤回议案','cancel-review')}</div><p class="parliament-note">协商：${a.lobbyCost} 政治力、稳定 −${a.lobbyStabilityCost}，本议案赞成票 +${a.lobbyBonus}；仅限一次。${a.lobbyReason?' '+esc(a.lobbyReason):''}</p>
 <div class="parliament-cost-line"><span>议案宣传</span><strong>${a.campaignCompleted} 轮已生效 · ${a.campaigns} / ${a.campaignLimit} 轮已安排</strong></div>
 <div class="parliament-actions">${btn(`安排一轮宣传 · +${a.campaignBonus} 票`,'campaign','aria-describedby="parliamentCampaignNote"',!a.canCampaign)}</div><p class="parliament-note" id="parliamentCampaignNote">${a.campaignCost} 政治力 · ${a.campaignMoney} 财政 · 每轮 ${a.campaignDays} 天。${esc(campaignHint)}${a.campaignReason?' '+esc(a.campaignReason)+'。':''}</p>
 ${cancelReview?`<div class="parliament-cancel"><p>撤回「${esc(a.title)}」？协商和宣传费用不退还，同一议案 ${a.rejectionCooldown} 天内不能重提。</p>${btn('确认撤回','cancel-confirm')}${btn('继续审议','cancel-back')}</div>`:''}</section>`;
}
function preview(state){
 const s=selection,v=g().parliamentPreview(g().s.player,s.kind,s.value);
 return `<section class="parliament-proposal" data-parliament-preview><div class="parliament-statusline"><span>${v.required?'待提交议会':'政府决策确认'}</span><strong>${v.required?`${v.days} 天审议`:'立即执行'}</strong></div><h3>${esc(v.title)}</h3><p>${esc(effect(v.kind,v.value))}</p>${declarationRisk(v)}${v.required?voteMeter(v):''}
 ${v.negotiationRequired?`<p class="parliament-negotiation" data-parliament-negotiation>宣战必须先协商：${v.lobbyCost} 政治力、稳定 −${v.lobbyStabilityCost}。协商后仍需达到 ${v.threshold} 票。</p>`:''}<div class="parliament-cost-line"><span>${v.required?'通过时支付':'执行费用'}</span><strong>${num(v.cost)} 政治力</strong></div>${consequence(v)}${v.available?'':`<p class="parliament-warning">${esc(v.reason||(v.reasons||[]).join('；'))}</p>`}
 <div class="parliament-actions">${btn(v.required?'提交议会审议':'确认执行','submit','',!v.available,true)}${btn('返回议程','clear-preview')}</div><p class="parliament-note">${v.required?'提交时不扣执行费用；未获批准不执行。':'恢复民用经济与常规税制不受授权门槛限制。'}</p></section>`;
}
function governanceMetrics(gov){
 if(!gov||gov.regime==='liberal')return '';
 const pairs=[['政府合法性',gov.legitimacy,40],gov.regime==='crown'?['军队忠诚',gov.loyalty,40]:['工人派支持',gov.support,45]];
 return `<section class="governance-mandate" data-governance-mandate><h3>${gov.regime==='crown'?'敕令授权':'工人代表授权'}</h3><dl>${pairs.map(([label,n,minimum])=>`<div><dt>${label}<small>需 ${minimum}</small></dt><dd class="${n<minimum?'mandate-low':''}">${num(n)}<small>/ 100</small></dd></div>`).join('')}</dl><p class="parliament-note">宣战、提高动员和紧急加税需满足授权。恢复民用经济、常规税制不受此限。</p>${gov.regime==='crown'?'<p class="parliament-note">敕令成功后额外消耗：合法性 −4，稳定 −2。</p>':''}</section>`;
}
function governanceAgenda(gov){
 if(!gov||gov.regime==='liberal')return '';
 const active=gov.active;
 return `<section class="governance-agenda" data-governance-regime="${gov.regime}"><h3>${gov.regime==='crown'?'王室与军方':'劳动与生产安排'}</h3>${active?`<div class="governance-active" data-governance-active><div><strong>${esc(active.name)}</strong><span>${active.available?`剩余 ${num(active.remaining)} 天`:'已停止效果'}</span></div>${active.available?`<p>军工生产加成 ${active.production>=0?'+':''}${num(active.production*100)} 个百分点 · 稳定 ${active.dailyStability>=0?'+':''}${active.dailyStability.toFixed(2)}/日</p>`:`<p class="parliament-warning">${active.reasons.map(esc).join('；')}</p>`}</div>`:''}
 ${gov.actions.map(a=>`<article class="governance-action" data-governance-action="${a.id}"><div><strong>${esc(a.name)}</strong><span>${a.days?`${a.days} 天方案`:'即时协商'}</span></div><p>${a.effects.map(esc).join(' · ')}</p><div class="governance-action-bottom"><small>${num(a.cost.pp)} 政治力${a.cost.money?` · ${num(a.cost.money)} 财政`:''}</small>${btn('查看方案','governance-review',`data-id="${a.id}"`,!a.available)}</div>${a.available?'':`<p class="parliament-warning governance-reason">${a.reasons.map(esc).join('；')}</p>`}</article>`).join('')}
 ${gov.regime==='socialist'?'<p class="parliament-note">两项劳动方案不能同时执行，共用120天冷却；失去授权后停止。生产加成与现有修正合计。</p>':''}</section>`;
}
function governancePreview(gov){
 const a=gov?.actions.find(x=>x.id===selection.value);if(!a)return '<p class="parliament-warning">当前政府已无法实施此方案。</p>'+btn('返回议程','clear-preview');
 const cooldown=root.WarData.governanceActions[a.id].cooldown;
 return `<section class="parliament-proposal" data-governance-preview><div class="parliament-statusline"><span>治理方案确认</span><strong>${a.days?`${a.days} 天`:'立即执行'}</strong></div><h3>${esc(a.name)}</h3><p>${esc(a.description)}</p><ul class="governance-effects">${a.effects.map(e=>`<li>${esc(e)}</li>`).join('')}</ul><div class="parliament-cost-line"><span>执行费用</span><strong>${num(a.cost.pp)} 政治力${a.cost.money?` · ${num(a.cost.money)} 财政`:''}</strong></div><p class="parliament-note">执行后冷却 ${cooldown} 天。${a.days?'不能与另一劳动方案叠加；合法性低于40或工人支持低于45%时中止，费用不退。':''}</p>${a.available?'':`<p class="parliament-warning">${a.reasons.map(esc).join('；')}</p>`}<div class="parliament-actions">${btn('确认实施','governance-submit','',!a.available,true)}${btn('返回议程','clear-preview')}</div></section>`;
}
function proposals(state){const game=g(),c=game.c(),policyNames=root.WarData.policies;return `<section class="parliament-agenda"><h3>重大国家决策</h3><div class="parliament-agenda-row"><div><strong>经济动员</strong><small>现行：${esc(policyNames[c.policy].name)}</small></div><div>${Object.entries(policyNames).map(([id,p])=>btn(p.name,'review',`data-kind="policy" data-value="${id}"`,id===c.policy||!!state.active)).join('')}</div></div><div class="parliament-agenda-row"><div><strong>税收政策</strong><small>现行：${taxName(state.tax)}</small></div><div>${btn('常规税制','review','data-kind="tax" data-value="normal"',state.tax==='normal'||!!state.active)}${btn('紧急附加税','review','data-kind="tax" data-value="emergency"',state.tax==='emergency'||!!state.active)}</div></div><p class="parliament-note">紧急附加税：国内收入 +20%，稳定 −0.02/日。调整税制间隔90天。<br>对外宣战在「外交」中选择目标后提交；原有战争准备与条约限制仍有效。</p><button class="parliament-button" data-action="parliament-diplomacy">前往外交选择目标</button></section>`;}
function history(state){if(!state.history.length)return '';return `<section class="parliament-history"><h3>近期表决</h3>${state.history.slice(0,5).map(h=>`<article><div><strong>${esc(h.title)}</strong><span class="parliament-result-${h.result}">${labels[h.result]||esc(h.result)}</span></div><p>${h.result==='passed'||h.result==='rejected'?`赞成 ${num(h.support)} / 100 票 · `:''}${esc(h.reason||'')}</p></article>`).join('')}</section>`;}
function render(){
 if(!allowed())return;
 const game=g(),c=game.c(),state=game.parliamentStatus(c.id),gov=game.governanceStatus?.(c.id),v=state.active||selection&&selection.kind!=='governance'&&game.parliamentPreview(c.id,selection.kind,selection.value),budget=game.budget(c.id);
 const main=state.active?pending(state):selection?(selection.kind==='governance'?governancePreview(gov):preview(state)):governanceAgenda(gov)+proposals(state);
 bridge.showModal(`<header class="parliament-header"><div><span>${esc(c.name)} · ${esc(game.governmentSummary(c.id))}</span><h2 id="modalTitle">${deskTitle(state,gov)}</h2><p>${esc(gov?.description||(state.required?'派系决定议席，议案需要授权。':'重大决策由当前政府批准。'))}</p></div><button class="parliament-close" data-action="close-modal" aria-label="关闭国家治理">×</button></header><div class="parliament-overview"><span>政治力 <b>${num(c.pp)}</b></span><span>稳定 <b>${num(c.stability)}%</b></span><span>日财政结余 <b>${budget.net>=0?'+':''}${budget.net.toFixed(2)}</b></span><span>${taxName(state.tax)}</span></div><div class="parliament-layout"><aside>${governanceMetrics(gov)}${seats(state,v)}${state.required?'<p class="parliament-note">宣战先协商再表决；防卫应战和战场指挥照常执行。</p>':''}<button class="parliament-button" data-action="political-view" data-id="regime">查看政体与社会支持</button></aside><main>${main}${history(state)}</main></div><footer class="parliament-footer"><span>${state.active?(state.active.awaitingNegotiation?'先完成宣战协商，再推进日期。':'关闭本页后推进日期，继续审议。'):'移动、攻击、科研与建设照常执行。'}</span><button class="parliament-button primary" data-action="close-modal">返回指挥</button></footer>`,'wide parliament-modal');
}
function open(){if(!allowed())return;selection=null;selectionGame=g();cancelReview=false;render();}
function review(kind,value){if(!allowed())return;selection={kind,value};selectionGame=g();cancelReview=false;render();}
root.WarParliamentUI={configure(options){bridge=options;},open,review,summary};
document.addEventListener('click',event=>{const b=event.target.closest('[data-parliament]');if(!b||b.disabled||!b.closest('.parliament-modal')||!allowed())return;if(selectionGame!==g()){open();return;}const game=g(),id=game.s.player,act=b.dataset.parliament;let result;
 if(act==='review'){review(b.dataset.kind,b.dataset.value);return;}if(act==='governance-review'){review('governance',b.dataset.id);return;}if(act==='clear-preview'){selection=null;render();return;}
 if(act==='governance-submit'&&selection?.kind==='governance')result=game.governanceAction(id,selection.value);
 else if(act==='submit'&&selection&&selection.kind!=='governance')result=game.parliamentProposal(id,selection.kind,selection.value);
 else if(act==='lobby')result=game.parliamentaryLobby(id);
 else if(act==='campaign')result=game.parliamentaryCampaign(id);
 else if(act==='cancel-review'){cancelReview=true;render();return;}
 else if(act==='cancel-back'){cancelReview=false;render();return;}
 else if(act==='cancel-confirm')result=game.cancelParliamentProposal(id);
 if(result){bridge.onMutation?.(result);if(result.ok){selection=null;cancelReview=false;}render();}
});
})(typeof window!=='undefined'?window:globalThis);
