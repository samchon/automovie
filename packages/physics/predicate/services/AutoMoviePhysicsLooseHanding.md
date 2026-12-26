# src/services/AutoMoviePhysicsLooseHanding.ts#AutoMoviePhysicsLooseHanding.hand

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/handLoose.ts:8` moves the state of a loose part to what continues it. No kind of matter is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

State transfer: the invariant is that places and speeds are kept and mesh memory is rewritten for the continuing part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. A new state is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`handLoose.ts:12-14` turns memory that cannot be unpacked into an empty array (`?? null`, then `[]` at `:17-19`), with no finding. A broken memory is lost silently. Repair: tell it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseHanding.test.ts` tests `AutoMoviePhysicsLooseHanding.hand` directly across places/speeds/rest preservation, memory stripping, and length/time rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings for broken memory is recorded under integrity.

- satisfied: true
