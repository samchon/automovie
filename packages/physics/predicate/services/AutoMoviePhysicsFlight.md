# src/services/AutoMoviePhysicsFlight.ts#AutoMoviePhysicsFlight.fly

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/free-flight/` reads one body's shape, mass and inertia, its beginning, solids, fields and wishes. Spheres and boxes are geometry, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Johnson, pooltool, Hochbruck and Ostermann (2010), Keller (1968), Burden & Faires (9th ed., ch. 3.4), and Drake are cited; `findPass.ts` derives its bracket grid adaptively from motion curvature and `near` without `PICTURE`, `PICTURE = 1/60 s` is documented as a fixed 60 Hz film-frame step ceiling, and `ROUNDS = 16`, `PARTS = 16`, `TOUCHES = 1000`, `SHORTEST = 1/16`, and `STIFF = 1/16` document their dimensionless origins, scaling, and exhausted-budget findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Equal requests give equal flights (`src/services/AutoMoviePhysicsFlight.test.ts:617-620`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`flyBody.ts` and `prepareFlightCase.ts` refuse non-finite `gravity`, `interval`, `tolerance`, and `start` values with `"range"` findings, assumed time/radius/tolerances are told, and `readPull.ts` / `stepFreely.ts` now return `stiffError` and emit an `"undecided"` finding whenever the minimum step floor is hit with unmet stiffness error, verified in `AutoMoviePhysicsFlight.test.ts` (`23/23` across 12 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFlight.test.ts` varies shapes, gravity direction, 100×/0.01× size rescaling, and non-finite gravity/start refusal, verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
