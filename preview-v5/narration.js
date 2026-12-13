// Only fixed instructions have a recording. Personal text never becomes a URL.
const responseClips=new Map([
  'Check it with a friend.',
  'Ask a partner to check the part without a tick.',
  'Say the word slowly. Which sound comes first?',
  'Keep the ticked letters. What belongs in the gap?',
  'Keep the ticked letters. Check the rest.',
  'Say the word slowly. Which spelling could you change?'
].map((line,index)=>[line,'letters-'+(index+1)]));
const sentence=value=>{
  const s=(value||'').trim().replace(/[“”]/g,'"').replace(/[’]/g,"'");
  return s && !/[.!?]["']?$/.test(s)?s+'.':s;
};

// Each phrase points to an existing section of the card. A change of pace
// never changes which line is active or how far through a sentence we are.
export function narration(item,index,{ownTurn=false,hint=false,completed=false,reply=''}={}) {
  const task=item.tasks[index];
  const recording=(id,...parts)=>{
    const spoken=parts.filter(([,line])=>line?.trim());
    return {
      id,
      lines:spoken.map(([,line])=>sentence(line)),
      targets:spoken.map(([part])=>part)
    };
  };
  if(completed) return recording('complete',['finish','Mission complete. Read your new writing aloud. What sounds better?']);
  if(reply==='word') return recording('word-done',['response','You found another word. Say the sentence both ways. Which word do you prefer, and why?']);
  if(reply==='edit') return recording('edit-done',['response','You did it! Read your change aloud.']);
  if(reply) return recording(responseClips.get(reply)||null,['response',reply]);
  if(task.kind==='review') return recording(null,['prompt',task.prompt],...task.checks.map(c=>
    [c.key,c.plain+'. '+(c.count===null?'Count unavailable. Ask your teacher for help.':c.count===0?'No errors found.':c.count+(c.count===1?' place':' places')+' to check. '+c.tip)]));
  if(task.kind==='power'){
    const model=task.before&&task.after;
    const original=['original',task.line?'You wrote '+task.line:''];
    if(item.year===1){
      if(ownTurn) return recording(null,hint?['hint',task.hint]:['prompt',task.prompt]);
      return model?recording(null,original,['before','Another writer wrote '+task.before],['after','Now listen. '+task.after],['why',task.why]):
        recording(null,original,['hint',task.hint||task.prompt]);
    }
    if(ownTurn) return hint?
      recording(null,['hint',task.hint],['check',task.check]):
      recording(null,['original',task.line?'Find this line in your book. '+task.line:''],
        ['prompt',task.prompt],['check',task.check]);
    return recording(null,original,
      ...(model?[
        ['before','Another writer wrote '+task.before],
        ['after','Now, hear the difference. '+task.after]
      ]:[['hint',task.hint||task.prompt]]),['why',task.why]);
  }
  if(task.oral) return recording(null,['original',task.line],['question','Say another word for '+task.word]);
  if(task.kind==='word') return recording(null,['original',task.line],
    ['question','Can you find another word for "'+task.word+'"?'],['cue','Say the line with your word. Does it still mean the same thing?']);
  if(task.kind==='spelling'){
    const letters=Array.from(task.word.toUpperCase()).join(', ');
    return recording(null,['original','Look at this spelling. '+letters+'.'],['cue','Say each sound as you type the word.']);
  }
  return recording(null,['prompt',task.prompt]);
}

export const previewLine={id:'welcome',lines:['Let’s listen together. As you read your sentence aloud, what do you notice?']};
