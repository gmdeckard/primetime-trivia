#!/usr/bin/env tsx
/**
 * Write the seven season plans for author-batch.ts.
 *
 * These are the Dec-through-March night sets, and they exist to fix a specific
 * complaint: the oldest players in the room keep winning, and the 55-65 band
 * is losing to them. The bank is why. Five of its categories are pre-1960 by
 * their own definition - the golden age of radio, the explorers, American and
 * world history both stopping at 1900, and the classical arts - and together
 * they are 314 questions that reward the oldest person at the table however
 * well anyone else prepared.
 *
 * So these sets do two things. They leave those five categories out entirely,
 * because a category whose definition is pre-1960 cannot be shifted without
 * becoming a different category. And they push every remaining category into
 * 1975-1996, which is when a player now aged 55 to 65 was between 10 and 25.
 * Difficulty is untouched: the complaint is about who knows the answers, not
 * about the questions being too hard, and softening them would only compress
 * the scores and leave the same tables winning.
 *
 * Shape, per set: ten categories of six, which is 60 questions. At the default
 * ten questions per round that is one question per category per round and six
 * rounds, which is exactly one night with nothing left over.
 *
 * Run it whenever the design below changes:
 *   npx tsx scripts/make-season-plans.ts
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadBank } from '../src/server/content.js';
import { OPENTDB_CATEGORIES } from '../src/server/trivia-db.js';
import type { Audience, SourceId } from '../shared/packs.js';

const OUT_DIR = join(process.cwd(), 'content', 'plans');
const AUDIENCE: Audience = '35-75';

/**
 * Categories deep enough in OpenTDB to be worth importing.
 *
 * Mapped is not the same as usable. OpenTDB's whole verified pool across the
 * fifteen categories this project maps is 2,971 questions, and some of those
 * pools are tiny: Gadgets is 40 and feeds both Consumer Electronics and
 * Invention & Technology, Politics is 77 and feeds both The Twentieth Century
 * and World Affairs, Musicals is 36. The bank already holds 2,090 adult
 * questions, a lot of it seeded from these same pools for beta1, and the
 * importer dedupes against all of it. Asking a 40-question pool for 28 new
 * questions returns almost nothing but duplicates, so the thin ones are
 * written instead and only the deep pools are imported from.
 */
const IMPORTABLE = new Set([
  'music-popular', // Music, 495
  'film-tv', // Film 301 + Television 196
  'geography', // Geography, 383
  'natural-world', // Science & Nature 299 + Animals 99
  'physics-chemistry', // Science & Nature, 299
  'sports', // Sports, 176
  'computers-internet', // Computers, 192
  'literature', // Books, 120
  'transportation', // Vehicles, 87
]);

/**
 * Left out of all seven sets: these are pre-1960 by their own definition.
 *
 * Kept here as a list rather than a comment so the check at the bottom can
 * prove none of them slipped into a set.
 */
const EXCLUDED = new Set([
  'radio-comedy', // "the golden age of radio"
  'explorers', // expeditions and voyages
  'american-history', // "the founding through to about 1900"
  'world-history', // "everything outside America, up to about 1900"
  'arts-classical', // "composers, cathedrals"
]);

/** In every set: the categories that sit closest to 1975-1996. */
const CORE = [
  'music-popular',
  'film-tv',
  'consumer-electronics',
  'computers-internet',
  'sports',
  'history-20c',
];

/** Four more per set, rotated so seven nights do not feel like one night. */
const ROTATION: Record<string, string[]> = {
  Dec1: ['geography', 'business-economics', 'space-aviation', 'food-drink'],
  Jan1: ['natural-world', 'literature', 'medicine', 'transportation'],
  Jan2: ['geography', 'world-affairs', 'words-language', 'invention-tech'],
  Feb1: ['natural-world', 'business-economics', 'military-history', 'us-places'],
  Feb2: ['physics-chemistry', 'literature', 'space-aviation', 'stage-musicals'],
  Mar1: ['geography', 'transportation', 'medicine', 'words-language'],
  Mar2: ['natural-world', 'physics-chemistry', 'business-economics', 'food-drink'],
};

