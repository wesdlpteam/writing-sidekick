import {pickVoice,sentencesOf} from '../js/speech.js';

const key='writing-adventure-reader-v1';
export function preferences(value) {
  return {device:value?.device===true,slow:value?.slow===true};
}
function localVoice(){
  if(!window.SpeechSynthesisUtterance) return null;
  return pickVoice(window.speechSynthesis?.getVoices().filter(v=>v.localService===true));
}

const noVoice='This iPad has no English voice yet. Ask a friend or your teacher to read it with you.';

// Personalised instructions stay on the device. Only the app's fixed
// prompts have pre-recorded audio, never a student's own sentences.
export function createReader(){
  let settings=preferences(),current;
  try{settings=preferences(JSON.parse(localStorage.getItem(key)))}catch{}
  const set=(field)=>{
    stop();
    if(field!=='slow'&&field!=='device') return;
    settings[field]=!settings[field];
    try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
  };
  const options=()=>{
    const installed=localVoice();
    const region=installed?.lang?.replace('_','-').split('-')[1]?.toUpperCase();
    const device=region?'Device · '+region:installed?'Device voice':'Unavailable';
    return {voice:device,pace:settings.slow?'Slower':'Normal'};
  };
  function stop(scope){
    if(!current||(scope&&!scope.contains(current.button))) return;
    const job=current;
    current=null;
    job.lit?.removeAttribute('data-reading');
    if(job.player){
      job.player.onended=job.player.onerror=job.player.onplaying=job.player.ontimeupdate=null;
      job.player.pause();
      job.player.removeAttribute('src');
      job.player.load();
    }
    if(job.utterances) window.speechSynthesis?.cancel();
    job.button.textContent=job.label;
    job.button.ariaLabel=job.ariaLabel;
    job.button.removeAttribute('data-speaking');
  }
  function play(button,clip,card){
    const restart=current?.button===button;
    stop();
    if(restart) return;
    const region=button.closest('dialog,main');
    // A message beside the button is easier to find than one at the top of the page.
    const beside=button.nextElementSibling;
    const note=beside?.matches('.voice-note')?beside:region.querySelector('.voice-note');
    note.textContent='';
    const job=current={button,label:button.textContent,ariaLabel:button.ariaLabel};
    const active=()=>current===job;
    const done=()=>{if(active()) stop()};
    const parts=clip.lines.flatMap((line,index)=>sentencesOf(line).map(text=>({text,index})));
    function pointTo(index){
      if(!active()) return;
      const target=clip.targets?.[index];
      const selector='[data-read="'+target+'"]';
      const next=target?(card?.querySelector(selector)||region.querySelector(selector)):null;
      if(job.lit===next) return;
      job.lit?.removeAttribute('data-reading');
      job.lit=next;
      job.lit?.setAttribute('data-reading','');
    }
    const label=value=>{
      button.textContent=value;
      button.ariaLabel='Stop';
      button.dataset.speaking='true';
    };
    label('■ Stop');
    function failed(message){
      if(!active()) return;
      stop();
      note.textContent=typeof message==='string'?message:'Audio unavailable. Check the English voices on this device.';
    }
    function device(){
      if(!active()||job.utterances) return;
      const voice=localVoice();
      if(!voice) return failed(noVoice);
      if(!parts.length) return failed();
      label('■ Stop');
      const remaining=parts;
      let left=remaining.length;
      job.utterances=remaining.map(part=>{
        const speech=new window.SpeechSynthesisUtterance(part.text);
        speech.onstart=()=>pointTo(part.index);
        speech.voice=voice;
        speech.lang=voice.lang;
        speech.rate=settings.slow ? .74 : .90;
        speech.onend=()=>{if(--left===0) done()};
        speech.onerror=failed;
        return speech;
      });
      try{
        for(const speech of job.utterances) if(active()) window.speechSynthesis.speak(speech);
      }catch{failed()}
    }
    // A saved preference can outlive an installed voice. Keep Listen usable
    // without erasing the preference if the voice returns.
    if(settings.device&&localVoice()) return device();
    if(clip.id){
      if(!window.Audio) return device();
      const player=job.player=new window.Audio();
      player.src=new URL('./voice/'+clip.id+'.mp3',import.meta.url).href;
      player.preservesPitch=true;
      player.defaultPlaybackRate=player.playbackRate=settings.slow ? .84 : 1;
      player.onplaying=()=>pointTo(0);
      player.onended=done;
      player.onerror=device;
      player.play().catch(device);
      return;
    }
    device();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop()});
  window.addEventListener('pagehide',()=>stop());
  return {play,stop,options,set};
}
