# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-grouping/listRooms.ts:11` and its callers read members, joins, holds and reaches that the caller declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Shortest-chain relaxation cites Dijkstra 1959 (`listRooms.ts:10-11`), and connected-component grouping cites Tarjan 1975 (`groupLoose.ts:15-16`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`listRooms.ts:34-55,134-184` expands each hold's bounding boxes by reach and intersects equal-reach holds commutatively over sorted shared time knots (with symmetric hull fallback when simultaneous holds are disjoint), making the rooms and groups independent of `joins` order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance is loosened and nothing is clamped: a member without a bounding hold stays unbounded (`listRooms.ts:15-20`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseGrouping.test.ts` has four cases, all along x, with no rescaling and no permuted equal holds. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
