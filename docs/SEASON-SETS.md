# The season sets: Dec1 through Mar2

Seven 60-question packs, one per trivia night from December to March. Two a
month except December, which needs one because the Christmas deck covers the
other night.

Each set is one complete night with nothing left over: ten categories of six,
which at the default ten questions per round is one question per category per
round and six rounds. The difficulty split is 12 at difficulty 2, 30 at 3 and
18 at 4 — the 20/50/30 that `DEFAULT_CONFIG.difficultyMix` asks a round for.
A default night therefore draws these at the shape they were written for.

| Set | File | Imported text | Written here | Canadian |
|-----|------|---------------|--------------|----------|
| Dec1 | `content/packs/dec1.yaml` | 23 | 37 | 4 |
| Jan1 | `content/packs/jan1.yaml` | 17 | 43 | 4 |
| Jan2 | `content/packs/jan2.yaml` | 11 | 49 | 4 |
| Feb1 | `content/packs/feb1.yaml` | 0 | 60 | 4 |
| Feb2 | `content/packs/feb2.yaml` | 0 | 60 | 4 |
| Mar1 | `content/packs/mar1.yaml` | 0 | 60 | 4 |
| Mar2 | `content/packs/mar2.yaml` | 0 | 60 | 4 |

420 questions. 51 keep prompt text from the Open Trivia Database and carry
`source:` and `license:`; the other 369 were written here. Every `fact` line
was written here, because the source supplies none.

**Status: not yet reviewed by a person.** Each pack header says so in
`reviewedBy`. Answers and reveal lines were checked by the authoring session
against its own knowledge, not against live sources. Before a set is read to a
room, somebody should read it.

Switch one set on alone under **Questions** and leave questions per round at 10.

## Why these are not just more of the bank

The oldest players kept winning and the 55-65 band kept losing to them. The
bank is why, and it is structural rather than a matter of a few questions.

Five categories are pre-1960 **by their own definition**: Radio & Comedy is
"the golden age of radio", Explorers & Voyages is expeditions and shipwrecks,
American History stops "through to about 1900", World History stops at 1900
too, and Arts & Classical Music is composers and cathedrals. Together those
were 314 questions that reward the oldest person at the table however well
anybody else prepared. You cannot shift them later without turning them into
different categories, so **all seven sets leave them out.**

Everything else can carry a later era, so every remaining category is pushed
into **1975-1996** — the window in which a player now aged 55 to 65 was between
10 and 25. The VCR and the Walkman for Consumer Electronics, the 8-bit machines
through Mosaic for Computers, the Shuttle era for Space & Aviation, books
published in the window for Literature.

**Difficulty is untouched.** The complaint was about who knows the answers, not
about the questions being too hard. Softening them would compress every score
and leave the same tables winning.

### The ten categories

Six are in every set, as the ones closest to 1975-1996:

Popular Music · Classic Film & Television · Consumer Electronics ·
Computers & The Internet · Sports · The Twentieth Century

Four rotate, so seven nights do not feel like one night repeated:

| Set | Rotating four |
|-----|---------------|
| Dec1 | World Geography, Business & Economics, Space & Aviation, Food & Drink |
| Jan1 | The Natural World, Literature, Medicine, Transportation |
| Jan2 | World Geography, World Affairs, Words & Language, Invention & Technology |
| Feb1 | The Natural World, Business & Economics, Military History, US States & Places |
| Feb2 | Physics & Chemistry, Literature, Space & Aviation, Stage & Musicals |
| Mar1 | World Geography, Transportation, Medicine, Words & Language |
| Mar2 | The Natural World, Physics & Chemistry, Business & Economics, Food & Drink |

## The Canadian questions

Four per set, 28 across the season, spread through ordinary categories rather
than collected into a Canada round. A dedicated category would hand Canadian
tables a tenth of every mixed round, which is the age-skew problem pointed at a
different group.

**The constraint that makes it fair:** the subject is Canadian and the answer
has to be reachable by an American who followed North American news, sport,
music and film at the time. No provincial politics, no CFL detail, no
Canadian-only television, no brand that never sold south of the border.

Levon Helm as the only American in The Band · the 1988 Gretzky trade · Seagram
buying MCA · the Canadarm · Michael J. Fox · the 1980 Quebec referendum · Ben
Johnson at Seoul · Banting and Best · Bryan Adams · Hudson Bay · James Naismith
· Pierre Trudeau · Mario Lemieux · Montreal's 1976 Olympic debt · Bombardier and
the Ski-Doo · the sugar maple · David Cronenberg · The Handmaid's Tale · Marc
Garneau · IMAX · Rush · the Blue Jays' back-to-back series · the Canadian
Pacific · John Hopps and the pacemaker · William Shatner · Terry Fox · Tim
Hortons · poutine.

