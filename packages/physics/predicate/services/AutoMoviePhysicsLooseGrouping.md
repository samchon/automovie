# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-grouping/listRooms.ts:11` and its callers read members, joins, holds and reaches that the caller declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The walk over shortest chains (`listRooms.ts:4-10`) is Dijkstra's method and the grouping is a disjoint set, but neither is named with a work. Repair: cite them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`listRooms.ts:33-35` keeps the first of two holds with equal reach, so the box a member gets depends on the order of the joins. Repair: keep the intersection of all equal holds.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance is loosened and nothing is clamped: a member without a bounding hold stays unbounded (`listRooms.ts:15-20`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseGrouping.test.ts` has four cases, all along x, with no rescaling and no permuted equal holds. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
