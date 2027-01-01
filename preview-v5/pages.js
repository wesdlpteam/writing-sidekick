import {prepareScan,MAX_PAGE_CHARS,thumbnail,rotateBy,SCAN_MAX_EDGE} from '../js/scan.js';
import {isPdf,pdfPageCanvases} from '../js/pdf-pages.js';
import {reflowTranscript} from '../js/transcript.js';

export class PageError extends Error {}
// Nothing is wrong with the page itself, so no page is named.
export class ConnectionError extends PageError {}
export const limit=4;
export const pagesSaved=count=>count===1?'1 page':count+' pages';
const tooMany=()=>new PageError('Choose up to four pages in total. No new pages were added.');
const fit=src=>{
  if(!src || src.length>MAX_PAGE_CHARS) throw new PageError('This page is too large. Crop it to the writing and try again.');
  return src;
};
export async function addPages(files,room,signal){
  if(files.length>room) throw tooMany();
  const added=[];
  for(const file of files){
    if(signal.aborted) throw Error();
    if(added.length>=room) throw tooMany();
    let inputs=[file];
    if(isPdf(file)){
      const pdf=await pdfPageCanvases(file,{maxPages:room-added.length,targetEdge:SCAN_MAX_EDGE});
      if(pdf.totalPages>room-added.length) throw tooMany();
      inputs=pdf.canvases;
    }else if(!file.type.startsWith('image/')||file.type==='image/svg+xml'){
      throw new PageError('Choose a photo or a PDF.');
    }
    for(const input of inputs){
      if(signal.aborted) throw Error();
      const {dataUrl}=await prepareScan(input);
      added.push({image:fit(dataUrl)});
    }
  }
  return added;
}
export async function rotatePage(page){
  return {...page,image:fit(await rotateBy(page.image,90)),manual:true};
}

export function pageReading(result){
  const copy=reflowTranscript(typeof result?.transcript==='string'?result.transcript:'').trim();
  if(!copy) throw new PageError('No writing found. Try a clearer photo of the whole page.');
  return {copy,verified:result.verification==='checked',pitch:result.pitchYear};
}

// Swaps a page with the one before it, and says where it went.
export function moveEarlier(pages,i){
  if(i<1) return 0;
  [pages[i-1],pages[i]]=[pages[i],pages[i-1]];
  return i-1;
}

async function readPage(page,yearLevel,feedback,signal){
  let image=page.image;
  if(!page.manual){
    try{
      const orientation={image:await thumbnail(image)};
      const {rotate}=await feedback({yearLevel,orientation},signal);
      if([90,180,270].includes(rotate)) image=fit(await rotateBy(image,rotate));
    }catch{
      if(signal.aborted) throw Error();
      // Orientation is optional. The writer still checks the original.
    }
  }
  const data=await feedback({images:[image],yearLevel},signal);
  if(signal.aborted) throw Error();
  return {...page,image,...pageReading(data)};
}

// Two pages at a time, so four pages take about as long as two did. Each page is
// handed to `keep` as it arrives: a page that was read is never paid for twice.
export async function readPages(pages,yearLevel,feedback,signal,progress,keep=()=>{}){
  const result=[...pages];
  let next=0,done=0,failed;
  const report=()=>{if(done<pages.length) progress(pages.length>1?'Reading your pages… '+done+' of '+pages.length+' done':'Reading your page…')};
  async function reader(){
    while(next<pages.length&&!failed&&!signal.aborted){
      const i=next++;
      if(pages[i].copy===undefined){
        try{
          result[i]=await readPage(pages[i],yearLevel,feedback,signal);
          keep(i,result[i]);
        }catch(error){
          failed??=pages.length>1&&error instanceof PageError&&!(error instanceof ConnectionError)?new PageError('Page '+(i+1)+': '+error.message):error;
          return;
        }
      }
      done++;
      report();
    }
  }
  report();
  await Promise.all([reader(),reader()]);
  if(failed||signal.aborted) throw failed||Error();
  return result;
}

export const isUnread=copy=>/\[unclear\]/i.test(copy||'');
export const unreadNote='We couldn’t read a word on this page. Look for [unclear]. Type the word, or leave it and we’ll skip it.';

export function collectDraft(pages,{allowUnclear=false}={}){
  const empty=pages.findIndex(p=>!p.copy?.trim());
  if(!pages.length||empty>=0) throw new PageError(pages.length>1?'Page '+(empty+1)+' is empty. Type the words from that page, or go back to your photos and remove it.':
    'The box is empty. Type the words from your page.');
  // A sentence that runs over the page carries on. It is not a new paragraph.
  const draft=pages.map(p=>p.copy.trim()).reduce((all,copy)=>all+(/[.!?…]["'”’)]*$/.test(all)?'\n\n':'\n')+copy);
  if(isUnread(draft)&&!allowUnclear) throw new PageError(unreadNote);
  if(draft.length>20000) throw new PageError('Use a shorter section of up to 20,000 characters.');
  return draft;
}
