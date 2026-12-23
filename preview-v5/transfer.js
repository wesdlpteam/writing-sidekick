import {getPair,restoreBooks,partnerships,starters} from './books.js';
import {character,fresh,paths} from './progress.js';
import {roster} from './roster.js';
import {teamOnly} from './storage.js';
import {genres} from './mission.js';
import {jpeg,readPages,validPages} from './portfolio.js';
import {thumbnail,MAX_PAGE_CHARS} from '../js/scan.js';

export function fileData(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
const check=ok=>{if(!ok) throw Error('This is not a complete Writing Sidekick backup.')};
const bytes=new TextEncoder();
const signature='WSBOOK1\n';
export async function backup(entries,books,state){
  const records=[],parts=[];
  for(const {id,year,genre,team,date} of entries){
    const pages=await readPages(id);
    const lengths=pages.map(page=>page.size);
    records.push({id,year,genre,team,date,lengths});
    parts.push(...pages);
  }
  const data=bytes.encode(JSON.stringify({records,books:restoreBooks(books),junior:teamOnly(state)}));
  return new Blob([signature,String(data.length).padStart(8,'0'),data,...parts],{type:'application/octet-stream'});
}

export function validInfo(r){
  return r&&typeof r.id==='string'&&/^[a-f0-9-]{36}$/.test(r.id)&&
    Number.isInteger(r.year)&&r.year>=1&&r.year<=6&&typeof r.genre==='string'&&Object.hasOwn(genres,r.genre)&&
    Number.isSafeInteger(r.date)&&r.date>=0&&r.date<8640000000000000&&
    Array.isArray(r.team)&&r.team.length===(r.year<4?2:1)&&r.team.every(([id,n],i)=>
      Number.isInteger(n)&&n>=1&&n<=5&&(r.year<4?character(id)?.kind===(i?'pet':'kid'):!!getPair(id)));
}
export async function inspectBackup(file,existing){
  const head=await file.slice(0,16).text();
  const size=Number(head.slice(8));
  check(head.startsWith(signature)&&Number.isInteger(size)&&size>0&&size<=8000000);
  let offset=16+size;
  const {records,books,junior}=JSON.parse(await file.slice(16,offset).text());
  check(Array.isArray(records)&&records.length<=20000&&books&&junior&&teamOnly(junior));
  const ids=new Set(existing.map(r=>r.id)),items=[];
  for(const record of records){
    check(validInfo(record)&&Array.isArray(record.lengths)&&validPages(record.lengths.length));
    const {id,date,year,genre,team,lengths}=record;
    const pages=[];
    for(const length of lengths){
      check(Number.isInteger(length)&&length>4&&length<=MAX_PAGE_CHARS&&offset+length<=file.size);
      // Detach restored scans from the selected file so moving it cannot break the book.
      const page=new Blob([await file.slice(offset,offset+length).arrayBuffer()],{type:'image/jpeg'});
      offset+=length;
      const first=new Uint8Array(await page.slice(0,2).arrayBuffer());
      const last=new Uint8Array(await page.slice(-2).arrayBuffer());
      check(first[0]===255&&first[1]===216&&last[0]===255&&last[1]===217);
      pages.push(page);
    }
    if(ids.has(id)) continue;
    ids.add(id);
    const thumb=jpeg(await thumbnail(await fileData(pages[0]),240));
    items.push({info:{id,date,year,genre,team:team.map(([key,n])=>[key,n]),count:pages.length,thumb},pages});
  }
  check(offset===file.size);
  return {items,books:restoreBooks(books),junior:teamOnly(junior)};
}

export function mergeProgress(state,books,incoming){
  const junior={...fresh(),...teamOnly(state)};
  if(incoming.books.junior){
    if(!books.junior||Object.values(junior.points).every(n=>n===0)){
      junior.kid=incoming.junior.kid;
      junior.pet=incoming.junior.pet;
    }
    for(const c of roster){
      junior.points[c.id]=Math.min(paths[c.kind][4],Math.max(junior.points[c.id],incoming.junior.points[c.id]));
    }
  }
  const merged=restoreBooks(books);
  merged.junior ||= incoming.books.junior;
  for(const p of partnerships) merged.scores[p.id]=Math.max(merged.scores[p.id],incoming.books.scores[p.id]);
  merged.recruits=[...new Set([...merged.recruits,...incoming.books.recruits])].filter(id=>!starters.includes(getPair(id)));
  merged.current ||= incoming.books.current;
  return {...junior,books:merged};
}
