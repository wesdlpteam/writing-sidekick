# One best next step: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give each student one best next step they can finish, a second one if they want it, spelling help that fits the mistake, a kind way out of every card, and rewards worth the same for every finished mission.

**Architecture:** The server still makes one draft, one editing audit and one teaching review. It asks for up to three ideas, and a small new module puts them in order: the writing job, an optional second power-up, a spare. The V5 client builds a shorter mission, checks spelling on the device, and pays a fixed 10 points (100 XP) per finished mission.

**Tech stack:** Plain ES modules, Node's built-in test runner, no packages. Vercel function in `api/`, static client in `preview-v5/`.

**Spec:** `docs/superpowers/specs/2026-12-22-one-best-next-step-design.md`

## Global constraints

- No new packages. Tests run with `node --test`; all 348 current tests pass before work starts.
- No real student writing, names or identifying details in any file, commit, review request or AI run. All samples are invented.
- No paid OpenAI run without the school's yes. Hard stop US$6.00 across every run in this plan.
- No push to `main`, deployment or deletion without a separate yes. GitHub Pages publishes from `main`.
- Do not bring back `api/_safety.js`, the trusted-adult screen or the typed "Revise it" box.
- Level targets stay `kid:[0,48,96,144,192]`, `pet:[0,24,48,72,96]`, `levels=[0,5,15,30,60]`. Saved XP is never reduced.
- `XP = 10` per point. A finished mission is 10 points. The optional second power-up adds 2, and only after the mission is finished.
- Student-facing text: Australian spelling, no em or en dashes, nothing that gives away the spelling before the word is shown.
- Personal text is only ever read by the device's own voice. A line may use a recorded clip only if its wording is unchanged.
- Every tap target is at least 44px high. Both books, 390x844, tablet and desktop. Calm motion and keyboard use keep working.
- UI tasks (6 to 10): run `impeccable:impeccable` before writing code. Keep screenshots out of the repository.

## Review focus

1. **XP that overshoots a level.** At the top, `restoreBooks` resets a team's score to 0 when it is above 60, and `restore` rejects a whole save when a hero is above its cap, so points must stop exactly at the cap. Lower down, the bar for the old stage must read full, never "260 / 240 XP". (Task 3)
2. **A student opens the second power-up, changes their mind, or opens it again.** The mission stays finished at 100 XP, nothing is lost and nothing is paid twice. (Tasks 3 and 9)
3. **The first AI suggestion fails the app's checks.** The student still gets a next step, not an error. (Task 4)
4. **A student taps "That's not what I wrote" on every card, including after the short check is done.** The mission still ends properly. (Task 8)
5. **An iPad with no English voice installed.** "Hear it" says so, and the job can still be finished. (Task 10)

## Who does what

Claude (Opus) writes the code and the invented samples, one task at a time, in the order below, on one branch. Each task ends with the full test run and a commit. Browser checks and test runs can go to a cheaper helper, but Claude reads the results and decides. Before anything is merged, Codex gives one read-only second opinion on the whole branch, and Claude judges each point it raises. The run log is `RUNLOG.md` in the outer project folder, not in this public repository.

---

### Task 1: Correct the parents' page

**Files:** Modify `privacy.html:24,31,50-51`, `README.md:186-214`, `tests/fixtures/quality-holdouts.mjs:12`, `tests/feedback.test.mjs:1164` and its two assertions. Commit this plan and the spec.

- [ ] **Step 1:** Create branch `one-best-next-step` from `main`. Commit the spec and plan by path.
- [ ] **Step 2:** In `privacy.html` make these exact replacements.
  - Line 24: `The words a student types in the spelling and synonym activities.`
  - Line 31: `The checked writing is sent to OpenAI's API for feedback. Obvious phone numbers, email addresses and street addresses are blanked out first. The words typed in the spelling and synonym activities are sent for checking too.`
  - Lines 50 to 51: heading `The app does not look for wellbeing concerns`, text `The app gives writing feedback only. It does not check writing for signs that a child needs help, and it does not alert anyone. Teachers should read students' writing as they usually would and follow the school's child-safety steps.`
- [ ] **Step 3:** In `README.md` remove the safeguarding-check bullet, the `OPENAI_MODERATION_MODEL` clause and the `api/_safety.js` line. Keep the sentence about blanking contact details.
- [ ] **Step 4:** Run `grep -niE "moderation|trusted adult|Revise it|_safety" privacy.html README.md`. Expected: no output.
- [ ] **Step 5:** Swap the run-on sample in both test files for a newly written invented one (on a different topic, with at least 3 chained sentences of 30 or more words). Change `/the lighthouse light went out/` and the `your_line` at `tests/feedback.test.mjs:1184` to match the new text.
- [ ] **Step 6:** Run `node --test`. Expected: 348 pass, 0 fail. Commit `docs: describe what the app really does`.

### Task 2: Messy samples, budget guard and the "before" run

**Files:** Create `tests/fixtures/quality-messy.mjs`, `scripts/quality-judge.mjs`, `scripts/blind-compare.mjs`, `tests/quality-judge.test.mjs`. Modify `scripts/quality-eval.mjs`.

**Interfaces, produced:**
- `messySamples: {yearLevel, level, genre, transcript, agreed: string[], never?: string[], stretchSecond?: true}[]`. `level` is `messy-<genre>`, with `-2` added for a second piece of the same year and type. Entries in `agreed` and `never` are move or area keys from `api/_criteria.js`. "Any craft area" means every `CRITERIA` key a story offers except `spelling` and `punctuation`. `never` beats `agreed`.
- `costOf(usage): number` in US dollars, at full list price per million tokens: input 1.00, cached input 0.05, cache write 1.25, output 5.00. Cached and written tokens are part of `prompt_tokens`, so they are not also charged as plain input.
- `firstStepAgrees(sample, payload): boolean`
- `secondStretches(payload): boolean | null`. Null when the first job is not a repair (`run_on_fix`, `fragment_fix`) or no craft area is a strength. Otherwise true when `morePowerUps[0]` is in an area rated `strength`.

