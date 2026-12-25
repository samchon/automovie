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

`readPull.ts:82` accepts a step once it is shorter than `PICTURE/16` even if the stiffness test still fails, with no finding, and non-finite gravity or beginning values are not refused. Assumed time, radius and tolerances are told. Repair: tell the accepted error and refuse non-finite input.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The 35 cases of `src/services/AutoMoviePhysicsFlight.test.ts` vary shapes, gravity direction (`:113`) and size (`:600-615`), but they were last run before the current code. Repair: run CI on the current head. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
