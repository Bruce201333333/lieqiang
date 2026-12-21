/* Each historical route has its own slot, revision and safety mirror.
 * The complete game (including the reward ledger) is one atomic storage value.
 * No sandbox archive, compatibility save or migration is read or written here. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WarHistoricalSaves=factory();})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const KEY='great-powers-history-france-v1',BACKUP='great-powers-history-france-safety-v1',ROUTE='france-west';
const defaultSlot={KEY,BACKUP,country:'FR',saveRoute:ROUTE};
let serial=0;
function fingerprint(data){let hash=2166136261;for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619)>>>0;return data.length.toString(36)+'-'+hash.toString(36);}
function metadata(data,slot=defaultSlot){
 let s;try{if(typeof data!=='string')throw Error();s=JSON.parse(data);}catch{throw Error('历史战役存档不是有效的 JSON');}
 const h=s?.historical;
 if(s?.version!==1||s.player!==slot.country||!s.countries?.[slot.country]||!Number.isInteger(s.day)||s.day<0||!h||h.route!==slot.saveRoute||!Number.isInteger(h.stage)||h.stage<0||!['briefing','active','won','lost'].includes(h.phase))throw Error('历史战役存档与所选国家路线不符');
 return {country:s.player,route:h.route,stage:h.stage,phase:h.phase,day:s.day};
}
function create(storage,validate,slot=defaultSlot){
 const {KEY,BACKUP,saveRoute}=slot;
 // Capture the empty slot too: two newly opened pages must not both become its owner.
 let baseline=storage.getItem(KEY),loaded=baseline===null&&storage.getItem(BACKUP)===null,recovered=false,backupError='';
 function check(data){metadata(data,slot);if(validate&&validate(data)===false)throw Error('历史战役存档校验失败');return data;}
 function decode(raw){
  const value=JSON.parse(raw);
  if(!value||value.version!==1||value.route!==saveRoute||typeof value.revision!=='string'||!value.revision||typeof value.data!=='string'||value.digest!==fingerprint(value.data))throw Error('历史战役存档校验失败');
  return check(value.data);
 }
 function snapshot(){
  const raw=storage.getItem(KEY);
  if(raw!==null){try{return {raw,data:decode(raw),recovered:false};}catch{}}
  const backupRaw=storage.getItem(BACKUP);
  if(backupRaw!==null){try{return {raw,data:decode(backupRaw),recovered:true};}catch{}}
  if(raw!==null||backupRaw!==null)throw Error('历史战役与安全镜像无法读取；原数据已保留，请勿覆盖');
  return {raw,data:null,recovered:false};
 }
 function read(){const value=snapshot();baseline=value.raw;loaded=true;recovered=value.recovered;return value.data;}
 // Rendering a hub or exporting a backup must never authorize a stale page to save.
 function peek(){return snapshot().data;}
 function save(data){
  check(data);
  if(!loaded)throw Error('请先继续读取已有历史战役，原存档尚未改动');
  if(storage.getItem(KEY)!==baseline)throw Error('另一窗口已更新历史战役，本页停止保存；请导出当前进度或重新读取');
  const revision=Date.now().toString(36)+'-'+(++serial).toString(36)+'-'+Math.random().toString(36).slice(2),raw=JSON.stringify({version:1,route:saveRoute,revision,data,digest:fingerprint(data)});
  try{storage.setItem(KEY,raw);}catch{throw Error('历史战役未保存：浏览器存储空间不足或禁止写入，原存档已保留；请导出当前进度');}
  // Do not restore baseline on a mismatch: that could overwrite another page's save.
  if(storage.getItem(KEY)!==raw)throw Error('历史战役写入后校验失败，未确认保存成功；请导出当前进度');
  baseline=raw;recovered=false;backupError='';
  try{storage.setItem(BACKUP,raw);if(storage.getItem(BACKUP)!==raw)throw Error();}catch{backupError='历史战役主存档已保存，但安全镜像未能写入，请导出文件备份';}
  return {saved:true,recovered,backupError};
 }
 return {read,peek,save,backup:peek,health:()=>({recovered,backupError})};
}
return {create,metadata,KEY,BACKUP};
});
