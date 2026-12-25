# src/services/AutoMoviePhysicsClearancePreparing.ts#AutoMoviePhysicsClearancePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/prepareClearance.ts` reads links, their solids and surfaces. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The bounding tree and ray parity cite no work, and `CYLINDER_SIDES = 64` (`CYLINDER_SIDES.ts:5`), `RIM = 1e-9` (`buildGroundTree.ts:231`, `belowSurface.ts:79`) and the leaf size have no work behind them. Repair: cite the structures and state each number's origin and unit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

Maps and trees are made per call. No module-level cache.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Faults of surfaces are told, but non-finite solid or vertex positions are not refused on this path. Repair: check them and tell a fault for the link.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearancePreparing.test.ts` has seven cases and no unit rescaling. Repair: add one and a non-finite case. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
