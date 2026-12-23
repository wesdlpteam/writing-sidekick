import {snapshot,prepareEntry,addEntries,readPages,listEntries,removeEntry,clearEntries} from './portfolio.js';
import {backup,inspectBackup,mergeProgress} from './transfer.js';
import {compile,standalone,reopen,when,caption} from './keepsake.js';
import {bookPDF} from './book-pdf.js';
import {genres} from './mission.js';
import {pagesSaved} from './pages.js';
import {illustration,getPair} from './books.js';
import {character} from './progress.js';

const bookName=year=>year<4?'My First Heroes':'Legends in Ink';
const volume=entry=>entry.year<4?1:2;
const chronological=(a,b)=>a.year-b.year||a.date-b.date;
const label=r=>'Year '+r.year+' · '+genres[r.genre]+' · '+when(r.date);
const button=(key,name,cls='secondary')=>`<button class="${cls}" data-page-action="${key}">${name}</button>`;
const caution='Anyone using this browser can see saved pages. Only save your own writing. Check that names and faces are covered.';
const trouble='Couldn’t open saved pages. Check browser storage and try again.';

export function pageTools({modal,show,main,studio,art,profile,update,reset}){
  let urls=[],entries=[],pending,stamp=0,timeout,working=false;
  const live=token=>token===stamp&&modal.open;
  const release=()=>{
    for(const url of urls) URL.revokeObjectURL(url);
    urls=[];pending=null;entries=[];stamp++;clearTimeout(timeout);
  };
  const url=blob=>{
    const u=URL.createObjectURL(blob);
    urls.push(u);
    return u;
  };
  function idle(){
    clearTimeout(timeout);
    if(modal.open&&modal.classList.contains('portfolio')) timeout=setTimeout(()=>modal.close(),10*60*1000);
  }
  for(const name of ['pointerdown','keydown','scroll']) modal.addEventListener(name,idle);
  function clean(){
    if(!modal.classList.contains('portfolio')) return;
    release();modal.replaceChildren();
  }
  modal.addEventListener('close',()=>{if(!modal.open) clean()});
  modal.addEventListener('cancel',e=>{if(working)e.preventDefault()});
  window.addEventListener('pagehide',()=>{if(modal.classList.contains('portfolio')){modal.close();clean()}});
  function display(title,html,cls=''){
    show(title,html+'<p class="page-message" role="status"></p>','portfolio '+cls);
    idle();
  }
  function busy(flag,message=''){
    working=flag;
    modal.querySelectorAll('button,input').forEach(el=>{el.disabled=flag});
    const note=modal.querySelector('.page-message');
    if(note) note.textContent=message;
  }
  function counts(){
    const counters=[...main.querySelectorAll('[data-count]')];
    if(!counters.length)return;
    listEntries().then(rows=>{
      for(const el of counters) el.textContent='· '+rows.filter(r=>volume(r)===Number(el.dataset.count)).reduce((n,r)=>n+r.count,0);
    }).catch(()=>{});
  }
  async function open(kind,which){
    release();
    working=false;
    const token=stamp;
    if(kind==='add'){
      const piece=studio.piece;
      if(!piece||piece.saved) return;
      const {books,state}=profile();
      piece.info??=snapshot(books,state,piece.genre);
      return display('Add to my book',`<h3>${bookName(books.year)}</h3>
        <p>${label(piece.info)} · ${caption(piece.info)}</p>
        <p class="notice">${caution}</p>
        <div class="paper-preview">${piece.images.map((src,i)=>`<figure><button data-page-action="inspect" aria-label="Enlarge page ${i+1}"><img alt="Writing page ${i+1}" src="${src}"></button><figcaption>Page ${i+1}</figcaption></figure>`).join('')}</div>
        <div class="page-buttons">${button('store',piece.images.length===1?'Save this page':'Save these pages','primary')}${button('back','Go back')}</div>`,'wide');
    }
    if(kind==='transfer') return menu();
    display('My writing pages','<p>Opening your book…</p>');
    try{
      const rows=await listEntries();
      if(!live(token))return;
      entries=rows.filter(r=>volume(r)===Number(which)).sort((a,b)=>-chronological(a,b));
      let year;
      display(which==='1'?'My First Heroes':'Legends in Ink',entries.length?
        '<div class="page-index">'+entries.map((r,i)=>{
          const heading=year===r.year?'':'<h3>Year '+r.year+'</h3>';
          year=r.year;
          return heading+button('view:'+i+':0',`<img src="${url(r.thumb)}" alt=""><strong>${genres[r.genre]}</strong>${when(r.date)}<small>${caption(r)} · ${pagesSaved(r.count)}</small>`,'entry');
        }).join('')+'</div>':'<p>After you check your writing, choose “Add to my book” to keep a page here.</p>','wide');
    }catch{if(live(token)) display('My writing pages','<p>'+trouble+'</p>')}
  }

  async function view(i,j){
    const token=++stamp,r=entries[i];
    const scans=await readPages(r.id);
    if(!live(token))return;
    if(!scans?.[j]) return open('pages',String(volume(r)));
    const smallTeam=r.team.map(([id,n])=>getPair(id)?illustration(getPair(id),n):art(character(id),n)).join('');
    display(label(r),`<div class="page-owner">${smallTeam}<b>${caption(r)}</b></div>
      <div class="page-buttons">${button('index:'+volume(r),'All pages')}
      ${j?button('view:'+i+':'+(j-1),'← Previous'):''} Page ${j+1} of ${r.count}
      ${j+1<r.count?button('view:'+i+':'+(j+1),'Next →'):''}</div>
      <button class="zoom-page" aria-label="Enlarge handwriting" data-page-action="zoom"><img src="${url(scans[j])}" alt="My handwriting"></button>
      ${button('remove:'+i,'Delete this piece','link')}`,'wide');
  }

  function menu(){
    display('My books on another iPad',`<p>Use a private place in Files. Anyone with an exported file can read the writing inside.</p>
      <div class="file-actions">
      ${button('choose:html','Make an interactive book','primary')}
      ${button('choose:pdf','Make a PDF for Canva')}
      ${button('backup','Back up both books and XP')}
      ${button('open','Open an interactive book')}
      ${button('restore','Restore a backup')}</div>
      <p class="notice">The backup includes all saved pages, teams and XP. Keep it private. Only upload the PDF to Canva with permission.</p>`);
  }
  async function choose(kind){
    const token=stamp;
    const rows=(await listEntries()).sort(chronological);
    if(!live(token))return;
    entries=rows;
    display(kind==='pdf'?'PDF for Canva':'Interactive book',
      `<p>${rows.length?'Choose the pieces to include.':'Add a piece to your book after a writing check first.'}</p>
       <div class="export-list">${rows.map((r,i)=>`<label><input type="checkbox" value="${i}"><img src="${url(r.thumb)}" alt="">${label(r)}<br>${caption(r)}</label>`).join('')}</div>
       <div class="page-buttons">${rows.length?button('all','Select all')+button('make:'+kind,'Create file','primary'):''}${button('menu','Back')}</div>`);
  }
  function download(blob,name,info){
    display('Your file is ready',`<p>${info}</p><a class="download" download="${name}" href="${url(blob)}">Save ${name}</a><p>Keep the file private. Removing a page here won’t remove exported copies.</p>${button('menu','Back')}`);
  }
  async function action(key,el){
    const [op,a,b]=key.split(':');
    const token=stamp;
    if(op==='back') return modal.close();
    if(op==='store'){
      const piece=studio.piece;
      if(!piece||piece.saved) return;
      busy(true,'Saving on this device…');
      const row=await prepareEntry(piece.info,piece.images);
      if(!live(token)||piece!==studio.piece) return;
      await addEntries([row]);
      if(!live(token)||piece!==studio.piece) return;
      piece.saved=true;
      const add=main.querySelector('[data-do="add"]');
      if(add){add.disabled=true;add.textContent='✓ Saved in my book'}
      display('Saved in my book','<p>Find your writing in My books → '+bookName(row.info.year)+' → My writing pages.</p>'+button('back','Continue','primary'));
      return;
    }
    if(op==='index') return open('pages',a);
    if(op==='view') return view(Number(a),Number(b));
    if(op==='inspect'){
      const large=el.parentElement.classList.toggle('expanded');
      el.setAttribute('aria-pressed',String(large));return;
    }
    if(op==='zoom'){
      const large=el.classList.toggle('large');
      el.setAttribute('aria-label',large?'Fit handwriting':'Enlarge handwriting');
      return;
    }
    if(op==='remove') return display('Delete this piece?',`<p>${label(entries[a])} will be removed from this browser, including all its pages. Your XP stays the same.</p>
      ${button('delete:'+a,'Delete piece','primary')} ${button('view:'+a+':0','Cancel')}`);
    if(op==='delete'){
      const r=entries[a];
      busy(true);
      await removeEntry(r.id);
      counts();
      if(live(token)) return open('pages',String(volume(r)));
      return;
    }
    if(op==='menu') return open('transfer');
    if(op==='choose') return choose(a);
    if(op==='all'){
      const boxes=Array.from(modal.querySelectorAll('.export-list input'));
      const all=boxes.every(box=>box.checked);
      boxes.forEach(box=>box.checked=!all);
      el.textContent=all?'Select all':'Clear selection';
      return;
    }
    if(op==='make'){
      const selected=Array.from(modal.querySelectorAll('input:checked'),input=>entries[Number(input.value)]);
      if(!selected.length) return busy(false,'Choose at least one piece.');
      busy(true,'Creating your book on this device…');
      const data=await compile(selected,profile());
      const blob=a==='pdf'?await bookPDF(data):new Blob([standalone(data)],{type:'text/html'});
      if(live(token)) download(blob,'My-writing-journey.'+a,a==='pdf'?
        'Tap the contents in a PDF reader, or import this file into Canva. Links may change in Canva.':
        'Open in a web browser. If your iPad only shows a preview, use Open an interactive book here.');
      return;
    }
    if(op==='backup'){
      busy(true,'Preparing your backup…');
      const {books,state}=profile();
      const blob=await backup(await listEntries(),books,state);
      if(live(token)) download(blob,'Writing-Sidekick.wsbook','On your new iPad, choose your year, open My books and select Restore a backup.');
      return;
    }
    if(op==='restore'||op==='open'){
      const input=document.createElement('input');
      input.type='file';
      if(op==='open')input.accept='.html,text/html';
      input.onchange=async()=>{
        if(!input.files.length||!live(token))return;
        busy(true,'Checking your file…');
        try{
          if(op==='open'){
            const html=await reopen(input.files[0]);
            if(!live(token))return;
            display('My writing journey','<iframe sandbox="allow-scripts" title="Interactive writing book"></iframe>','wide');
            modal.querySelector('iframe').srcdoc=html;
          }else{
            const result=await inspectBackup(input.files[0],await listEntries());
            if(!live(token))return;
            pending=result;
            display('Restore your books?',`<p>Add ${result.items.length} new ${result.items.length===1?'piece':'pieces'}. Keep your existing pages and the higher XP for each character. Your current year stays the same.</p>
              <p>Only restore your own backup on your own device.</p>
              ${button('merge','Restore books','primary')} ${button('menu','Cancel')}`);
          }
          working=false;
        }catch{if(live(token))busy(false,'Can’t read this file. Choose the original Writing Sidekick '+(op==='open'?'HTML book.':'backup.'))}
      };
      input.click();
      return;
    }
    if(op==='merge'&&pending){
      const {state,books}=profile();
      const merged=mergeProgress(state,books,pending);
      busy(true,'Restoring…');
      await addEntries(pending.items);
      const warning=update(merged);
      pending=null;
      if(live(token)) display(warning?'Check your storage':'Books restored','<p>'+(warning||'Your saved pages and progress are ready.')+'</p>'+button('back','Done','primary'));
    }
  }
  modal.addEventListener('click',async e=>{
    const el=e.target.closest('[data-page-action]');
    if(!el||working)return;
    const token=stamp;
    try{await action(el.dataset.pageAction,el)}
    catch{if(live(token)) busy(false,'Couldn’t finish. Check the space on this device and try again.')}
    finally{if(live(token))working=false}
  });
  async function erase(){
    working=false;display('Clear both books?','<p>All saved handwriting, teams and XP in this browser will be deleted. Exported copies will remain.</p>'+button('erase','Delete both books','primary')+' '+button('back','Cancel'));
    modal.querySelector('[data-page-action="erase"]').onclick=async e=>{
      e.stopPropagation();busy(true,'Removing saved pages…');
      try{await clearEntries();working=false;modal.close();reset()}
      catch{busy(false,'Couldn’t clear saved pages. Check storage before handing over this device.')}
    };
  }
  return {counts,open,erase};
}
