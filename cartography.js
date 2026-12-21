/* Cached contour geometry and engraved terrain; independent of simulation hit testing. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WarMap=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
function simplify(points,tol=10){if(points.length<4)return points;const a=points[0],b=points.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;let max=0,index=0;for(let i=1;i<points.length-1;i++){const p=points[i],t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/len)):0,d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;if(d>max){max=d;index=i;}}return max>tol*tol?[...simplify(points.slice(0,index+1),tol).slice(0,-1),...simplify(points.slice(index),tol)]:[a,b];}
function rounded(points){if(points.length<3)return '';const mid=Math.floor(points.length/2),ps=[...simplify(points.slice(0,mid+1)).slice(0,-1),...simplify([...points.slice(mid),points[0]]).slice(0,-1)],near=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1,t=Math.min(.4,12/d);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t].map(n=>Math.round(n*10)/10).join(' ');};let path='';for(let i=0;i<ps.length;i++){const p=ps[i],prev=ps[(i+ps.length-1)%ps.length],next=ps[(i+1)%ps.length];path+=(i?'L':'M')+near(p,prev)+`Q${p.join(' ')} ${near(p,next)}`;}return path+'Z';}
// Trace the exact control-cell union. Only collinear vertices are discarded:
// a thin salient, one-cell landing or enclosed pocket must never be rounded away.
function contours(cells,owner){
 const groups=new Map(),owners=new Map();
 for(const cell of cells.values()){const id=owner(cell);if(id!=null){owners.set(cell.key,id);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(cell);}}
 const out={};
 for(const [id,list]of groups){
  const starts=new Map(),edges=[];
  const add=(a,b,dir)=>{const e={a,b,dir,used:false};edges.push(e);const key=a.join(',');if(!starts.has(key))starts.set(key,[]);starts.get(key).push(e);};
  for(const c of list){const x=c.c*10,y=c.r*10;
   if(owners.get(`${c.c},${c.r-1}`)!==id)add([x,y],[x+10,y],0);
   if(owners.get(`${c.c+1},${c.r}`)!==id)add([x+10,y],[x+10,y+10],1);
   if(owners.get(`${c.c},${c.r+1}`)!==id)add([x+10,y+10],[x,y+10],2);
   if(owners.get(`${c.c-1},${c.r}`)!==id)add([x,y+10],[x,y],3);
  }
  let path='';
  for(const first of edges){
   if(first.used)continue;
   const points=[];let e=first;
   while(e&&!e.used){
    e.used=true;points.push(e.a);
    if(e.b[0]===first.a[0]&&e.b[1]===first.a[1])break;
    const options=(starts.get(e.b.join(','))||[]).filter(n=>!n.used),dir=e.dir;
    // Keep land on the right; diagonally touching islands stay separate loops.
    e=[1,0,3,2].map(turn=>options.find(n=>n.dir===(dir+turn)%4)).find(Boolean);
   }
   const corners=points.filter((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);});
   if(corners.length>=3)path+=corners.map((p,i)=>(i?'L':'M')+p.join(' ')).join('')+'Z';
  }
  out[id]=path;
 }
 return out;
}
// Display-only topology. Each boundary is smoothed once and reused in both fills
// and the front line, so neighbouring countries cannot leave cracks or overlap.
function controlPresentation(cells,owner,padding=3){
 const field=new Map();
 for(const c of cells.values())field.set(c.key,{c:c.c,r:c.r,owner:owner(c)});
 // Extend colours into water before clipping against precise geographic land.
 // This covers coastal slivers without exposing the operation mesh at the shore.
 let rim=[...field.values()];
 for(let step=0;step<padding;step++){const next=[];for(const c of rim)for(const [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0]]){const key=`${c.c+dx},${c.r+dy}`;if(!field.has(key)){const n={c:c.c+dx,r:c.r+dy,owner:c.owner};field.set(key,n);next.push(n);}}rim=next;}
 const edges=[],keys=new Set(),nodes=new Map(),key=p=>p.join(','),same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const add=(a,b,right,left)=>{const ka=key(a),kb=key(b),k=ka<kb?ka+'|'+kb:kb+'|'+ka;if(keys.has(k))return;keys.add(k);const e={a,b,right,left,used:false};edges.push(e);for(const p of [a,b]){const k=key(p);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(e);}};
 for(const c of field.values()){const x=c.c*10,y=c.r*10;for(const [dx,dy,a,b]of [[0,-1,[x,y],[x+10,y]],[1,0,[x+10,y],[x+10,y+10]],[0,1,[x+10,y+10],[x,y+10]],[-1,0,[x,y+10],[x,y]]]){const other=field.get(`${c.c+dx},${c.r+dy}`)?.owner??null;if(c.owner!==other)add(a,b,c.owner,other);}}
 edges.sort((a,b)=>Number(nodes.get(key(b.a)).length!==2||nodes.get(key(b.b)).length!==2)-Number(nodes.get(key(a.a)).length!==2||nodes.get(key(a.b)).length!==2));
 const chains=[],direction=(a,b)=>b[0]>a[0]?0:b[1]>a[1]?1:b[0]<a[0]?2:3;
 for(const first of edges){if(first.used)continue;const start=nodes.get(key(first.a)).length!==2?first.a:nodes.get(key(first.b)).length!==2?first.b:first.a,raw=[start],right=same(start,first.a)?first.right:first.left,left=same(start,first.a)?first.left:first.right;let e=first,point=start;
  while(e&&!e.used){e.used=true;point=same(point,e.a)?e.b:e.a;raw.push(point);if(same(point,start)||nodes.get(key(point)).length!==2)break;e=nodes.get(key(point)).find(n=>!n.used);}
  const closed=same(raw[0],raw.at(-1)),points=smoothBoundary(raw,closed);
  chains.push({right,left,closed,points,start:raw[0],end:raw.at(-1),startDir:direction(raw[0],raw[1]),endDir:direction(raw.at(-2),raw.at(-1))});
 }
 const groups=new Map();for(const ch of chains)for(const [id,reverse]of [[ch.right,false],[ch.left,true]]){if(id==null)continue;if(!groups.has(id))groups.set(id,[]);groups.get(id).push({points:reverse?[...ch.points].reverse():ch.points,closed:ch.closed,start:reverse?ch.end:ch.start,end:reverse?ch.start:ch.end,startDir:reverse?(ch.endDir+2)%4:ch.startDir,endDir:reverse?(ch.startDir+2)%4:ch.endDir,used:false});}
 const paths={};for(const [id,list]of groups){const starts=new Map();for(const ch of list){const k=key(ch.start);if(!starts.has(k))starts.set(k,[]);starts.get(k).push(ch);}let path='';for(const first of list){if(first.used)continue;if(first.closed){first.used=true;path+=boundaryCurve(first.points,true);continue;}path+='M'+first.points[0].join(' ');let ch=first;
   while(ch&&!ch.used){ch.used=true;path+=boundaryCurve(ch.points,false).replace(/^M[-\d.]+ [-\d.]+/,'');if(same(ch.end,first.start))break;const options=(starts.get(key(ch.end))||[]).filter(n=>!n.used),dir=ch.endDir;ch=[1,0,3,2].map(turn=>options.find(n=>n.startDir===(dir+turn)%4)).find(Boolean);}
   path+='Z';
  }paths[id]=path;}
 return {paths,borders:chains.filter(ch=>ch.right!=null&&ch.left!=null).map(ch=>({a:ch.right,b:ch.left,path:boundaryCurve(ch.points,ch.closed)}))};
}
function smoothBoundary(raw,closed){
 let points=closed?raw.slice(0,-1):raw.slice();
 for(let pass=0;pass<2;pass++){const next=closed?[]:[points[0]];for(let i=0;i<(closed?points.length:points.length-1);i++){const a=points[i],b=points[(i+1)%points.length];next.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}if(!closed)next.push(points.at(-1));points=next;}
 if(closed){const mid=Math.floor(points.length/2);points=[...simplify(points.slice(0,mid+1),2.5).slice(0,-1),...simplify([...points.slice(mid),points[0]],2.5).slice(0,-1)];}else points=simplify(points,2.5);
 return points.map(p=>p.map(n=>Math.round(n*1000)/1000));
}
function boundaryCurve(points,closed){
 const p=points,n=p.length;if(!n)return '';const near=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=Math.min(.5,3/d);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t].map(n=>Math.round(n*1000)/1000).join(' ');};
 if(closed){let s='';for(let i=0;i<n;i++)s+=(i?'L':'M')+near(p[i],p[(i+n-1)%n])+'Q'+p[i].join(' ')+' '+near(p[i],p[(i+1)%n]);return s+'Z';}
 let s='M'+p[0].join(' ');for(let i=1;i<n-1;i++)s+='L'+near(p[i],p[i-1])+'Q'+p[i].join(' ')+' '+near(p[i],p[i+1]);return s+(n>1?'L'+p.at(-1).join(' '):'');
}
const provinceContacts=new WeakMap();
// Whole provinces use the geographic outline; only mixed control needs the mesh.
function occupationPresentation(provinces,geometry,controller,legalOwner){
 const view=controlPresentation(geometry.cells,controller),solid={},full={};let contested='';
 for(const [id,cells]of Object.entries(geometry.byProvince)){
  const owners=new Set(cells.map(controller));
  if(owners.size===1){const owner=[...owners][0];full[id]=owner;if(owner!==legalOwner(id))solid[owner]=(solid[owner]||'')+provincePath(provinces[id]);}
  else contested+=provincePath(provinces[id]);
 }
 if(!provinceContacts.has(provinces))provinceContacts.set(provinces,boundaryPaths(provinces,p=>p.id).contacts);
 const geographicFronts=provinceContacts.get(provinces).filter(line=>full[line.a]&&full[line.b]&&full[line.a]!==full[line.b]).map(line=>({...line,a:full[line.a],b:full[line.b]}));
 return {...view,solid,contested,geographicFronts};
}
// Labels follow connected areas of current control; their anchors always stay on land.
function labelLayout(cells,owner){
 const owners=new Map(),seen=new Set(),groups=new Map();for(const cell of cells.values()){const id=owner(cell);if(id)owners.set(cell.key,id);}
 for(const cell of cells.values()){if(seen.has(cell.key)||!owners.has(cell.key))continue;const id=owners.get(cell.key),queue=[cell],area=[];seen.add(cell.key);for(let i=0;i<queue.length;i++){const c=queue[i];area.push(c);for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const key=`${c.c+dx},${c.r+dy}`;if(!seen.has(key)&&owners.get(key)===id){seen.add(key);queue.push(cells.get(key));}}}if(!groups.has(id))groups.set(id,[]);groups.get(id).push(area);}
 const labels=[];for(const [id,areas]of groups){areas.sort((a,b)=>b.length-a.length);for(let index=0;index<areas.length;index++){const area=areas[index];if(index&&area.length<Math.max(90,areas[0].length*.3))continue;const cx=area.reduce((n,c)=>n+c.x,0)/area.length,cy=area.reduce((n,c)=>n+c.y,0)/area.length,rows=new Map();for(const c of area){if(!rows.has(c.r))rows.set(c.r,[]);rows.get(c.r).push(c);}let best=null;for(const row of rows.values()){row.sort((a,b)=>a.c-b.c);let start=0;for(let i=0;i<row.length;i++)if(i===row.length-1||row[i+1].c!==row[i].c+1){const run=row.slice(start,i+1),anchor=run[Math.floor((run.length-1)/2)],width=run.length*10,score=width-Math.abs(anchor.y-cy)*.35-Math.abs(anchor.x-cx)*.2;if(!best||score>best.score)best={x:anchor.x,y:anchor.y,width,score};start=i+1;}}labels.push({id,index,cells:area.length,x:best.x,y:best.y,width:best.width});}}
 return labels;
}
// Cluster nearby screen markers; every member remains available in the expanded roster.
function clusterMarkers(items,radius){const bins=new Map(),height=radius*.8;for(const p of items){const col=Math.floor(p.x/radius),row=Math.floor(p.y/height),key=col+','+row;if(!bins.has(key))bins.set(key,{col,row,members:[]});bins.get(key).members.push(p);}return [...bins.values()].map(c=>{c.members.sort((a,b)=>a.id.localeCompare(b.id));return {key:c.members[0].id,x:(c.col+.5)*radius,y:(c.row+.5)*height,sourceX:c.members.reduce((n,p)=>n+p.x,0)/c.members.length,sourceY:c.members.reduce((n,p)=>n+p.y,0)/c.members.length,members:c.members};});}
const project=([x,y])=>[(x+17)*22,(72-y)*27];
// Every precise polygon is an independent exterior (islands are not holes). Give all
// exteriors the same SVG winding and fill them as a nonzero union: evenodd would
// punch transparent holes where adjacent administrative shapes slightly overlap.
// Grid contours above intentionally retain evenodd so encircled control can be a hole.
const vectorFillRule='nonzero';
function provincePath(p){return (p.polygons||[p.points]).map(ring=>{const ps=ring.map(p=>project(p).map(n=>Math.round(n*1000)/1000)),area=ps.reduce((n,p,i)=>{const q=ps[(i+1)%ps.length];return n+p[0]*q[1]-q[0]*p[1];},0);if(area<0)ps.reverse();return ps.map((p,i)=>(i?'L':'M')+p.join(' ')).join('')+'Z';}).join('');}
function landPath(provinces){return Object.values(provinces).map(provincePath).join('');}
function provinceContours(provinces,owner){const groups={};for(const p of Object.values(provinces)){const id=owner(p);if(id!==null&&id!==undefined)groups[id]=(groups[id]||'')+provincePath(p);}return groups;}
function boundaryPaths(provinces,owner){const edges=new Map(),list=Object.values(provinces),pointKey=p=>p.map(v=>v.toFixed(4)).join(','),rings=list.flatMap(p=>(p.polygons||[p.points]).map(r=>({owner:owner(p),points:r,box:[Math.min(...r.map(p=>p[0])),Math.max(...r.map(p=>p[0])),Math.min(...r.map(p=>p[1])),Math.max(...r.map(p=>p[1]))]}))),inside=(x,y,ps)=>{let yes=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;},at=(x,y)=>rings.findLast(r=>x>=r.box[0]&&x<=r.box[1]&&y>=r.box[2]&&y<=r.box[3]&&inside(x,y,r.points))?.owner;
 for(const p of list)for(const ring of p.polygons||[p.points])for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],ka=pointKey(a),kb=pointKey(b),key=ka<kb?ka+'|'+kb:kb+'|'+ka;let e=edges.get(key);if(!e){e={a,b,regions:new Set(),owners:new Set()};edges.set(key,e);}e.regions.add(p.id);e.owners.add(owner(p));}
 let coast='',borders='';const contactGroups=new Map(),contact=(a,b,path)=>{if(a==null||b==null||a===b)return;const pair=[a,b].sort(),key=pair.join('|');if(!contactGroups.has(key))contactGroups.set(key,{a:pair[0],b:pair[1],path:''});contactGroups.get(key).path+=path;};for(const e of edges.values()){if(e.regions.size>1&&e.owners.size===1)continue;const line='M'+project(e.a).join(' ')+'L'+project(e.b).join(' ');if(e.regions.size===1){const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],len=Math.hypot(dx,dy)||1,mx=(e.a[0]+e.b[0])/2,my=(e.a[1]+e.b[1])/2,nx=-dy/len*.0008,ny=dx/len*.0008,a=at(mx+nx,my+ny),b=at(mx-nx,my-ny);if(a!==undefined&&b!==undefined){if(a!==b){borders+=line;contact(a,b,line);}}else coast+=line;}else{borders+=line;const owners=[...e.owners];contact(owners[0],owners[1],line);}}return {coast,borders,contacts:[...contactGroups.values()]};}

// Artistic relief is cached artwork only: simulation polygons, routes and terrain stay exact.
const politicalColors={DE:'#79858a',GB:'#ab8393',FR:'#7c9fbf',RU:'#899d78',AH:'#b4a18a',OT:'#b9ad81',IT:'#7f9f8a',BE:'#b6ad72',NL:'#b7976c',ES:'#b4a782',PT:'#739b91',CH:'#ad9c91',DK:'#b39087',NO:'#8da9a3',SE:'#aba77e',RO:'#b6a577',RS:'#a3a292',BG:'#9da97a',GR:'#8fabb0',AL:'#a98e8a'};
function politicalColor(id,fallback){return politicalColors[id]||fallback||'#9ca78b';}
function terrain(assetUrl='assets/europe-relief.png'){
 return `<g class="terrain-relief" clip-path="url(#reliefLand)" pointer-events="none"><image href="${assetUrl}" x="0" y="80" width="1800" height="1440" preserveAspectRatio="none" opacity=".9"/></g>`;
}
function flag(id){const stripes=(colors,vertical=false)=>colors.map((c,i)=>`<rect x="${vertical?i*36/colors.length:0}" y="${vertical?0:i*24/colors.length}" width="${vertical?36/colors.length:36}" height="${vertical?24:24/colors.length}" fill="${c}"/>`).join(''),cross=(bg,fg,outline)=>`<rect width="36" height="24" fill="${bg}"/>${outline?'<path d="M12 0v24M0 12h36" stroke="'+outline+'" stroke-width="7"/>':''}<path d="M12 0v24M0 12h36" stroke="${fg}" stroke-width="4"/>`;let s='';switch(id){case'DE':s=stripes(['#202529','#e8e8d8','#ad3e38']);break;case'FR':s=stripes(['#365c88','#eee9dc','#b64f45'],true);break;case'IT':s=stripes(['#447957','#eee9dc','#b64f45'],true);break;case'BE':s=stripes(['#22292b','#d9b956','#b64f45'],true);break;case'RO':s=stripes(['#325e8a','#d9b956','#b64f45'],true);break;case'GB':s='<rect width="36" height="24" fill="#355579"/><path d="M0 0l36 24M36 0 0 24" stroke="#eee9dc" stroke-width="5"/><path d="M0 0l36 24M36 0 0 24" stroke="#aa4540" stroke-width="2"/><path d="M18 0v24M0 12h36" stroke="#eee9dc" stroke-width="8"/><path d="M18 0v24M0 12h36" stroke="#aa4540" stroke-width="4"/>';break;case'RU':s=stripes(['#eee9dc','#3f6693','#b64f45']);break;case'AH':s=stripes(['#242b2a','#d3af55']);break;case'NL':s=stripes(['#b64f45','#eee9dc','#3f6693']);break;case'RS':s=stripes(['#b64f45','#3f6693','#eee9dc']);break;case'BG':s=stripes(['#eee9dc','#447957','#b64f45']);break;case'ES':s='<rect width="36" height="24" fill="#ad443b"/><rect y="6" width="36" height="12" fill="#d3b455"/>';break;case'PT':s=stripes(['#346e4b','#ad443b','#ad443b'],true);break;case'OT':s='<rect width="36" height="24" fill="#ae463f"/><circle cx="16" cy="12" r="7" fill="#eee9dc"/><circle cx="19" cy="10" r="6" fill="#ae463f"/><path d="m25 7 1.2 3.5h3.6l-3 2.1 1.2 3.5-3-2.2-3 2.2 1.2-3.5-3-2.1h3.6z" fill="#eee9dc"/>';break;case'CH':s='<rect width="36" height="24" fill="#ad443b"/><path d="M18 5v14M11 12h14" stroke="#eee9dc" stroke-width="4"/>';break;case'DK':s=cross('#ad443b','#eee9dc');break;case'NO':s=cross('#ad443b','#355579','#eee9dc');break;case'SE':s=cross('#355579','#d3b455');break;case'GR':s=stripes(Array.from({length:9},(_,i)=>i%2?'#eee9dc':'#3f6693'))+'<rect width="14" height="14" fill="#3f6693"/><path d="M7 0v14M0 7h14" stroke="#eee9dc" stroke-width="3"/>';break;case'AL':s='<rect width="36" height="24" fill="#ad443b"/><path d="m18 5-3 5-7-3 3 5-3 4 7-2 3 6 3-6 7 2-3-4 3-5-7 3z" fill="#22292b"/>';break;}return `<symbol id="flag-${id}" viewBox="0 0 36 24">${s}<rect x=".5" y=".5" width="35" height="23" fill="none" stroke="#394739" stroke-width="1"/></symbol>`;}
return {contours,controlPresentation,occupationPresentation,rounded,terrain,politicalColor,politicalColors,flag,labelLayout,clusterMarkers,provincePath,landPath,provinceContours,boundaryPaths,vectorFillRule};});
