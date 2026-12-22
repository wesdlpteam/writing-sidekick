import {prepareScan,MAX_PAGE_CHARS,thumbnail,rotateBy,SCAN_MAX_EDGE} from '../js/scan.js';
import {isPdf,pdfPageCanvases} from '../js/pdf-pages.js';
import {reflowTranscript} from '../js/transcript.js';

export class PageError extends Error {}
export const limit=2;
const tooMany=()=>new PageError('Choose up to two pages in total. No new pages were added.');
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

export async function readPages(pages,yearLevel,feedback,signal,progress){
  const result=[];
  for(const page of pages){
    if(signal.aborted) throw Error();
    progress('Reading page '+(result.length+1)+' of '+pages.length+'…');
    if(page.copy!==undefined){result.push(page);continue}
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
    result.push({...page,image,...pageReading(data)});
  }
  return result;
}

export const isUnread=copy=>/\[unclear\]/i.test(copy||'');
export const unreadNote='We couldn’t read a word on this page. Look for [unclear]. Type the word, or leave it and we’ll skip it.';

export function collectDraft(pages,{allowUnclear=false}={}){
  if(!pages.length||pages.some(p=>!p.copy?.trim())) throw new PageError('Check each page has some writing.');
  const draft=pages.map(p=>p.copy.trim()).join('\n\n');
  if(isUnread(draft)&&!allowUnclear) throw new PageError(unreadNote);
  if(draft.length>20000) throw new PageError('Use a shorter section of up to 20,000 characters.');
  return draft;
}
