# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.compare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/compareInstants.ts` pairs two lists of instants by name and order. No kind is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A pure comparison with a stated invariant: two instants differ when their seconds differ by more than `SAME = 1/2^30 s` (`SAME.ts:2`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Sorted before pairing, so the order given does not change the answer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A `NaN` second counts as a difference (`src/services/AutoMoviePhysicsLooseSimulation.compare.test.ts:35`), so a broken one is never reported as met.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`SAME.ts` states the film-second scope, and `src/services/AutoMoviePhysicsLooseSimulation.compare.test.ts` tests unrelated parts across time magnitudes (`1e-4` to `1e3` s) plus `NaN` handling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.simulate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

All 553 non-test source files under `src/internal/loose-simulation/` were audited: the path operates solely on generic bodies, links, solids, constraints, cords, sheets, volumes, and joints with no subject-specific branches or object-kind knowledge.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The fold angles in `foldFacets.ts` and `readFoldOpening.ts` have an origin and no unit, and `NEAR`, `CLOSE` and `FRAME_LENGTH` in `prepareLoose.ts` state origin, unit and that a finding names them. `WATCHED` and the settling limits in `settleLoose.ts` are still stated as guesses. Repair: give each of these an origin, unit and rescaling, or take it from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A search of every non-test source under `packages/physics/src` finds no module-level `let`, `var`, `Map` or `WeakMap`. The module-level sets and typed arrays are constants or have length 0 (`driveMeshes.ts:13`, `sweepMeshes.ts:65`, `stepLoose.ts:97`), and the operation budget is made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

The fold angles of `foldFacets.ts` and `readFoldOpening.ts` follow from how an angle is read and assume nothing of a request. Running out before rest is told (`settleLoose.ts`), a memory that does not fit the request in `unpackMemory.ts`, and a cut mesh that does not come from its rig in `listMatters.ts`. The other paths were not all read, so integrity is unproven. Repair: audit every guess for a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseSimulation.test.ts` rescales length (`2×`), mass (`5×`), and time (`2×`) simultaneously across all four loose-simulation matter kinds (rigid body, cord, sheet, and strand), and `AutoMoviePhysicsClearanceReading.test.ts` / `readSurfaceDistance.test.ts` cover the updated `readSurfaceDistance.ts` path, verified on the current head in targeted local Vitest (`23/23` across 12 files, including the 4-matter-kind rescaling test in `468 ms`).

- satisfied: true
