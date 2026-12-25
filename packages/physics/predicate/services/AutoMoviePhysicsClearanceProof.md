# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/proveClearance.ts`, `proveOverTime.ts` and `proveOverBox.ts` read links, poses, travel bounds and pairs from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

hpp-core is cited for the margin (`proveOverTime.ts:25`), but `LOOP_SHARE = 0.1` (`proveClearance.ts:275`) and `SLACK = 0.001 m` (`:23`) state no origin, and the fixed metre does not rescale. Repair: state where both come from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The answer is a function of the request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A replaced slack or resolution is told (`proveClearance.ts:48-50`, `:75-81`), a spent pose budget answers `undecided` with its place, and a pair with a broken solid is untested, not clear (`src/services/AutoMoviePhysicsClearanceProof.test.ts:488-533`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearanceProof.test.ts` covers rescaling (`:151-161`), turns, loops and budgets, but not the current code. Repair: run CI on the current head. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
