/* Independent, transactional browser snapshots. These are local backups, not cloud saves. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./saves'));else{let database;try{database=root.indexedDB;}catch{}root.WarDurableSaves=factory(root.WarSaves,database);}})(typeof window==='undefined'?globalThis:window,function(Saves,indexedDB){
'use strict';
function validate(raw){const lib=JSON.parse(raw);if(lib.version!==1||!Array.isArray(lib.slots)||!Array.isArray(lib.trash||[]))throw Error('备份格式无效');for(const s of [...lib.slots,...(lib.trash||[])])Saves.metadata(s.data);return lib;}
function browserBackend(){
 let connection;
 function open(){return connection??=new Promise((resolve,reject)=>{if(!indexedDB)return reject(Error('当前浏览器未开放独立备份存储'));const request=indexedDB.open('great-powers-safety-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('snapshots',{keyPath:'id'});request.onerror=()=>reject(Error('独立备份存储无法打开'));request.onblocked=()=>reject(Error('独立备份存储被其他窗口占用'));request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();connection=null;};resolve(db);};});}
 return {
  async readAll(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),request=tx.objectStore('snapshots').getAll();tx.oncomplete=()=>resolve(request.result);tx.onerror=tx.onabort=()=>reject(Error('独立备份读取失败'));});},
  async writeSnapshot(entry){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),store=tx.objectStore('snapshots'),current=store.get('latest');current.onsuccess=()=>{if(current.result?.digest===entry.digest&&current.result.data===entry.data)return;if(current.result)store.put({...current.result,id:'previous'});store.put({...entry,id:'latest'});};tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('独立备份写入失败；请下载 JSON 文件备份'));});},
  async replaceAll(records){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite'),store=tx.objectStore('snapshots');store.clear();for(const record of records)store.put(record);tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error('独立备份清理失败，尚未彻底删除战役'));});}
 };
}
function create(backend=browserBackend(),clock=()=>Date.now()){
 let queue=Promise.resolve();
 function capture(data){try{validate(data);}catch(err){return Promise.reject(err);}const entry={data,digest:Saves.fingerprint(data),updated:clock()};const next=queue.then(()=>backend.writeSnapshot(entry));queue=next.catch(()=>{});return next;}
 async function list(){await queue;const records=await backend.readAll();return records.filter(x=>{try{return x.digest===Saves.fingerprint(x.data)&&!!validate(x.data);}catch{return false;}}).sort((a,b)=>b.updated-a.updated);}
 function forget(id){const next=queue.then(async()=>{const records=await backend.readAll();for(const record of records){const lib=validate(record.data),removed=[...lib.slots,...(lib.trash||[])].filter(s=>s.id===id);lib.slots=lib.slots.filter(s=>s.id!==id);lib.trash=(lib.trash||[]).filter(s=>s.id!==id);lib.ignoredLegacyDigests=[...new Set([...(lib.ignoredLegacyDigests||[]),...removed.map(s=>Saves.fingerprint(s.data))])];if(lib.activeId===id)lib.activeId=lib.slots[0]?.id||null;record.data=JSON.stringify(lib);record.digest=Saves.fingerprint(record.data);}if(records.length)await backend.replaceAll(records);});queue=next.catch(()=>{});return next;}
 return {capture,list,forget};
}
return {create,validate};
});
