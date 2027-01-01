import {hearIt,text} from './lesson.js';
import {hearPage} from './narration.js';
import {firstLook,firstLookScript,isReady,markLine,pickFirst,stillReading} from './first-look.js';
import {genreName,buildMission} from './mission.js';
import {pitchYearFor} from '../js/feedback-visuals.js';
import {addPages,readPages,rotatePage,moveEarlier,limit,PageError,collectDraft,isUnread,unreadNote} from './pages.js';

const button=(key,label,css='secondary',name='')=>
  `<button type="button" class="${css}" data-action="${key}"${name?' aria-label="'+text(name)+'"':''}>${label}</button>`;

const editCopy=year=>year<=2?'Look at your page. Are these the words you wrote? Fix any that are not. Keep your spelling and full stops the same as in your book.':
  'Compare these words with your page. Fix any reading mistakes, but keep your original spelling and punctuation.';
// The same name the child tapped on the page before.
export const modeLine=(year,genre)=>'Year '+year+' · '+genreName(year,genre);
// The feedback can only talk about an ending if it knows it has seen the whole piece.
const asksWhole=year=>year>=3;
const wholeQuestion='Is that all of your writing?';
const wholeAnswers=[['yes','Yes'],['more','There’s more']];
function wholeChoice(whole,room){
  return `<fieldset class="choices whole"><legend>${wholeQuestion}</legend>
      <div>${wholeAnswers.map(([id,label])=>`<label><input type="radio" name="whole" value="${id}"${id===whole?' checked':''}><span>${label}</span></label>`).join('')}</div></fieldset>
    <div class="more-writing"${whole==='more'?'':' hidden'}><p>${room?'Add your next page, or send this part. ':''}We won’t judge how your writing ends.</p>
      ${room?button('back','Add another page'):''}</div>`;
}
export function beforeSending({year,checked,whole}){
  if(!checked) return year<=2?'Check the words first. Then tick the box.':'Check the words against your page, then tick the box.';
  return asksWhole(year)&&!whole?wholeQuestion+' Tap Yes or There’s more.':'';
}
export const feedbackRequest=({draft,year,pitchYear,genre,whole})=>
  ({transcript:draft,yearLevel:year,pitchYear,genre,...(asksWhole(year)?{complete:whole==='yes'}:{})});

export function editor(pages,{skipUnread=false,year=1,whole=''}={}){
  const entries=pages.map((page,i)=>`<section class="page-edit">
      <details><summary>View photo ${i+1}</summary><img alt="Page ${i+1}" src="${page.image}"></details>
      <label for="copy-${i}">Words on page ${i+1}</label>
      ${page.verified?'':'<p class="guidance">We’re less sure about this page. Check every word.</p>'}
      ${hearIt('data-action="hear-'+i+'"')}
      <textarea id="copy-${i}" data-page="${i}" rows="${pages.length>1?4:6}" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off"></textarea>
      <div class="unread" tabindex="-1"${isUnread(page.copy)&&!skipUnread?'':' hidden'}><p>${unreadNote}</p>${button('skip','Leave it')}</div>
    </section>`).join('');
  return `<p class="guidance">${editCopy(year)}</p>${entries}
    ${asksWhole(year)?wholeChoice(whole,pages.length<limit):''}
    <label class="ack"><input id="reviewed" type="checkbox"><span>${year<=2?'Yes, these are the words I wrote.':'I’ve checked the words against my writing.'}</span></label>
    <p class="guidance">Leave out names and contact details. OpenAI will check your writing and any synonym you type.</p>
    ${button('feedback','Send for feedback','primary')}
    ${button('back','Back to photos','link')}`;
}

export function photos(pages){
  const cards=pages.map((page,i)=>`<figure class="page-preview">
      <img alt="Page ${i+1}" src="${page.image}">
      <figcaption>Page ${i+1}</figcaption>
      <div class="page-actions">
        ${button('rotate-'+i,'Rotate','secondary','Rotate page '+(i+1))}
        ${i?button('earlier-'+i,'Move earlier','secondary','Move earlier, page '+(i+1)):''}
        ${button('remove-'+i,'Remove','link','Remove page '+(i+1))}
      </div></figure>`).join('');
  const unread=pages.filter(page=>page.copy===undefined).length,room=limit-pages.length;
  return `${cards?'<div class="page-grid">'+cards+'</div>':''}
      ${!room?'':
        `<p>${pages.length?'You can add '+room+' more '+(room===1?'page':'pages')+' if you need to.':'Add up to four pages. Cover your name and keep faces out of the photo.'}</p>
        <div class="source-row">${button('camera',pages.length?'Take another photo':'Take a photo')}${button('files','Choose a photo or PDF')}</div>
        <input hidden id="more-camera" type="file" accept="image/*" capture="environment">
        <input hidden id="more-files" type="file" accept="image/*,application/pdf,.pdf" multiple>`}
      ${!pages.length?'':!unread?button('resume','Return to my words','primary'):
        `<p class="guidance">Check that names and faces are covered. With your teacher’s permission, send ${unread===1?'this page':'these pages'} to OpenAI to read the words.</p>
        ${button('read',unread===1?'Send and read my page':'Send and read my pages','primary')}`}
      ${button('close','Back to my book','link')}`;
}

