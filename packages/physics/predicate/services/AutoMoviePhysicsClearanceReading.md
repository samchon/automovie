# src/services/AutoMoviePhysicsClearanceReading.ts#AutoMoviePhysicsClearanceReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/readClearances.ts` and `readSurfaceDistance.ts` read prepared solids, poses and pairs. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`readSurfaceDistance.ts` cites Ericson (2005, ch. 5 and ch. 9) for BVH-accelerated closest-point and GJK/EPA separation queries and Nocedal and Wright (2nd ed., ch. 16) for projected-gradient refinement on the convex triangle simplex, states the dimensionless scale ratio `TOUCH = 1e-9` (`edge = TOUCH * (reachA + reachB)`), and specifies that ending the bracket/refinement caps returns the deepest witnessed A-side point in `out.far` alongside the certified lower bound `out.near <= out.far` (`exact: false` whenever `out.near < out.far`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The workspaces are reset for each pair and cached per call only. The module-level index arrays of `readSurfaceDistance.ts` are constants that are never written.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/clearance/readClearances.ts` refuses non-finite `places` and `NaN`/negative `near` distances with named findings (returning `null` readings for affected links), `readSurfaceDistance.ts` brackets thin through-cuts down to `edge` and sets `out.exhausted = true` when any bracket, refinement, or `moveOut` budget ends with `near < far`, and `readClearances.ts` emits a `"undecided"` warning alongside `exact: false` whenever refinement exhausts its budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearanceReading.test.ts` and `src/internal/clearance/readSurfaceDistance.test.ts` cover shapes, grounds, turns, 100× length rescaling, `NaN` places/`near` refusal, thin through-cuts, shallow-corner facets, and disconnected open meshes, verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s` and `10/10` in `1.95 s`).

- satisfied: true
