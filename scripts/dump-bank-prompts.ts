#!/usr/bin/env tsx
/** Dump every prompt in the bank, normalised the way the importer dedupes. */
import { loadBank } from '../src/server/content.js';
import { normalisePrompt } from '../src/server/author.js';
import { packPrompts } from '../src/server/packs.js';

const bank = loadBank('content');
const all = [...bank.questions.map((q) => q.prompt), ...packPrompts('content')];
const out = {
  count: all.length,
  normalised: [...new Set(all.map(normalisePrompt))],
  byCategory: Object.fromEntries(
    bank.categories.map((c) => [c.id, (bank.byCategory.get(c.id) ?? []).map((q) => q.prompt)]),
  ),
};
console.log(JSON.stringify(out));
