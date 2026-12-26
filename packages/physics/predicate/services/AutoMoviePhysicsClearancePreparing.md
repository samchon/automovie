# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/prepareClearance.ts` reads links, their solids and surfaces. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`buildSurfaceTree.ts` cites Ericson (2005, ch. 6) for the median-split AABB BVH (leaf size 4 via `buildBoxTree.ts`), `insideSurface.ts` cites Haines (1994) and O'Rourke (2nd ed., ch. 7) for half-open ray-parity point-in-polyhedron testing, `CYLINDER_SIDES = 64` states its scale-invariant radial excess `1 / cos(π/64) - 1 ≈ 0.001206`, and `RIM = 1e-9` (`belowSurface.ts`) states its dimensionless barycentric rounding margin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Maps and trees are made per call. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Faults of surfaces, non-finite solid placements/dimensions, and non-finite mesh vertex coordinates are refused with named findings and link faults, while valid solids and valid triangles beside them are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearancePreparing.test.ts` covers shapes, grounds, faults, non-finite solid/mesh refusal, and length rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
