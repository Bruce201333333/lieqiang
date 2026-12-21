/* Original campaign atlas using the game's simplified 1914 borders.
   Fronts and movement arrows are authored narrative illustrations, never save data. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./geography')(require('./data')));
 else root.WarLocalTheatreMap=factory(root.WarData);
})(typeof window==='undefined'?globalThis:window,function(data){
'use strict';

const WIDTH=920,HEIGHT=540;
const ink='#f1e6ca',shadow='#203731';
const paints={GB:'#81836e',FR:'#5e7b78',DE:'#826c4f',BE:'#756d65',NL:'#746e58',RU:'#746d80',AH:'#83766b',IT:'#6f8268'};
const sectors={
 west:{name:'欧洲西线',bounds:[-7,45,15,54.8],endingLabelPositions:{GB:[-3.55,52.60]},countries:{
  GB:['英国',-3,53.7],FR:['法国',-.15,46.35],DE:['德国',10.3,51.2],BE:['比利时',4.9,50.43]
 },cities:['london','paris','berlin']},
 east:{name:'欧洲东线',bounds:[11,46,41.5,61.2],endingLabelPositions:{DE:[15.2,54.25]},countries:{
  DE:['德国',15.8,53.3],RU:['俄国',33.3,57.7],AH:['奥匈',19.8,47.4]
 },cities:['berlin','warsaw','petrograd','moscow']},
 italy:{name:'意大利战线',bounds:[-1,40.4,22.4,52],countries:{
  FR:['法国',3.2,45.7],DE:['德国',9.1,50.7],AH:['奥匈',16.5,47.3],IT:['意大利',11.8,42.8]
 },cities:['paris','vienna','venice','rome']}
};
const cities={
 london:['伦敦',-.128,51.507],paris:['巴黎',2.352,48.857],berlin:['柏林',13.405,52.52],brussels:['布鲁塞尔',4.352,50.85],
 ourcq:['乌尔克河',2.93,49.105],aisne:['埃纳河',3.48,49.4],champagne:['香槟',4.5,49.07],verdun:['凡尔登',5.38,49.16],
 vosges:['孚日山',7.05,48.08],soissons:['苏瓦松',3.32,49.381],sommes:['索姆河',2.8,50.015],cambrai:['康布雷',3.234,50.174],
 mezy:['梅济',3.505,49.078],
 lille:['里尔',3.064,50.629],arras:['阿拉斯',2.78,50.29],
 quentin:['圣康坦',3.287,49.849],amiens:['亚眠',2.295,49.895],lys:['利斯河',2.95,50.68],compiegne:['贡比涅',2.823,49.42],
 tannenberg:['坦嫩贝格',20.13,53.5],masuria:['马祖里湖区',21.61,53.88],lodz:['罗兹',19.46,51.76],naroch:['纳罗奇湖',26.72,54.85],gorlice:['戈尔利采',21.16,49.66],riga:['里加',24.106,56.949],
 brest:['布列斯特',23.687,52.098],warsaw:['华沙',21.01,52.23],moscow:['莫斯科',37.617,55.755],petrograd:['彼得格勒',30.335,59.934],
 piave:['皮亚韦河',12.02,45.84],venice:['威尼斯',12.332,45.441],vienna:['维也纳',16.373,48.208],rome:['罗马',12.496,41.903]
};
const legend={advance:['攻势','#f4d18a'],retreat:['后撤','#c4dee0'],defense:['防线','#e3a88d'],redeploy:['转运','#c5d3a4']};
const reports={
 'ourcq-rail':{sector:'west',focus:'ourcq',moves:[['advance','法军迎击',[[1.15,48.4],[2.15,48.64],[2.79,49.08]],[.45,48.05]]]},
 'aisne-bridgehead':{sector:'west',focus:'aisne',moves:[['retreat','德军后撤',[[4.05,48.84],[3.9,49.25],[3.6,49.58]],[4.3,48.3]]]},
 'champagne-offensive':{sector:'west',focus:'champagne',moves:[['advance','香槟攻势',[[3.55,48.5],[4.1,48.71],[4.46,49.02]],[4.65,48.2]]]},
 'verdun-lifeline':{sector:'west',focus:'verdun',moves:[['defense','凡尔登防线',[[4.83,49.57],[5.09,49.5],[5.67,49.66]],[5,50.05]]]},
 'vosges-raids':{sector:'west',focus:'vosges',moves:[['defense','山地对峙',[[6.9,48.82],[6.7,48.26],[6.97,47.34]],[6.98,47.04]]]},
 'marne-rock':{sector:'west',focus:'mezy',moves:[['defense','马恩河南岸',[[3.17,49.035],[3.50,49.06],[3.83,49.03]],[3.5,48.44]]]},
 'fr-amiens-1918':{sector:'west',focus:'amiens',moves:[['advance','联军向东推进',[[2.37,49.88],[2.56,49.88],[2.85,49.84]],[3.7,50.18]]]},
 'soissons-counterstroke':{sector:'west',focus:'soissons',moves:[['advance','协约军反攻',[[1.91,48.62],[2.28,48.89],[3.22,49.32]],[.4,48.05]]]},
 'piave-crossing':{sector:'italy',focus:'piave',moves:[['defense','奥匈东岸防线',[[11.77,46.4],[12.3,46.05],[12.62,45.78]],[12.48,46.96]]]},
 'de-tannenberg':{sector:'east',focus:'tannenberg',moves:[['advance','东普鲁士调兵',[[18.1,54.3],[19,54.06],[19.9,53.56]],[16.6,54.52]]]},
 'de-masuria':{sector:'east',focus:'masuria',moves:[['advance','德军转进湖区',[[18.8,54.35],[20.4,54.15],[21.48,53.96]],[18.5,54.88]]]},
 'de-lodz':{sector:'east',focus:'lodz',moves:[['advance','被围纵队北返',[[19.65,51.72],[19.77,51.81],[19.78,51.97]],[16.25,51.47]]]},
 'de-gorlice':{sector:'east',focus:'gorlice',moves:[['advance','德奥攻势',[[18.8,48.73],[20.1,49.04],[21.05,49.59]],[17.95,48.35]]]},
 'de-naroch':{sector:'east',focus:'naroch',moves:[['advance','俄军湖区攻势',[[28.53,55.05],[27.66,54.97],[26.9,54.89]],[28.55,55.55]]]},
 'de-riga':{sector:'east',focus:'riga',moves:[['advance','德军北调',[[21,54.95],[22.75,55.69],[23.9,56.84]],[20.4,55.69]]]},
 'de-brest':{sector:'east',focus:'moscow',cities:['brest'],moves:[['advance','德军沿铁路推进',[[24.4,53.61],[30.22,54.78],[36.65,55.65]],[26.9,54.92]]]},
 'de-city-hold':{sector:'west',focus:'lille',moves:[['advance','协约军逼近里尔',[[1.35,51.02],[2.21,50.85],[2.91,50.66]],[.9,51.44]]]},
 'de-trench-relief':{sector:'west',focus:'arras',moves:[['defense','阿图瓦对峙',[[2.65,50.77],[2.82,50.52],[2.91,50.28],[2.79,49.95]],[.2,50.6]]]},
 'de-somme':{sector:'west',focus:'sommes',moves:[['advance','英军攻势',[[1.1,50.42],[1.95,50.25],[2.7,50.03]],[.93,50.78]]]},
 'de-cambrai':{sector:'west',focus:'cambrai',moves:[['advance','德军反攻',[[5.85,50.58],[4.55,50.45],[3.38,50.24]],[5.3,50.99]]]},
 'de-michael':{sector:'west',focus:'quentin',cities:['amiens','brussels'],quietCountries:['BE'],moves:[
  ['advance','德军推进',[[6.1,50.2],[4.77,50.12],[3.5,49.94]],[5.95,50.55]],
  ['retreat','法军后撤',[[3.25,49.58],[2.02,49.28],[1.17,48.81]],[.18,49.24]],
  ['defense','协约军重组防线',[[2.91,50.2],[2.64,49.98],[2.7,49.69],[3.04,49.48]],[-1.28,50.58]]
 ]},
 'de-lys':{sector:'west',focus:'lys',cities:['brussels'],moves:[['advance','佛兰德攻势',[[5.6,49.9],[4.15,50.17],[3.11,50.61]],[5.76,49.62]]]},
 'de-amiens':{sector:'west',focus:'paris',cities:['quentin','amiens'],moves:[
  ['retreat','法军退守',[[3.69,50.03],[3.34,49.68],[2.61,49]],[4.04,49.55]],
  ['advance','德军进逼首都',[[6.29,49.6],[4.65,49.02],[2.69,48.81]],[4.76,48.57]]
 ]}
};
const archived={
 'de-brest':{sector:'east',focus:'brest',moves:[['defense','停战接触区',[[22.85,52.61],[23.24,52.45],[24.62,52.39]],[24.8,52.46]]]},
 'de-amiens':{sector:'west',focus:'amiens',moves:[['defense','亚眠外环',[[1.93,50.3],[2.31,50.18],[2.72,49.91]],[3.07,50.26]]]}
};
// Final dispatches describe the recorded outcome, including endings retained by old saves.
const armisticeMap={
 sector:'west',focus:'compiegne',cities:['amiens','paris','berlin'],quietCountries:['BE'],
 notes:{compiegne:['停战签字 · 西线停火',[38,19]],amiens:['',[-30,-18]],paris:['',[-25,30]]},
 moves:[['advance','联军最后的推进',[[2.52,49.89],[3.32,50.04],[4.25,50.3]],[4.55,50.33]]],
 summary:'德国签署停战协定，西线停止交火。'
};
// The Paris settlement affects metropolitan France (including Corsica), not its colonies.
const parisSettlement={
 bounds:[-10.5,40.6,20,56.3],
 ceded:new Set(['brittany','normandy','paris','lorraine','bordeaux','lyon','marseille','belgium']),
 legend:'德国领土（含法国本土、比利时）'
};
const endingMaps={
 'france-armistice':armisticeMap,
 'france-piave-armistice':armisticeMap,
 'germany-east-moscow':{
  sector:'east',focus:'moscow',cities:['berlin','warsaw','petrograd'],countryNames:{RU:'苏联'},
  notes:{moscow:['苏联成为德国附属国',[-27,32]],warsaw:['',[16,22]]},
  moves:[['redeploy','军列转赴西线',[[36.7,55.65],[30.5,54.6],[24,53],[17.8,52.6]],[23.2,54.25]]],
  summary:'德军控制莫斯科，苏联接受从属条款，部分部队获准西调。'
 },
 'germany-east-brest':{
  sector:'east',focus:'brest',cities:['berlin','petrograd'],notes:{brest:['停战文件签署',[25,20]]},
  moves:[['redeploy','东线运力西调',[[23.32,52.11],[20.55,52.21],[17.1,52.45]],[16.5,51.18]]],
  summary:'布列斯特停战，东线军列转向西方。'
 },
 'germany-west-paris':{
  sector:'west',settlement:parisSettlement,focus:'paris',cities:['london','berlin','brussels'],quietCountries:['FR','BE'],
  notes:{paris:['法国政府投降',[14,22]],london:['英德议和',[-18,-15]],brussels:['',[14,-12]]},
  moves:[['retreat','英军撤回英国本土',[[1.62,50.75],[1.43,50.97],[.95,51.15],[.48,51.27]],[-7,49.45]]],
  summary:'巴黎失守，法国政府投降。法国本土与比利时并入德国。英国远征军渡海撤回本土，英德议和。'
 },
 'germany-west-amiens':{
  sector:'west',focus:'amiens',cities:['paris','berlin'],quietCountries:['BE'],
  notes:{amiens:['转运线易手 · 协约国停战',[30,-18]],paris:['',[-18,27]]},moves:[],
  summary:'亚眠转运线由德军控制，协约国接受停战。'
 }
};
const fronts={
 west:[[2.79,51.19],[2.92,50.85],[2.9,50.55],[2.96,50.26],[3.16,49.94],[3.5,49.62],[4.35,49.37],[5.19,49.31],[5.8,49.12],[6.2,48.67],[6.92,47.92],[7.38,47.5]],
 east:[[21.4,54.9],[22.4,54.29],[22.12,53.68],[21.97,53.1],[22.25,52.17],[23.3,50.66],[21.47,49.69],[22.16,48.9]],
 italy:[[10.27,46.53],[10.77,46.53],[11.06,46.17],[11.72,46.03],[12.17,46.07],[12.55,45.55],[12.97,45.46]]
};

const round=n=>Math.round(n*10)/10;
const backgrounds={};
const escape=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
function project([west,south,east,north]){
 return ([x,y])=>[round((x-west)*WIDTH/(east-west)),round((north-y)*HEIGHT/(north-south))];
}
function pointsPath(points,xy){return points.map((pt,i)=>(i?'L':'M')+xy(pt).join(' ')).join('');}
function backdrop(key,bounds,xy,settlement){
 if(backgrounds[key])return backgrounds[key];
 const [west,south,east,north]=bounds;
 const paths={};
 const add=(owner,rings)=>{
  for(const ring of rings){
   if(ring.length<3||ring.every(p=>p[0]<west)||ring.every(p=>p[0]>east)||ring.every(p=>p[1]<south)||ring.every(p=>p[1]>north))continue;
   paths[owner]=(paths[owner]||'')+pointsPath(ring,xy)+'Z';
  }
 };
 for(const p of Object.values(data.provinces))add(settlement?.ceded.has(p.id)?'DE':p.owner,p.polygons||[p.points]);
 for(const p of data.geography.neutral)add('neutral',[p.points]);
 // Lay the enlarged country down first, in solid ink across its old borders.
 // Neighbouring states supply the outline along the new land frontier.
 let unified='';
 if(settlement){
  unified=`<path data-country="DE" d="${paths.DE}" fill="${paints.DE}" stroke="${paints.DE}" stroke-linejoin="round"/>`;
  delete paths.DE;
 }
 backgrounds[key]=unified+Object.entries(paths).map(([owner,path])=>
  `<path data-country="${owner}" d="${path}" fill="${paints[owner]||'#6d6c5d'}"/>`
 ).join('');
 return backgrounds[key];
}
function movements(report,xy,markerId){
 return report.moves.map(([type,label,points,labelAt])=>{
  const color=legend[type][1],d=pointsPath(points,xy),[x,y]=xy(labelAt);
  const dash=type==='advance'||type==='redeploy'?'':` stroke-dasharray="${type==='retreat'?'12 7':'5 8'}"`;
  return `<g data-theatre-move="${type}"><path d="${d}" fill="none" stroke="${shadow}" stroke-width="12" opacity=".72"/>
   <path d="${d}" fill="none" stroke="${color}" stroke-width="6"${dash}${type==='defense'?'':` marker-end="url(#${markerId}-${type})"`}/>
   <text x="${x}" y="${y}" fill="${color}" stroke="${shadow}" stroke-width="7" paint-order="stroke" font-size="23" font-weight="700">${escape(label)}</text></g>`;
 }).join('');
}
function labels(report,sector,xy,ending){
 const countryLabels=Object.entries(sector.countries).filter(([id])=>!report.quietCountries?.includes(id)).map(([id,[name,lon,lat]])=>{
  const [x,y]=xy(ending&&sector.endingLabelPositions?.[id]||[lon,lat]);
  return `<text x="${x}" y="${y}" text-anchor="middle" fill="#e4dcc0" opacity=".8" font-size="25" font-weight="600" letter-spacing="5">${escape(report.countryNames?.[id]||name)}</text>`;
 }).join('');
 const cityLabels=[...new Set([...(ending?[]:sector.cities),...(report.cities||[]),report.focus])].map(id=>{
  const [name,lon,lat]=cities[id],[x,y]=xy([lon,lat]),active=id===report.focus;
  const note=report.notes?.[id];
  const [dx,dy]=note?.[1]||[id==='amiens'||x>WIDTH-100?-14:14,active?-14:-9];
  const anchor=dx<0?'end':'start';
  const color=active?'#ffde98':ink;
  const point=active?`<circle cx="${x}" cy="${y}" r="17" fill="${color}" fill-opacity=".24" stroke="${color}" stroke-width="2"/>`:'';
  const pointer=note?`<path d="M${x} ${y}l${dx*.75} ${dy*.75}" stroke="${color}" stroke-width="1.5" fill="none"/>`:'';
  const caption=note?.[0]?`<text x="${x+dx}" y="${y+dy+32}" text-anchor="${anchor}" fill="${ink}" stroke="${shadow}" stroke-width="5" paint-order="stroke" font-size="19">${escape(note[0])}</text>`:'';
  return `<g data-theatre-city="${id}"${active?' data-theatre-focus':''}>${pointer}${point}<circle cx="${x}" cy="${y}" r="${active?6:4}" fill="${color}" stroke="${shadow}" stroke-width="2"/><text x="${x+dx}" y="${y+dy}" text-anchor="${anchor}" fill="${color}" stroke="${shadow}" stroke-width="6" paint-order="stroke" font-size="${active?27:21}" font-weight="${active?700:550}">${name}</text>${caption}</g>`;
 }).join('');
 return `<g class="local-theatre-countries">${countryLabels}</g><g class="local-theatre-cities">${cityLabels}</g>`;
}
function render(config){
 const oldEnding=config.tacticalRevision<4&&archived[config.id];
 const report=oldEnding||reports[config.id]||reports['ourcq-rail'];
 const marker='ltm-'+(Object.hasOwn(reports,config.id)?config.id:'general');
 return renderChart(report,marker,config.alternateHistory?'架空战役':'历史背景改编');
}
function renderEnding(id){
 if(!Object.hasOwn(endingMaps,id))return '';
 return renderChart(endingMaps[id],'ltm-'+id,id.startsWith('germany-')?'架空结局':'历史停战',id);
}
function renderChart(report,marker,note,endingId=''){
 const sector=sectors[report.sector],bounds=report.settlement?.bounds||sector.bounds,xy=project(bounds),focus=cities[report.focus][0];
 const land=backdrop(report.settlement?endingId:report.sector,bounds,xy,report.settlement);
 const shownTypes=[...new Set(report.moves.map(move=>move[0]))];
 const key=shownTypes.map((type,i)=>{
  const [name,color]=legend[type],x=615+88*i;
  return `<path d="M${x} 508 h19" stroke="${color}" stroke-width="4" ${type==='advance'||type==='redeploy'?'':`stroke-dasharray="${type==='defense'?'4 5':'8 4'}"`}/><text x="${x+25}" y="515" fill="${ink}" font-size="17">${name}</text>`;
 }).join('');
 return `<svg class="local-theatre-map" data-theatre="${report.sector}"${endingId?` data-ending-map="${endingId}"`: ''} viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${sector.name}战略地图，${focus}，${note}${endingId?'。'+escape(report.summary):''}">
  <defs><pattern id="${marker}-grid" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M46 0H0V46" fill="none" stroke="#ddd3ae" stroke-opacity=".16" stroke-width="1"/></pattern>
  ${shownTypes.filter(type=>type!=='defense').map(type=>`<marker id="${marker}-${type}" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto" markerUnits="strokeWidth"><path d="M1 1L8 4.5L1 8L3.5 4.5Z" fill="${legend[type][1]}"/></marker>`).join('')}</defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#34524e"/>
  <g fill-rule="nonzero" stroke="#2d443a" stroke-width="1.15">${land}</g>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${marker}-grid)"/>
  ${endingId?'':`<path d="${pointsPath(fronts[report.sector],xy)}" fill="none" stroke="#f0dbab" stroke-opacity=".65" stroke-width="3" stroke-dasharray="5 9"/>`}
  <g class="local-theatre-moves" stroke-linecap="round" stroke-linejoin="round">${movements(report,xy,marker)}</g>
  ${labels(report,sector,xy,endingId)}
  <rect x="12" y="12" width="896" height="516" fill="none" stroke="#e7c690" stroke-opacity=".45"/>
  <g><rect x="16" y="16" width="250" height="46" fill="#203731" fill-opacity=".94"/><text x="31" y="46" fill="${ink}" font-size="23" font-weight="700">${sector.name}</text><text x="150" y="46" fill="#d6bd88" font-size="16">${note}</text></g>
  ${report.settlement?`<g><rect x="20" y="486" width="305" height="37" fill="#203731" fill-opacity=".94"/><rect x="33" y="498" width="19" height="12" fill="${paints.DE}" stroke="${ink}"/><text x="61" y="510" fill="${ink}" font-size="17">${report.settlement.legend}</text></g>`:`<g><rect x="20" y="486" width="144" height="37" fill="#203731" fill-opacity=".94"/><text x="33" y="510" fill="${ink}" font-size="17">${endingId?'终局态势示意':'战线与动向示意'}</text></g>`}
  ${shownTypes.length?`<g><rect x="602" y="486" width="${shownTypes.length*88+14}" height="37" fill="#203731" fill-opacity=".94"/>${key}</g>`: ''}
 </svg>`;
}
return {render,renderEnding};
});