/** What 1975-1996 means in each category, concretely enough to steer a batch. */
const ERA: Record<string, string> = {
  'music-popular':
    'Album rock, disco, Motown late in its run, the singer-songwriters, and MTV\'s first decade. Nothing after 1996.',
  'film-tv':
    'The blockbuster era and the last decade of the network television monoculture, 1975-1996.',
  'consumer-electronics':
    'The VCR, the Walkman, the CD, the camcorder, the cordless phone, the answering machine, and the formats that lost.',
  'computers-internet':
    'The home computer era through the early web, roughly 1977-1996: the 8-bit machines, the PC clones, dial-up, Mosaic.',
  sports: 'The dynasties, records and single moments of 1975-1996.',
  'history-20c':
    '1975-1996: Watergate\'s aftermath, the Cold War\'s last act, the Wall coming down, the Gulf.',
  geography:
    'Era-neutral subject matter is fine, but prefer places that were in the news between 1975 and 1996.',
  'natural-world':
    'Era-neutral, but prefer what someone watching nature television between 1975 and 1996 would have met.',
  'physics-chemistry':
    'The science can be older than the window, but prefer what was taught, launched or in the news 1975-1996.',
  literature: 'Books published 1975-1996 and the writers who were news in that window.',
  medicine:
    '1975-1996 medicine: transplants becoming routine, the AIDS epidemic, smallpox declared eradicated, CT and MRI arriving.',
  'space-aviation': 'The Shuttle era, Voyager, Challenger, Mir, Concorde in service.',
  'business-economics': 'The brands, founders, mergers and corporate drama of 1975-1996.',
  'words-language': 'Era-neutral, but prefer usage and coinages a reader met between 1975 and 1996.',
  'food-drink': 'The food and drink culture of 1975-1996, including what it imported and invented.',
  'us-places': 'Era-neutral, but prefer what was built, flooded, burned or renamed between 1975 and 1996.',
  transportation: 'The cars, trains, aircraft and ships of 1975-1996.',
  'military-history': '1975-1996: the fall of Saigon, the Falklands, Grenada, Lebanon, Desert Storm.',
  'stage-musicals': 'The megamusical era, 1975-1996: Sondheim\'s run, the Lloyd Webber machine, A Chorus Line.',
  'world-affairs': '1975-1996: Helsinki through to the post-Soviet settlement.',
  'invention-tech': 'What was invented or first sold to the public between 1975 and 1996.',
};

/**
 * The Canadian ask, and the constraint that makes it fair.
 *
 * There are a lot of Canadians in this room, which is where the request came
 * from, but a Canadian question that only a Canadian can answer just moves the
 * unfairness onto a different group. So the subject is Canadian and the answer
 * has to be reachable by an American who was paying attention at the time.
 */
const CANADIAN_RULE = [
  'Include exactly {n} question(s) whose subject is Canadian.',
  'Hard constraint: an American who followed North American news, sport, music and film',
  'at the time must have a real chance at it. No provincial politics, no CFL detail,',
  'no Canadian-only television, no brand that never sold south of the border.',
  'Prefer subjects that were news on both sides of the border.',
].join(' ');

/** Which categories carry a Canadian question that an American can still get. */
const CANADIAN_SLOTS: Record<string, string[]> = {
  Dec1: ['music-popular', 'sports', 'space-aviation', 'business-economics'],
  Jan1: ['film-tv', 'history-20c', 'medicine', 'transportation'],
  Jan2: ['music-popular', 'geography', 'invention-tech', 'world-affairs'],
  Feb1: ['sports', 'history-20c', 'business-economics', 'natural-world'],
  Feb2: ['film-tv', 'literature', 'space-aviation', 'consumer-electronics'],
  Mar1: ['music-popular', 'sports', 'geography', 'medicine'],
  Mar2: ['film-tv', 'history-20c', 'business-economics', 'food-drink'],
};

const SEASON_NOTE = [
  'This set is for a room where the oldest players keep winning.',
  'Weight everything to 1975-1996, the window in which a player now aged 55 to 65',
  'was between 10 and 25. Prefer what someone living through that window noticed at',
  'the time over what a long life of reading supplies. Nothing whose centre of',
  'gravity sits before 1960. Difficulty is unchanged: these should be exactly as',
  'hard as the rest of the bank.',
].join(' ');

interface PlannedBatch {
  category: string;
  count: number;
  difficulties: Array<1 | 2 | 3 | 4>;
  guidance?: string;
  source?: SourceId;
}

const bank = loadBank('content');

/**
 * Six questions in a category, as two difficulty shapes.
 *
 * Eight categories run [2,3,3,3,4,4] and two run [2,2,3,3,3,4], which totals
 * 12 at difficulty 2, 30 at 3 and 18 at 4 across the set. That is 20/50/30,
 * which is what DEFAULT_CONFIG.difficultyMix asks a round for, so a default
 * night draws these sets at the shape they were written for.
 */
const SHAPE_MAIN: Array<1 | 2 | 3 | 4> = [2, 3, 3, 3, 4, 4];
const SHAPE_EASY_LEAN: Array<1 | 2 | 3 | 4> = [2, 2, 3, 3, 3, 4];

