# src/services/AutoMoviePhysicsClearanceReading.ts#AutoMoviePhysicsClearanceReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/readClearances.ts` and `readSurfaceDistance.ts` read prepared solids, poses and pairs. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The distance methods (closest points, projected-gradient bracket and refinement) name no work, and `TOUCH = 1e-9` (`readSurfaceDistance.ts`) and the bracket/refinement caps have no stated work origin. Repair: cite the methods and state what is returned when refinement ends.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The workspaces are reset for each pair and cached per call only. The module-level index arrays of `readSurfaceDistance.ts` are constants that are never written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/clearance/readClearances.ts` now refuses non-finite `places` and `NaN`/negative `near` distances with named findings (returning `null` readings for affected links), `readSurfaceDistance.ts` brackets thin through-cuts down to `edge`, and inexact bounds are marked with `exact: false`, but exhausted refinement still ends without a finding. Repair: tell a spent refinement budget.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearanceReading.test.ts` covers shapes, grounds, turns and a rescaling (`:290-295`), but not the current code. Repair: run CI on the current head. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
