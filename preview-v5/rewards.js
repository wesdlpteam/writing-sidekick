import {rewardTrails} from './motion.js';
import {XP} from './progress.js';

let audio, quiet=false;
try{quiet=localStorage.getItem('ws_reward_sound')==='off'}catch{}
export const soundOn=()=>!quiet;
export function toggleSound(){
  quiet=!quiet;
  try{localStorage.setItem('ws_reward_sound',quiet?'off':'on')}catch{}
  if(quiet) audio?.suspend().catch(()=>{});
  else chime(false);
}

// A soft bell chord, synthesised on the device during the student's gesture.
export function chime(big){
  if(quiet) return;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state!=='running') audio.resume().catch(()=>{});
    const tune=big?[523,659,784,1047,988,1175,1319,1568]:[659,784,1047];
    tune.forEach((hz,i)=>{
      const start=audio.currentTime+.02+i*(big ? .108 : .115);
      const bell=audio.createOscillator(), volume=audio.createGain();
      bell.frequency.value=hz;
      volume.gain.setValueAtTime(0,start);
      volume.gain.linearRampToValueAtTime(.052,start+.015);
      volume.gain.exponentialRampToValueAtTime(.0001,start+.56);
      bell.connect(volume).connect(audio.destination);
      bell.start(start);bell.stop(start+.58);
    });
  }catch{} // Rewards still work when audio is unavailable.
}

// Fetch only on an evolution, during the preceding XP scene. Reuse the
// context unlocked by the student's gesture and the decoded cue on replay.
let score;
function prepareScore(){
  if(quiet || !audio || score) return;
  score=fetch(new URL('./evolution.mp3',import.meta.url))
    .then(response=>response.ok?response.arrayBuffer():null)
    .then(data=>data?audio.decodeAudioData(data):null)
    .catch(()=>null)
    .then(buffer=>{
      if(!buffer) score=null;
      return buffer;
    });
}

export function playEvolutionSound(){
  if(quiet || !score) return;
  const start=performance.now();
  let stopped=false,source,gain;
  score.then(buffer=>{
    const offset=(performance.now()-start)/1000;
    // Never play a late cue over the result or after a switch to Calm.
    if(!buffer || stopped || quiet || document.hidden || offset>.4 || audio.state!=='running') return;
    source=audio.createBufferSource();
    source.buffer=buffer;
    gain=audio.createGain();
    source.connect(gain).connect(audio.destination);
    const now=audio.currentTime;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(1,now+.012);
    source.start(now,offset);
  }).catch(()=>{source=null});
  return ()=>{
    stopped=true;
    if(!source) return;
    const now=audio.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.012);
    source.stop(now+.07);
    source=null;
  };
}

function awardTitle({action,double,finished,review,previewTier}){
  if(previewTier) return 'Evolution preview';
  if(review&&!finished) return 'Punctuation checked!';
  if(finished) return 'Mission complete!';
  if(double) return 'Both power-ups complete!';
  if(action==='checked') return 'Writing checked!';
  if(action.startsWith('power')) return 'Power-up complete!';
  if(action.startsWith('word')) return 'Synonym found!';
  return action.startsWith('spell')?'Spelling solved!':'Writing checked!';
}

function teamBar(c){
  const width=c.percent;
  return `<div class="xp-bar"><strong>${c.name}</strong>
    <div class="meter"><span style="width:${width}%"></span></div>
    ${c.max?'★ Fully evolved':`<b>${c.value}</b> / ${c.limit} XP`}</div>`;
}

function confetti(layer){
  const w=layer.clientWidth,h=layer.clientHeight;
  for(let i=0;i<28;i++){
    const f=document.createElement('span');
    const size=5+Math.random()*6;
    f.className='xp-paper';
    f.style.cssText=`top:-16px;left:${Math.random()*w}px;width:${size}px;height:${size}px`;
    layer.append(f);
    f.style.background=['#eab857','#fff7da','#ffdd8f','#75d6c9'][i%4];
    f.animate([{transform:'rotate(0)'},{transform:`translate(${Math.sin(i)*85}px,${h+38}px) rotate(${280+i*9}deg) rotateX(680deg)`}],
      {delay:Math.random()*950,duration:1450+Math.random()*1400,fill:'both'});
  }
}

export function cheer(host,members,reward,reduced,done){
  const big=reward.double||reward.finished, gain=(reward.points||0)*XP;
  chime(big);
  if(reward.evolved?.length && !reduced && !document.hidden) prepareScore();
  const panel=document.createElement('div');
  panel.className='xp-scene'+(big?' jackpot':'')+(reduced?'':' animated');
  panel.setAttribute('role','status');
  if(reward.double) panel.classList.add('duo');
  panel.innerHTML=`<div class="xp-sky"></div><div class="xp-light"></div>
    <div class="xp-effects" aria-hidden="true"></div>
    <div class="xp-title">${awardTitle(reward)}</div>
    ${reward.previewTier?`<div class="xp-score">Stage ${reward.previewTier}</div>`:gain?`<div class="xp-score">+${gain} XP</div>`:''}
    ${reward.bonus?`<div class="xp-bonus">Mission bonus +${reward.bonus*XP} XP</div>`:''}
    ${reward.double?'<div class="xp-duo" aria-hidden="true"><span>★</span><span>★</span></div>':''}
    <div class="xp-pair">${members.map(c=>c.art).join('')}</div>
    <div class="xp-bars" aria-live="off">${reward.previewTier?'Just a preview · Your XP stays the same':members.map(teamBar).join('')}</div>`;
  host.append(panel);
  const duration=big?3120:1950;
  if(!reduced && panel.animate){
    rewardTrails(panel,big);
    if(big) confetti(panel.querySelector('.xp-effects'));
    panel.querySelectorAll('.xp-bar').forEach((bar,i)=>{
      const c=members[i];
      if(c.max) return;
      const fill=bar.querySelector('.meter span'), from=c.from??Math.max(0,c.value-gain);
      fill.animate([{width:100*from/c.limit+'%'},{width:fill.style.width}],
        {delay:900,duration:670,fill:'both',easing:'ease-out'});
      const label=bar.querySelector('b');
      const start=performance.now()+900;
      label.dataset.total=c.value;
      label.textContent=from;
      function count(now){
        if(!bar.isConnected || !panel.classList.contains('animated')) return;
        const progress=Math.max(0,Math.min(1,(now-start)/670));
        label.textContent=from+Math.floor(progress*(c.value-from));
        if(progress<1) requestAnimationFrame(count);
      }
      count(performance.now());
    });
    panel.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{opacity:0}],{duration,fill:'both'});
  }
  const timer=setTimeout(()=>{
    if(!panel.isConnected) return;
    panel.remove();
    done?.();
  },duration);
  if(!done) panel.onclick=()=>{clearTimeout(timer);panel.remove()};
}
