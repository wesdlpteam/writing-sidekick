import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SOUND_ALIKES} from '../api/_spelling.js';
import {fixedWord,meaningOf,mistake,nextSpellingStep,sameWord,spellingHint,trickyPart} from '../preview-v5/spelling-help.js';

const wordsIn=s=>s.toLowerCase().split(/[^a-z0-9']+/);
test('the hint fits the mistake',()=>{
  for(const [attempt,target,kind] of [['jumpt','jumped','ending'],['playd','played','ending'],['stashon','station','ending'],
    ['runing','running','doubled'],['dinnner','dinner','doubled'],['siad','said','order'],['becaus','because','missing'],
    ['untill','until','doubled'],['whent','went','extra'],['skool','school','sound'],['hundrid','hundred','sound'],['rad','red','sound'],['kin','king','missing'],
    // The ending is already right, so the hint must not send them back to it.
    ['jumpted','jumped','extra'],['playyed','played','doubled'],['replie','reply','sound'],['exceded','exceed','extra']])
    assert.equal(mistake(attempt,target),kind,attempt);
});
test('each mistake has its own words',()=>{
  assert.equal(spellingHint('jumpt','jumped'),'The start is right. The ending is spelt like the ending in played and wanted.');
  assert.equal(spellingHint('playd','played'),'The start is right. The ending is spelt like the ending in wanted and jumped.');
  assert.equal(spellingHint('stashon','station'),'The start is right. The ending is spelt like the ending in action and fraction.');
  assert.equal(spellingHint('runing','running'),'Nearly. One letter needs to be there twice.');
  assert.equal(spellingHint('untill','until'),'Nearly. One letter is there twice, but it only needs to be there once.');
  assert.equal(spellingHint('siad','said'),'You have all the right letters. Try them in a different order.');
  assert.equal(spellingHint('becaus','because'),'All your letters are right. Something goes in the empty box. You might not hear it.');
  // Saying the word slowly never finds a silent letter or an apostrophe.
  for(const [attempt,target] of [['nife','knife'],['wen','when'],['dont',"don't"]])
    assert.match(spellingHint(attempt,target),/Something goes in the empty box\./);
  assert.match(spellingHint('wensday','wednesday'),/Something goes in each empty box\./);
  assert.equal(spellingHint('whent','went'),"Nearly. There's a letter you don't need.");
  assert.equal(spellingHint('skool','school'),'Keep the letters with ticks. The rest can be spelt another way.');
  assert.equal(spellingHint('zz','cat'),'Say the word slowly. Which sound comes first?');
});
test('no hint or meaning gives the word away',()=>{
  for(const [attempt,target] of [['jumpt','jumped'],['stashon','station'],['siad','said'],['skool','school'],['zz','cat']]){
    assert.ok(!wordsIn(spellingHint(attempt,target)).includes(target));
  }
  // Every word our own hints use can also be the word a student is trying to spell.
  const tries=[['theree','there'],['rihgt','right'],['wrod','word'],['souund','sound'],['zz','sound'],['zz','first'],['anoter','another'],
    ['diferent','different'],['rong','right'],['leter','letter'],['neds','needs'],['misng','missing'],['slowley','slowly'],['twise','twice'],['kep','keep'],['zz','say'],['zz','word'],['zz','which']];
  for(const [attempt,target] of tries) assert.ok(!wordsIn(spellingHint(attempt,target)).includes(target),target);
  for(const group of SOUND_ALIKES) for(const word of group){
    assert.ok(meaningOf(word),word);
    assert.ok(!group.some(w=>wordsIn(meaningOf(word)).includes(w)),word);
  }
  assert.equal(meaningOf('They’re'),'they are');
  assert.equal(meaningOf('elephant'),'');
});
test('curly apostrophes and capitals from an iPad are accepted',()=>{
  assert.ok(sameWord('They’re',"they're"));
  assert.ok(!sameWord('there','their'));
});
test('the tricky part is marked, even when the student only added a letter',()=>{
  const marked=(wrote,target)=>target.slice(...trickyPart(wrote,target));
  assert.equal(marked('famly','family'),'i');
  assert.equal(marked('skool','school'),'ch');
  assert.equal(marked('untill','until'),'l');
  assert.equal(marked('whent','went'),'we');
  assert.equal(marked('there',"they're"),"y'");
});

test('the finished sentence never shows a capital the student typed by accident',()=>{
  assert.equal(fixedWord('famly','family'),'family');
  assert.equal(fixedWord('Famly','family'),'Family');
  assert.equal(fixedWord('munday','Monday'),'Monday');
});
test('a stray capital in the middle of a sentence is not copied into the fixed one',()=>{
  assert.equal(fixedWord('Famly','family','I went with my '),'family');
  assert.equal(fixedWord('Munday','Monday','We go on '),'Monday');
  assert.equal(fixedWord('Famly','family','We had fun. '),'Family');
  assert.equal(fixedWord('Famly','family','Mum said, “'),'Family');
});

test('a hint never shows a word another card is asking for',()=>{
  assert.equal(spellingHint('jumpt','jumped',['played']),'The start is right. The ending is spelt like the ending in wanted.');
  assert.ok(!wordsIn(spellingHint('jumpt','jumped',['played','wanted'])).some(w=>['played','wanted','jumped'].includes(w)));
  for(const others of [['look','slowly'],['closer','then'],['nearly','not']]){
    const hint=spellingHint('zz','sound',others);
    assert.ok(hint&&!wordsIn(hint).some(w=>['sound',...others].includes(w)),hint);
  }
  const next=nextSpellingStep(start,{type:'check',attempt:'jumpt',target:'jumped',others:['played']});
  assert.doesNotMatch(next.note,/played/);
});

const start={step:'try',tries:0,value:'',note:''};
const check=(attempt,target='family',more={})=>({type:'check',attempt,target,...more});
const run=(...events)=>events.reduce(nextSpellingStep,start);
test('one wrong try gets a hint, the second shows the word, then it is written from memory',()=>{
  const once=run(check('famly'));
  assert.deepEqual([once.step,once.tries,once.value],['try',1,'famly']);
  assert.match(once.note,/Something goes in the empty box/);
  const twice=nextSpellingStep(once,check('famaly'));
  assert.equal(twice.step,'show');
  const hidden=nextSpellingStep(twice,{type:'hide'});
  assert.deepEqual([hidden.step,hidden.value],['write','']);
  assert.equal(nextSpellingStep(hidden,check('famly')).step,'show');
  assert.equal(nextSpellingStep(hidden,check('Family')).step,'done');
  assert.equal(run(check('family')).step,'done');
});
test('stuck shows the word from a try or from memory, and nothing undoes a finished word',()=>{
  assert.equal(run({type:'stuck'}).step,'show');
  assert.equal(run({type:'stuck'},{type:'hide'},{type:'stuck'}).step,'show');
  const done=run(check('family'));
  for(const event of [{type:'stuck'},{type:'hide'},check('zz')]) assert.deepEqual(nextSpellingStep(done,event),done);
  assert.deepEqual(run({type:'hide'}),start,'there is nothing to hide yet');
});
test('an empty or invalid try only changes the note',()=>{
  for(const [attempt,note] of [['','Type your spelling first.'],['a b','Type just one word using letters.'],['f4mily','Type just one word using letters.']]){
    const next=run(check(attempt));
    assert.deepEqual({...next,note:''},start);
    assert.equal(next.note,note);
  }
  const writing=run({type:'stuck'},{type:'hide'});
  assert.equal(nextSpellingStep(writing,check('')).step,'write');
});
test('a sound-alike hint is about the meaning, never the letters',()=>{
  for(const [attempt,target] of [['there','their'],['break','brake']]){
    const row=run(check(attempt,target,{meaningText:meaningOf(target)}));
    assert.equal(row.note,`Read your sentence again. You need the word that means: ${meaningOf(target)}.`);
  }
  assert.equal(run(check('there','their',{meaningText:''})).note,'Another word sounds like this one. Which one fits your sentence?');
});
