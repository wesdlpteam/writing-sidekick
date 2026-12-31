import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authorQuotes,authorExample,plainQuote} from '../preview-v5/author-quotes.js';
import {buildMission} from '../preview-v5/mission.js';
import {challenge} from '../preview-v5/lesson.js';
import {narration} from '../preview-v5/narration.js';
import {MOVES} from '../api/_criteria.js';

const all=Object.entries(authorQuotes).flatMap(([move,list])=>list.map(q=>({move,...q})));
const pick=(key,nowYou,year,more={})=>authorExample({move:{key},nowYou,yourLine:'The fox ran.',...more},{year,source:'The fox ran.'});

test('the author quotes are the ones that were checked against their books',()=>{
  assert.equal(all.length,30);
  // Changed a quote? Run scripts/check-author-quotes.mjs first, then update this.
  const print=createHash('sha256').update(all.map(q=>[q.source,q.author,q.book,plainQuote(q.marked)].join('|')).join('\n')).digest('hex');
  assert.equal(print,'93f1d0ab2ede796d5c5fe50f37c1dad4ed47164c54ba37452c2626c258d779c0');
});
test('every quote is for a move the child can be taught, with its own plain version',()=>{
  for(const q of all){
    assert.ok(MOVES[q.move].minYear<=q.years[0]&&q.years[0]<=q.years[1]&&q.years[1]<=6,q.before);
    assert.match(q.marked,/\{[^{}]+\}/);
    assert.notEqual(q.before,plainQuote(q.marked));
  }
});
test('a quote only appears when it shows the change the task asks for',()=>{
  assert.match(pick('sentence_expansion','Note where the fox ran, then expand your sentence.',4).marked,/thimble/);
  assert.equal(pick('sentence_expansion','Note why the fox ran, then expand your sentence.',4),null);
  assert.equal(pick('sentence_expansion','Note where and why the fox ran.',4),null);
  assert.equal(pick('subordinating_conjunction','Begin with Although to show the contrast.',5),null);
  assert.match(pick('subordinating_conjunction','Begin with “When” to show when it ran.',4).marked,/^\{When/);
  assert.match(pick('subordinating_conjunction','Start your sentence with If.',2).marked,/^\{If/);
  assert.equal(pick('elaborate','Add a sentence showing what Max does because he is scared.',3),null);
  assert.match(pick('elaborate','Add a sentence to describe what your friend looked like.',4).marked,/\{(He|It) was/);
  assert.equal(pick('elaborate','Describe how the scratching sound changes.',5),null);
  assert.ok(pick('vary_vocabulary','Swap “ran” for a more exact word.',5));
  assert.equal(pick('vary_vocabulary','Replace “things” with something suckers hold.',3),null);
  assert.equal(pick('sentence_combining','Combine your sentences.',4),null);
  assert.equal(pick(undefined,'Try this.',4),null);
  assert.equal(pick('constructor','Try this.',4),null);
});
test('a quote keeps to its years, stays put, and is never the child’s own line or used twice',()=>{
  for(let year=1;year<=6;year++) for(const word of ['ran','looked']){
    const q=pick('vary_vocabulary',`Swap “${word}” for a more exact word.`,year);
    if(q) assert.ok(q.years[0]<=year&&year<=q.years[1]);
  }
  const power={move:{key:'sentence_expansion'},nowYou:'Note where it was.',yourLine:'It sat.'};
  const first=authorExample(power,{year:4,source:'It sat.'});
  assert.equal(authorExample(power,{year:4,source:'It sat.'}),first);
  assert.notEqual(authorExample(power,{year:4,source:'It sat.',used:[first.marked]}),first);
  assert.notEqual(authorExample(power,{year:4,source:'It sat. '+plainQuote(first.marked)}),first);
});

const draft='The fox ran. It hid.';
const power={area:'ideas',skill:'Show where',why:'It helps.',yourLine:'The fox ran.',rule:'Add where.',nowYou:'Note where the fox ran, then expand your sentence.',
  example:{before:'The boat drifted.',after:'The boat drifted across the bay.'},move:{key:'sentence_expansion',name:'Sentence expansion',rule:'Add detail.'}};
const mission=(change={},year=4)=>buildMission({headline:'Good start.',criteria:[],powerUps:[{...power,...change}]},{draft,year,genre:'narrative'});
const card=m=>challenge({tasks:m.tasks,skill:0,ownTurn:false,state:{left:[]},pet:{name:'Echo'},btn:()=>'',year:m.year});

test('the card names the author and book, and never calls the plain version theirs',()=>{
  const m=mission(),html=card(m);
  assert.match(html,/A plain version<\/small><p data-read="before">In he hopped, and laid the great ruby on the table\./);
  assert.match(html,/What Oscar Wilde wrote<\/small><p data-read="after">“.*<mark>beside the woman’s thimble\.<\/mark>”/);
  assert.match(html,/From <cite>The Happy Prince<\/cite>/);
  assert.doesNotMatch(html,/Another writer|[{}]/);
});
test('Hear it says the same words as the card, in the younger and older books',()=>{
  for(const year of [1,2,4]){
    const m=mission({},year),said=narration(m,0),html=card(m);
    assert.ok(m.tasks[0].author);
    for(const target of said.targets) assert.ok(html.includes(`data-read="${target}"`),target);
    assert.ok(said.lines.some(l=>l==='Now hear what '+m.tasks[0].author+' wrote. '+m.tasks[0].after.replace(/[’]/g,"'")));
    assert.doesNotMatch(said.lines.join(' '),/Another writer|[{}]/);
  }
});
test('with no fitting quote the example written for the child stays as it was',()=>{
  const m=mission({nowYou:'Note why the fox ran.'}),html=card(m);
  assert.match(html,/Another writer’s example/);
  assert.match(html,/The boat drifted <mark>across the bay\.<\/mark>/);
  assert.ok(narration(m,0).lines.includes('Another writer wrote The boat drifted.'));
});
