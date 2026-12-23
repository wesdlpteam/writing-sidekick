// Local dev server: static files + /api/feedback. MOCK=1 skips OpenAI.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleFeedback } from "./api/feedback.js";
import { differingPart } from "./api/_spelling.js";
import { handleSurvey } from "./api/_survey.js";
import { handleSpeak } from "./api/speak.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv.find((a) => a.startsWith("--port="))?.slice(7)) || 4173;
const MOCK = process.env.MOCK === "1" || process.argv.includes("--mock");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
};

const MOCK_TRANSCRIPT =
  "On the weekend I went to the beach with my famly. We packed there bags and walked to the sand.\nThe waves were huge and I got dumped!\nAfter that we had fish and chips.";

const crit = (key, label, sub, status, strength, nextStep, powerUp = null) => ({ key, label, sub, status, strength, nextStep, powerUp });

// Same shape as the server's normalised response (see validateFeedback in api/feedback.js).
const MOCK_PAYLOAD = {
  headline:
    "'I got dumped!' is the best moment in your recount, and your exclamation mark makes it pop. Now add what you felt and heard so your reader is in the wave with you.",
  criteria: [
    crit("audience", "Audience", "hooking and helping your reader", "steady", "'I got dumped!' is short and punchy, so your big moment stands out.", "Start with the wave, not the weekend, so your reader is hooked from line one."),
    crit("text_structure", "Text structure", "beginning, middle and end", "steady", "You have a beginning (the trip), a middle (the wave) and an end (fish and chips).", "Finish with how you felt, not just what you ate."),
    crit("ideas", "Ideas", "what your writing is about", "steady", "Getting dumped by a huge wave is a great moment to build your recount around.", "Tell us one more thing that happened at the beach."),
    crit("character_setting", "Characters and setting", "who, where and when", "next_step", "", "We never see the beach. Add one detail about the sand or the sky.", 1),
    crit("vocabulary", "Vocabulary", "your word choices", "next_step", "'huge' and 'dumped' are strong picks.", "Swap 'went' and 'had' for verbs that show how: see Word power below."),
    crit("cohesion", "Cohesion", "how your ideas link up", "strength", "'After that' links your events in order.", "Try 'Later' or 'At last' too, so it is not always 'After that'."),
    crit("paragraphing", "Paragraphing", "chunking your ideas", "steady", "", "One paragraph is fine for three sentences. When you write more, start a new one for the fish and chips."),
    crit("sentence_structure", "Sentence structure", "building good sentences", "next_step", "All three of your sentences are complete.", "Start one sentence with a W word.", 2),
    crit("punctuation", "Punctuation", "capitals, full stops and more", "strength", "Capital letters and full stops are all in place, and your exclamation mark lands on the exciting bit.", "Try a comma after an opener, like 'After that,'."),
    crit("spelling", "Spelling", "getting words right", "steady", "'weekend', 'beach' and 'waves' are all spelt right.", "Read your writing slowly and check each word."),
  ],
  powerUps: [
    {
      area: "character_setting",
      areaLabel: "Characters and setting",
      skill: "Put your reader on the sand",
      why: "'I got dumped!' is short and punchy. Adding when and where tells your reader more about the moment.",
      yourLine: "The waves were huge and I got dumped!",
      rule: "Add when it happened at the front with a comma, and where it happened at the end.",
      example: { before: "The dog ran off.", after: "After lunch, the dog ran off down the muddy track." },
      move: {
        key: "sentence_expansion",
        name: "Sentence expansion",
        rule: "Start with a short sentence that makes sense on its own, like 'The surfer paddled out.' and add when, where, why or how. The when usually goes at the front, followed by a comma.",
        example: "At sunrise, the surfer paddled out past the break to catch the first wave.",
      },
      nowYou: "Add when and where to your line.",
    },
  ],
  // Kept in reserve for a second power-up or a misread line.
  morePowerUps: [
    {
      area: "sentence_structure",
      areaLabel: "Sentence structure",
      skill: "Start with While or When",
      why: "'After that' links your events nicely; a While or When start makes the sentence flow like a story.",
      yourLine: "After that we had fish and chips.",
      rule: "Begin with While or When, say what was happening, add a comma, then finish the sentence.",
      example: { before: "Then we played a game.", after: "While the rain poured down, we played a game inside." },
      move: {
        key: "subordinating_conjunction",
        name: "Subordinating conjunction start",
        rule: "Begin with a subordinating conjunction like Although, When, Since, After, Before, If or Even though, write that first part, add a comma, then finish the sentence.",
        example: "When the bell rang, we sprinted to the oval.",
      },
      nowYou: "Start your line with While or When.",
    },
    {
      area: "ideas",
      areaLabel: "Ideas",
      skill: "Show the feeling",
      why: "Your reader wants to know how the wave felt.",
      yourLine: "The waves were huge and I got dumped!",
      rule: "Say what your body did, so the reader can work out the feeling.",
      example: { before: "I was scared.", after: "My knees shook and I held on to the rail." },
      nowYou: "Add what your body did when the wave hit.",
    },
  ],
  errorTotals: { spelling: 1, punctuation: 0, capital_letters: 0, full_stops: 1, list_commas: 0, apostrophes: 0, speech: 0 },
  spellingStatus: "words",
  spellingWords: [
    { wrote: "famly", correct: "family", sentence: "On the weekend I went to the beach with my famly.", kind: "sounds", tricky: [3, 4] },
    { wrote: "there", correct: "their", sentence: "We packed there bags and walked to the sand.", kind: "sound_alike", tricky: [3, 5] },
  ],
  wordBoost: {
    swaps: [
      { from: "huge", to: ["big", "enormous", "gigantic", "colossal"] },
      { from: "went", to: ["walked", "raced", "wandered", "trekked"] },
    ],
    before: "The waves were huge and I got dumped!",
    after: "The gigantic snowdrift swallowed the little red sled whole.",
    challenge: [
      { word: "dumped", sentence: "The waves were huge and I got dumped!" },
      { word: "beach", sentence: "On the weekend I went to the beach with my famly." },
      { word: "had", sentence: "After that we had fish and chips." },
    ],
  },
};

