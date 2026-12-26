# src/photo/HUMAN_PHOTO_SUBJECT.ts#HUMAN_PHOTO_SUBJECT

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/HUMAN_PHOTO_SUBJECT.ts:39`: Its doc comment says: "What photos measure on a standing person, by the names of `IAutoMovieHumanBodyAnatomy`. The body looks along X and Y points up. Each height names the landmark at its upper end. `stature` is the top of…" Its frame and measure names are stated, but the source of the chosen sites and section directions is not. Repair: cite the measurement definitions they follow.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/HUMAN_PHOTO_SUBJECT.ts:39`: unproven. No check was traced that refuses a broken or non-finite `HUMAN_PHOTO_SUBJECT`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/HUMAN_PHOTO_SUBJECT.ts:39`: it is a constant declaration whose public name states the subject, and callers that take a declaration can replace it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measureSubject.test.ts:205` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
