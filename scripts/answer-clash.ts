#!/usr/bin/env tsx
/**
 * Same answer, same category, different pack.
 *
 * The blunt check the prompt-similarity passes keep missing. "Which protocol
 * family underlies the internet and was adopted in 1983?" and "Which protocol
 * replaced NCP on the ARPANET on 1 January 1983?" share almost no content
 * words and are the same question. The answer is what gives it away.
 *
 *   npx tsx scripts/answer-clash.ts <pack-id> [...]
 */
import { loadBank } from '../src/server/content.js';

const targets = process.argv.slice(2);
const bank = loadBank('content');
const norm = (s: string) => s.toLowerCase().replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ansOf = (q: (typeof bank.questions)[number]) => norm(q.choices?.[q.answerIndex ?? 0] ?? '');

let n = 0;
for (const packId of targets) {
  const mine = bank.questions.filter((q) => q.pack === packId);
  console.log(`\n  ===== ${packId} =====`);
  for (const q of mine) {
    const a = ansOf(q);
    if (!a) continue;
    const clash = bank.questions.filter(
      (o) => o.pack !== packId && o.category === q.category && ansOf(o) === a,
    );
    if (clash.length) {
      n += 1;
      console.log(`\n    ${q.id} d${q.difficulty} [${q.category}] -> ${q.choices?.[q.answerIndex ?? 0]}`);
      console.log(`      mine:  "${q.prompt}"`);
      for (const c of clash.slice(0, 3)) console.log(`      bank:  ${c.id} "${c.prompt}"`);
    }
  }
}
console.log(`\n  ${n} answer clash(es).\n`);
