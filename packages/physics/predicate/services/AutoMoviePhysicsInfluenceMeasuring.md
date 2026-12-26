# src/services/AutoMoviePhysicsInfluenceMeasuring.ts#AutoMoviePhysicsInfluenceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/influence/measureInfluence.ts` reads bodies, their movements, laws, gravity, interval and tolerance from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`fitForces.ts:10-37` cites Burden & Faires (9th ed., ch. 3.4 & ch. 4.1) for cubic Hermite fitting, three-point derivative step `STEP = 1/8192 s`, and subdivision limits (`SIGN_SHORTEST`, `MAX_SIGN_SPLITS`, `MAX_DEPTH`) returning `IForceFit.miss` for finding emission; `findTurn.ts:3-18` cites Brent (1973, ch. 5); and `prepareFluidLaw.ts:20-26` cites Rao (6th ed., ch. 2) for dimensionless `SETTLES = 1/4`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The mass map (`measureInfluence.ts:72`) is made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`measureInfluence.ts:36-50` validates `props.tolerance > 0 && Number.isFinite(props.tolerance)`, reporting a `"range"` finding and substituting a finite positive fallback (`1 / 1000`) when negative or non-finite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsInfluenceMeasuring.test.ts` covers dimensional force/moment rescaling and `"range"` findings for non-positive and `NaN` tolerances, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