// Practice mode judges a synonym with a tiny word list, so the challenge can be tried offline.
const MOCK_SYNONYMS = {
  dumped: ["dropped", "tossed", "thrown", "slammed", "tumbled", "flung"],
  beach: ["shore", "seaside", "coast", "sand", "seashore"],
  had: ["ate", "munched", "enjoyed", "devoured", "shared", "gobbled"],
};
function mockSynonym({ word, attempt }) {
  const w = String(word || "").trim().toLowerCase();
  const a = String(attempt || "").trim().toLowerCase();
  if (!a) return { status: 400, payload: { error: "Type a word first." } };
  if (a === w) return { verdict: "no", note: "That is the same word. Try a different one that means the same thing." };
  if ((MOCK_SYNONYMS[w] || []).includes(a)) return { verdict: "yes", note: `'${a}' means the same as '${w}' here. Nice one!` };
  if (a.length > 3 && (MOCK_SYNONYMS[w] || []).some((s) => s.startsWith(a.slice(0, 3)))) return { verdict: "close", note: `'${a}' is close. Check the spelling, or try another word.` };
  return { verdict: "no", note: `'${a}' means something different from '${w}'. Have another go.` };
}

// Practice mode: right when the attempt matches, else a fixed hint with the differing part lit up.
function mockSpelling({ wrote, correct, attempt } = {}) {
  const a = String(attempt || "").trim();
  const c = String(correct || "").trim();
  if (!/^[A-Za-z'-]+$/.test(a)) return { status: 400, payload: { error: "Just letters, please: type one word with no spaces." } };
  if (a.toLowerCase() === c.toLowerCase()) return { verdict: "right", hint: "" };
  const [s, e] = differingPart(a, c).attempt;
  const highlight = s === e ? [Math.max(0, s - 1), Math.min(a.length, e + 1)] : [s, e];
  if (a.toLowerCase() === String(wrote || "").trim().toLowerCase()) {
    return { verdict: "same", hint: "That's the same spelling as before. Try a different spelling for the highlighted part.", highlight };
  }
  return { verdict: "try_again", hint: "Most of your sounds are right. Look at the highlighted part. Which other spelling could make that sound?", highlight };
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 10_000_000) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

// Round 2 mock: answers like the real server. Identical writing gets the free "looks the same"
// reply; otherwise the new sentences are celebrated (invented, but always quoting the new text).
const sameWords = (v) => String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
function mockLevelUp(levelUp = {}) {
  if (sameWords(levelUp.before) === sameWords(levelUp.after)) {
    return {
      cheer: "This looks the same as your first version. Did your changes go into your book? Snap the page with your changes on it and I will take another look.",
      wins: [],
      spellingFixed: [],
      next: "",
      unchanged: true,
    };
  }
  const old = sameWords(levelUp.before);
  const fresh = String(levelUp.after || "").split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x && !old.includes(sameWords(x)));
  const power = (Array.isArray(levelUp.powerUps) ? levelUp.powerUps : [])[0];
  const wins = [];
  if (fresh[0]) wins.push({ what: power?.skill ? `Power-up 1 used: ${power.skill}` : "New detail added", evidence: fresh[0] });
  if (fresh[1]) wins.push({ what: "Another new sentence", evidence: fresh[1] });
  return {
    cheer: fresh[0] ? `You changed your writing, and '${fresh[0].slice(0, 70)}' tells the reader more. Well done for going back to your book.` : "You went back to your book and changed your writing. That is what real writers do.",
    wins,
    spellingFixed: [],
    next: "Try one more power-up on a different sentence next time.",
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Trial survey. Mock: logs each saved row and answers stats for the password "test".
  if (url.pathname === "/api/survey" && req.method === "POST") {
    res.setHeader("Content-Type", "application/json");
    let body = {};
    try {
      body = JSON.parse((await collectBody(req)) || "{}");
    } catch {}
    const result = MOCK
      ? body.stats
        ? body.password === "test"
          ? { status: 200, payload: { total: 7, years: {
              1: { children: 3, understood: { yes: 2, bit: 1, no: 0 }, liked: { yes: 3, bit: 0, no: 0 }, stronger: { yes: 1, bit: 1, no: 1 } },
              4: { children: 4, understood: { yes: 3, bit: 1, no: 0 }, liked: { yes: 2, bit: 1, no: 1 }, stronger: { yes: 2, bit: 2, no: 0 } } } } }
          : { status: 401, payload: { error: "That password didn't work." } }
        : (console.log("[mock survey]", JSON.stringify(body)), { status: 200, payload: { ok: true } })
      : await handleSurvey(body, { fetchImpl: fetch, env: process.env });
    res.writeHead(result.status).end(JSON.stringify(result.payload));
    return;
  }

  // The natural voice. Mock: a fixed recording stands in, so nothing is paid for.
  if (url.pathname === "/api/speak" && req.method === "POST") {
    let body = {};
    try {
      body = JSON.parse((await collectBody(req)) || "{}");
    } catch {}
    const result = MOCK
      ? { status: 200, audio: fs.readFileSync(path.join(ROOT, "preview-v5/voice/welcome.mp3")), contentType: "audio/mpeg" }
      : await handleSpeak(body, { fetchImpl: fetch, env: process.env });
    res.writeHead(result.status, { "Content-Type": result.contentType || "application/json", "Cache-Control": "no-store" });
    res.end(result.audio || JSON.stringify(result.payload));
    return;
  }

  if (url.pathname === "/api/feedback") {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    if (req.method !== "POST") {
      res.writeHead(405).end(JSON.stringify({ error: "Method not allowed" }));
      return;
    }
    let body = {};
    try {
      body = JSON.parse((await collectBody(req)) || "{}");
    } catch {
      res.writeHead(400).end(JSON.stringify({ error: "Bad request" }));
      return;
    }
    if (MOCK) {
      if (body.orientation) {
        res.writeHead(200).end(JSON.stringify({ rotate: 0 }));
        return;
      }
      if (body.synonymCheck) {
        await new Promise((r) => setTimeout(r, 500));
        const result = mockSynonym(body.synonymCheck);
        res.writeHead(result.status || 200).end(JSON.stringify(result.payload || result));
        return;
      }
      if (body.spellingCheck) {
        await new Promise((r) => setTimeout(r, 400));
        const result = mockSpelling(body.spellingCheck);
        res.writeHead(result.status || 200).end(JSON.stringify(result.payload || result));
        return;
      }
      await new Promise((r) => setTimeout(r, 1200)); // simulate thinking time
      if (body.levelUp) {
        res.writeHead(200).end(JSON.stringify(mockLevelUp(body.levelUp)));
        return;
      }
      const hasPhotos = (Array.isArray(body.images) && body.images.length) || body.image;
      const payload = hasPhotos
        ? { transcript: MOCK_TRANSCRIPT }
        : { transcript: typeof body.transcript === "string" ? body.transcript.trim() : "", ...MOCK_PAYLOAD };
      res.writeHead(200).end(JSON.stringify(payload));
      return;
    }
    const { status, payload } = await handleFeedback(body, { fetchImpl: fetch, env: process.env });
    res.writeHead(status).end(JSON.stringify(payload));
    return;
  }

  let filePath = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const resolved = path.resolve(ROOT, "." + filePath);
  if (!resolved.startsWith(ROOT) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    return;
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(resolved).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(resolved).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Writing Sidekick dev server: http://localhost:${PORT} ${MOCK ? "(MOCK mode)" : ""}`);
});