export function createIntake(feedback,reader){
  const dialog=document.querySelector('[data-intake]');
  const find=selector=>dialog.querySelector(selector);
  let pages=[],year,genre,step='',ready,cancel,request,checked=false,whole='',skipUnread=false,previous,pick='',held;
  const active=()=>!!step;
  const titles={pages:'Check your photos',check:'Check the words',clear:'Discard this draft?',reading:'My writing',first:'Your turn first'};

  function display(body,focus,subtitle=modeLine(year,genre)){
    reader.stop(dialog);
    dialog.innerHTML=`<div class="heading"><h2 id="intake-title">${titles[step]}</h2>${button('close',!request?'Close':step==='first'?'Go back':'Stop')}</div>
      <small class="mode">${text(subtitle)}</small><div class="intake-body">${body}</div>
      <p class="intake-status" role="status" tabindex="-1"></p>`;
    if(!dialog.open) dialog.showModal();
    if(step==='check'&&!request){
      pages.forEach((p,i)=>{find('#copy-'+i).value=p.copy});
      find('#reviewed').checked=checked;
    }
    dialog.scrollTop=0;
    (focus&&find(focus)||find('[data-action=close]')).focus({preventScroll:true});
  }
  function draw(focus){
    if(step==='first') return display(firstLook({year,pick,ready:!!held}),focus);
    display(step==='check'?editor(pages,{skipUnread,year,whole}):photos(pages),focus);
  }
  function status(message,alert=false){
    const el=find('.intake-status');
    if(!el) return;
    el.textContent=message;
    el.classList.toggle('problem',alert);
    if(alert){
      el.focus();
      el.scrollIntoView({block:'nearest'});
    }
  }
  const abort=()=>{request?.abort();request=null};
  function close(){
    abort();
    reader.stop(dialog);
    step='';
    pages=[];
    year=genre=ready=cancel=previous=held=null;
    checked=skipUnread=false;
    whole=pick='';
    for(const field of dialog.querySelectorAll('textarea,input[type=file]')) field.value='';
    if(dialog.open) dialog.close();
    dialog.replaceChildren();
  }
  function cancelIntake(){
    const onCancel=cancel;
    close();
    reader.forget();
    onCancel?.();
  }
  function changeStep(next,focus){
    step=next;
    checked=skipUnread=false;
    // Different pages need a fresh pick.
    whole=pick='';
    draw(focus);
  }
  function open(files,selection,onReady,onCancel){
    close();
    ready=onReady;
    cancel=onCancel;
    ({year,genre}=selection);
    step='pages';
    add(files);
  }
  function review(draft,context){
    close();
    step='reading';
    display('<p class="draft"></p>'+button('close','Back to my mission','primary'),null,context);
    find('.draft').textContent=draft;
  }
  // A cancelled response must never reopen a cleared page or award XP.
  async function run(message,work,apply){
    const task=request=new AbortController();
    if(step==='first') draw();
    else display('<div class="waiting" aria-hidden="true"></div>');
    status(message);
    let result;
    try{
      result=await work(task.signal);
    }catch(error){
      if(request!==task||task.signal.aborted) return;
      request=null;
      if(step==='first') step='check';
      draw();
      status(error instanceof PageError?error.message:'Couldn’t finish that step. Check the file or connection and try again.',true);
      return;
    }
    if(request!==task||task.signal.aborted) return;
    request=null;
    apply(result);
  }
  function add(files){
    return run('Preparing your pages on this device…',signal=>addPages(files,limit-pages.length,signal),added=>{
      pages.push(...added);
      changeStep('pages');
    });
  }
  dialog.addEventListener('change',event=>{
    const el=event.target;
    if(el.type==='file'&&el.files?.length&&!request){
      const files=Array.from(el.files);
      el.value='';
      return add(files);
    }
    if(el.id==='reviewed') checked=el.checked;
    if(el.name==='pick'){
      pick=el.value;
      reader.stop(dialog);
      find('.find-spot').textContent=markLine(year,pick);
      return status(held?isReady:stillReading);
    }
    if(el.name==='whole'){
      whole=el.value;
      find('.more-writing').hidden=whole!=='more';
    }
    status('');
  });
  dialog.addEventListener('input',event=>{
    if(event.target.dataset.page===undefined) return;
    reader.stop(dialog);
    pages[Number(event.target.dataset.page)].copy=event.target.value;
    event.target.closest('.page-edit').querySelector('.unread').toggleAttribute('hidden',skipUnread||!isUnread(event.target.value));
    checked=find('#reviewed').checked=false;
    status('');
  });
  function dismiss(){
    if(request){abort();if(step==='first')step='check';draw();status(pages.length?'Stopped. Your pages are still here.':'Stopped. You can choose another photo.');return}
    if(step==='clear'){step=previous;draw();if(held)status(isReady);return}
    if(step!=='reading'&&pages.length){
      previous=step;
      step='clear';
      display('<p>Your photos and any changes to the words will be cleared.</p>'+
        button('keep','Keep working','primary')+button('discard','Discard draft'));
      return;
    }
    cancelIntake();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  dialog.addEventListener('click',event=>{
    const cmd=event.target.closest('button')?.dataset.action;
    if(!cmd) return;
    if(cmd==='close'||cmd==='keep') return dismiss();
    if(cmd==='hearfirst') return reader.play(event.target.closest('button'),firstLookScript(year,pick));
    if(request) return;
    if(cmd==='see'){
      if(!pick){
        status(pickFirst,true);
        return find('[name=pick]').focus();
      }
      const done=ready,result={...held,pick};
      close();
      return done(result);
    }
    if(cmd==='discard') return cancelIntake();
    if(cmd==='camera'||cmd==='files') return find('#more-'+cmd).click();
    if(cmd==='back') return changeStep('pages');
    if(cmd==='resume') return changeStep('check');
    const [op,num]=cmd.split('-'),i=Number(num);
    if(op==='hear'){
      const script=hearPage(pages[i]);
      return script.lines.length?reader.play(event.target.closest('button'),script):find('#copy-'+i).focus();
    }
    if(op==='remove'){
      pages.splice(i,1);
      reader.forget();
      return pages.length?changeStep('pages'):cancelIntake();
    }
    if(op==='earlier'){
      const to=moveEarlier(pages,i),spot='[data-action='+(to?'earlier-':'rotate-')+to+']';
      changeStep('pages',spot);
      return find(spot).closest('figure').scrollIntoView({block:'nearest'});
    }
    if(op==='rotate') return run('Turning the page…',()=>rotatePage(pages[i]),result=>{
      pages[i]=result;
      changeStep('pages');
    });
    if(cmd==='read'){
      const mine=pages;
      return run('Reading the pages…',signal=>readPages(mine,year,feedback,signal,status,(i,page)=>{mine[i]=page}),result=>{
        pages=result;
        changeStep('check');
      });
    }
    if(cmd==='skip') skipUnread=true;
    if(cmd==='feedback'||cmd==='skip'){
      const unread=find('.unread:not([hidden])');
      if(unread&&!skipUnread){
        unread.focus();
        return unread.scrollIntoView({block:'center'});
      }
      let draft;
      try{draft=collectDraft(pages,{allowUnclear:skipUnread})}catch(error){return status(error.message,true)}
      const missing=beforeSending({year,checked,whole});
      if(missing) return status(missing,true);
      const pitchYear=pitchYearFor(pages.map(p=>p.pitch),year);
      step='first';
      return run(stillReading,async signal=>{
        const data=await feedback(feedbackRequest({draft,year,pitchYear,genre,whole}),signal);
        const mission=buildMission(data,{draft,year,genre});
        if(!mission) throw new PageError('We couldn’t find an activity for this piece. Check the words or ask your teacher for help.');
        return {mission,draft,genre,images:pages.map(p=>p.image)};
      },result=>{
        // The page stays as it is, so a student can finish reading and picking.
        held=result;
        find('.waiting').hidden=true;
        find('[data-action=see]').hidden=false;
        find('[data-action=close]').textContent='Close';
        status(isReady);
      });
    }
  });
  return {open,review,close,active};
}
