// Picks the child's own misspelt words to practise. Evidence comes from inspectEditing().spelling.
// Words are never invented: every word here is one the child wrote that the audit verified.
// Also pairs that sound nearly the same, where the mistake is in the meaning and not the sounds.
export const SOUND_ALIKES = [
  ["there", "their", "they're"], ["to", "too", "two"], ["your", "you're"], ["where", "were", "wear"],
  ["no", "know"], ["here", "hear"], ["right", "write"], ["one", "won"], ["for", "four"], ["new", "knew"],
  ["by", "buy"], ["see", "sea"], ["our", "hour"], ["wood", "would"], ["whole", "hole"], ["which", "witch"],
  ["piece", "peace"], ["meet", "meat"], ["tail", "tale"],
  ["of", "off"], ["then", "than"], ["past", "passed"], ["board", "bored"], ["threw", "through"],
  ["weather", "whether"], ["break", "brake"],
];
const MOST_WORDS = 3;

const apostrophes = (s) => s.replace(/[’‘`]/g, "'");
const lower = (s) => apostrophes(s).toLowerCase();

export function isSoundAlike(wrote, correct) {
  const a = lower(wrote), b = lower(correct);
  return a !== b && SOUND_ALIKES.some((g) => g.includes(a) && g.includes(b));
}

// Common prefix, then common suffix that may not overlap it. Ranges are [start, end) in each word.
export function differingPart(attempt, target) {
  const a = attempt.toLowerCase(), t = target.toLowerCase();
  const most = Math.min(a.length, t.length);
  let p = 0;
  while (p < most && a[p] === t[p]) p++;
  let s = 0;
  while (s < most - p && a[a.length - 1 - s] === t[t.length - 1 - s]) s++;
  return { attempt: [p, a.length - s], target: [p, t.length - s] };
}

// Edge punctuation off; apostrophes inside a word stay.
const edgeTrim = (w) => w.replace(/^[^\p{L}\p{N}]+/u, "").replace(/[^\p{L}\p{N}]+$/u, "");

// Words of a phrase with their offsets inside it.
function wordsOf(phrase) {
  return [...phrase.matchAll(/\S+/g)].map((m) => {
    const word = edgeTrim(m[0]);
    return { word, at: m.index + (word ? m[0].indexOf(word) : 0) };
  });
}

// A capital mid-sentence means a name, so skip it. Sentence start: only spaces back to . ! ? a newline or the start.
function atSentenceStart(transcript, at) {
  let i = at - 1;
  while (i >= 0 && /[ \t\u00a0]/.test(transcript[i])) i--;
  return i < 0 || /[.!?\n\r]/.test(transcript[i]);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The sentence around this very mistake. The same word can be right earlier in the writing, and
// the card marks the first copy it finds, so the line starts after any earlier one.
const SENTENCE_MOST = 200, EACH_SIDE = 68;
function sentenceFor(transcript, wrote, start) {
  const re = new RegExp(`(?<![\\p{L}\\p{N}'])${escapeRe(wrote)}(?![\\p{L}\\p{N}'])`, "giu");
  const places = [...transcript.matchAll(re)].map((m) => m.index);
  if (!places.length) return "";
  const at = places.includes(start) ? start : places[0];
  const sentences = (s) => s.split(/\n+|(?<=[.!?])\s+/);
  let before = sentences(transcript.slice(0, at)).pop().trimStart();
  let after = sentences(transcript.slice(at + wrote.length))[0].trimEnd();
  const earlier = [...before.matchAll(re)].pop();
  if (earlier) before = `…${before.slice(earlier.index + earlier[0].length).trimStart()}`;
  if (before.length + wrote.length + after.length > SENTENCE_MOST) {
    if (before.length > EACH_SIDE) before = `…${before.slice(-EACH_SIDE).replace(/^\S*\s*/, "")}`;
    if (after.length > EACH_SIDE) after = `${after.slice(0, EACH_SIDE).replace(/\s*\S*$/, "")}…`;
  }
  return before + transcript.slice(at, at + wrote.length) + after;
}

export function pickSpellingWords(evidence, transcript, { yearLevel, totalSpelling } = {}) {
  if (totalSpelling === null) return { status: "unavailable", words: [] };
  if (totalSpelling === 0) return { status: "clear", words: [] };
  const found = new Map();
  for (const item of Array.isArray(evidence) ? evidence : []) {
    if (typeof item?.quote !== "string" || typeof item?.correction !== "string") continue;
    const wrote = wordsOf(item.quote);
    const correct = wordsOf(item.correction);
    if (!wrote.length || wrote.length !== correct.length) continue;
    wrote.forEach((w, i) => {
      const c = correct[i].word;
      if (!w.word || !c) return;
      if (w.word.toLowerCase() === c.toLowerCase()) return;
      if (lower(w.word).replace(/'/g, "") === lower(c).replace(/'/g, "")) return;
      const start = (Number.isInteger(item.start) ? item.start : 0) + w.at;
      if (/^\p{Lu}/u.test(c) && c !== "I" && !atSentenceStart(transcript, start)) return;
      const key = w.word.toLowerCase();
      const seen = found.get(key);
      if (seen) { seen.count++; seen.start = Math.min(seen.start, start); return; }
      // Straight apostrophes in the right spelling, so the typed-word check accepts it.
      found.set(key, { wrote: w.word, correct: apostrophes(c), count: 1, start });
    });
  }
  // Years 1 and 2 are still learning which letters make which sounds, so those words come first.
  const later = (w) => (Number(yearLevel) <= 2 && isSoundAlike(w.wrote, w.correct) ? 1 : 0);
  const words = [...found.values()]
    .sort((a, b) => b.count - a.count || later(a) - later(b) || a.correct.length - b.correct.length || a.start - b.start)
    .slice(0, MOST_WORDS)
    .map(({ wrote, correct, start }) => ({
      wrote,
      correct,
      sentence: sentenceFor(transcript, wrote, start),
      kind: isSoundAlike(wrote, correct) ? "sound_alike" : "sounds",
      tricky: differingPart(apostrophes(wrote), correct).target,
    }));
  return { status: words.length ? "words" : "none_to_practise", words };
}
