import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GenerateRequest } from '../../shared/packs.js';
import { loadBank } from './content.js';
import { MissingCredentials, hasCredentials } from './author.js';
import { ImportUnavailable, UNAVAILABLE_REASON } from './trivia-db.js';
import { produceBatch } from './pipeline.js';

/**
 * `produceBatch` is the seam the author screen and `scripts/author-batch.ts`
 * both go through, so the thing worth pinning is the routing: which source a
 * request reaches, and that an impossible request is refused before anything
 * is spent. The passes themselves are tested where they live.
 *
 * Nothing here is allowed to make a paid call, so every case either refuses
 * before the network or is skipped when this machine happens to hold a key.
 */

const bank = loadBank('content');

function request(over: Partial<GenerateRequest> = {}): GenerateRequest {
  return {
    audience: '35-75',
    category: 'geography',
    count: 4,
    difficulties: [2, 3],
    ...over,
  };
}

test('an import of a category the source does not have is refused before any paid call', async () => {
  // military-history has no OpenTDB counterpart, and the refusal has to come
  // from the import rather than from the fact pass: by the time the fact pass
  // runs, the money is already spent.
  await assert.rejects(
    () => produceBatch(request({ category: 'military-history', source: 'opentdb' }), bank),
    (err: Error) => {
      assert.ok(err instanceof ImportUnavailable, 'must refuse as an import problem');
      assert.equal(err.message, UNAVAILABLE_REASON['military-history']);
      return true;
    },
  );
});

test('an unknown category is refused whichever source is named', async () => {
  // Both refuse, but not for the same reason, and the difference is worth
  // knowing: the Claude path builds its client before it looks at the
  // category, so on a machine with no key the credentials complaint arrives
  // first. The import path checks the category map before it touches the
  // network, so it can name what was wrong.
  for (const source of ['claude', 'opentdb'] as const) {
    await assert.rejects(
      () => produceBatch(request({ category: 'no-such-category', source }), bank),
      `${source} must refuse an unknown category`,
    );
  }

  await assert.rejects(
    () => produceBatch(request({ category: 'no-such-category', source: 'opentdb' }), bank),
    /no-such-category/,
    'the import refusal names the category it could not find',
  );
});

test('the default source is claude, not the free one', async (t) => {
  // A plan that forgets to name a source must not quietly get someone else's
  // questions. Without credentials that shows up as MissingCredentials, which
  // only the Claude path can throw; the import path would have reached the
  // network first and failed differently.
  if (hasCredentials()) {
    t.skip('credentials present, so the Claude path would make a real call');
    return;
  }
  await assert.rejects(
    () => produceBatch(request(), bank),
    (err: Error) => {
      assert.ok(err instanceof MissingCredentials, `expected MissingCredentials, got ${err.constructor.name}`);
      return true;
    },
  );
});
