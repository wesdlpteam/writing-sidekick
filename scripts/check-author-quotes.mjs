// Checks every author quote, word for word, against its book on Project Gutenberg.
//   node scripts/check-author-quotes.mjs
import {authorQuotes,plainQuote} from '../preview-v5/author-quotes.js';
const quotes=Object.values(authorQuotes).flat(),tidy=s=>s.replace(/\s+/g,' ');
const books=new Map(await Promise.all([...new Set(quotes.map(q=>q.source))].map(async id=>{
  const r=await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`);
  if(!r.ok) throw Error('Could not fetch book '+id);
  return [id,tidy(await r.text())];
})));
const wrong=quotes.filter(q=>!books.get(q.source).includes(plainQuote(q.marked)));
wrong.forEach(q=>console.log('NOT IN THE BOOK:',q.book,'|',plainQuote(q.marked)));
console.log(quotes.length-wrong.length+' of '+quotes.length+' quotes match their book');
process.exit(wrong.length?1:0);
