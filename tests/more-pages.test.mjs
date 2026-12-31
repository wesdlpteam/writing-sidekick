import test from 'node:test';
import assert from 'node:assert/strict';
import {addPages,limit,moveEarlier,pagesSaved,readPages,collectDraft,PageError} from '../preview-v5/pages.js';
import {editor,photos,beforeSending,feedbackRequest} from '../preview-v5/intake.js';
import {paginate} from '../preview-v5/edition.js';
import {validPages} from '../preview-v5/portfolio.js';

const scan=n=>({image:'image'+n,manual:true});
const signal=()=>new AbortController().signal;

test('four pages fit, and a fifth is turned away',async()=>{
  assert.equal(limit,4);
  await assert.rejects(addPages([{},{}],1,signal()),/up to four pages/);
});

test('pages are read two at a time and come back in order',async()=>{
  let open=0,most=0;
  const said=[];
  const feedback=async({images:[image]})=>{
    most=Math.max(most,++open);
    // The first page is the slowest, so the second finishes before it.
    await new Promise(done=>setTimeout(done,image==='image1'?30:5));
    open--;
    return {transcript:'Words from '+image};
  };
  const pages=await readPages([1,2,3,4].map(scan),5,feedback,signal(),line=>said.push(line));
  assert.deepEqual(pages.map(p=>p.copy),[1,2,3,4].map(n=>'Words from image'+n));
  assert.equal(most,2);
  assert.equal(said[0],'Reading your pages… 0 of 4 done');
  assert.equal(said.at(-1),'Reading your pages… 3 of 4 done');
});

test('a page that fails names itself, and the pages already read are kept',async()=>{
  const kept=[];
  const feedback=async({images:[image]})=>({transcript:image==='image3'?'':'Words from '+image});
  await assert.rejects(readPages([1,2,3].map(scan),4,feedback,signal(),()=>{},(i,page)=>kept.push([i,page.copy])),
    error=>error instanceof PageError&&/^Page 3: No writing found/.test(error.message));
  assert.deepEqual(kept.sort(),[[0,'Words from image1'],[1,'Words from image2']]);
});

test('a page read after Stop is not kept',async()=>{
  const stop=new AbortController(),kept=[];
  const feedback=async()=>{stop.abort();return {transcript:'Late words'}};
  await assert.rejects(readPages([scan(1)],4,feedback,stop.signal,()=>{},(i,page)=>kept.push(page)));
  assert.deepEqual(kept,[]);
});

test('any page after the first can move one place earlier',()=>{
  const pages=['a','b','c'];
  assert.equal(moveEarlier(pages,2),1);
  assert.deepEqual(pages,['a','c','b']);
  assert.equal(moveEarlier(pages,0),0);
  assert.deepEqual(pages,['a','c','b']);
});

test('the photo screen offers more room until there are four pages',()=>{
  const html=n=>photos(Array.from({length:n},(_,i)=>scan(i)));
  assert.match(html(1),/You can add 3 more pages/);
  assert.match(html(3),/You can add 1 more page if/);
  assert.match(html(3),/data-action="camera"/);
  assert.doesNotMatch(html(4),/data-action="camera"|You can add/);
  assert.equal(html(1).match(/Move earlier/g),null);
  assert.match(html(3),/aria-label="Move earlier, page 3"/);
  assert.equal(html(4).match(/>Move earlier</g).length,3);
});

test('a sentence that runs over the page is not split into two paragraphs',()=>{
  assert.equal(collectDraft([{copy:'We ran to the'},{copy:'beach. It rained.'},{copy:'Then we left.'}]),
    'We ran to the\nbeach. It rained.\n\nThen we left.');
});

test('Years 3 to 6 say if the writing is all there before it is sent',()=>{
  const read=[{copy:'We waited.',image:'a',verified:true}];
  assert.match(editor(read,{year:3}),/Is that all of your writing\?/);
  assert.doesNotMatch(editor(read,{year:2}),/Is that all/);
  assert.match(editor(read,{year:3,whole:'more'}),/value="more" checked/);
  assert.match(beforeSending({year:4,checked:false,whole:'yes'}),/tick the box/);
  assert.match(beforeSending({year:4,checked:true}),/Is that all of your writing\?/);
  assert.equal(beforeSending({year:4,checked:true,whole:'more'}),'');
  assert.equal(beforeSending({year:2,checked:true}),'');
});

