/* One turntable, independent of both effects switches and all campaign saves. */
(()=>{
'use strict';
const tracks=[
 ['dusk','暮色下的列强','主菜单','1:43'],
 ['danube','多瑙河的清晨','和平建设','1:32'],
 ['letters','寄自前线','战前电报','1:34'],
 ['rail','铁轨上的雷声','交战','1:45'],
 ['bells','凯旋钟声','胜利','1:09']
];
const sequences={home:[0,1,2],peace:[1,0,2],brief:[2,0],war:[3,0,3,2],won:[4,0,1],lost:[2,0]};
const base=new URL('assets/music/',document.currentScript.src),key='great-powers-score-v1';
const files=tracks.map(([id])=>new URL(id+'.mp3',base).href);
const localPreview=['localhost','127.0.0.1','[::1]'].includes(base.hostname);
let enabled=true,volume=26,fixed=null;
try{
 const pref=JSON.parse(localStorage.getItem(key));
 if(pref?.enabled===false)enabled=false;
 if(Number.isInteger(pref?.volume))volume=Math.max(0,Math.min(100,pref.volume));
 if(Number.isInteger(pref?.fixed)&&tracks[pref.fixed])fixed=pref.fixed;
}catch{}
function remember(){try{localStorage.setItem(key,JSON.stringify({enabled,volume,fixed}));}catch{}}
let scene='home',index=0,current=-1,unlocked=false,fade=0,level=0,epoch=0,blocked=false,failed=false,hidden=false;
const song=new Audio();
song.preload='none';
// Keep the five compressed recordings for this document's lifetime. Never put
// audio in save storage. A direct media URL still works while a copy is pending.
const copies=new Map();
let preparing=false;
async function prepareMusic(){
 if(preparing||copies.size===tracks.length||navigator.connection?.saveData||
    !/^https?:$/.test(base.protocol)||!URL.createObjectURL)return;
 preparing=true;
 try{
  const first=wanted();
  for(let offset=0;offset<files.length&&enabled;offset++){
   const n=(first+offset)%files.length;
   if(copies.has(n))continue;
   try{
    const res=await fetch(files[n],{priority:'low'});
    if(res.status!==200)continue;
    const audio=await res.blob();
    if(audio.size&&audio.type.startsWith('audio/'))copies.set(n,URL.createObjectURL(audio));
   }catch{ /* A missing recording must not prevent the others from loading. */ }
  }
 }finally{preparing=false;}
}
// A local preview server can be stopped while the title screen stays open.
if(localPreview)window.addEventListener('load',prepareMusic,{once:true});
function wanted(){return fixed??sequences[scene][index];}
function audible(){return enabled&&unlocked&&!hidden&&!document.hidden;}
function gain(x){level=x;song.volume=x*volume/100;}
function ramp(target,ms,then){
 cancelAnimationFrame(fade);
 const from=level,since=performance.now();
 function frame(now){
  const f=Math.min(1,Math.max(0,(now-since)/ms));gain(from+(target-from)*f);
  if(f<1)fade=requestAnimationFrame(frame);else{fade=0;then?.();}
 }
 fade=requestAnimationFrame(frame);
}
function sync(){
 const token=++epoch;
 cancelAnimationFrame(fade);
 if(!audible()){song.pause();gain(0);paint();return;}
 const next=wanted();
 function play(){
  if(token!==epoch||!audible())return;
  if(current!==next||failed){
   current=next;gain(0);song.src=copies.get(next)||files[next];
  }
  failed=false;blocked=false;
  song.play().then(()=>{
   if(token===epoch&&audible()){ramp(1,750);paint();prepareMusic();}
  }).catch(e=>{
   if(token!==epoch)return;
   blocked=e.name==='NotAllowedError';failed=!blocked;paint();
  });
  paint();
 }
 if(current!==next&&!song.paused&&level>0)ramp(0,550,play);else play();
}
function setScene(name){
 if(scene===name||!sequences[name])return;
 scene=name;index=0;
 if(fixed===null)sync();
}
song.addEventListener('ended',()=>{
 if(fixed===null)index=(index+1)%sequences[scene].length;
 song.currentTime=0;gain(0);sync();
});
song.addEventListener('error',()=>{
 if(!song.error)return;
 failed=true;
 const copy=copies.get(current);
 if(copy&&song.src===copy){
  URL.revokeObjectURL(copy);
  copies.delete(current);
 }
 // Try the other source once if the background copy finished mid-stream
 // or the browser refused the in-memory URL.
 if(copy&&audible()&&current===wanted())sync();else paint();
});
window.addEventListener('online',()=>{
 if(failed&&audible())sync();
 if(localPreview||audible())prepareMusic();
});
function unlock(){
 if(!unlocked||blocked){unlocked=true;sync();}
}
document.addEventListener('click',unlock,true);
document.addEventListener('keydown',e=>{if(!e.repeat)unlock();},true);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{hidden=true;sync();});
window.addEventListener('pageshow',()=>{hidden=false;sync();});
const desk=document.createElement('dialog');
desk.className='gramophone';
desk.setAttribute('aria-labelledby','recordTitle');
desk.innerHTML=`<header><h2 id="recordTitle">战地留声机</h2><button data-key="close" aria-label="关闭留声机">×</button></header>
 <section class="record-deck"><div class="record-vinyl" aria-hidden="true"><span>列 强</span></div>
 <div class="record-meta"><small role="status"></small><h3></h3><div class="record-controls">
 <button data-key="prev" aria-label="上一首">◀◀</button><button data-key="play"></button><button data-key="next" aria-label="下一首">▶▶</button>
 </div></div></section>
 <div class="record-mix"><label>音量 <input type="range" aria-label="音乐音量" min="0" max="100" value="${volume}"><output></output></label>
 <button data-key="auto">随战局切换</button></div>
 <div class="record-list">${tracks.map(([,title,usage,time],n)=>`<button data-index="${n}"><span>0${n+1}</span><strong>${title}</strong><small>${usage}</small><time>${time}</time></button>`).join('')}</div>
 <p>点选曲目可单曲循环。关闭留声机面板后继续播放，音效单独设置。</p>`;
document.body.append(desk);
const el=selector=>desk.querySelector(selector);
function paint(){
 const playing=audible()&&!song.paused&&song.readyState>=2&&!failed&&!blocked;
 document.querySelectorAll('[data-music]').forEach(btn=>{
  btn.classList.toggle('has-music',playing);
  btn.title=(playing?'正在播放 · '+tracks[current][1]:'音乐设置')+' · 战地留声机';
 });
 if(!desk.open)return;
 desk.classList.toggle('spinning',playing);
 const errorText=!navigator.onLine?'已离线 · 联网后重试':localPreview?'载入失败 · 请检查本地预览连接':'载入失败 · 请检查网络或换曲';
 el('.record-meta small').textContent=!enabled?'音乐已暂停':failed?errorText:blocked?'点播放以继续':audible()&&!playing?'正在载入…':fixed!==null?'单曲循环':'随战局切换';
 el('h3').textContent=tracks[wanted()][1];
 el('[data-key=play]').textContent=failed?'重试':enabled&&!blocked?'暂停':'播放';
 el('[data-key=auto]').setAttribute('aria-pressed',String(fixed===null));
 el('output').textContent=volume+'%';
 desk.querySelectorAll('[data-index]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.index===wanted())));
}
function open(){
 if(desk.open)return;
 window.dispatchEvent(new Event('music-desk'));
 desk.showModal();paint();
}
desk.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!btn){
  const r=desk.getBoundingClientRect();
  if(e.target===desk&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))desk.close();
  return;
 }
 const k=btn.dataset.key;
 if(k==='close'){desk.close();return;}
 if(k==='play')enabled=!enabled||failed||blocked;
 else{
  fixed=k==='auto'?null:k==='next'||k==='prev'?(wanted()+(k==='next'?1:tracks.length-1))%tracks.length:+btn.dataset.index;
  enabled=true;index=0;
 }
 remember();sync();
});
el('input').addEventListener('input',e=>{volume=+e.target.value;gain(level);remember();paint();});
desk.addEventListener('keydown',e=>e.stopPropagation());
document.addEventListener('click',e=>{if(e.target.closest('[data-music]'))open();});
window.WarMusic={open,setScene,sync,paint};
})();
