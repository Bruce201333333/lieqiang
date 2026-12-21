/* Presentation only: never advances combat, damages units, or writes saves. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WarLocalEffects=factory();})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const cell=p=>Math.max(0,Math.min(34,Math.floor(p.y/20)))*50+Math.max(0,Math.min(49,Math.floor(p.x/20)));
const key=s=>[s.t,s.fromX,s.fromY,s.x,s.y,s.kind||'shell'].join(':');
function parts(s,visible){const friendly=s.side==='FR';return {source:friendly||visible.has(cell({x:s.fromX,y:s.fromY})),impact:friendly||visible.has(cell(s)),friendly};}
function trajectory(s,t){const h=Math.min(65,Math.hypot(s.x-s.fromX,s.y-s.fromY)*(s.kind==='tank'?.025:.22));return {x:s.fromX+(s.x-s.fromX)*t,y:s.fromY+(s.y-s.fromY)*t-4*h*t*(1-t)};}
function flight(s){return s.kind==='rifle'?90:Math.max(450,Math.min(850,Math.hypot(s.x-s.fromX,s.y-s.fromY)*2));}
class Effects{
 constructor(){this.reset();}
 reset(shots=[]){this.list=[];this.seen=new Set(shots.map(key));}
 observe(shots,now,visible,motion=true){this.list=this.list.filter(e=>now<e.end);let cannon=false;for(const s of shots){const id=key(s);if(this.seen.has(id))continue;this.seen.add(id);if(this.seen.size>512)this.seen.delete(this.seen.values().next().value);if(![s.x,s.y,s.fromX,s.fromY,s.t].every(Number.isFinite))continue;const p=parts(s,visible);if(!p.source&&!p.impact)continue;if(s.kind!=='rifle')cannon=true;if(motion)this.list.push({...s,born:now,flight:flight(s),end:now+flight(s)+(s.kind==='rifle'?180:550)});}if(!motion)this.list=[];this.list=this.list.slice(-96);return cannon;}
 active(now){return this.list.some(e=>now<e.end);}
 draw(ctx,now,visible,shots=[],motion=true){
  if(!motion){for(const s of shots){if(!parts(s,visible).impact)continue;ctx.strokeStyle='#c7b58a88';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.x,s.y,s.kind==='rifle'?3:8,0,Math.PI*2);ctx.stroke();}return;}
  for(const s of this.list){const age=now-s.born;if(age<0||now>=s.end)continue;const p=parts(s,visible),shell=s.kind!=='rifle',direction=Math.atan2(s.y-s.fromY,s.x-s.fromX);
   if(p.source&&age<(shell?240:100)){ctx.save();ctx.translate(s.fromX,s.fromY);ctx.rotate(direction);if(shell){const recoil=Math.sin(age/240*Math.PI)*4;ctx.fillStyle='#293b37';ctx.fillRect(-5,-4,10,8);ctx.strokeStyle='#e4d4ac';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(1-recoil,0);ctx.lineTo(14-recoil,0);ctx.stroke();ctx.fillStyle='#20312c';for(const y of s.kind==='tank'?[]:[-5,5]){ctx.beginPath();ctx.arc(-1,y,2.5,0,Math.PI*2);ctx.fill();}}
    if(age<100){ctx.globalAlpha=1-age/100;ctx.fillStyle='#ffe4a3';ctx.beginPath();ctx.moveTo(shell?13:9,-2);ctx.lineTo(shell?24:15,0);ctx.lineTo(shell?13:9,2);ctx.closePath();ctx.fill();}ctx.restore();}
   if(age<s.flight&&p.source){const t=age/s.flight;ctx.save();ctx.strokeStyle=shell?'#e9cc8a99':'#edd6a599';ctx.lineWidth=shell?1.4:.9;ctx.beginPath();let previous=null;const start=0;
    for(let i=0;i<=16;i++){const q=shell?trajectory(s,start+(t-start)*i/16):{x:s.fromX+(s.x-s.fromX)*i/16,y:s.fromY+(s.y-s.fromY)*i/16};const known=p.friendly||visible.has(cell(q));if(known&&previous?.known)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);previous={known};}ctx.stroke();const q=shell?trajectory(s,t):s;if(p.friendly||visible.has(cell(q))){ctx.fillStyle='#fff0bd';ctx.beginPath();ctx.arc(q.x,q.y,shell?2.4:1.3,0,Math.PI*2);ctx.fill();}ctx.restore();}
   if(age>=s.flight&&p.impact){const t=(age-s.flight)/(s.end-s.born-s.flight);ctx.save();ctx.globalAlpha=1-t;ctx.fillStyle=shell?'#c69d6a99':'#d4b27888';ctx.strokeStyle=shell?'#ead3a0':'#d6b58a';ctx.lineWidth=shell?1.5:1;ctx.beginPath();ctx.arc(s.x,s.y,(shell?5:2)+t*(shell?22:5),0,Math.PI*2);ctx.fill();ctx.stroke();if(shell){ctx.globalAlpha=(1-t)*.42;ctx.fillStyle='#655c4c';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(s.x+Math.cos(i*2.3)*(5+t*13),s.y-5-t*14+Math.sin(i*2.3)*5,4+t*7,0,Math.PI*2);ctx.fill();}}ctx.restore();}
  }
 }
}
return {Effects,trajectory,parts,flight,key};
});
