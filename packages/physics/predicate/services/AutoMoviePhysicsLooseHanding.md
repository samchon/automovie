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

This export is reached by a test only at `src/services/AutoMoviePhysicsLooseSimulation.cuts.test.ts:106`, with no rescaling and no broken memory. Repair: add a direct test. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
