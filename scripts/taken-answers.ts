#!/usr/bin/env tsx
/**
 * Every answer the bank already uses in a category, so a new question can be
 * written around them instead of being written and then thrown away.
 *
 * Learned the hard way: writing a set first and collision-checking after cost
 * 13 of the first 120 questions. The bank holds 2,300-odd questions aimed at
 * this same audience, so the famous facts of any given era are mostly spoken
 * for.
 *
 *   npx tsx scripts/taken-answers.ts music-popular sports
 */
import { loadBank } from '../src/server/content.js';

const bank = loadBank('content');
const cats = process.argv.slice(2);
for (const cat of cats) {
  const qs = bank.byCategory.get(cat) ?? [];
  const answers = [...new Set(qs.map((q) => q.choices?.[q.answerIndex ?? 0] ?? '').filter(Boolean))].sort();
  console.log(`\n  ${cat}  (${qs.length} questions, ${answers.length} distinct answers)`);
  console.log('    ' + answers.join(' | '));
}
console.log('');