The samples (written from this table, never from a real piece):

| Year, type | About | Built-in problem | Agreed first step |
|---|---|---|---|
| 1 recount | 25 words | sound spelling, no full stops | run_on_fix, fragment_fix, sentence_structure |
| 1 report | 20 | same sentence start every time | because_but_so, sentence_expansion, elaborate |
| 2 narrative | 160 | long "and then" chains | run_on_fix |
| 2 recount | 60 | very short choppy sentences | sentence_combining, sentence_expansion, transition |
| 2 persuasive | 45 | one reason said twice | because_but_so, elaborate, persuasive_devices |
| 3 narrative | 150 | talk with no speech marks, missing full stops | run_on_fix, sentence_structure |
| 3 narrative | 90 | stops mid-story | elaborate, text_structure |
| 3 report | 70 | choppy facts | sentence_combining, sentence_expansion |
| 4 narrative | 135 | about 20 misspellings, lively ideas | any craft area; never spelling or a repair |
| 4 recount | 100 | tense and small-word slips of a student learning English | sentence_expansion, because_but_so, sentence_structure |
| 4 persuasive | 120 | one long paragraph | persuasive_devices, paragraphing, topic_sentence |
| 5 report | 140 | facts in no order | transition, topic_sentence, cohesion, paragraphing |
| 6 narrative | 220 | strong, few errors | any craft area; never run_on_fix or fragment_fix |
| 6 narrative | 185 | strong and vivid, but sentences run together | run_on_fix, sentence_structure, then a second that stretches a strength |
| 6 persuasive | 200 | rushed ending | concluding_sentence, specific_to_general_conclusion, text_structure |

- [ ] **Step 1: Write the failing tests** in `tests/quality-judge.test.mjs`:

```js
test('cost counts cached and written tokens once',()=>{
  const usage={prompt_tokens:20000,completion_tokens:4000,prompt_tokens_details:{cached_tokens:5000,cache_write_tokens:14000}};
  assert.equal(costOf(usage).toFixed(5),'0.03875');
  assert.equal(costOf(undefined),0);
});
test('the first step is judged by its move or its area',()=>{
  const sample={agreed:['run_on_fix','ideas'],never:['spelling']};
  const first=(area,key)=>({powerUps:[{area,move:key?{key}:null}]});
  assert.ok(firstStepAgrees(sample,first('sentence_structure','run_on_fix')));
  assert.ok(firstStepAgrees(sample,first('ideas')));
  assert.ok(!firstStepAgrees(sample,first('cohesion','transition')));
  assert.ok(!firstStepAgrees(sample,{powerUps:[]}));
});
test('the messy set is complete and every agreed key is real',()=>{
  assert.equal(messySamples.length,15);
  assert.deepEqual([...new Set(messySamples.map(s=>s.yearLevel))].sort(),[1,2,3,4,5,6]);
  for(const s of messySamples) for(const k of [...s.agreed,...(s.never||[])]) assert.ok(MOVES[k]||CRITERIA[k],k);
});
```

- [ ] **Step 2:** Run `node --test tests/quality-judge.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement the two functions.
- [ ] **Step 4:** In `scripts/quality-eval.mjs` add suite `messy`. Before each job, add up `costOf` for everything recorded in `output/quality-spend.json`, reserve US$0.10 for each job in flight, and stop with a clear message if the total would pass `QUALITY_MAX_USD` (default `6`). Append each finished job's cost to that file. Print `first step agreed` or `first step differs` for each messy sample, and whether the second idea stretches a strength when that applies. Confirm `output/` is ignored by git.
- [ ] **Step 5:** `scripts/blind-compare.mjs <oldDir> <newDir> <out.html>` writes a printable page. For each sample it shows the writing, then version A and version B (praise, the jobs in `powerUps` in order, spelling words), with a choice of A, B or equal. If there is a `morePowerUps[0]`, show it under `If the student wants more`. Never show the spare. The order comes from a hash of the sample name, so it is stable. The answers go to `<out>.key.json`. The page never says old or new.
- [ ] **Step 6:** Run `node --test`. Expected: all pass. Commit `test: messy invented samples and a spending guard`.
- [ ] **Step 7 (paid, only after the school's yes):** Run one sample first: `node scripts/quality-eval.mjs output/2026-12-before-a messy 1-messy-recount`. Check the recorded cost is under US$0.10. Then run the full set twice, into `output/2026-12-before-a` and `output/2026-12-before-b`. Record cost, agreement and median seconds per piece in the run log.

### Task 3: Every finished mission is worth 100 XP

**Files:** Modify `preview-v5/progress.js`, `books.js` (`grow`), `mission.js` (end of `buildMission`), `rewards.js` (`cheer`, `awardTitle`), `app.js:44-55,135-181,279-283,337-349`, `lesson.js:114,140,147`, `answers.js:32`, `writing.js:55`. Test `tests/adventure.test.mjs`, `tests/books.test.mjs`, `tests/adventure-writing.test.mjs`, `tests/writing-crew.test.mjs`.

**Interfaces, produced:**
- `MISSION = 10`, `CHECKED = 2`
- `BONUS = 2`. A task with `optional: true` is the second power-up. It never counts towards finishing the mission.
- `sharePoints(tasks): tasks` sets `points` on each task: `optional` 2, `power` 4, every other kind 1.
- `finishPoints(tasks): number` is `Math.max(0, MISSION - CHECKED - sum of points)`, leaving optional tasks out.
- `earnedPoints(state, tasks): number` counts claimed jobs that were not left, plus `CHECKED`, plus `finishPoints` once finished.
- `claimActivity(state, piece, key, tasks, {left = false} = {}): null | {action, evolved, points, bonus, total, finished, double}`. `points` includes `bonus`. `total` is in XP. An optional task returns null until `state.finished`. `finished` is true only for the award that finishes the mission. `double` is true only for an optional power-up when the main one was done and not left.
- `settle(state, tasks)`: same return shape with `action: 'finish'`, or null. Pays the finishing bonus when every remaining job (optional ones aside) is already claimed, and only once.
- `fresh()` also returns `left: []` and `finished: false`. Neither is ever saved.
- `grow(books, points = 1)`
- `award(state, piece, key, tasks, points = 1)` still returns the list of characters that evolved. Only `claimActivity` calls it in the app. `records`, `reopen`, `nextPiece` and `removeRecord` keep working as they do now.

- [ ] **Step 1: Write the failing tests.**

```js
const jobs=(...kinds)=>sharePoints(kinds.map((kind,i)=>({kind,key:kind+i})));
const play=(state,tasks,left=[])=>['checked',...tasks.map(t=>t.key)]
  .map(key=>claimActivity(state,1,key,tasks,{left:left.includes(key)}));

