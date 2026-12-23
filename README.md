# Writing Sidekick (Years 1 to 6)

An iPad web app for primary students. A student picks their year level, photographs
their handwritten writing or picks photos of it from the iPad's photo album (up to four
pages; a page snapped sideways or upside down is turned upright automatically before it
is read), checks the typed-out words page by page, and gets one clear next step matched to
the Australian Curriculum (ACARA v9) expectations for their year.
The server stores nothing.

## What the feedback looks like

Every piece becomes one short mission: one thing worth changing in the writing, a few spelling
words and a quick punctuation check. The student does the work in their own book. The design and
the reasons for it are in `docs/superpowers/specs/2026-12-22-one-best-next-step-design.md`.

- **What went well.** Real strengths, each quoting the student's own words.
- **One power-up.** The one change that would help this piece most. The model judges the whole piece
  before any single line, and the server settles the order (`api/_focus.js`): a half sentence or a
  run-on comes first, and the idea after a repair stretches something the student already does
  well. In Years 1 and 2 the first job adds or joins an idea. The card shows the student's line, the
  strategy on another writer's sentence (never theirs rewritten) and one instruction.
- **Up to three spelling words**, always the student's own. Try it, then a hint that fits the kind
  of mistake (`preview-v5/spelling-help.js`), then see the word, hide it and write it from memory.
  The word is never shown before the first try. A sound-alike such as there/their is taught by its
  meaning. Spelling is checked on the device, with no AI call.
- **One synonym** from Year 3, when there are fewer than three spelling words. A small AI call says
  whether the word fits.
- **A short punctuation check**, counted by type for the year (Australian Curriculum v9). Years 1
  and 2 see what to look for without numbers.
- **A second power-up, only if they want one.** It is offered after the mission is finished, and
  "Not now" costs nothing.

A child can add up to four pages. They are read two at a time, and a page that was read is kept if another
one fails. Years 3 to 6 are asked "Is that all of your writing?" before it is sent. The app only talks
about an ending when they tap Yes, because it cannot know what is on a page it has not seen.

Every card has a way out. "That's not what I wrote" removes a card the app misread, or swaps in the
next idea, and can be undone. "I'm stuck" gives a smaller step and then lets the student leave the
job. "Hear it" reads the card, or just the spelling word, in the natural voice, or the device's own English voice when that is off or fails. If the
handwriting reader could not read a word, the student can type it or leave it.

A finished mission is always worth 100 XP, however many mistakes were in the writing, and the second
power-up adds 20. Leaving a job never stops a mission from finishing.

The ten areas behind the feedback (audience, text structure, ideas, characters and setting or
persuasive devices, vocabulary, cohesion, paragraphing, sentence structure, punctuation and spelling)
are never shown as a list or a score.

The app is student-only for now: there is no teacher settings screen, and students choose their own
year level.

The area names follow the national writing assessment criteria; the descriptions used in
the prompt and the app are written in our own words (the marking guides themselves are
not reproduced here). The writing strategies follow the approach of The Writing Revolution (the
Hochman Method), which the school uses for writing instruction; "strategies" is the book's own
word for them, the names are theirs, the explanations and examples are ours, and none of their
materials are reproduced. See
`docs/research/writing-revolution-brief.md` and `docs/research/twr-section-i.md`. The supplied
TWR 2.0 sentences section is distilled in `api/_twr.js` and used by generation and review;
the book itself is not uploaded, reproduced, or used to retrain a model.

The approach follows what the feedback research says works: answer "where to next?",
stay specific to the task, show the improvement rather than just naming it, and leave
the child something to do.

## How the AI part works

Two separate steps, so each has one job:

0. Which way up? A small copy of each page goes to the model at low detail, which answers
   with the turn (0, 90, 180 or 270 degrees) that makes the writing upright. The app turns
   the page itself before reading it, so a photo taken sideways reads as well as one taken
   straight. An unclear answer means no turn, and the Rotate button is still there.
1. Reading the handwriting. The photos go to a vision model at full image detail with
   strict copy rules: keep every misspelling, keep every apostrophe and punctuation mark,
   leave out crossed-out words, put inserted words where the caret points, keep line
   breaks and page order. A second pass compares the draft against the same photo. Unreadable
   words or marks appear as [unclear], never silent guesses. Every year level then checks the
   typing and can fix anything the app misread before the feedback is requested.
