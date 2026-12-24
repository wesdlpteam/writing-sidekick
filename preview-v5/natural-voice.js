// The natural voice comes from the app's own server. It is only ever kept in
// memory, and the reader falls back to the iPad's voice whenever it can't be used.
const WAIT=9000,LONGEST=400;

export function speakURL({origin,hostname}){
  if(origin==='https://wesdlpteam.github.io') return 'https://writing-sidekick.vercel.app/api/speak';
  return origin==='https://writing-sidekick.vercel.app'||hostname==='127.0.0.1'||hostname==='localhost'?'/api/speak':'';
}

// Whole sentences from one line are read together, so the voice flows, but a
// long page still starts quickly. from is where the iPad would take over.
export function chunksOf(parts,longest=LONGEST){
  const chunks=[];
  parts.forEach(({text,index},from)=>{
    const last=chunks.at(-1);
    if(last?.index===index&&last.text.length+text.length<longest) last.text+=' '+text;
    else chunks.push({text,index,from});
  });
  return chunks;
}

export function naturalVoice({url=speakURL(location),fetcher=(...args)=>fetch(...args),wait=WAIT}={}){
  const saved=new Map(),loading=new Map();
  let off=!url,era=0;
  function clear(){
    era++;
    for(const src of saved.values()) URL.revokeObjectURL(src);
    saved.clear();
  }
  // A line that is already on its way is waited for, not paid for twice.
  function get(text,signal){
    const now=loading.get(text);
    if(now?.signal===signal) return now.audio;
    const job={signal,audio:load(text,signal).finally(()=>{if(loading.get(text)===job) loading.delete(text)})};
    loading.set(text,job);
    return job.audio;
  }
  async function load(text,signal){
    if(saved.has(text)) return saved.get(text);
    const started=era,controller=new AbortController(),stop=()=>controller.abort();
    if(signal.aborted) stop();
    signal.addEventListener('abort',stop,{once:true});
    const timer=setTimeout(stop,wait);
    try{
      const response=await fetcher(url,{method:'POST',cache:'no-store',redirect:'error',credentials:'omit',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:controller.signal});
      // Switched off at the server, so there is no point asking again.
      if(response.status===410) off=true;
      if(!response.ok) throw Error('No voice');
      const audio=await response.blob();
      // Writing that was cleared while this loaded is not kept.
      if(controller.signal.aborted||started!==era) throw Error('Stopped');
      if(!saved.has(text)) saved.set(text,URL.createObjectURL(audio));
      return saved.get(text);
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
    }
  }
  return {get,clear,get ready(){return !off}};
}