test('every finished mission pays 100 XP, with or without mistakes to fix',()=>{
  for(const kinds of [['power','spelling','spelling','spelling','review'],['power','review'],
    ['power','spelling','spelling','word','review'],['spelling','review'],['review']]){
    const state=fresh(),tasks=jobs(...kinds),rewards=play(state,tasks);
    assert.equal(state.points[state.kid],10,kinds.join());
    assert.equal(rewards.at(-1).total,100);
    assert.deepEqual(rewards.map(r=>r.finished),rewards.map((_,i)=>i===rewards.length-1));
    assert.equal(claimActivity(state,1,'checked',tasks),null);
  }
});
test('a second power-up is 20 XP on top, and only once the mission is done',()=>{
  const extra={kind:'power',key:'power2',optional:true};
  const run=left=>{
    const state=fresh(),tasks=sharePoints([...jobs('power','spelling','review'),{...extra}]);
    assert.deepEqual(tasks.map(t=>t.points),[4,1,1,2]);
    claimActivity(state,1,'checked',tasks);
    assert.equal(claimActivity(state,1,'power2',tasks),null);
    claimActivity(state,1,'power0',tasks,{left});
    claimActivity(state,1,'spelling1',tasks);
    const last=claimActivity(state,1,'review2',tasks);
    assert.deepEqual([last.finished,last.total],[true,left?60:100]);
    const prize=claimActivity(state,1,'power2',tasks);
    assert.deepEqual([prize.points,prize.bonus,prize.finished,prize.double],[2,0,false,!left]);
    assert.equal(prize.total,last.total+20);
    assert.equal(claimActivity(state,1,'power2',tasks),null);
    assert.equal(settle(state,tasks),null);
  };
  run(false);run(true);
});
test('a job that is left pays nothing but the mission still finishes',()=>{
  const state=fresh(),tasks=jobs('power','spelling','spelling','spelling','review');
  const rewards=play(state,tasks,['power0']);
  assert.equal(rewards[1].points,0);
  assert.ok(rewards.at(-1).finished);
  assert.equal(state.points[state.kid],6);
});
test('removing the last open card still pays the finishing bonus once',()=>{
  const state=fresh(),tasks=jobs('power','spelling','review');
  for(const key of ['checked','power0','review2']) claimActivity(state,1,key,tasks);
  tasks.splice(1,1);
  assert.equal(settle(state,tasks).points,3);
  assert.equal(settle(state,tasks),null);
  assert.equal(state.points[state.kid],10);
});
test('XP stops at the top and survives a reload',()=>{
  const books=restoreBooks({year:5,current:'kai',scores:{kai:58}}),tasks=jobs('power','review');
  play({...fresh(),books},tasks);
  assert.equal(books.scores.kai,60);
  assert.equal(restoreBooks(books).scores.kai,60);
  const state=fresh();
  state.points.spark=190;state.points.fox=95;
  play(state,tasks);
  assert.deepEqual([state.points.spark,state.points.fox],[192,96]);
  assert.ok(restore(state));
});
test('the old bar reads full when an award lands past the level',()=>{
  const state=fresh();state.points.fox=26;
  assert.deepEqual(stageMeter(state,character('fox'),1),{max:false,value:240,limit:240,percent:100});
});
```

- [ ] **Step 2:** Run `node --test tests/adventure.test.mjs tests/books.test.mjs`. Expected: FAIL, `sharePoints` is not exported.
- [ ] **Step 3:** Implement the functions above. A valid key is `'checked'` or a key in `tasks`; nothing but `checked` can be claimed first. Points are clamped to the cap for heroes, sidekicks and teams. `evolved` compares the stage before and after the whole award. Clamp `value` in `stageMeter`. `buildMission` returns its tasks through `sharePoints`.
- [ ] **Step 4:** Update the screens. While a mission is open the bar shows `{earnedPoints * XP} / 100`. Once it is finished the bar is always full and shows only the XP earned, such as `60 XP`, `100 XP` or `120 XP`, so leaving a job never looks like a failure. The bar animation starts from `earnedPoints - reward.points`. Buttons show their own job's XP (`task.points * XP`). `cheer` shows `+{reward.points * XP} XP`, counts up from `Math.max(0, c.value - reward.points * XP)`, and shows no XP number when `points` is 0. When `bonus` is above 0 add the line `Mission bonus +{bonus * XP} XP`. A left job plays no celebration unless it finishes the mission. `celebrate` and `reveal` take the whole reward, so the evolution card shows the same XP as the celebration, no number when it is 0, and the label `Mission complete` for `finish`. `writing.js:55` becomes `Finish your mission to earn up to <strong>100 XP</strong>.`
- [ ] **Step 5:** Update the older tests that pass a list of keys, or none, to pass tasks. Tests that call `award` directly pass tasks built from `actions` at 1 point each, so the saved-record tests keep their meaning: `writing-crew.test.mjs:17-28,42-55,89-125`, `adventure.test.mjs:39-45`, `books.test.mjs:55-63`. `writing-crew.test.mjs` also has two that expect 80 XP and the double celebration under the old rules. The 61-round recruitment test keeps its meaning by calling `grow(b)` directly. In `app.js`, `finished()` becomes `state.finished`, and `resume()` skips optional tasks.
- [ ] **Step 6:** Run `node --test`. Expected: all pass. Commit `feat: every finished mission is worth 100 XP`.

### Task 4: Choose the best next step on the server

**Files:** Create `api/_focus.js`, `tests/focus.test.mjs`. Modify `api/feedback.js:490-501,589-605,615-639,835-1002` and the prompt text at `204` and `919`. Test `tests/feedback.test.mjs`, `tests/editing.test.mjs`.

**Interfaces, produced:**
- `sentenceNeed(transcript, totals): null | {kind: 'run_on'} | {kind: 'endings', count}`. `run_on` when `findRunOns` finds any. Otherwise `endings` when `totals.full_stops >= 2` and it is at least 0.2 of (sentences already ended with `.`, `!` or `?` + missing ones). Null totals mean null.
- `orderNextSteps(powerUps, {need, strengths}): powerUp[]`, at most 3. `strengths` is the Set of area keys rated `strength` in the checked reply (not `steady`).
- Response, every year: `powerUps` holds the one writing job. New `morePowerUps: object[]` holds up to 2 more in the same shape: the optional second power-up, then the spare.

Move `findRunOns` and its constants into `_focus.js` and re-export it from `feedback.js`, so nothing imports in a circle.

- [ ] **Step 1: Write the failing tests** in `tests/focus.test.mjs`:

```js
const p=(area,key=null)=>({area,move:key?{key}:null});
const order=(list,options)=>orderNextSteps(list,{need:null,strengths:new Set(),...options}).map(x=>x.area);