2. Feedback. Only the checked text goes to the model, with the year-level expectations,
   the genre guide and the skill bank. A separate teaching editor improves the draft and audits
   editing errors using exact quoted occurrences. The server validates those occurrences and
   calculates totals; model-supplied totals are ignored. Corrections remain server-side.
   Each category is validated independently; a capital and an apostrophe can both be fixed
   on the same word. Pure case, punctuation and spacing changes are classified by their
   actual change. Incomplete or invalid audits get one focused recheck when time permits,
   without regenerating the teaching feedback. If that fails, confirmed categories remain
   visible and only unresolved counts show unavailable, never a guessed zero. A failed teaching review asks the
   child to retry instead of displaying unchecked feedback.

The extra image check is bounded to 25 seconds. Feedback generation has 30 seconds. The
independent teaching review (up to 100 seconds) and the editing audit (up to 90 seconds,
low reasoning) then run side by side, all within a 170-second server budget under the
client's 180-second limit. The audit is a separate call on purpose: when it lived inside the
review, real two-page writing made the reviewer reason past its time and token limits and
the child saw an error instead of feedback. The reviewer uses medium reasoning and the
complete output schema, and checks the student's existing skills and surrounding sentences
before choosing targets. Provider retries share the same time budget. The optional editing
recheck gets at most 25 seconds from whatever budget remains; it adds no extra call when the
original audit is valid. Each stage logs a one-line reason to the server log when it fails
(never the child's writing). These checks add model cost and latency; they reduce failure
modes but cannot guarantee perfect handwriting or feedback.

Photos are cleaned up on the iPad first (uneven lighting flattened so the page reads
white and the ink dark, like a phone's document scan) and sent at up to 2000 pixels.

## Try it on this computer (no AI key needed)

Double-click `start-app.bat`. A browser opens with the app in practice mode:
the feedback is a canned example, but every screen works.

## Real feedback needs an OpenAI key

1. Copy `.env.example` to a new file called `.env`.
2. Paste your OpenAI API key into it, on the line that mentions the key.
3. The `.env` file stays on this computer; it is ignored by version control and never shared.

Feedback and the reading step both default to `gpt-6.1-terra` (switched on 2026-10-27). For
feedback, a side-by-side run on 27 invented pieces had it deliver 26 (`gpt-5.6-terra` 17), in a
median 20 seconds instead of 95, for about half the cost. For reading, on 9 real scanned pages read
three times each, it got 4 or 5 of 20 hand-checked hard words wrong where `gpt-6-sol` got 10 or 11,
mostly because it kept children's misspellings as written. It was also faster and half the price. `OPENAI_MODEL` changes the feedback model and `OPENAI_TRANSCRIBE_MODEL` the reading
step. The independent teaching/editing reviewer follows the feedback default; `OPENAI_REVIEW_MODEL`
overrides it. Any model you pick must accept `reasoning_effort: "none"` (gpt-6.1-sol and
gpt-6-astra do not). The Listen buttons use the natural voice (`api/speak.js`) when it is on, and the iPad's own voice otherwise.
The natural voice (`gpt-4o-mini-tts` with `marin`) is paid and off by default; set
`SPEAK_ENABLED=1` in Vercel to turn it on (`OPENAI_TTS_MODEL` and `OPENAI_TTS_VOICE` then
apply), and the app would need changing to call it again.

Two things keep the cost down (measured 2026-10-01: about 3c per piece in a class, down from 9c):

- **Prompt cache.** The draft and review prompts mark where the rulebook a class shares ends, so
  the next child in the same year and genre reads it at a tenth of the price. The child's writing
  is never cached. Only the run-on note quotes the child, so it sits after the markers. Keep the
  rest of the prompt order as it is: regrouping the sections changed the teaching review's
  judgement on a strong poem.
- **Flex lane.** Reading the page, the draft, the editing audit and the review ask OpenAI for its
  half-price `flex` service tier. When OpenAI is busy it answers 429 at once (free) and the request
  goes again at the normal price. Set `OPENAI_FLEX=off` in Vercel if feedback ever gets slow, or
  if you switch to a model that does not offer the flex tier. Server logs say "flex lane busy"
  each time a request is bounced.

## The live site

Share this link: https://wesdlpteam.github.io/writing-sidekick/

The page is hosted by GitHub Pages straight from the `main` branch of this repo, so
every push to `main` updates the live site within a minute or two.

GitHub Pages only serves files, so the one server function (`api/feedback.js`, the part
that talks to OpenAI) runs on Vercel at https://writing-sidekick.vercel.app and accepts
browser calls only from the GitHub Pages address. Vercel also redeploys on every push.
The OpenAI key and model names live as environment variables in the Vercel project
settings, using the same variable names as `.env.example`. They are never in the repo.

On an iPad, open the site in Safari and use Share, then Add to Home Screen, so it
looks and launches like a normal app.

## Privacy and safeguarding

- No accounts, no database, no analytics. The server function responds and forgets. The two-book
  version keeps the year, teams, XP and any pages a student chooses to save in that browser. The
  working copy of the writing and feedback stays in memory until "Finish and clear", leaving the
  page, or 25 minutes untouched on the feedback screens and 10 minutes on the others (a warning
  shows first).
- The photo and typed writing do go to OpenAI's API to be read and given feedback. With the natural
  voice on, words read aloud go to OpenAI too. With the iPad's voice, they stay on the iPad. `privacy.html` (linked from the app as "For adults") is a
  draft explanation for parents and staff; the school must confirm the retention arrangement
  on its OpenAI account and the processing regions, then approve the wording.
- Photos are only included in a saved picture or print-out when the child ticks the box.
- The app gives writing feedback only. It does not check writing for wellbeing concerns and does
  not alert anyone, so teachers read students' writing as they usually would. Obvious phone
  numbers, emails and street addresses are blanked before writing goes to the feedback model.
- The feedback may only quote, correct or swap words that really are in the child's writing;
  anything else is dropped before it is shown.
- Students are reminded to cover their name before photographing, and the AI is told never to
  use or repeat a name even if one appears.
- The OpenAI key lives only in server environment variables. The functions refuse any request
  that does not come from the app's own pages. `APP_PAUSED=1` switches every AI call off;
  `ALLOWED_ORIGINS` adds extra allowed sites; `OPENAI_BASE_URL` can point at an approved
  regional endpoint.
- Still open (from the September 2026 audit): a classroom sign-in so only the school's
  devices can spend on the AI, and durable per-day quotas. Until then, set a spending limit
  and alerts on the OpenAI account.

## Where things live

- `index.html`, `css/`, `js/`: the app the student sees
- `art/`: the Writing Sidekick hero artwork
- `api/feedback.js`: the server function that talks to OpenAI (both steps)
- `api/speak.js`: the natural read-aloud voice (off unless `SPEAK_ENABLED=1`; the iPad's voice, `js/speech.js`, is the backup); `api/_cors.js` (the request gate)
  and `api/_provider.js` (provider address and timeouts) are shared by both
- `privacy.html`: the adult-facing explanation of where writing goes (draft)
- `api/_curriculum.js`: per-year writing expectations, distilled from
  `curriculum/english-curriculum-f-6-v9.md` (ACARA v9, © ACARA 2022)
- `api/_criteria.js`: what to look for in each area of writing, informed by ACARA's NAPLAN narrative and
  persuasive marking guides (© ACARA 2027, CC BY 4.0, modified; credited in full in `privacy.html`)
- `tests/`: run with `npm test`
- `docs/superpowers/`: design and build plan documents

## Cost

Cost depends on the models, input length, image detail and review reasoning. Earlier
two-call estimates no longer apply to the image verification and deeper teaching review.
Check actual usage in the provider account. A cheaper draft model does not remove the
independent review cost. The September age/attainment matrix took about 45–67 seconds per
feedback request; these are observations, not a latency guarantee.

## Checking age and writing quality

Age controls coaching readability and curriculum expectations. Demonstrated sentence control,
idea development and organisation control the next teaching step and worked model. Strong
younger writers should receive a worthwhile refinement; older foundational writers should
receive a manageable scaffold. A concise persuasive topic sentence stays concise, and its
support follows in separate sentences. Genuine strength ratings can receive stretch tasks.

The invented fixtures in `tests/fixtures/quality-samples.mjs` pair three writing levels with
Years 1–6. `tests/fixtures/quality-holdouts.mjs` adds new topics, genres and edge cases.
Run `npm run quality:live` for the matrix, or `npm run quality:live -- output/quality-holdouts holdouts`
for the holdouts. `messy` runs 15 invented pieces that read like real first drafts, each with the
first steps that count as right, settled before any run. All runs share one spending limit (US$6 unless
`QUALITY_MAX_USD` says otherwise) and stop before passing it. `scripts/blind-compare.mjs` turns two
runs into a page teachers can judge without knowing which is which. These commands load local API configuration, send invented text to the
configured provider, incur usage charges and save results locally. They do not send student
photos. Inspect the output against `docs/audits/2026-09-10-age-attainment-quality.md`;
HTTP success does not establish teaching quality. Ordinary `npm test` uses no live provider.
