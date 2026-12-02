import { DEFAULT_MODEL, generateQuestions, verifyQuestions, writeFacts } from './author.js';
import { importQuestions } from './trivia-db.js';
import type { Bank } from './content.js';
import type { DraftQuestion, GenerateRequest, SourceId } from '../../shared/packs.js';

/**
 * One batch, from whichever source the request names, ready for review.
 *
 * This used to live inline in the `/api/author/generate` route, which was fine
 * while the browser was the only caller. `scripts/author-batch.ts` then wanted
 * the same thing for a run of a hundred batches, and copying it there would
 * have duplicated the one part of this flow where the ordering carries the
 * meaning: the fact pass has to be able to reject a question the verifier
 * liked, and the verifier must not get a vote on questions the fact pass
 * already threw out. Two copies of that would agree today and drift by spring.
 *
 * So both callers come through here, and the ordering is stated once.
 */
export interface BatchResult {
  questions: DraftQuestion[];
  rejectedDuplicates: string[];
  costCents: number;
  /** Things the MC should know, e.g. a difficulty the source could not supply. */
  notes: string[];
  model: string;
  source: SourceId;
}

export async function produceBatch(
  request: GenerateRequest,
  bank: Bank,
  existingPrompts: string[] = [],
  signal?: AbortSignal,
): Promise<BatchResult> {
  const model = request.model ?? DEFAULT_MODEL;
  const source: SourceId = request.source ?? 'claude';

  if (source !== 'opentdb') {
    const generated = await generateQuestions(request, bank, existingPrompts);
    let questions = generated.questions;
    let costCents = generated.costCents;

    if (questions.length) {
      const verified = await verifyQuestions(questions, generated.model);
      questions = verified.drafts;
      costCents += verified.costCents;
    }
    return {
      questions,
      rejectedDuplicates: generated.rejectedDuplicates,
      costCents,
      notes: [],
      model: generated.model,
      source: 'claude',
    };
  }

  const notes: string[] = [];
  let costCents = 0;

  // An import arrives with no reveal line, so the fact-writing pass is not
  // optional here the way verification is elsewhere: without it the batch
  // cannot be published at all.
  const imported = await importQuestions(request, bank, existingPrompts, signal);
  let questions = imported.questions;
  if (imported.difficultyCapped) {
    notes.push('Open Trivia DB has no difficulty 4. The slots that asked for one hold its hardest instead.');
  }

  const category = bank.categoryById.get(request.category);
  const prepared = await writeFacts(
    questions,
    { name: category?.name ?? request.category, blurb: category?.blurb ?? '' },
    model,
  );
  questions = prepared.drafts;
  costCents += prepared.costCents;

  // Only verify what still has a chance. A question the fact pass already
  // flagged is rejected whatever the verifier thinks of it, so checking it
  // buys nothing and costs output tokens on exactly the batches that went
  // worst - a category the source cannot fill pays twice for the news.
  const worthChecking = questions.filter((q) => !prepared.flags.has(q.id));
  if (worthChecking.length) {
    const verified = await verifyQuestions(worthChecking, model);
    costCents += verified.costCents;
    const byId = new Map(verified.drafts.map((d) => [d.id, d]));
    questions = questions.map((q) => byId.get(q.id) ?? q);
  }

  // Applied after verification on purpose. The fact pass is the only thing
  // that saw the original options against the house rule about plausible
  // distractors, and a verifier that likes the answer must not be able to
  // promote a question the fact pass rejected.
  questions = questions.map((q) => {
    const flag = prepared.flags.get(q.id);
    if (!flag) return q;
    return {
      ...q,
      status: 'rejected' as const,
      verdictNote: [q.verdictNote, flag].map((t) => t.trim()).filter(Boolean).join(' '),
    };
  });

  return {
    questions,
    rejectedDuplicates: imported.rejectedDuplicates,
    costCents,
    notes,
    model,
    source: 'opentdb',
  };
}
