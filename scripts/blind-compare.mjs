// Makes a printable page for teachers: the same writing with version A and version B of the
// feedback. The page never says which is which. The answers go in a separate key file.
// Each version is built by the app itself, so teachers judge what a student would see.
// node scripts/blind-compare.mjs <oldDir> <newDir> <out.html> [folder holding the old app]
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {buildMission} from '../preview-v5/mission.js';

const text=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const swapped=name=>createHash('sha256').update(name).digest()[0]%2===1;

const job=t=>`<li><b>${text(t.name)}</b>${t.line?`<br><q>${text(t.line)}</q>`:''}<br>${text(t.prompt)}</li>`;
function version(label,{payload},build,{name,transcript,yearLevel,genre}){
  const show=kind=>build(payload,{draft:transcript,year:yearLevel,genre:kind});
  // The old app has no recount button. A student there picks story, and sees the same cards.
  const mission=show(genre)||show('narrative');
  if(!mission) throw Error(`The app shows no feedback for ${name}, so the comparison would not be fair.`);
  const tasks=kind=>mission.tasks.filter(t=>t.kind===kind);
  const words=kind=>`<p>${tasks(kind).map(t=>text(t.word)).join(', ')||'None'}</p>`;
  const extra=mission.more?.[0];
  return `<section><h3>Version ${label}</h3>
    <h4>What went well</h4><ul>${mission.strengths.map(s=>`<li>${text(s.message)}</li>`).join('')||'<li>Nothing shown</li>'}</ul>
    <h4>Writing jobs</h4><ol>${tasks('power').map(job).join('')||'<li>None</li>'}</ol>
    ${extra?`<h4>If the student wants more</h4><ul>${job(extra)}</ul>`:''}
    <h4>Spelling words to fix</h4>${words('spelling')}
    <h4>Words to find a synonym for</h4>${words('word')}</section>`;
}

export function comparePage(rows,{oldBuild=buildMission,newBuild=buildMission}={}){
  const key={};
  const body=rows.map(({sample,old,now},i)=>{
    const flip=swapped(sample.name);
    key[sample.name]=flip?{A:'new',B:'old'}:{A:'old',B:'new'};
    const was=[old,oldBuild,sample],is=[now,newBuild,sample],[a,b]=flip?[is,was]:[was,is];
    return `<article><h2>${i+1}. Year ${sample.yearLevel}, ${text(sample.genre)}</h2>
      <div class="writing">${text(sample.transcript)}</div>
      <div class="pair">${version('A',...a)}${version('B',...b)}</div>
      <p class="choice">Which would help this student more? &nbsp; ☐ A &nbsp; ☐ B &nbsp; ☐ About equal<br>Anything untrue or unhelpful?</p></article>`;
  }).join('');
  const html=`<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Which feedback helps more?</title><style>
body{font:16px/1.5 system-ui,sans-serif;max-width:70rem;margin:auto;padding:1rem;color:#1d1d1f;background:#fff}
article{break-inside:avoid-page;border-top:2px solid #1d1d1f;padding:1rem 0 2rem}
.writing{white-space:pre-line;background:#f4f4f1;padding:1rem;border-radius:.4rem}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:1.5rem}
h4{margin:.9rem 0 .2rem}ul,ol{margin:0;padding-left:1.2rem}li{margin:.35rem 0}.choice{margin-top:1.2rem;min-height:5rem}
</style><h1>Which feedback helps more?</h1><p>Every piece of writing here is made up. Read it, compare the two versions, then tick one box. Both versions also show an example by another writer and a punctuation check, left out here to keep this short.</p>${body}</html>`;
  return {html,key};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [oldDir,newDir,out,oldApp]=process.argv.slice(2);
  if(!oldDir||!newDir||!out) throw Error('Use: node scripts/blind-compare.mjs <oldDir> <newDir> <out.html> [folder holding the old app]');
  const oldBuild=oldApp?(await import(pathToFileURL(path.resolve(oldApp,'preview-v5/mission.js')))).buildMission:buildMission;
  const read=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
  const files=fs.readdirSync(newDir).filter(f=>/^year\d.*\.json$/.test(f)&&fs.existsSync(path.join(oldDir,f))).sort();
  const rows=files.map(f=>({old:read(oldDir,f),now:read(newDir,f),name:f.slice(0,-5)}))
    .filter(r=>r.old.status===200&&r.now.status===200)
    .map(r=>({...r,sample:{...r.now.sample,name:r.name}}));
  const {html,key}=comparePage(rows,{oldBuild});
  fs.writeFileSync(out,html);
  fs.writeFileSync(out+'.key.json',JSON.stringify(key,null,2));
  console.log(`${rows.length} of ${files.length} pieces written to ${out}`);
}
