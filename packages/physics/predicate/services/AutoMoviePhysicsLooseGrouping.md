# src/services/AutoMoviePhysicsLooseGrouping.ts#AutoMoviePhysicsLooseGrouping.group

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-grouping/listRooms.ts:16` and its callers read members, joins, holds and reaches that the caller declares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Shortest-chain relaxation cites Dijkstra 1959 (`listRooms.ts:13-14`), and connected-component grouping cites Tarjan 1975 (`groupLoose.ts:15-16`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`listRooms.ts:58-90` gathers the widened boxes of all equally short chains and hands them to `meetBoxes.ts:13-41` at once. That reads, over the sorted union of their knots, where all of them meet, or the hull of all where they do not. Both are symmetric in any number of boxes, so rooms and groups do not depend on the order of `joins`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

No tolerance is loosened and nothing is clamped: a member without a bounding hold stays unbounded (`listRooms.ts:92-97`), and holds that contradict each other leave the wider hull (`meetBoxes.ts:32-38`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseGrouping.test.ts` tests three equally near holds that do not all meet in all six orders, a member without a reach of its own, Y/Z axes, and simultaneous length and time rescaling.

- satisfied: true
