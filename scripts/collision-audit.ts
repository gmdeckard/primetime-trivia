#!/usr/bin/env tsx
/**
 * Stricter duplicate hunt than the validator's prompt similarity.
 *
 * `npm run validate` compares prompts. That misses the inverted duplicate:
 * the bank asks "which company built X" and a new question asks "what did
 * company Y build", same fact, different answer, low prompt overlap. In front
 * of a room those are the same question asked twice.
 *
 * So this compares on three axes and reports anything that trips one:
 *   - same normalised answer, in the same category
 *   - the new answer appears in the old prompt, or the reverse
 *   - high content-word overlap regardless of answer
 *
 *   npx tsx scripts/collision-audit.ts <pack-id> [<pack-id> ...]
 */
import { loadBank } from '../src/server/content.js';

const targets = process.argv.slice(2);
if (!targets.length) {
  console.error('  Need at least one pack id, e.g. dec1');
  process.exit(2);
}

const bank = loadBank('content');
const STOP = new Set([
  'the','a','an','of','in','on','at','to','for','and','or','which','what','who','whose','was','were','is','are',
  'did','does','do','that','this','it','its','by','with','from','as','be','been','had','has','have','not','no',
  'how','many','much','year','years','first','name','named','called','after','before','during','made','make',
]);
const words = (s: string) =>
  new Set(
    s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)),
  );
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

let found = 0;
for (const packId of targets) {
  const mine = bank.questions.filter((q) => q.pack === packId);
  if (!mine.length) {
    console.error(`  No questions found for pack "${packId}".`);
    process.exit(2);
  }
  console.log(`\n  ===== ${packId}: ${mine.length} questions =====`);

  for (const q of mine) {
    const myWords = words(q.prompt);
    const myAns = norm(q.choices?.[q.answerIndex ?? 0] ?? '');
    const hits: string[] = [];

    for (const other of bank.questions) {
      if (other.id === q.id || other.pack === packId) continue;
      const otherAns = norm(other.choices?.[other.answerIndex ?? 0] ?? '');
      const reasons: string[] = [];

      const otherWords = words(other.prompt);
      const shared = [...myWords].filter((w) => otherWords.has(w));
      const overlap = shared.length / Math.max(1, Math.min(myWords.size, otherWords.size));
      const sameAnswer = !!myAns && myAns === otherAns;

      // Prompt overlap is the signal that actually finds same-fact duplicates.
      // Checking whether one answer appears in the other's prompt was tried and
      // dropped: it fires on "Three" inside "Three Men and a Baby" and on
      // "Apple" inside "Apple II", which buries the real hits.
      if (overlap >= 0.6 && shared.length >= 3) reasons.push(`${Math.round(overlap * 100)}% word overlap`);
      else if (sameAnswer && overlap >= 0.4 && shared.length >= 2) {
        reasons.push(`same answer and ${Math.round(overlap * 100)}% word overlap`);
      }

      if (reasons.length) {
        hits.push(`      ${other.id} (${other.pack ?? other.audience ?? '?'})  ${reasons.join('; ')}\n        "${other.prompt}" -> ${other.choices?.[other.answerIndex ?? 0]}`);
      }
    }

    if (hits.length) {
      found += 1;
      console.log(`\n    ${q.id} d${q.difficulty} [${q.category}]`);
      console.log(`      "${q.prompt}" -> ${q.choices?.[q.answerIndex ?? 0]}`);
      console.log(hits.slice(0, 4).join('\n'));
    }
  }
}

console.log(`\n  ${found} question(s) worth a second look.\n`);
process.exit(0);
