// Align the child's attempt using the fewest edits. A neighbouring swap
// marks both letters for review. Never return a missing or corrected letter.
export function letterCheck(attempt, target) {
  const fold = s => Array.from(s.toLowerCase().replace(/[‘’`]/g,"'"));
  const a = fold(attempt), b = fold(target);
  const cost = Array.from({length:a.length+1},()=>[]);
  for (let i=a.length;i>=0;i--) for (let j=b.length;j>=0;j--) {
    const swap = i+1<a.length && j+1<b.length && a[i]===b[j+1] && a[i+1]===b[j];
    cost[i][j] = i===a.length ? b.length-j : j===b.length ? a.length-i :
      a[i]===b[j] ? cost[i+1][j+1] :
      1+Math.min(cost[i+1][j],cost[i][j+1],cost[i+1][j+1],swap?cost[i+2][j+2]:Infinity);
  }
  const cells=[];
  const chars=Array.from(attempt);
  let i=0,j=0;
  const take=ok=>cells.push({letter:chars[i++],ok});
  while (i<a.length || j<b.length) {
    const next=cost[i][j]-1;
    if (a[i]===b[j]) {take(true); j++;}
    else if (i+1<a.length && j+1<b.length && a[i]===b[j+1] && a[i+1]===b[j] && cost[i+2][j+2]===next) {
      take(false);take(false);j+=2;
    } else if (cost[i+1]?.[j+1]===next) {take(false);j++;}
    else if (cost[i+1]?.[j]===next) take(false);
    else {
      if (!cells.at(-1)?.gap) cells.push({gap:true});
      j++;
    }
  }
  return cells;
}

export function showLetterCheck(container, attempt, target, year=3, meaning=false, tries=1) {
  const cells=letterCheck(attempt,target);
  const row=document.createElement("span");
  row.className="letter-check";
  row.setAttribute("role","img");
  row.setAttribute("aria-label",cells.map(c=>c.gap?"gap":c.letter+(c.ok?" tick":" check again")).join(", "));
  for(const cell of cells){
    const unit=document.createElement("span");
    unit.className=cell.gap?"missing":cell.ok?"matched":"rethink";
    unit.textContent=cell.letter || " ";
    row.append(unit);
  }
  container.prepend(row);
  if(cells.every(c=>c.ok)) return "";
  if(meaning) return "Which word fits what you mean?";
  if(tries>=3) return year===1?"Check it with a friend.":"Ask a partner to check the part without a tick.";
  if(!cells.some(c=>c.ok)) return year===1?"Say the first sound.":"Say the word slowly. Which sound comes first?";
  if(cells.some(c=>c.gap)) return year===1?"What goes in the gap?":"Keep the ticked letters. What belongs in the gap?";
  return year===1?"Check the letters without ticks.":tries===1?"Keep the ticked letters. Check the rest.":"Say the word slowly. Which spelling could you change?";
}
