# src/services/AutoMoviePhysicsInfluenceMeasuring.ts#AutoMoviePhysicsInfluenceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/influence/measureInfluence.ts` reads bodies, their movements, laws, gravity, interval and tolerance from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

It shares the fitting constants and `SETTLES` of the influence path (`prepareFluidLaw.ts:24`, `fitForces.ts`), which name no law or work. Repair: give each an origin.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The mass map (`measureInfluence.ts:72`) is made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`measureInfluence.ts:104` and `:111` multiply the request's `tolerance` into the limits without checking it. A negative or `NaN` tolerance makes the error comparisons meaningless, so a miss may never be told. Repair: refuse or replace it with a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluenceMeasuring.test.ts` has no unit rescaling and no invalid tolerance. Repair: add both. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
