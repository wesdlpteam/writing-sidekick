import {thumbnail} from '../js/scan.js';
import {limit} from './pages.js';
import {active,level} from './books.js';
import {stage,team} from './progress.js';

export function snapshot(books,state,genre){
  const pair=active(books);
  return {id:crypto.randomUUID(),date:Date.now(),year:books.year,genre,
    team:pair?[[pair.id,level(books,pair)]]:team(state).map(c=>[c.id,stage(state,c)])};
}

export function jpeg(url){
  const prefix='data:image/jpeg;base64,';
  if(!url.startsWith(prefix)) throw Error('Expected a scanned page');
  const raw=atob(url.slice(prefix.length));
  return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:'image/jpeg'});
}

export const validPages=count=>Number.isInteger(count)&&count>=1&&count<=limit;
export async function prepareEntry(info,images){
  if(!validPages(images.length)) throw Error('Missing page');
  const thumb=jpeg(await thumbnail(images[0],240));
  return {info:{...info,count:images.length,thumb},pages:images.map(jpeg)};
}

// The index only loads small thumbnails. The scans are fetched one piece at a time.
function transaction(mode,run){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('ws_writing_pages_v1',1);
    request.onupgradeneeded=()=>{
      for(const name of ['entries','scans']) request.result.createObjectStore(name);
    };
    request.onblocked=request.onerror=()=>reject(new Error('Storage unavailable'));
    request.onsuccess=()=>{
      const db=request.result;
      let tx,result;
      try{
        tx=db.transaction(['entries','scans'],mode);
        tx.oncomplete=()=>resolve(result?.result);
        tx.onabort=()=>reject(tx.error||new Error('Interrupted'));
        result=run(tx.objectStore('entries'),tx.objectStore('scans'));
      }catch(error){tx?.abort();reject(error)}
      finally{db.close()}
    };
  });
}
export const listEntries=()=>transaction('readonly',entries=>entries.getAll());
export const readPages=id=>transaction('readonly',(_,scans)=>scans.get(id));
export const removeEntry=id=>transaction('readwrite',(entries,scans)=>{
  entries.delete(id);scans.delete(id);
});
export const clearEntries=()=>transaction('readwrite',(entries,scans)=>{
  entries.clear();scans.clear();
});
export function addEntries(items){
  return transaction('readwrite',(entries,scans)=>{
    for(const {info,pages} of items){
      entries.add(info,info.id);
      scans.add(pages,info.id);
    }
  });
}
