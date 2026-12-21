/* Shared naval display/hit geometry. Strategic sea IDs remain save-compatible. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WarNavalMap=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const bounds=[[-180,-70],[-12,-70],[-7,30],[-3,36],[0,43],[8,47],[17,54],[33,61],[33,88],[-180,88]];
// Overlap is resolved in this order, both in masks and hit testing. Interior
// edges run across land; visible sea-to-sea edges follow the actual gateways.
const regions=[
 {id:'atlantic',points:bounds,label:[-12,43],name:'大西洋'},
 {id:'north',points:[[-4.8,58.6],[-2.4,59.3],[-.4,60.6],[2.3,61.1],[5.1,61.1],[13,61],[17,55],[7,51],[1.8572,50.9697],[1.3976,51.182],[-1.4,53],[-3.5,55.3],[-4.7,57.7]],label:[1.2,58.8],name:'北海'},
 {id:'channel',points:[[-5.72,50.05],[-4.5,51],[-1.4,52],[1.3976,51.182],[1.8572,50.9697],[1.3,49.8],[-1.6,48.4],[-5.13,48.46]],label:[-2.8,49.4],name:'英吉利海峡'},
 {id:'med',points:[[-5.6255,36.0259],[-5.4989,35.8747],[-2,30],[15,28],[39,29],[39,38],[29.2,41.2],[25,42],[23,42],[19,47],[10,47],[2,45],[-3,41]],label:[12,34.8],name:'地中海'},
 {id:'black',points:[[29.0572,41.2297],[29.2,41.2],[31,40],[37,40],[43,40.5],[44,43],[41,46],[34,47.5],[28,47],[26.5,43],[26.5,41.3]],label:[34.5,44.2],name:'黑海'},
 {id:'baltic',points:[[10.61,57.7369],[11.549,58.0012],[14,60.5],[17,64.6],[23,66.5],[31.5,63],[33,59],[29,54],[17,52],[9.3,53.5],[9.8,55.7]],label:[21,57.5],name:'波罗的海'}
];
const gateways=[
 {name:'北海西北入口',points:[[-4.8,58.6],[-2.4,59.3],[-.4,60.6],[2.3,61.1],[5.1,61.1]]},
 {name:'多佛海峡',points:[[1.3976,51.182],[1.6,51.1],[1.8572,50.9697]]},
 {name:'英吉利海峡西口',points:[[-5.72,50.05],[-5.4,49.2],[-5.13,48.46]]},
 {name:'丹麦海峡与卡特加特',points:[[10.61,57.7369],[11.1,57.85],[11.549,58.0012]]},
 {name:'直布罗陀海峡',points:[[-5.6255,36.0259],[-5.55,35.98],[-5.4989,35.8747]]},
 {name:'博斯普鲁斯海峡',points:[[29.0572,41.2297],[29.2,41.2]]}
];
const basins=[
 {name:'挪威海',pos:[1,65.5],zone:'atlantic'},
 {name:'爱尔兰海',pos:[-5,53.8],zone:'atlantic'},
 {name:'比斯开湾',pos:[-6.2,45.5],zone:'atlantic'},
 {name:'卡特加特海峡',pos:[11.5,56.5],zone:'baltic'},
 {name:'波的尼亚湾',pos:[20.5,63],zone:'baltic'},
 {name:'芬兰湾',pos:[26,60],zone:'baltic'},
 {name:'巴利阿里海',pos:[1.5,40],zone:'med'},
 {name:'第勒尼安海',pos:[11.2,39.5],zone:'med'},
 {name:'亚得里亚海',pos:[15.7,42.3],zone:'med'},
 {name:'爱奥尼亚海',pos:[18.5,36.7],zone:'med'},
 {name:'爱琴海',pos:[25.3,37.5],zone:'med'},
 {name:'黎凡特海',pos:[31.8,33.7],zone:'med'},
 {name:'马尔马拉海',pos:[28.2,40.7],zone:'med'},
 {name:'亚速海',pos:[36.5,46],zone:'black'}
];
const markerSize={width:46,height:28,pitch:62,badgeHeight:12};
const project=([x,y])=>[(x+17)*22,(72-y)*27],unproject=(x,y)=>[x/22-17,72-y/27];
function inside(x,y,ps){let hit=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
function path(ps,close=true){return ps.map((p,i)=>(i?'L':'M')+project(p).map(v=>+v.toFixed(3)).join(' ')).join('')+(close?'Z':'');}
// Split the real coast and sea edges at their intersections, then classify both
// sides with the exact same function used for deployment clicks.
function traceBoundaries(landRings,seaAt){
 const key=p=>p.map(x=>Math.round(x*1e6)/1e6).join(','),edgeKey=(a,b)=>key(a)<key(b)?key(a)+'|'+key(b):key(b)+'|'+key(a);
 const unique=new Map();for(const ring of [...landRings,...regions.map(r=>r.points)])for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],k=edgeKey(a,b);if(key(a)!==key(b)&&!unique.has(k))unique.set(k,{a,b,cuts:[0,1],box:[Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])]});}
 const edges=[...unique.values()],bins=new Map(),checked=new Set(),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cut=(e,t)=>{if(t>1e-8&&t<1-1e-8)e.cuts.push(t);};
 for(let i=0;i<edges.length;i++){const e=edges[i];for(let x=Math.floor(e.box[0]/2);x<=Math.floor(e.box[1]/2);x++)for(let y=Math.floor(e.box[2]/2);y<=Math.floor(e.box[3]/2);y++){const bin=x+','+y,list=bins.get(bin)||[];for(const j of list){const pair=j+','+i;if(checked.has(pair))continue;checked.add(pair);const f=edges[j];if(e.box[0]>f.box[1]+1e-8||e.box[1]<f.box[0]-1e-8||e.box[2]>f.box[3]+1e-8||e.box[3]<f.box[2]-1e-8)continue;const r=sub(e.b,e.a),s=sub(f.b,f.a),q=sub(f.a,e.a),d=cross(r,s);if(Math.abs(d)>1e-12){const t=cross(q,s)/d,u=cross(q,r)/d;if(t>=-1e-8&&t<=1+1e-8&&u>=-1e-8&&u<=1+1e-8){cut(e,t);cut(f,u);}}else if(Math.abs(cross(q,r))<1e-10){const rr=r[0]*r[0]+r[1]*r[1],ss=s[0]*s[0]+s[1]*s[1];for(const p of [f.a,f.b])cut(e,((p[0]-e.a[0])*r[0]+(p[1]-e.a[1])*r[1])/rr);for(const p of [e.a,e.b])cut(f,((p[0]-f.a[0])*s[0]+(p[1]-f.a[1])*s[1])/ss);}}
 list.push(i);bins.set(bin,list);}}
 const byZone=new Map(regions.map(r=>[r.id,new Map()]));
 for(const e of edges){const cuts=[...new Set(e.cuts.map(t=>Math.round(t*1e10)/1e10))].sort((a,b)=>a-b),point=t=>[e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t];for(let i=1;i<cuts.length;i++){const a=point(cuts[i-1]),b=point(cuts[i]),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<1e-7)continue;const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,offset=Math.min(1e-5,len*.02),nx=-dy/len*offset,ny=dx/len*offset,left=seaAt(...project([x+nx,y+ny])),right=seaAt(...project([x-nx,y-ny]));if(left===right)continue;const k=edgeKey(a,b);if(left)byZone.get(left).set(k,{a,b});if(right)byZone.get(right).set(k,{a:b,b:a});}}
 function chains(list,directed){const adjacent=new Map();for(let i=0;i<list.length;i++)for(const p of directed?[list[i].a]:[list[i].a,list[i].b]){const k=key(p);if(!adjacent.has(k))adjacent.set(k,[]);adjacent.get(k).push(i);}const used=new Set(),result=[];for(let n=0;n<list.length;n++){if(used.has(n))continue;let start=list[n].a;if(!directed&&adjacent.get(key(list[n].b))?.length!==2)start=list[n].b;const points=[start];let current=start,index=n;while(index!==undefined&&!used.has(index)){used.add(index);const e=list[index],next=key(current)===key(e.a)?e.b:e.a;points.push(next);current=next;if(key(current)===key(start))break;if(!directed&&adjacent.get(key(current))?.length!==2)break;index=adjacent.get(key(current))?.find(i=>!used.has(i));}const closed=key(points[0])===key(points.at(-1));result.push({points:closed?points.slice(0,-1):points,closed});}return result;}
 // Adjacent source provinces occasionally leave sub-pixel coastal seams. Join
 // coincident endpoints first, then bridge only seams under 0.1 degree; discard
 // isolated inland slivers instead of inventing dashed seas inside the Alps.
 function closeCoasts(lines){const closed=lines.filter(l=>l.closed),open=lines.filter(l=>!l.closed);while(open.length){const line=open.shift();let joining=true;while(joining){joining=false;let best=-1,distance=.100001;for(let i=0;i<open.length;i++){const d=Math.hypot(line.points.at(-1)[0]-open[i].points[0][0],line.points.at(-1)[1]-open[i].points[0][1]);if(d<distance){best=i;distance=d;}}const gap=Math.hypot(line.points.at(-1)[0]-line.points[0][0],line.points.at(-1)[1]-line.points[0][1]);if(line.points.length>2&&gap<=distance&&gap<.100001){line.closed=true;break;}if(best>=0){const next=open.splice(best,1)[0];line.points.push(...next.points);joining=true;}}if(line.closed)closed.push(line);}return closed;}
 const outlines=regions.map(r=>{const closed=closeCoasts(chains([...byZone.get(r.id).values()],true)),area=l=>l.points.reduce((n,p,i)=>{const q=l.points[(i+1)%l.points.length];return n+p[0]*q[1]-q[0]*p[1];},0),main=closed.reduce((best,l)=>!best||Math.abs(area(l))>Math.abs(area(best))?l:best,null),lines=main?closed.filter(l=>l===main||area(l)*area(main)<0&&inside(l.points[0][0],l.points[0][1],main.points)):[];return {id:r.id,path:lines.map(l=>path(l.points,true)).join(''),closed:lines.length>0,rings:lines};});
 const visible=new Map();for(const outline of outlines)for(const ring of outline.rings)for(let i=0;i<ring.points.length;i++){const a=ring.points[i],b=ring.points[(i+1)%ring.points.length];if(key(a)!==key(b))visible.set(edgeKey(a,b),{a,b});}
 return {outlines,boundaryPath:chains([...visible.values()],false).map(l=>path(l.points,l.closed)).join('')};
}
function create(provinces,neutral=[],{boundaries:drawBoundaries=true}={}){
 const land=[...Object.values(provinces),...neutral].flatMap(p=>(p.polygons||[p.points]).map(points=>({points,box:[Math.min(...points.map(p=>p[0])),Math.max(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[1]))]})));
 function landAt(x,y){return land.some(p=>x>=p.box[0]&&x<=p.box[1]&&y>=p.box[2]&&y<=p.box[3]&&inside(x,y,p.points));}
 function seaAt(x,y){const [lon,lat]=unproject(x,y);if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon< -180||lon>55||lat< -70||lat>88||landAt(lon,lat))return null;for(let i=regions.length-1;i>=0;i--)if(inside(lon,lat,regions[i].points))return regions[i].id;return null;}
 // Each sector subtracts all higher-priority sectors: no double-painted water.
 const definitions=regions.map((r,i)=>`<mask id="naval-region-${r.id}" maskUnits="userSpaceOnUse" x="-4000" y="-500" width="7000" height="5000"><path d="${path(r.points)}" fill="white"/>${regions.slice(i+1).map(next=>`<path d="${path(next.points)}" fill="black"/>`).join('')}</mask>`).join('');
 const boundaries=drawBoundaries?traceBoundaries(land.map(l=>l.points),seaAt):{};
 return {seaAt,definitions,...boundaries,regions:regions.map(r=>({id:r.id,name:r.name,label:project(r.label)})),gateways:gateways.map(g=>({name:g.name,path:path(g.points,false)})),basins:basins.map(b=>({...b,pos:project(b.pos)}))};
}
return {create,markerSize,regions,gateways,basins,project,unproject};
});