test('only a Yes says the writing is complete',()=>{
  const ask=(year,whole)=>feedbackRequest({draft:'We waited.',year,pitchYear:year,genre:'narrative',whole});
  assert.deepEqual(ask(4,'yes'),{transcript:'We waited.',yearLevel:4,pitchYear:4,genre:'narrative',complete:true});
  assert.equal(ask(4,'more').complete,false);
  assert.equal('complete' in ask(2),false);
});

test('a saved book keeps every page of a long piece',()=>{
  const piece={year:4,date:1,pages:['a','b','c','d']};
  assert.deepEqual(paginate([piece]).filter(p=>p.kind==='scan').map(p=>p.sheet),[0,1,2,3]);
  assert.deepEqual([0,1,4,5].map(validPages),[false,true,true,false]);
  assert.deepEqual([1,3].map(pagesSaved),['1 page','3 pages']);
});

test('a backup and a shared book both accept a four-page piece',async()=>{
  const {inspectBackup}=await import('../preview-v5/transfer.js');
  const {reopen}=await import('../preview-v5/keepsake.js');
  const {restoreBooks}=await import('../preview-v5/books.js');
  const {fresh}=await import('../preview-v5/progress.js');
  const id='00000000-0000-4000-8000-000000000001',page=new Uint8Array([255,216,1,2,255,217]);
  const make=count=>{
    const lengths=Array(count).fill(page.length);
    const record={id,year:4,genre:'narrative',team:[['kai',1]],date:1,lengths};
    const data=new TextEncoder().encode(JSON.stringify({records:[record],books:restoreBooks({}),junior:fresh()}));
    return new Blob(['WSBOOK1\n',String(data.length).padStart(8,'0'),data,...lengths.map(()=>page)]);
  };
  // The piece is already on this device, so its scans are checked but not drawn.
  const ok=await inspectBackup(make(4),[{id}]).then(()=>'ok',error=>error.message);
  assert.equal(ok,'ok');
  await assert.rejects(inspectBackup(make(5),[{id}]),/not a complete/);
  const book=count=>new Blob(['<script type="application/json" id="book-data">'+JSON.stringify({art:{x:'bad'},
    pieces:[{id,year:4,genre:'narrative',team:[['kai',1]],date:1,pages:Array(count).fill('data:image/jpeg;base64,AAAA')}]})+'</script>']);
  await assert.rejects(reopen(book(4)),/Invalid image/,'gets past the page count');
  await assert.rejects(reopen(book(5)),/Invalid chapter/);
});

test('the ACARA credit is on the page about AI, and says ACARA does not endorse the app',async()=>{
  const {readFileSync}=await import('node:fs');
  const page=readFileSync(new URL('../privacy.html',import.meta.url),'utf8');
  assert.match(page,/© Australian Curriculum, Assessment and Reporting Authority \(ACARA\) 2027/);
  assert.match(page,/creativecommons\.org\/licenses\/by\/4\.0/);
  assert.match(page,/does not endorse/);
  assert.match(page,/whether they say it is all there/);
});

test('a lost connection says what happened and that the work is safe',async()=>{
  const {feedback}=await import('../preview-v5/writing.js');
  const keep=Object.fromEntries(['fetch','location','navigator'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const set=(k,value)=>Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
  const ask=()=>feedback({},new AbortController().signal);
  try{
    set('location',{origin:'http://localhost',hostname:'localhost'});
    set('fetch',async()=>{throw TypeError('Failed to fetch')});
    set('navigator',{onLine:false});
    await assert.rejects(ask(),error=>error instanceof PageError&&error.message==='The internet is off. Your work is still here. Ask your teacher, then try again.');
    set('navigator',{onLine:true});
    const again='That didn’t work this time. Your work is still here. Try again. If it keeps happening, tell your teacher.';
    await assert.rejects(ask(),error=>error instanceof PageError&&error.message===again);
    // A server that gave up answers with a web page and not with JSON.
    set('fetch',async()=>new Response('<html>timeout',{status:504}));
    await assert.rejects(ask(),error=>error.message===again);
    // A reason from the server is still the one shown.
    set('fetch',async()=>new Response('{"error":"That photo is too big."}',{status:413+9}));
    await assert.rejects(ask(),error=>error.message==='That photo is too big.');
    // One page is not to blame for the internet, so the message does not name it.
    set('fetch',async()=>{throw TypeError('Failed to fetch')});
    const pages=[{image:'a',manual:true},{image:'b',manual:true}];
    await assert.rejects(readPages(pages,3,feedback,new AbortController().signal,()=>{}),error=>error.message===again);
  }finally{
    for(const [k,was] of Object.entries(keep)) was?Object.defineProperty(globalThis,k,was):delete globalThis[k];
  }
});
