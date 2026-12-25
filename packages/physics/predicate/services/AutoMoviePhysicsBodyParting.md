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

`partBody.ts` honors an explicit caller `tolerance` (reporting a `"range"` finding on non-positive or non-finite values) and validates finiteness, non-negativity, positive semidefiniteness (Sylvester's criterion on all 7 principal minors), and the rigid-body triangle inequality (`I_a + I_b >= I_c`) for whole and piece inertias before comparing against tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBodyParting.test.ts` covers caller tolerance, non-finite/non-PSD/triangle-violating inertia refusal, subnormal `Number.MIN_VALUE` admission, tilted axes, and length/mass/time rescaling, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
