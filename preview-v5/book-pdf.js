import {paginate} from './edition.js';
// A small in-browser PDF writer for fixed A4 pages. Text, photos and artwork
// are separate objects so an editor can import them independently.
import {jpeg} from './portfolio.js';

async function photo(src){
  const image=new Image();
  image.src=src;
  await image.decode();
  const width=image.naturalWidth,height=image.naturalHeight;
  if(src.startsWith('data:image/jpeg;')) return {width,height,data:jpeg(src)};
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fff7e7';ctx.fillRect(0,0,width,height);ctx.drawImage(image,0,0);
  return {width,height,data:jpeg(c.toDataURL('image/jpeg',.92))};
}
const safe=s=>String(s).replace(/[^ -~]/g,' ').replace(/[()\\]/g,'\\$&');
const ink='.13 .08 .21',rust='.50 .20 .10',paper='1 .985 .94';

export async function bookPDF({pieces,plates}){
  const objects=[null,null,null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>'];
  const add=value=>objects.push(value)-1;
  const sheets=[],images=new Map();
  const page=()=>{
    const id=add(null),links=[],sources=[];
    let content='';
    sheets.push(id);
    return {
      id,
      box(x,y,w,h,color){content+=color+' rg '+[x,y,w,h].join(' ')+' re f\n'},
      label(x,y,size,value,color=ink,font="F"){content+='BT '+color+' rg /'+font+' '+size+' Tf '+x+' '+y+' Td ('+safe(value)+') Tj ET\n'},
      async picture(src,x,y,w,h){
        if(!images.has(src)){
          const {width,height,data}=await photo(src);
          const ref=add(new Blob(['<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+
            ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.size+' >>\nstream\n',data,'\nendstream']));
          images.set(src,{width,height,ref});
        }
        const {width,height,ref}=images.get(src);
        const ratio=Math.min(w/width,h/height),a=width*ratio,b=height*ratio;
        const key='P'+sources.length;
        sources.push('/'+key+' '+ref+' 0 R');
        content+='q '+[a,0,0,b,x+(w-a)/2,y+(h-b)/2].map(n=>n.toFixed(2)).join(' ')+' cm /'+key+' Do Q\n';
      },
      link(x,y,w,h,to){
        links.push(add('<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect ['+[x,y,x+w,y+h].join(' ')+'] /Dest ['+to+' 0 R /Fit] >>')+' 0 R');
      },
      finish(){
        const stream=add('<< /Length '+content.length+' >>\nstream\n'+content+'endstream');
        objects[id]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R /T 4 0 R >> /XObject << '+sources.join(' ')+' >> >> /Contents '+stream+' 0 R /Annots ['+links.join(' ')+'] >>';
      }
    };
  };
  const leaves=paginate(pieces),book=leaves.map(page);
  const total=leaves.findIndex(p=>p.kind==='chapter')-1;
  for(const [n,{kind,rows,item,sheet,index}] of leaves.entries()){
    const p=book[n];
    if(kind==='cover'||kind==='chapter'){
      await p.picture(plates[kind==='cover'?'cover':item.year],0,0,595,842);
      p.link(0,0,595,842,book[n+1].id);
    }else if(rows){
      p.box(0,0,595,842,paper);
      p.label(42,786,14,'M Y   W R I T I N G   J O U R N E Y',rust);
      p.label(42,712,51,'Contents',ink,'T');
      rows.forEach(({item:r,heading,leaf},i)=>{
        const y=643-61*i;
        if(heading)p.label(42,y,25,'Year '+r.year,rust,'T');
        else{
          p.label(42,y,17,'Year '+r.year+'   /   '+r.type);
          p.label(340,y,16,r.stamp);
        }
        p.label(508,y,16,leaf+1,heading?rust:ink);
        p.box(42,y-20,512,.65,'.78 .75 .71');
        p.link(42,y-19,512,57,book[leaf].id);
      });
      p.label(42,43,14,n+' / '+total);
      if(n>1){p.label(335,43,14,'Previous');p.link(325,26,87,45,book[n-1].id)}
      if(n<total){p.label(460,43,14,'Next page');p.link(449,26,100,45,book[n+1].id)}
    }else{
      p.label(29,807,17,'Year '+item.year+'   /   '+item.type,ink,'T');
      p.label(457,807,15,item.stamp);
      p.box(29,789,537,.8,ink);
      await p.picture(item.pages[sheet],18,52,559,732);
      p.box(29,48,537,.65,'.78 .75 .71');
      p.label(29,22,14,item.label);
      p.label(265,22,14,'Contents',rust);
      p.link(246,3,103,44,book[index].id);
      p.label(526,22,14,n+1);
    }
    p.finish();
  }
  objects[1]='<< /Type /Catalog /Pages 2 0 R >>';
  objects[2]='<< /Type /Pages /Count '+sheets.length+' /Kids ['+sheets.map(id=>id+' 0 R').join(' ')+'] >>';
  const parts=['%PDF-1.4\n'];
  let length=parts[0].length,xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
  for(let id=1;id<objects.length;id++){
    const blob=new Blob([id+' 0 obj\n',objects[id],'\nendobj\n']);
    xref+=String(length).padStart(10,'0')+' 00000 n \n';
    parts.push(blob);length+=blob.size;
  }
  return new Blob([...parts,xref,'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF'],{type:'application/pdf'});
}
