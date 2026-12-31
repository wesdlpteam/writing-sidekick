import {createIntake} from './intake.js';
import {genreChoices,checkRequest,judgement,validSynonym} from './mission.js';
import {MISSION,XP} from './progress.js';
import {ConnectionError,PageError} from './pages.js';

// Match the classroom app's two public origins. Test pages stay on loopback.
// A locally opened copy or a page served from another host cannot submit.
export function feedbackURL({origin,hostname}){
  if(origin==='https://wesdlpteam.github.io') return 'https://writing-sidekick.vercel.app/api/feedback';
  if(origin==='https://writing-sidekick.vercel.app'||hostname==='127.0.0.1'||hostname==='localhost') return '/api/feedback';
  throw new PageError('Open Writing Sidekick from your school link.');
}

const offline='The internet is off. Your work is still here. Ask your teacher, then try again.';
const noAnswer='That didn’t work this time. Your work is still here. Try again. If it keeps happening, tell your teacher.';
export async function feedback(body,signal){
  signal.throwIfAborted();
  const controller=new AbortController();
  const stop=()=>controller.abort();
  signal.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,180000);
  try{
    const response=await fetch(feedbackURL(location),{
      method:'POST',cache:'no-store',redirect:'error',credentials:'omit',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal
    });
    if(response.status===413) throw new PageError('This page is too large. Crop the photo to the writing and try again.');
    if(response.status===503) throw new PageError('Writing Sidekick is taking a break. Please tell your teacher.');
    const result=await response.json();
    if(!response.ok) throw new PageError(typeof result?.error==='string'?result.error:'Couldn’t check this page. Please try again.');
    return result;
  }catch(error){
    if(error instanceof PageError||signal.aborted) throw error;
    throw new ConnectionError(navigator.onLine===false?offline:noAnswer);
  }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',stop);
  }
}

const cameraIcon='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6.5h4l2-3h6l2 3h4a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 19V8A1.5 1.5 0 0 1 3 6.5Z"/><circle cx="12" cy="13" r="4.2"/></svg>';
const photosIcon='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="3.5" width="20" height="17" rx="3"/><path d="m3 18 5-5 3 3 5-6 6 7"/><circle cx="8" cy="9" r="1.4"/></svg>';
const years=[1,2,3,4,5,6];
function choice(group,value,label,current){
  const name=group==='year'?'Year '+label:label;
  return `<label><input type="radio" name="${group}" aria-label="${name}" value="${value}" ${value===current?'checked':''}>
    <span>${label}</span></label>`;
}
export function welcome({genre,year}={}){
  return `<fieldset class="choices genre"><legend>Text type</legend>
    <div>${genreChoices(year).map(([id,label])=>choice('genre',id,label,genre)).join('')}</div></fieldset>
  <p class="setup-error" role="alert"></p>
  <div class="photo-actions">
    <button type="button" class="primary" data-do="camera">${cameraIcon}Take a photo</button>
    <button type="button" class="secondary" data-do="files">${photosIcon}Choose a photo or PDF</button>
    <input hidden type="file" id="camera" capture="environment" accept="image/*">
    <input hidden type="file" id="files" multiple accept="image/*,application/pdf,.pdf">
  </div>
  <p class="photo-note">Cover your name. Add up to four pages.<br><a href="../privacy.html" target="_blank" rel="noopener">How AI reads your writing</a></p>
  <p class="earn"><span aria-hidden="true">★</span><span>Finish your mission to earn up to <strong>${MISSION*XP} XP</strong>.</span></p>`;
}

export function writingSession(main,ready,discard,reader){
  let selection={},session=null,timer,deadline=0;
  const intake=createIntake(feedback,reader);
  function expire(){
    if(deadline&&Date.now()>=deadline) discard('idle');
  }
  function refresh(){
    if(!session&&!intake.active()) return;
    if(deadline&&Date.now()>=deadline) return discard('idle');
    const timeout=(session?25:10)*60000;
    clearTimeout(timer);
    deadline=Date.now()+timeout;
    timer=setTimeout(expire,timeout+10);
  }
  function cancelTimer(){clearTimeout(timer);deadline=0}
  function clear(){
    cancelTimer();
    session=null;
    selection={year:selection.year};
    intake.close();
    for(const input of main.querySelectorAll('input[type=file]')) input.value='';
  }
  window.addEventListener('pagehide',()=>{if(session||intake.active()) discard()});
  document.addEventListener('visibilitychange',expire);
  for(const type of ['keydown','pointerdown','input','wheel']){
    document.addEventListener(type,refresh,{capture:true,passive:true});
  }
  function configured(){
    if(years.includes(selection.year)&&genreChoices(selection.year).some(([id])=>id===selection.genre)) return true;
    const missing=selection.year?'genre':'year';
    main.querySelector('.setup-error').textContent=selection.year?'Choose a text type first.':
      selection.genre?'Choose your year level first.':'Choose your year level and text type first.';
    main.querySelector('[name="'+missing+'"]').focus();
    return false;
  }
  main.addEventListener('change',event=>{
    const input=event.target;
    if(input.type==='radio'){
      if(input.name!=='genre') return;
      if(input.name==='genre') selection.genre=input.value;
      main.querySelector('.setup-error').textContent='';
    }else if(input.type==='file'){
      const files=Array.from(input.files);
      input.value='';
      if(!files.length||session||intake.active()||!configured()) return;
      intake.open(files,selection,result=>{
        session=result;
        refresh();
        ready();
      },cancelTimer);
      refresh();
    }
  });
  return {
    setYear(year){selection={year}},
    welcome:()=>welcome(selection),clear,
    get mission(){return session?.mission},
    get piece(){return session},
    open(id){
      if(!session&&!intake.active()&&configured()) main.querySelector('#'+id).click();
    },
    review(){if(session) intake.review(session.draft,session.mission.genre)},
    async check(task,attempt,signal){
      if(!validSynonym(attempt)) return {invalid:true,message:'Try one or two words using letters.'};
      if(attempt.toLowerCase()===task.word.toLowerCase()) return {message:'That’s the same word. Think of a different word with the same meaning.'};
      const result=await feedback(checkRequest(task,attempt,session.mission.year),signal);
      return judgement(task,result,attempt);
    }
  };
}