Every one is written, never imported: Open Trivia DB has no Canadian category
and no region filter, so it cannot target this at all.

## What the Open Trivia Database could actually supply

Measured rather than assumed, on 2026-12-02, by draining it with a session
token: 60 requests, 2,250 rows across the fifteen categories this project maps.

| Stage | Rows |
|-------|------|
| Fetched | 2,250 |
| After dropping exact duplicates of the bank | 2,232 |
| After the pre-1996 era rule | 1,952 |
| After an automated distractor-quality filter | 1,518 |
| **Positively dated 1975-1996** | **90** |
| Usable after reading them for audience fit | roughly 45-55 |

So it holds about **one** era-shifted set, not seven, and Dec1 through Jan2 used
it up. It does have a deep era-*neutral* pool — 232 clean geography rows, 176
science — which is fine for the neutral categories and does nothing for the age
skew. The automated filter rejected 166 rows as pure numeric guesses, 129 as
"which of these" set-membership questions, 111 for options three characters
long, 87 whose distractors were all built off the answer's first word, and 62
negative questions.

Three structural limits on top of that:

- **No difficulty 4.** Its three labels map onto this project's 1-3 and the
  importer refuses to promote its "hard" — see the note at the top of
  `src/server/trivia-db.ts`. That is 18 per set, 126 across the season.
- **Mapped is not deep.** Gadgets and Musicals return zero rows through the
  token API despite the count endpoint claiming 40 and 36, so Consumer
  Electronics, Invention & Technology and Stage & Musicals have no importable
  supply at all. Politics is 77 rows and feeds both The Twentieth Century and
  World Affairs.
- **Ten of the 27 adult categories have no counterpart** — no military history,
  no medicine, no space, no business, no language, no food, and its geography
  and history are worldwide so they cannot fill the US-only categories.

Importing also still costs money through the normal pipeline: the source
supplies no reveal line and `content.ts` requires one, so every imported
question goes through the paid fact-writing pass. Importing saves the question
writing, not the checking.

## Duplicate hunting

The bank held 2,185 questions aimed at this same audience before these sets, so
the famous facts of any era are largely spoken for. Thirteen of the first 120
questions written had to be replaced as genuine duplicates, and `npm run
validate`'s prompt-similarity check caught only some of them: `adult1` and
`beta1` were themselves seeded from Open Trivia DB, so the importer's
exact-match dedupe missed four that the fuzzy check found.

Two scripts exist for the rest:

```bash
npx tsx scripts/answer-clash.ts dec1 jan1      # same answer, same category
npx tsx scripts/collision-audit.ts dec1 jan1   # high prompt word overlap
npx tsx scripts/taken-answers.ts sports        # every answer a category already uses
```

`answer-clash.ts` is the one that finds the inverted duplicate: the bank asking
"which company built X" and a new question asking "what did company Y build",
same fact, different answer, almost no shared wording. Run `taken-answers.ts`
**before** writing a set, not after.

Both scripts still report questions that share an answer with something in the
bank but ask a genuinely different thing — two Beatles questions, two Brazil
questions, the Olympic-host family. Ten of those are left on purpose.

## Building a set without Claude Code

`scripts/author-batch.ts` drives the API pipeline from a plan file and now takes
a `source` per batch, so a plan can mix Claude-written and imported batches
through the same code path the author screen uses. The seven plans that match
the design above are in `content/plans/`, generated by
`scripts/make-season-plans.ts`.

```bash
export ANTHROPIC_API_KEY=sk-ant-...

npx tsx scripts/author-batch.ts --plan content/plans/dec1.json --dry-run  # free
npx tsx scripts/author-batch.ts --plan content/plans/dec1.json            # ~$6
npx tsx scripts/author-publish.ts --report
npx tsx scripts/author-publish.ts --approve dec1-sports-08 --verdict correct
npx tsx scripts/author-publish.ts --publish --name "Dec1" --reviewed-by "..."
```

One set at a time: `--publish` collects **every** approved draft in the store
and writes them to one pack, so finish a set before starting the next.

A plan that asks Open Trivia DB for a category it does not have now fails
before anything is spent, and a plan that asks an imported batch for difficulty
4 says so in the dry run.
