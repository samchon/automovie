# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.part

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/parting/partBody.ts:19` reads the movement, mass and inertia of a whole and of its pieces. No kind of body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`partBody.ts:18-30` cites Goldstein, Poole & Safko, Classical Mechanics, 3rd ed., Ch. 5 for rigid-body velocity transport, momentum conservation, and the parallel-axis theorem, and accepts an optional caller `tolerance` (`AutoMoviePhysicsBodyParting.ts:17-24`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Pieces are summed, so their order changes the sums only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`partBody.ts:35-69` honors an explicit caller `tolerance` (reporting a `"range"` finding on non-positive or non-finite values) and validates finiteness and non-negativity of whole and piece mass, centre, origin, velocity, and inertia before comparing against tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBodyParting.test.ts` has two cases, with no unit rescaling, no tilted axes and no non-finite piece. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
