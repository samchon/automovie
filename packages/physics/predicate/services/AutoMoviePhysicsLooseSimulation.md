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

`SAME` is a fixed number of seconds, and the test has no case at another time unit or over instants from unrelated parts beyond names. Repair: state the unit's scope and add the case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.simulate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven, not found broken. The files read under `src/internal/loose-simulation/` name materials, sheets, cords, volumes and joints, kinds of matter the package solves, but not every file of this path was read. Repair: audit every file of the path for subject words and record the result.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Many numbers are stated as guesses, not as a law from a work: `WATCHED`, the settling limits in `settleLoose.ts`, the fold angles in `foldFacets.ts` and `readFoldOpening.ts`, and `NEAR` and `CLOSE` in `prepareLoose.ts`. Repair: give each an origin, unit and rescaling, or take it from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A search of every non-test source under `packages/physics/src` finds no module-level `let`, `var`, `Map` or `WeakMap`. The module-level sets and typed arrays are constants or have length 0 (`driveMeshes.ts:13`, `sweepMeshes.ts:65`, `stepLoose.ts:97`), and the operation budget is made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`foldFacets.ts:22` (a bend ends at 60 degrees) and `readFoldOpening.ts:1` (an opening is read across at 270 degrees) are stated guesses with no finding in those files. Running out before rest is told (`settleLoose.ts:103`). The other paths were not all read, so integrity is unproven. Repair: audit every guess for a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

The many `AutoMoviePhysicsLooseSimulation.*.test.ts` files were not shown to rescale units for every kind of matter, and `pressFacets.ts` and `readSurfaceDistance.ts` changed after the last CI. Repair: add rescaled cases per matter kind and run CI. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