test('the AI order stands when nothing overrides it, up to three ideas',()=>{
  assert.deepEqual(order([p('ideas'),p('cohesion'),p('vocabulary'),p('text_structure')]),['ideas','cohesion','vocabulary']);
  assert.deepEqual(order([]),[]);
});
test('a sentence need comes first however late the AI put it',()=>{
  assert.deepEqual(order([p('ideas'),p('sentence_structure','run_on_fix')],{need:{kind:'run_on'}}),['sentence_structure','ideas']);
  assert.deepEqual(order([p('ideas'),p('cohesion')],{need:{kind:'endings',count:3}}),['ideas','cohesion']);
  for(const joining of ['sentence_combining','sentence_expansion'])
    assert.deepEqual(order([p('ideas'),p('sentence_structure',joining)],{need:{kind:'endings',count:3}}),['ideas','sentence_structure'],joining);
});
test('after a job on a weaker area, the second idea stretches a real strength',()=>{
  const list=[p('sentence_structure'),p('cohesion'),p('ideas')];
  assert.deepEqual(order(list,{strengths:new Set(['ideas'])}),['sentence_structure','ideas','cohesion']);
  assert.deepEqual(order(list,{strengths:new Set(['sentence_structure','ideas'])}),['sentence_structure','cohesion','ideas']);
});
test('missing full stops need a pattern, not one slip',()=>{
  const text='We ran. It rained. We hid. It stopped.';
  assert.equal(sentenceNeed(text,{full_stops:1}),null);
  assert.deepEqual(sentenceNeed(text,{full_stops:2}),{kind:'endings',count:2});
  assert.equal(sentenceNeed(text.repeat(5),{full_stops:2}),null);
  assert.equal(sentenceNeed(text,{full_stops:null}),null);
});
```

- [ ] **Step 2:** Run `node --test tests/focus.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `_focus.js`. With a need, the first is move `run_on_fix`, or else a `sentence_structure` idea that does not make sentences longer (not `sentence_combining` or `sentence_expansion`), or else the AI's first. When the first is not in a strength area, the next is the first idea that is. Everything else keeps the AI's order.
- [ ] **Step 4:** Add tests to `tests/feedback.test.mjs`, reusing `feedbackFor`:
  - a reply with 3 valid power-ups returns 1 in `powerUps` and 2 in `morePowerUps` for Years 2, 4 and 6; a reply with 1 returns 1 and an empty list;
  - **the first suggestion fails the guard** (`move:'transition'` with the example unchanged) and the second is valid: status 200, and the second is `powerUps[0]`;
  - the prompt for a 200-word draft no longer contains `exactly 3, on three different areas`;
  - the review call receives `SENTENCE NEED` when the audit reports 3 missing full stops, and doesn't when it reports none;
  - when the audit takes longer than the grace period the review still runs.