function guidanceFor(category: string, set: string, canadian: number): string {
  const parts = [SEASON_NOTE, ERA[category] ?? ''];
  if (canadian > 0) parts.push(CANADIAN_RULE.replace('{n}', String(canadian)));
  return parts.filter(Boolean).join(' ');
}

function buildSet(set: string): { packId: string; audience: Audience; batches: PlannedBatch[] } {
  const categories = [...CORE, ...(ROTATION[set] ?? [])];
  if (categories.length !== 10) throw new Error(`${set} has ${categories.length} categories, want 10`);
  if (new Set(categories).size !== 10) throw new Error(`${set} repeats a category`);

  const canadianFor = new Set(CANADIAN_SLOTS[set] ?? []);
  const batches: PlannedBatch[] = [];

  categories.forEach((category, i) => {
    if (EXCLUDED.has(category)) throw new Error(`${set} uses excluded category ${category}`);
    if (!bank.categoryById.has(category)) throw new Error(`${set} names unknown category ${category}`);

    // The last two categories in each set carry the lighter difficulty shape,
    // so the 12/30/18 split lands exactly.
    const shape = i >= 8 ? SHAPE_EASY_LEAN : SHAPE_MAIN;
    const easy = shape.filter((d) => d < 4) as Array<1 | 2 | 3 | 4>;
    const hard = shape.filter((d) => d === 4) as Array<1 | 2 | 3 | 4>;
    const canadian = canadianFor.has(category) ? 1 : 0;
    const guidance = guidanceFor(category, set, canadian);

    if (IMPORTABLE.has(category) && OPENTDB_CATEGORIES[category]?.length) {
      // The free source covers difficulty 2 and 3 only. It has no difficulty 4
      // at all - its labels stop at this project's 3 - so the hard slots are
      // written, and so is the Canadian one, which no OpenTDB category can
      // target. The Canadian question takes one of the difficulty 3 slots off
      // the import rather than being added on top, so the set stays at 60 and
      // the 12/30/18 difficulty split is untouched.
      const importShape = canadian ? easy.slice(0, easy.length - 1) : easy;
      const writeShape: Array<1 | 2 | 3 | 4> = canadian ? [...hard, 3] : hard;
      batches.push({
        category,
        count: importShape.length,
        difficulties: importShape,
        source: 'opentdb',
      });
      batches.push({
        category,
        count: writeShape.length,
        difficulties: writeShape,
        source: 'claude',
        guidance,
      });
    } else {
      batches.push({ category, count: 6, difficulties: shape, source: 'claude', guidance });
    }
  });

  return { packId: set.toLowerCase(), audience: AUDIENCE, batches };
}

const sets = ['Dec1', 'Jan1', 'Jan2', 'Feb1', 'Feb2', 'Mar1', 'Mar2'];
let grandTotal = 0;
let grandImported = 0;

console.log('');
for (const set of sets) {
  const plan = buildSet(set);
  const total = plan.batches.reduce((n, b) => n + b.count, 0);
  const imported = plan.batches.filter((b) => b.source === 'opentdb').reduce((n, b) => n + b.count, 0);
  const d4 = plan.batches.flatMap((b) => b.difficulties.filter((d) => d === 4)).length;
  grandTotal += total;
  grandImported += imported;

  const all = plan.batches.flatMap((b) => b.difficulties);
  const at = (d: number) => all.filter((x) => x === d).length;
  if (total !== 60) throw new Error(`${set} totals ${total} questions, want 60`);
  if (all.length !== 60) throw new Error(`${set} has ${all.length} difficulty slots, want 60`);
  if (at(2) !== 12 || at(3) !== 30 || at(4) !== 18) {
    throw new Error(`${set} difficulty split is ${at(2)}/${at(3)}/${at(4)}, want 12/30/18`);
  }

  const file = join(OUT_DIR, `${plan.packId}.json`);
  writeFileSync(file, JSON.stringify(plan, null, 2) + '\n');
  console.log(
    `  ${set.padEnd(6)} ${String(plan.batches.length).padStart(2)} batches  ` +
      `${String(total).padStart(2)} questions  ${String(imported).padStart(2)} imported  ` +
      `${String(total - imported).padStart(2)} written  ${d4} at d4  -> content/plans/${plan.packId}.json`,
  );
}
console.log('');
console.log(`  ${sets.length} plans, ${grandTotal} questions: ${grandImported} imported, ${grandTotal - grandImported} written.`);
console.log(`  Excluded from every set: ${[...EXCLUDED].join(', ')}.`);
console.log('');
