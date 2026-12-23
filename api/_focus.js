// Which idea the child works on first. The model offers up to three; this decides their order.
import { wordsOf } from "./_words.js";

// A child with plenty to say often runs a whole paragraph together as one breathless sentence,
// chained with and, so, but then and then. The model kept spending its power-ups stretching
// areas it had already called a strength, so this check is deterministic: long sentence plus
// several joins is a run-on, and a pattern of them outranks every other target.
const JOIN_WORDS = /\b(?:and then|but then|so then|and|but|so|then|because)\b/gi;
const RUN_ON_MIN_WORDS = 30;
const RUN_ON_MIN_JOINS = 3;
// One offending sentence is a pattern only when it swallows this much of the whole piece.
const RUN_ON_SHARE = 0.25;
export function findRunOns(transcript) {
  const total = wordsOf(transcript).length;
  const found = [];
  for (const line of String(transcript || "").split(/(?<=[.!?])\s+|\n+/)) {
    const sentence = line.trim();
    const words = wordsOf(sentence).length;
    if (words < RUN_ON_MIN_WORDS) continue;
    const joins = (sentence.match(JOIN_WORDS) || []).length;
    if (joins < RUN_ON_MIN_JOINS) continue;
    found.push({ sentence, words, joins });
  }
  found.sort((a, b) => b.joins - a.joins || b.words - a.words);
  const share = total ? found.reduce((sum, f) => sum + f.words, 0) / total : 0;
  return found.length >= 2 || (found.length === 1 && share >= RUN_ON_SHARE) ? found : [];
}

// Missing full stops are a need only as a pattern: two or more, and at least a fifth of the
// sentences. One slip is an editing job, not a writing job.
const ENDINGS_MIN = 2;
const ENDINGS_SHARE = 0.2;
// Eight words joined into one better sentence are still eight words. A piece this short needs
// another idea before any work on its sentences, unless the child says there is more of it.
const SHORT_WORDS = (yearLevel) => (yearLevel >= 3 ? 15 : 8);
export const isShortPiece = (transcript, yearLevel) => wordsOf(transcript).length < SHORT_WORDS(yearLevel);
export function sentenceNeed(transcript, missing, { yearLevel = 0, part = false } = {}) {
  if (yearLevel && !part && isShortPiece(transcript, yearLevel)) return { kind: "short" };
  if (findRunOns(transcript).length) return { kind: "run_on" };
  if (!Number.isInteger(missing) || missing < ENDINGS_MIN) return null;
  const ended = (String(transcript || "").match(/[.!?]+/g) || []).length;
  return missing / (ended + missing) >= ENDINGS_SHARE ? { kind: "endings", count: missing } : null;
}

// A job that makes sentences longer is no help to a child who is not ending them yet.
const LONGER = new Set(["sentence_combining", "sentence_expansion"]);
const makesLonger = (p) => LONGER.has(p.move?.key) || /\b(?:combin|join|expand)/i.test(`${p.skill || ""} ${p.nowYou || ""}`);
const MOST_IDEAS = 3;
// `clash(a, b)` says two ideas cannot both be offered (the same area, or the same words). The one
// that comes later gives way, after the ordering, so a needed repair is never the one lost.
export function orderNextSteps(powerUps, { need = null, strengths = new Set(), clash = () => false } = {}) {
  const rest = [...powerUps];
  if (!rest.length) return [];
  const take = (test) => {
    const at = rest.findIndex(test);
    return at < 0 ? null : rest.splice(at, 1)[0];
  };
  const repair = need?.kind === "short"
    ? take((p) => p.move?.key === "elaborate") || take((p) => p.area === "ideas")
    : need && (take((p) => p.move?.key === "run_on_fix")
    || take((p) => p.area === "sentence_structure" && !makesLonger(p))
    || take((p) => !makesLonger(p)));
  const first = repair || rest.shift();
  // After a job on a weaker area, the next idea builds on something the child already does well.
  const stretch = strengths.has(first.area) ? null : take((p) => strengths.has(p.area) && !clash(first, p));
  const kept = [];
  for (const idea of [first, stretch, ...rest]) {
    if (idea && !kept.some((earlier) => clash(earlier, idea))) kept.push(idea);
  }
  return kept.slice(0, MOST_IDEAS);
}