- [ ] **Step 5:** Implement in `feedback.js`:
  - Count rule, every year: `3 when the writing supports three, otherwise fewer, and never an invented one. Put the best first and use different areas. The student sees the first. The second is offered as an extra if they want one, and the third is a spare. The second must not repeat the first.` Use it in both prompts and delete `SUBSTANTIAL_WORDS` and `carriesThree`.
  - Replace both "Fix two, stretch one" passages with one shared constant: `Put first the one change that would help this piece most. If a SENTENCE NEED is given, it comes first. Otherwise the first may lift a weak area or stretch a strong one. Choose elaborate only when a thin moment really is the best next step, never as a default. When the first repairs something and a craft area is a strength, the second stretches the strongest strength. A strong writer with messy sentences or punctuation must always be offered a stretch second, never two repairs.`
  - Add to the areas rules: `Always write a strength for ideas that responds to what the writer is telling, quoting their words, unless ideas is not_assessed.`
  - After the draft, wait up to 5000 ms more for the audit, work out `sentenceNeed`, and add the need to the review prompt's uncached tail. If the audit is late, only `run_on` can be known at that point.
  - After validation, call `orderNextSteps` with the final audit's totals, then link only the writing job's area to it. Ideas in `morePowerUps` get exactly the same checks and cleaning as the writing job. Keep the 502 only when no usable power-up remains and craft could be assessed.
  - `word_boost` is `null` for Years 1 and 2. Use a new `WORD_JOB_MIN_YEAR = 3` for this, and leave `CHALLENGE_MIN_YEAR = 2` alone, because the synonym-checking endpoint also uses it. From Year 3, `challenge` holds at most 1 word, and the server keeps it only if the word is used 3 or more times or is one of: went, got, get, said, nice, good, bad, big, small, fun, happy, sad, very, really, things, stuff, lots. The synonym-checking endpoint is unchanged.
- [ ] **Step 6:** Update the tests whose old rule is now gone: `feedback.test.mjs:447,452,489-515,776,1252-1264,1343-1353` and `editing.test.mjs:171-182`. Any test that reads `powerUps[1]` or `powerUps[2]` reads `morePowerUps[0]` or `[1]` instead and keeps its assertion, and only a link of 1 is expected on an area (`feedback.test.mjs:529-532,590-592,637-657,741-759,1204,1322,1380-1383`).
- [ ] **Step 7:** Run `node --test`. Expected: all pass. Commit `feat: one best next step, with more in reserve`.

### Task 5: Pick better spelling words

**Files:** Modify `api/_spelling.js`, `api/_editing.js:8`. Test `tests/spelling.test.mjs`.

**Produces:** `SOUND_ALIKES` exported. At most 3 words in every year.

