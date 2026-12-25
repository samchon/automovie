# src/services/AutoMoviePhysicsFlight.ts#AutoMoviePhysicsFlight.fly

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/free-flight/` reads one body's shape, mass and inertia, its beginning, solids, fields and wishes. Spheres and boxes are geometry, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Johnson, pooltool, Hochbruck and Ostermann and Drake are cited, but the budgets and numbers `ROUNDS = 16` (`aimFlight.ts:37`, `aimBounce.ts:28`), `PARTS = 16`, `TOUCHES = 1000` (`walkFlight.ts:30`), `SHORTEST = 1/16` (`readPull.ts:13`) and `PICTURE = 1/60 s` (`PICTURE.ts:2`) name no law or work, and fixed seconds and metres do not rescale with the request. Repair: give each an origin and a result for a spent budget.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Equal requests give equal flights (`src/services/AutoMoviePhysicsFlight.test.ts:617-620`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`flyBody.ts` and `prepareFlightCase.ts` now refuse non-finite `gravity`, `interval`, `tolerance`, and `start` values with `"range"` findings, and assumed time, radius, and tolerances are told, while `readPull.ts:82` still accepts a step shorter than `PICTURE / 16` without a finding when the stiffness test fails. Repair: tell the accepted stiffness error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFlight.test.ts` varies shapes, gravity direction, 100×/0.01× size rescaling, and non-finite gravity/start refusal, verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
