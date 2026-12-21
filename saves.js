/* Campaign archive. A library write succeeds before the old single-save mirror is touched. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.WarSaves=factory();})(typeof window==='undefined'?globalThis:window,function(){
'use strict';const KEY='great-powers-campaign-library-v1',LEGACY='great-powers-1914-campaign-v1',BACKUP='great-powers-campaign-safety-v1',LIMIT=12;
function metadata(data){let s;try{s=JSON.parse(data);}catch{throw Error('存档不是有效的 JSON');}if(s?.version!==1||!s.countries?.[s.player]||!Number.isInteger(s.day)||s.day<0)throw Error('存档缺少战役信息');const c=s.countries[s.player],date=new Date(Date.parse(s.startDate||'1914-07-01')+s.day*86400000);if(!Number.isFinite(date.getTime()))throw Error('存档日期无效');return {country:s.player,countryName:c.name,flag:c.flag,date:date.toISOString().slice(0,10),day:s.day};}
function fingerprint(data){let hash=2166136261;for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619)>>>0;return data.length.toString(36)+'-'+hash.toString(36);}
// Only the recovery mirror is packed. The main directory, compatibility slot,
// downloads and independent database snapshots remain ordinary JSON.
const PACK_MARK='\uf8ff',PACK_CODEC='lz-window-v1',PACK_THRESHOLD=65536,MAX_PACKED_SOURCE=64*1024*1024;
// Copy matches from a rolling 32K code-unit window; a doubled marker is a literal.
function packMirror(data){
 const last=new Int32Array(65536).fill(-1),parts=[];
 let literal=0,pos=0;
 function hash(i){return (data.charCodeAt(i)*251+data.charCodeAt(i+1)*31+data.charCodeAt(i+2))&65535;}
 function literals(end){if(end>literal)parts.push(data.slice(literal,end).replaceAll(PACK_MARK,PACK_MARK+PACK_MARK));}
 while(pos+5<data.length){
  const h=hash(pos),from=last[h],distance=pos-from;
  last[h]=pos;
  let count=0;
  if(from>=0&&distance<=32767){
   const limit=Math.min(512,data.length-pos);
   while(count<limit&&data.charCodeAt(from+count)===data.charCodeAt(pos+count))count++;
  }
  if(count<6){pos++;continue;}
  literals(pos);
  parts.push(PACK_MARK,String.fromCharCode(256+distance,256+count));
  const end=pos+count;
  for(pos++;pos<end&&pos+2<data.length;pos++)last[hash(pos)]=pos;
  pos=end;literal=end;
 }
 literals(data.length);
 return parts.join('');
}
function unpackMirror(packed,size){
 // Bound expansion before allocating for malformed local storage.
 if(typeof packed!=='string'||!Number.isSafeInteger(size)||size<0||size>MAX_PACKED_SOURCE||size>packed.length*512)throw Error('镜像长度无效');
 const units=new Uint16Array(size);
 let used=0;
 for(let i=0;i<packed.length;){
  if(used>=size)throw Error('镜像超出长度');
  const ch=packed[i++];
  if(ch!==PACK_MARK){units[used++]=ch.charCodeAt(0);continue;}
  if(packed[i]===PACK_MARK){i++;units[used++]=PACK_MARK.charCodeAt(0);continue;}
  const distance=packed.charCodeAt(i++)-256,count=packed.charCodeAt(i++)-256;
  if(!Number.isInteger(count)||distance<1||distance>32767||distance>used||count<6||count>512||used+count>size)throw Error('镜像引用无效');
  for(let j=0;j<count;j++){units[used]=units[used-distance];used++;}
 }
 if(used!==size)throw Error('镜像长度不符');
 const chunks=[];
 for(let i=0;i<size;i+=8192)chunks.push(String.fromCharCode(...units.subarray(i,i+8192)));
 return chunks.join('');
}
function mirrorRecord(raw){
 const digest=fingerprint(raw);
 if(raw.length>=PACK_THRESHOLD&&raw.length<=MAX_PACKED_SOURCE){
  const compact=JSON.stringify({codec:PACK_CODEC,size:raw.length,digest,data:packMirror(raw)});
  if(compact.length<raw.length)return compact;
 }
 return JSON.stringify({data:raw,digest});
}
const storageAlerts={
 quota:{title:'站点存储空间不足',message:'浏览器报告此站点存储空间不足。',next:'备份后再检查站点存储空间。'},
 denied:{title:'站点存储访问受限',message:'浏览器拒绝了此站点的存储请求。',next:'备份后再检查此站点的存储权限。'},
 read:{title:'无法读取存档目录',message:'未能读取浏览器中的存档目录，原因尚未确定。'},
 write:{title:'主存档未能写入',message:'浏览器未能完成主存档写入，原因尚未确定。'},
 verify:{title:'主存档未通过校验',message:'写入后未能读回相同内容，无法确认本次进度已保存。'}
};
function storageFailure(error,fallback){
 let reason=fallback;
 if(['QuotaExceededError','NS_ERROR_DOM_QUOTA_REACHED'].includes(error?.name)||error?.message==='quota')reason='quota';
 else if(['SecurityError','NotAllowedError'].includes(error?.name))reason='denied';
 return Error(storageAlerts[reason].message,{cause:error});
}
function issue(error){
 const message=String(error?.message||error||'');
 if(/另一窗口/.test(message))return {kind:'conflict',title:'保存已暂停 · 另一窗口已更新',label:'窗口冲突 · 点击处理',help:'这是防止旧窗口覆盖新进度的保护。即使另一窗口已关闭，本页仍可能是旧副本。请只用一个窗口继续这场战役；保留本页分支可导出当前内存进度，或另存为独立战役。'};
 const alert=Object.values(storageAlerts).find(item=>item.message===message);
 if(alert)return {kind:'storage',title:alert.title,label:'未保存 · 点击备份',help:'请保留本页，先导出当前内存进度。'+(alert.next||'')};
 if(/空间不足|禁止.*存储|禁止写入|QuotaExceeded|SecurityError/.test(message))return {kind:'storage',title:'浏览器未能写入存档',label:'未保存 · 点击备份',help:'请先导出当前内存进度，保留页面。下载备份后再检查浏览器存储权限和空间；移入回收站不会释放存储字节。'};
 return {kind:'other',title:'本次保存未确认成功',label:'未保存 · 点击处理',help:'请先导出当前内存进度，再按下方具体原因处理。不要把尚未确认保存的页面直接关掉。'};
}
function create(storage,clock=()=>Date.now(),idFactory){let serial=0,recovered=false,backupError='',lastReadPrimary,lastReadLegacy;const loaded=new Map();const newId=()=>idFactory?idFactory():'campaign-'+clock().toString(36)+'-'+(++serial).toString(36)+'-'+Math.random().toString(36).slice(2,7);
 function decode(raw){let lib;try{lib=JSON.parse(raw);if(lib.version!==1||!Array.isArray(lib.slots)||lib.slots.length>LIMIT||new Set(lib.slots.map(x=>x.id)).size!==lib.slots.length||lib.slots.some(x=>typeof x.id!=='string'||typeof x.name!=='string'||typeof x.data!=='string'||!Number.isFinite(x.updated))||lib.trash!==undefined&&(!Array.isArray(lib.trash)||lib.trash.some(x=>typeof x.id!=='string'||typeof x.name!=='string'||typeof x.data!=='string'||!Number.isFinite(x.updated)||!Number.isFinite(x.deletedAt)))||new Set([...lib.slots,...(lib.trash||[])].map(x=>x.id)).size!==lib.slots.length+(lib.trash||[]).length||lib.ignoredLegacyDigests!==undefined&&(!Array.isArray(lib.ignoredLegacyDigests)||lib.ignoredLegacyDigests.some(x=>typeof x!=='string'))||lib.activeId!==null&&!lib.slots.some(x=>x.id===lib.activeId))throw Error();for(const x of [...lib.slots,...(lib.trash||[])])metadata(x.data);return lib;}catch{throw Error('战役档案目录无法读取；原数据已保留，请先导出备份。');}}
 function safety(){
  try{
   const record=JSON.parse(storage.getItem(BACKUP));
   if(!record)return null;
   const raw=record.codec===PACK_CODEC?unpackMirror(record.data,record.size):record.data;
   if(record.digest===fingerprint(raw))return decode(raw);
  }catch{}
  return null;
 }
 function readStorage(key,fallback='read'){try{return storage.getItem(key);}catch(error){throw storageFailure(error,fallback);}}
 function read(){const raw=readStorage(KEY);let lib;recovered=false;
 if(raw){try{lib=decode(raw);}catch(err){lib=safety();if(!lib)throw err;recovered=true;}}
 else{lib=safety();recovered=!!lib;lib??={version:1,activeId:null,slots:[]};}
 lib.trash??=[];lib.ignoredLegacyDigests??=[];
 const legacy=readStorage(LEGACY);if(legacy&&fingerprint(legacy)!==lib.mirrorBeforeDigest&&!lib.ignoredLegacyDigests.includes(fingerprint(legacy))&&![...lib.slots,...lib.trash].some(x=>x.data===legacy)){try{const m=metadata(legacy);let id=raw?'legacy-recovery-'+fingerprint(legacy):'legacy';while(lib.slots.some(x=>x.id===id))id+='-r';lib.slots.push({id,name:raw?'兼容存档 · 待归档':m.countryName+' · 原战役',data:legacy,updated:0});if(!lib.activeId)lib.activeId=id;}catch{}}
 lastReadPrimary=raw;lastReadLegacy=legacy;return lib;}
 function compactDuplicateMirror(primary){
  // A quota failure during the first upgraded save can leave no room for
  // the primary to grow. Repack only a verified exact duplicate of it.
  if(!primary||primary.length<PACK_THRESHOLD)return false;
  try{
   const old=storage.getItem(BACKUP),record=JSON.parse(old);
   if(!record||record.codec||record.data!==primary||record.digest!==fingerprint(primary))return false;
   const compact=mirrorRecord(primary);
   if(compact.length>=old.length||storage.getItem(KEY)!==primary||storage.getItem(BACKUP)!==old)return false;
   storage.setItem(BACKUP,compact);
   return storage.getItem(BACKUP)===compact;
  }catch{return false;}
 }
 function persist(lib,mirror){
  if(lib.slots.length>LIMIT)throw Error('最多保留 12 个战役，请先将不用的战役移入回收站。');
  if(mirror)lib.mirrorBeforeDigest=fingerprint(readStorage(LEGACY)||'');
  const raw=JSON.stringify(lib);
  try{storage.setItem(KEY,raw);}catch(error){
   const failure=storageFailure(error,'write');
   if(failure.message!==storageAlerts.quota.message||!compactDuplicateMirror(lastReadPrimary))throw failure;
   if(readStorage(KEY)!==lastReadPrimary||readStorage(LEGACY)!==lastReadLegacy)throw Error('另一窗口已更新存档，已暂停保存');
   try{storage.setItem(KEY,raw);}catch(retry){throw storageFailure(retry,'write');}
  }
  if(readStorage(KEY,'verify')!==raw)throw Error(storageAlerts.verify.message);
  backupError='';
  try{const backup=mirrorRecord(raw);storage.setItem(BACKUP,backup);if(storage.getItem(BACKUP)!==backup)throw Error();}catch{backupError='主存档已保存，但安全镜像未能写入，请导出文件备份';}
  if(mirror)try{storage.setItem(LEGACY,mirror);}catch{}
  recovered=false;return lib;
 }
 function list(){const lib=read();return lib.slots.map(x=>({...metadata(x.data),id:x.id,name:x.name,updated:x.updated,active:x.id===lib.activeId})).sort((a,b)=>b.updated-a.updated||a.id.localeCompare(b.id));}
 function add(name,data){metadata(data);const lib=read();if(lib.slots.length>=LIMIT)throw Error('最多保留 12 个战役，请先删除不用的档位；回收站可恢复。');const id=newId();lib.slots.push({id,name:String(name||'未命名战役').trim().slice(0,40)||'未命名战役',data,updated:clock()});lib.activeId=id;persist(lib,data);loaded.set(id,data);return id;}
 function update(id,data){const incoming=metadata(data),lib=read(),slot=lib.slots.find(x=>x.id===id);if(!slot)throw Error('当前档位已删除或不存在，自动保存已停止；请先恢复战役或另存为新档位');if(loaded.has(id)&&loaded.get(id)!==slot.data)throw Error('另一窗口已更新此战役，本页停止保存以免覆盖新进度；请导出当前进度或重新读取');const previous=metadata(slot.data);if(incoming.country!==previous.country||incoming.day<previous.day||Date.parse(incoming.date)-incoming.day*86400000!==Date.parse(previous.date)-previous.day*86400000)throw Error('拒绝用较早或不同国家的战役覆盖此档位；请另存为新战役');slot.data=data;slot.updated=clock();lib.activeId=id;persist(lib,data);loaded.set(id,data);return id;}
 function get(id){const lib=read(),slot=lib.slots.find(x=>x.id===id);if(!slot)throw Error('没有找到这个战役存档');if(!loaded.has(id))loaded.set(id,slot.data);return slot.data;}
 function activate(id){const lib=read(),slot=lib.slots.find(x=>x.id===id);if(!slot)throw Error('没有找到这个战役存档');loaded.set(id,slot.data);if(id==='legacy'&&!readStorage(KEY))return slot.data;lib.activeId=id;persist(lib,slot.data);return slot.data;}
 function rename(id,name){const lib=read(),slot=lib.slots.find(x=>x.id===id),value=String(name||'').trim().slice(0,40);if(!slot||!value)throw Error('请输入 1–40 字的存档名');slot.name=value;persist(lib);}
 function remove(id){const lib=read(),slot=lib.slots.find(x=>x.id===id);if(!slot)throw Error('没有找到这个战役存档');lib.slots=lib.slots.filter(x=>x.id!==id);lib.trash.push({...slot,deletedAt:clock()});const digest=fingerprint(slot.data);if(!lib.ignoredLegacyDigests.includes(digest))lib.ignoredLegacyDigests.push(digest);if(lib.activeId===id)lib.activeId=[...lib.slots].sort((a,b)=>b.updated-a.updated)[0]?.id||null;persist(lib,lib.slots.find(x=>x.id===lib.activeId)?.data);return {id,activeId:lib.activeId};}
 function trashList(){return read().trash.map(x=>({...metadata(x.data),id:x.id,name:x.name,updated:x.updated,deletedAt:x.deletedAt})).sort((a,b)=>b.deletedAt-a.deletedAt);}
 function getDeleted(id){const slot=read().trash.find(x=>x.id===id);if(!slot)throw Error('没有找到这个已删除战役');return slot.data;}
 function restore(id){const lib=read(),slot=lib.trash.find(x=>x.id===id);if(!slot)throw Error('没有找到这个已删除战役');if(lib.slots.length>=LIMIT)throw Error('已有 12 个档位，请先腾出一个档位再恢复');lib.trash=lib.trash.filter(x=>x.id!==id);const {deletedAt,...restored}=slot;lib.slots.push(restored);if(!lib.activeId)lib.activeId=id;persist(lib,lib.slots.find(x=>x.id===lib.activeId)?.data);return id;}
 function purge(id){const lib=read(),slot=lib.trash.find(x=>x.id===id);if(!slot)throw Error('没有找到这个已删除战役');lib.trash=lib.trash.filter(x=>x.id!==id);const digest=fingerprint(slot.data);if(!lib.ignoredLegacyDigests.includes(digest))lib.ignoredLegacyDigests.push(digest);persist(lib);return id;}
 function importBackup(raw,validate){let input;try{input=JSON.parse(raw);}catch{throw Error('备份文件无法读取');}if(input.version!==1||!Array.isArray(input.slots)||input.slots.length>LIMIT||input.trash!==undefined&&!Array.isArray(input.trash)||!input.slots.length&&!input.trash?.length)throw Error('战役目录备份格式不兼容');const lib=read(),created=[];for(const [kind,items]of [['slots',input.slots],['trash',input.trash||[]]])for(const x of items){metadata(x.data);if(validate)validate(x.data);if([...lib.slots,...lib.trash].some(y=>y.data===x.data))continue;const id=newId();if(kind==='slots')created.push(id);lib[kind].push({id,name:String(x.name||'恢复的战役').slice(0,40),data:x.data,updated:clock(),...(kind==='trash'?{deletedAt:Number.isFinite(x.deletedAt)?x.deletedAt:clock()}:{} )});if(kind==='trash')lib.ignoredLegacyDigests.push(fingerprint(x.data));}if(lib.slots.length>LIMIT)throw Error('恢复后超过 12 个档位，原档案没有改动');lib.activeId??=created[0]||lib.slots[0]?.id||null;persist(lib,lib.slots.find(x=>x.id===lib.activeId)?.data);return created;}

 return {conflicted:id=>{const slot=read().slots.find(x=>x.id===id);return !!slot&&loaded.has(id)&&loaded.get(id)!==slot.data;},health:()=>({recovered,backupError}),list,add,update,get,activate,rename,remove,trashList,getDeleted,restore,purge,importBackup,backup:()=>{try{return JSON.stringify(read());}catch{return storage.getItem(KEY)||storage.getItem(LEGACY)||'';}}};
}return {create,metadata,fingerprint,issue,KEY,LEGACY,BACKUP,LIMIT};});
