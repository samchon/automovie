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

`measureInfluence.ts:36-50` validates `props.tolerance > 0 && Number.isFinite(props.tolerance)`, reporting a `"range"` finding and substituting a finite positive fallback (`1 / 1000`) when negative or non-finite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluenceMeasuring.test.ts` covers dimensional force/moment rescaling and `"range"` findings for non-positive and `NaN` tolerances, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
