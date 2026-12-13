// A few enclosed areas in the illustrations still show the white paper.
// Each entry gives the original width, height, then one x,y point inside
// each gap. Never key out white across a whole figure (eyes, pages, fur).
export const openings={
  axolotl4:[308,469, 78,259],
  axolotl5:[367,569, 65,215, 298,271, 237,309, 55,391, 213,144, 128,143, 97,112, 281,286,
    199,231, 150,47, 180,47, 138,56],
  cat1:[256,213, 179,158, 205,152],
  cat4:[280,431, 183,142, 212,232],
  cat5:[353,486, 186,64, 104,268, 103,205, 236,101, 116,319, 138,99, 145,154, 215,159,
    261,274, 68,128, 85,168],
  crane1:[208,466, 34,98, 35,100, 124,102, 123,105],
  crane2:[220,470, 168,186, 178,95, 98,111],
  crane3:[270,468, 200,189, 199,87, 114,104, 137,107],
  crane4:[295,474, 228,149, 105,129, 209,106, 201,108, 220,91, 133,102],
  crane5:[352,511, 268,271, 131,259, 80,256, 205,360, 138,123, 259,345, 223,135, 135,85,
    237,85, 139,76, 140,119],
  dash2:[232,519, 177,237],
  dash4:[296,523, 76,222, 46,98, 248,287, 250,307],
  dino4:[290,472, 190,260],
  dragon1:[163,170, 105,84],
  dragon2:[210,226, 109,89],
  dragon3:[293,322, 85,147, 164,169],
  dragon4:[343,432, 188,231],
  dragon5:[486,618, 274,296, 304,435, 129,239, 104,250, 189,395, 110,402, 97,227, 297,340,
    201,162, 225,569],
  fox3:[222,317, 109,173, 38,166, 39,175],
  fox5:[360,527, 163,245, 57,288, 52,323],
  koala4:[310,397, 79,237],
  koala5:[353,515, 70,299, 120,146, 95,279, 81,225],
  nova1:[228,552, 50,264, 122,132, 124,136],
  nova2:[225,552, 42,274, 116,132],
  nova3:[283,552, 110,129],
  nova4:[290,553, 174,134, 164,135, 118,134],
  nova5:[315,558, 203,125, 122,133],
  owl4:[288,392, 234,286],
  owl5:[380,493, 261,328],
  platypus2:[239,303, 85,184],
  platypus3:[241,328, 178,96, 177,211],
  platypus4:[310,429, 49,130],
  platypus5:[362,554, 108,263],
  quill2:[269,619, 208,248],
  quill4:[308,620, 255,208],
  spark1:[217,468, 79,25, 80,27, 129,26, 128,28, 16,56, 17,57, 187,71, 186,72,
    21,73, 165,86, 49,89],
  spark2:[235,473, 80,127, 82,27, 132,28, 87,42, 195,54, 19,58, 20,59, 23,74,
    169,87, 51,90, 53,91],
  spark3:[259,478, 182,47, 55,54, 235,53, 56,55, 234,55, 60,72, 230,71, 87,88],
  spark4:[283,488, 41,172, 57,115, 177,40, 247,53, 66,55, 246,56, 71,72, 242,72,
    241,73, 240,74, 98,89, 215,89],
  spark5:[328,530, 113,167, 71,200, 121,230, 114,248, 143,116, 180,62, 206,62, 240,120,
    242,137, 225,156, 207,173, 281,80, 280,81, 279,82, 276,98, 275,99, 277,60,
    206,168],
  // Alternate illustrations in the same library.
  'hero-dash':[697,846, 642,179, 517,265, 488,455, 502,234],
  'hero-nova':[634,1033, 438,232, 304,233, 329,245, 417,246],
  'hero-quill':[674,1000, 113,411, 143,168, 202,179, 139,204]
};

// Return the opacity to subtract from the UI, leaving the artwork untouched.
export function cutoutMask(form,width,height,pixels){
  const count=width*height;
  const mask=new Uint8ClampedArray(count);
  const light=new Uint8Array(count);
  for(let i=0,k=0;i<count;i++,k+=4){
    light[i]=Math.min(pixels[k],pixels[k+1],pixels[k+2]);
  }
  const points=openings[form];
  if(points && points[0]===width && points[1]===height){
    // Stop at coloured outlines. Feather the pale wash around glints,
    // so moving light can be seen through it without losing the gold.
    const queue=[];
    // Bloop's blue ribbon and the alternate sketches have paler outlines.
    const boundary=form==='axolotl5'?216:form.startsWith('hero-')?201:190;
    function visit(i){
      if(i<0 || i>=count || mask[i] || light[i]<boundary || !pixels[4*i+3]) return;
      const f=Math.min(1,(light[i]-boundary+1)/(243-boundary));
      mask[i]=Math.max(1,255*f*f*(3-2*f));
      queue.push(i);
    }
    for(let i=2;i<points.length;i+=2) visit(points[i+1]*width+points[i]);
    for(let head=0;head<queue.length;head++){
      const i=queue[head];
      visit(i-width);visit(i+width);
      if(i%width) visit(i-1);
      if(i%width!==width-1) visit(i+1);
    }
  }
  // Suppress the pale rim where a dark ink line was smoothed against
  // white. Only inspect the outermost pixel or the edge of a known gap.
  const outside=i=>pixels[4*i+3]<24 || mask[i]===255;
  for(let i=width+1;i<count-width-1;i++){
    const a=pixels[4*i+3];
    if(!a || mask[i]===255) continue;
    if(a<100) mask[i]=Math.max(mask[i],254*(1-(a/100)**2));
    if(light[i]<80 || !(outside(i-1)||outside(i+1)||outside(i-width)||outside(i+width))) continue;
    let dark=light[i];
    for(const n of [i-1,i+1,i-width,i+width]){
      if(pixels[n*4+3]>200) dark=Math.min(dark,light[n]);
    }
    if(dark>110 || light[i]-dark<36) continue;
    const ink=(255-light[i])/(255-dark);
    mask[i]=Math.max(mask[i],254*(1-ink**3));
  }
  return mask;
}

const masks=new Map();
function buildMask(img,id){
  const width=img.naturalWidth,height=img.naturalHeight;
  if(!width || !height || width*height>800000) return null;
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx) return null;
  ctx.drawImage(img,0,0);
  const mask=cutoutMask(id,width,height,ctx.getImageData(0,0,width,height).data);
  const layer=ctx.createImageData(width,height);
  for(let i=0;i<mask.length;i++) layer.data[4*i+3]=mask[i];
  ctx.putImageData(layer,0,0);
  return 'url("'+canvas.toDataURL()+'")';
}

// A single small CSS stencil per form for the session. Do not inspect
// workshop uploads. The original image is the fallback if canvas is off.
export function installCutouts(){
  if(!window.CSS?.supports('mask-composite','exclude')) return;
  document.addEventListener('load',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement)) return;
    const match=/^\.\.\/preview-v4\/art\/heroes\/([a-z]+-stage[1-5]|hero-[a-z]+)\.png$/.exec(img.getAttribute('src'));
    if(!match) return;
    const id=match[1].replace('-stage','');
    if(!masks.has(id)){
      try{masks.set(id,buildMask(img,id))}
      catch{masks.set(id,null)}
    }
    const layer=masks.get(id);
    if(layer){
      img.style.setProperty('--cutout',layer);
      img.classList.add('cutout');
    }
  },true);
}
