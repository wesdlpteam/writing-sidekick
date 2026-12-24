import {pickVoice,sentencesOf} from '../js/speech.js';
import {chunksOf} from './natural-voice.js';
import {minimiseContactDetails} from '../js/contact-details.js';

const key='writing-adventure-reader-v1';
export function preferences(value) {
  return {device:value?.device===true,slow:value?.slow===true};
}
function localVoice(){
  if(!window.SpeechSynthesisUtterance) return null;
  return pickVoice(window.speechSynthesis?.getVoices().filter(v=>v.localService===true));
}

const noVoice='This iPad has no English voice yet. Ask a friend or your teacher to read it with you.';

// A moment of silence, played inside the tap. iPads only let a page play sound
// later if the same player was started by a tap.
const silence='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';

// Fixed prompts have recordings. Everything else uses the natural voice, or the
// iPad's own voice if that is chosen in Settings or the natural one can't be used.
export function createReader(natural){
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
    const choice=!!natural?.ready;
    return {choice,voice:choice&&!settings.device?'Natural':device,pace:settings.slow?'Slower':'Normal'};
  };
  function silencePlayer(job){
    const {player}=job;
    if(!player) return;
    job.player=null;
    player.onended=player.onerror=player.onplaying=player.ontimeupdate=null;
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  function stop(scope){
    if(!current||(scope&&!scope.contains(current.button))) return;
    const job=current;
    current=null;
    job.lit?.removeAttribute('data-reading');
    job.loading?.abort();
    if(job.waiting) job.waiting.textContent='';
    silencePlayer(job);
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
    const online=!clip.id&&!!natural?.ready&&!settings.device&&!!window.Audio;
    // Blanked while each line is whole, so a phone number can't slip through in two halves.
    const lines=online?clip.lines.map(minimiseContactDetails):clip.lines;
    const parts=lines.flatMap((line,index)=>sentencesOf(line).map(text=>({text,index})));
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
    function device(from=0){
      if(!active()||job.utterances) return;
      note.textContent='';
      const voice=localVoice();
      // A recording of part of the message is better than silence.
      if(!voice&&clip.fallback&&window.Audio) return recorded(clip.fallback,()=>failed(noVoice));
      if(!voice) return failed(noVoice);
      if(!parts.length) return failed();
      label('■ Stop');
      const remaining=parts.slice(from);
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
    function newPlayer(src){
      const player=job.player=new window.Audio();
      player.src=src;
      player.preservesPitch=true;
      player.defaultPlaybackRate=player.playbackRate=settings.slow ? .84 : 1;
      return player;
    }
    function recorded(id,otherwise){
      const player=newPlayer(new URL('./voice/'+id+'.mp3',import.meta.url).href);
      const instead=()=>{if(active()&&job.player===player){silencePlayer(job);otherwise()}};
      player.onplaying=()=>pointTo(0);
      player.onended=done;
      player.onerror=instead;
      player.play().catch(instead);
    }
    function readOnline(){
      const chunks=chunksOf(parts),{signal}=job.loading=new AbortController();
      const player=newPlayer(silence);
      player.play().catch(()=>{});
      // The backup voice needs its own start inside the tap too.
      if(localVoice()){
        const ready=new window.SpeechSynthesisUtterance(' ');
        ready.volume=0;
        window.speechSynthesis.speak(ready);
      }
      note.textContent='Getting the voice ready…';
      job.waiting=note;
      // Wherever it stops working, the iPad's voice carries on from there.
      const instead=i=>{
        if(!active()||job.player!==player) return;
        job.loading.abort();
        silencePlayer(job);
        device(chunks[i].from);
      };
      async function say(i){
        if(i===chunks.length) return done();
        let src;
        try{src=await natural.get(chunks[i].text,signal)}catch{return instead(i)}
        if(!active()||job.player!==player) return;
        if(chunks[i+1]) natural.get(chunks[i+1].text,signal).catch(()=>{});
        let started=false;
        player.onplaying=()=>{started=true;note.textContent='';job.waiting=null;pointTo(chunks[i].index)};
        player.onended=()=>{if(started) say(i+1)};
        player.onerror=()=>instead(i);
        player.src=src;
        player.play().catch(()=>instead(i));
      }
      say(0);
    }
    // A saved preference can outlive an installed voice. Keep Listen usable
    // without erasing the preference if the voice returns.
    if(settings.device&&localVoice()) return device();
    if(clip.id&&window.Audio) return recorded(clip.id,()=>device());
    if(online&&parts.length) return readOnline();
    device();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop()});
  window.addEventListener('pagehide',()=>{stop();natural?.clear()});
  // Nothing that was read aloud outlives the writing it came from.
  const forget=()=>{stop();natural?.clear()};
  return {play,stop,forget,options,set};
}