- [ ] **Step 1: Write the failing tests:** `caps at 3 for every year` (Years 2 and 5 both return 3); `isSoundAlike` is true for of/off, then/than, past/passed, board/bored, threw/through, weather/whether and break/brake; in Year 2 a word with a sound mistake ranks above a sound-alike used just as often, and in Year 3 the usual order applies.
- [ ] **Step 2:** Run `node --test tests/spelling.test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement. In `EDITING_RULES` replace `Grammar and word choice are not spelling.` with `Grammar and word choice are not spelling, but a real word written in place of one that sounds the same or nearly the same (there for their, of for off, than for then) is a spelling error.` Leave its/it's to punctuation, where apostrophes already live.
- [ ] **Step 4:** Run `node --test`. Expected: all pass. Commit `feat: catch more sound-alikes, three words at most`.

### Task 6: A shorter mission for each age group

**Files:** Modify `preview-v5/mission.js`, `lesson.js` (`groups`, `punctuation`, `progressText`, `challenge`), `narration.js` (review), `writing.js` (`welcome`, `configured`), `writing.css:57`, `app.js:182-221`. Test `tests/adventure-writing.test.mjs`, `tests/adventure.test.mjs`.

**Produces:**
- `genres` gains `recount: 'Recount'`. `genreChoices(year): [id, label][]`: Years 1 and 2 `recount` "Something that happened", `narrative` "A story", `persuasive` "My opinion", `report` "Facts"; Years 3 to 6 the current three.
- Mission task order: `power`, `spelling`, `word`, `review`. `mission.more: task[]`, up to 2. Build ideas from `powerUps` then `morePowerUps`, with the checks power-ups get today. The first that passes is the writing job, key `power1`. The rest go in `more`.
- Quick word jobs: spelling first, at most 3. Then one `word` job, Year 3 and up only, and only while the two kinds together come to 3 or fewer. A mission is never more than 5 jobs.
- `shortCheck(year, errorTotals): {rows: {key, plain, tip, count}[], prompt}`. Years 1 and 2 always get only capitals and full stops with `count: null`, whatever the totals say.

- [ ] **Step 1: Write the failing tests:**
  - given 3 power-ups, 5 spelling words, 3 synonyms and full counts, the kinds are `power, spelling x3, review` for every year, and `mission.more` has 2;
  - when the first power-up quotes a line that isn't in the draft, the second becomes `power1`;
  - with 1 spelling word and a synonym, Year 3 adds one `word` task and Year 2 adds none; with 2 spelling words and a synonym Year 4 has 3 quick jobs, and with 3 spelling words it still has 3;
  - Years 1 and 2 have 1 strength, and it is `ideas` whenever `ideas` has one; Years 3 to 6 list `ideas` first;
  - `shortCheck(1, …)` and `shortCheck(2, …)` return capitals and sentence endings with `count: null` and no digits in the page; `shortCheck(4, {capital_letters:1, full_stops:5, list_commas:0, apostrophes:3, speech:0})` returns `full_stops`, then `apostrophes`; all zero returns no rows and the prompt `We found nothing to fix. Read your writing aloud once to be sure.`; all null returns no rows and `Read your writing aloud. Check capitals and full stops with a partner.`
  - `welcome` for Year 1 offers 4 text types with the friendly names; Year 4 offers 3;
  - `buildMission` accepts `genre: 'recount'`, and a backup holding a recount page restores.
- [ ] **Step 2:** Run the two test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Remove the Year 1 "say another word" job and the `swaps` fallback. The tab reads `Power-up`. On the Years 1 and 2 writing job the heading stays the name of the writing move, with the instruction `Say it, then write it.` under the job (changed after school feedback, 22 December); its button reads `I said it and wrote it`. The four text types sit in two rows of two.
- [ ] **Step 4:** Update the older tests that expected 5 spelling words, 3 synonyms and a count for every punctuation type.
- [ ] **Step 5:** Run `node --test`, then check both books in a browser at 390x844 and desktop in mock mode (`node dev-server.mjs --mock`). Commit `feat: shorter missions for each age group`.

### Task 7: Spelling help that fits the mistake

**Files:** Create `preview-v5/spelling-help.js`, `tests/spelling-help.test.mjs`. Modify `answers.js`, `lesson.js` (`wordCard`, `wordList`), `narration.js` (spelling), `writing.js` (`check`), `intake.js` (one line), `privacy.html:24,31`. Test `tests/adventure-writing.test.mjs`.

**Interfaces, produced:**
- `mistake(attempt, target): 'ending' | 'doubled' | 'order' | 'missing' | 'extra' | 'sound'`, checked in that order
- `spellingHint(attempt, target): string`
- `meaningOf(word): string`, or `''` when unknown
- `sameWord(a, b): boolean` ignores case and treats curly and straight apostrophes as equal

Rules for `mistake`: `ending` when the target has one of the listed endings, the part before it contains a vowel or y (so not red, bed, king or fly), and every letter of that part is right; `doubled` when the words match once repeated letters are collapsed; `order` when both have the same letters; `missing` when the try is the target with letters left out; `extra` when the target is the try with letters left out; otherwise `sound`.

Exact hints:

| Mistake | Hint |
|---|---|
| ending | `The start is right. The ending is spelt like the ending in {a} and {b}.` |
| doubled, target longer | `Nearly. One letter needs to be there twice.` |
| doubled, try longer | `Nearly. One letter is there twice, but it only needs to be there once.` |
| order | `You have all the right letters. Try them in a different order.` |
| missing | `All your letters are right. Something is missing. Say the word slowly.` |
| extra | `Nearly. There's a letter you don't need.` |
| sound, some letters right | `Keep the letters with ticks. The rest can be spelt another way.` |
| sound, none right | `Say the word slowly. Which sound comes first?` |

Ending examples (use the first two that aren't the target): ed: played, wanted, jumped. ing: playing, jumping, reading. tion: action, fraction, station. ful: helpful, careful, playful. ly: slowly, quickly, sadly. ous: famous, nervous, dangerous. ture: picture, nature, future. Never use `ending` for words ending in `eed`, or for hundred, naked, wicked, sacred, reply, apply, supply, rely and July, where the ending sounds different.

Meanings, one for every word in `SOUND_ALIKES`: there `in that place`; their `belonging to them`; they're `they are`; to `towards a place`; too `also, or more than enough`; two `the number 2`; your `belonging to you`; you're `you are`; where `asks about a place`; were `the past of are`; wear `have clothes on`; no `the opposite of yes`; know `have it in your mind`; here `in this place`; hear `what you do with your ears`; right `correct, or not left`; write `what you do with a pencil`; one `the number 1`; won `came first`; for `meant to go to someone`; four `the number 4`; new `not old`; knew `had it in your mind`; by `next to, or made it`; buy `pay money to get something`; see `what you do with your eyes`; sea `the ocean`; our `belonging to us`; hour `60 minutes`; wood `what trees are made of`; would `the past of will`; whole `all of it`; hole `a gap you could fall into`; which `asks you to choose`; witch `casts spells in stories`; piece `a part of something`; peace `calm and quiet`; meet `get together with someone`; meat `food from animals`; tail `what a dog wags`; tale `a story`; of `belonging to, or made from`; off `not on`; then `what happened next`; than `used to compare two things`; past `going by, or before now`; passed `went by, or did well in a test`; board `a flat piece of wood`; bored `with nothing to do`; threw `sent it into the air with your hand`; through `in one side and out the other`; weather `sun, rain and wind`; whether `if`; break `snap or smash`; brake `slow down a bike`.

- [ ] **Step 1: Write the failing tests** in `tests/spelling-help.test.mjs`:

```js
test('the hint fits the mistake',()=>{
  for(const [attempt,target,kind] of [['jumpt','jumped','ending'],['playd','played','ending'],['stashon','station','ending'],
    ['runing','running','doubled'],['dinnner','dinner','doubled'],['siad','said','order'],['becaus','because','missing'],
    ['untill','until','doubled'],['whent','went','extra'],['skool','school','sound'],['hundrid','hundred','sound'],['rad','red','sound'],['kin','king','missing']])
    assert.equal(mistake(attempt,target),kind,attempt);
});
test('no hint or meaning gives the word away',()=>{
  for(const [attempt,target] of [['jumpt','jumped'],['stashon','station'],['siad','said'],['skool','school'],['zz','cat']]){
    assert.ok(!spellingHint(attempt,target).toLowerCase().split(/[^a-z']+/).includes(target));
  }
  for(const group of SOUND_ALIKES) for(const word of group){
    const words=meaningOf(word).toLowerCase().split(/[^a-z0-9']+/);
    assert.ok(meaningOf(word),word);
    assert.ok(!group.some(w=>words.includes(w)),word);
  }
});
test('curly apostrophes and capitals from an iPad are accepted',()=>{
  assert.ok(sameWord('They’re',"they're"));
  assert.ok(!sameWord('there','their'));
});
```

- [ ] **Step 2:** Run it. Expected: FAIL, module not found. Then implement `spelling-help.js`.
- [ ] **Step 3:** Move the card's steps into a pure function in the same file so they can be tested without a browser: `nextSpellingStep(row, event): row`, where `row` is `{step: 'try' | 'show' | 'write' | 'done', tries, value, note}` and `event` is `{type: 'check', attempt, target, meaningText}`, `{type: 'stuck'}` or `{type: 'hide'}`. Tests: one wrong try stays on `try` with a hint; the second wrong try goes to `show`; `stuck` goes to `show` from `try` or `write`; `hide` goes to `write` with an empty value; a wrong try on `write` goes back to `show`; a right try from `try` or `write` goes to `done`; an empty or invalid try changes only `note`. `meaningText` is set only for a sound-alike. A wrong first try then says `Read your sentence again. You need the word that means: {meaningText}.` and never uses `spellingHint`, because hints about letters and ticks make no sense there (test: `there` for `their`, and `break` for `brake`).
- [ ] **Step 4:** Use it in `answers.js`. Spelling no longer calls the server. On `show`, mark the tricky part and offer `Hide it and write it`. On `done`, say `You wrote it. Now fix it in your book.` with the job's XP. A sound-alike shows no letter ticks and opens with `You need the word that means: {meaning}.` If `meaningOf` is empty, it says `Another word sounds like this one. Which one fits your sentence?`
- [ ] **Step 5:** Narration for a spelling card: `The word is {target}. Say it slowly, then type it.` Update the test at `adventure-writing.test.mjs:88` to allow the target in what is spoken, while the page still never shows it before `show`.
- [ ] **Step 6:** Spelling tries now stay on the device. Change the privacy page to `Synonyms a student types are sent for checking. Spelling tries are checked on the iPad.` and the line in `intake.js` to `OpenAI will check your writing and any synonym you type.`
- [ ] **Step 7:** Run `node --test`, then browser checks of all four steps in both books, by touch and by keyboard. Commit `feat: spelling help that fits the mistake`.

The server's spelling endpoint stays as it is for this release, so an iPad still holding the old page keeps working.

### Task 8: "That's not what I wrote" and "I'm stuck"

**Files:** Create `preview-v5/exits.js`, `tests/exits.test.mjs`. Modify `app.js` (`act`, `award`), `lesson.js` (`wordCard`, `challenge`), `answers.js`, `pages.js:68-74`, `intake.js`, `mission.js`, `writing.css`, `api/_editing.js:130`, `api/feedback.js` (the spelling pick). Test `tests/adventure-writing.test.mjs`, `tests/editing.test.mjs`, `tests/spelling.test.mjs`.

**Consumes:** `settle`, `claimActivity(..., {left})` (Task 3), `mission.more` (Task 6), the `stuck` event (Task 7).

**Interfaces, produced:**
- `misread(mission, key, state): 'swapped' | 'removed' | null`. A `power` task takes the content of the first idea in `mission.more`, which is then used up, but keeps its own `key`, `points` and `optional`. Any other task, or a power-up with nothing left in `more`, is removed. Returns null for the short check and for a finished job.
- `remember(mission)` and `putBack(mission, memory)` restore the tasks and ideas from just before the last `misread`. `misread` replaces entries and never edits a task in place.
- `collectDraft(pages, {allowUnclear = false} = {})` stays in `pages.js` and gains the option. `intake.js:191` passes it.
- `progressText(tasks, state)` in `lesson.js` counts only jobs that were done and not left. Its caller is `app.js:213`.

- [ ] **Step 1: Write the failing tests:**
  - with 2 ideas in `mission.more`, the first two taps swap the power-up, which keeps its key and points, and the third removes it;
  - **every card tapped away:** for a full Year 5 mission, call `misread` until it stops swapping on every quoting card, claim the short check, and the mission finishes with a total of 100; do it again with the short check claimed first, and `settle` finishes it;
  - a finished job and the short check return null;
  - `collectDraft` still refuses `[unclear]` by default and accepts it with `allowUnclear`;
  - a power-up line containing `[unclear]` is shown with `(a word we couldn't read)` in its place;
  - `putBack` after a swap and after a removal restores the same cards, keys and ideas in the same order;
  - on the server, a draft holding `[unclear]` still returns spelling words for the words that were read, never one that includes the unclear part, with every count `null`;
  - a draft sent with `allowUnclear` and all counts null builds a writing job, its spelling words and a short check with no numbers;
  - a job that was left is not counted on its tab, and its card says so.
- [ ] **Step 2:** Run it. Expected: FAIL. Then implement `exits.js`.
- [ ] **Step 3:** Screens and exact words:
  - `That's not what I wrote` is a quiet link on every unfinished card that quotes the student. After a removal: `Thanks for checking. We read that wrong, so that card is gone.` After a swap: `Thanks for checking. Here's another idea.` Both go in a status line that screen readers announce, with a `Put it back` button that works until the student does something else. It is not offered when the removal finished the mission. On a writing job the link sits directly under the `You wrote` quote, apart from the other writer's example, so nobody taps it about the example.
  - `I'm stuck` on a spelling card sends the `stuck` event.
  - `I'm stuck` on a writing job opens: `Try a smaller step. Say your new sentence out loud to a partner or your teacher. Then write just that sentence in your book.` with `I had a go` (full XP) and `Leave this one` (claims with `left: true`).
  - "Check the words" with an `[unclear]` mark: `We couldn't read a word on this page. Look for [unclear]. Type the word, or leave it and we'll skip it.` with a `Leave it` button, which sends the draft with `allowUnclear`.
- [ ] **Step 4:** After a removal, open the next unfinished job. If `settle` returns a reward, play it. On the finish screen, `progressText` and the activity list cover only jobs that were done, not ones that were left. A left job's card says `You left this one. You can still try it in your book.` If no writing job was done, the finish line and Listen say `Read your writing aloud. Which part do you like best?` (Listen with `id: null`).
  - Two traps: `render()` clears the status line, so set the message after it. `answers.cancel()` finds cards by position, so call it before `misread` changes the list. Set `ownTurn = false` in every new branch.
- [ ] **Step 5:** Run `node --test`, then browser checks: remove the only power-up, swap to another idea, leave a job, and finish with nothing but the short check. Commit `feat: a kind way out of every card`.

### Task 9: A second power-up, if they want it

**Files:** Modify `preview-v5/mission.js`, `app.js` (`act`, `feedback`, `listen`), `lesson.js` (`challenge`, `progressText`), `narration.js`, `exits.js`, `writing.css`. Test `tests/adventure.test.mjs`, `tests/adventure-writing.test.mjs`, `tests/exits.test.mjs`.

**Consumes:** `mission.more` (Task 6), `misread` (Task 8), `claimActivity` and `BONUS` (Task 3).

**Interfaces, produced:**
- `takeExtra(mission): task | null` in `mission.js`. Returns the optional task if there already is one. Otherwise moves the first idea in `mission.more` to the end of `mission.tasks` as `{...idea, key: 'power2', optional: true, points: BONUS}`. Null when there is nothing to offer.
- `extraOffer(mission, state, btn): string` in `lesson.js`. The offer's markup, or `''`.

- [ ] **Step 1: Write the failing tests:**
  - `takeExtra` twice returns the same task and uses up one idea; with `more` empty it returns null and leaves `tasks` alone;
  - `extraOffer` is `''` before the mission is finished, when there is no idea left, and once `power2` is done, even if a spare remains; otherwise it names the idea and shows `+20 XP`;
  - **changing their mind:** open the extra, tap `Not now`, and the mission is still finished at 100, the offer is still there, and opening it again shows the same idea;
  - `misread` on the open extra swaps in the spare and keeps `optional`; with no spare it is removed, `settle` returns null and the offer is gone;
  - an extra card has `Not now` and no `Leave this one`, and its small heading is `Bonus power-up`;
  - `progressText` counts the second change only after it is done.
- [ ] **Step 2:** Run the three test files. Expected: FAIL.
- [ ] **Step 3:** Implement. The offer sits on the finish screen under `Mission complete!`, above the crew's progress:
  - heading `Want another power-up?`, text `Your mission is done, so this one is up to you.`, then `Next idea: {name}`;
  - a secondary button `Show me · +20 XP`. `Finish and clear writing` stays the main button, and nothing pops up or reminds them.
- [ ] **Step 4:** The extra uses the normal writing-job card without the job tabs. One helper, `onFinish()`, is true when the mission is finished and no unclaimed extra is selected. Use it for the heading (`app.js:194`), the finish screen (`:213`) and Listen (`:383`), so `Not now` only has to select the first job again. Doing it returns to the finish screen. `Both power-ups complete!` plays only when `double` is true, and otherwise `Power-up complete!`. The bar stays full and shows the XP really earned (120, or 80 when the first was left).
- [ ] **Step 5:** Listen on the finish screen keeps its recorded clip when there is no offer. With an offer it uses `id: null` and adds `Want another power-up? Your mission is done, so this one is up to you. The next idea is {name}.` While the extra is open, Listen reads the card, not the finish message.
- [ ] **Step 6:** Run `node --test`, then browser checks in both books: take it, decline it, take it after declining, and finish a mission that has no second idea. Commit `feat: a second power-up if they want one`.

### Task 10: "Hear it"

**Files:** Modify `lesson.js`, `app.js` (`listen`, `writingSession` call), `writing.js` and `intake.js` (pass the reader in), `reader.js` (message only), `writing.css`. Test `tests/adventure.test.mjs`, `tests/adventure-writing.test.mjs`.

**Consumes:** `reader.play(button, {id, lines, targets}, card)`.

- [ ] **Step 1: Write the failing tests:** a writing job and every spelling card contain one button named `Hear it`; a spelling card's button says only the target word; the "Check the words" screen has one button per page that reads the words as currently typed; **with no English voice** the reader shows `This iPad has no English voice yet. Ask a friend or your teacher to read it with you.` and the job's own button still works.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. On a writing job the button is full width, at least 56px high and sits above the text. It only plays on a tap. Editing the words, changing cards or closing the screen stops it. The intake dialog needs its own `.voice-note` for the reader. Personal text always uses `id: null`.
- [ ] **Step 4:** Run `node --test`, then browser checks in both books. Commit `feat: hear it on every job`.

### Task 11: The "after" run, blind comparison and release

- [ ] **Step 1:** Run `node --test`. Walk through a full mission in Years 1, 3 and 6 in mock mode, in both books. Then get the read-only Codex review of the whole branch, fix what is real and retest.
- [ ] **Step 2 (paid, inside the same US$6 limit):** Run the messy set twice on the new version, and the 27 existing samples once. Compare with the "before" runs. At most one repair round, and only after the reason for a miss is understood.
- [ ] **Step 3:** Check the pass marks: first job agreed in at least 13 of 15 (both runs averaged); no untrue praise; no second idea that repeats the first; when the first job is a repair and the writer has a craft strength, the second idea stretches a strength; every piece delivered. Report the median time next to the "before" time. It is not a pass mark, but say so plainly if the new version is slower.
- [ ] **Step 4:** Make the blind comparison page for the teachers. Pass mark: new version preferred or equal in at least 12 of 15.
- [ ] **Step 5:** Rewrite the README's "What the feedback looks like" section to match the new version.
- [ ] **Step 6:** In both `index.html` and `preview-v5/index.html`, move every changed file to `edition14`, and add `./answers.js`, `./spelling-help.js` and `./exits.js` to the import map. Otherwise iPads can mix old and new files. Run `node --test`.
- [ ] **Step 7:** Someone tries it on a real school iPad: photo, "Hear it", typing, both books. Browser checks on a computer can't stand in for this.
- [ ] **Step 8:** Ask the school for a yes to publish. Then merge to `main`, push, and check the live site and its function.
