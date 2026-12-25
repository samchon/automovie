# src/physics/collision/AutoMoviePhysicsPhysicalGeometry.ts#AutoMoviePhysicsPhysicalGeometry.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path's receipts name a body part: `src/internal/physical-geometry/readPhysicalGeometryContactReceipt.ts:41-57` writes `bone` into the contact and its id. Repair: rename it in the interface contract to the link or frame that carries the shape.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Pair distance is GJK and EPA from the geometry package, which cites Jolt Physics (`packages/geometry/src/internal/physical-pair-contact/readShapePairContact.ts:51`). The pre-test is an overlap of bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The geometry workspace belongs to one pair and is guarded against re-entry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/physical-geometry/admitPhysicalGeometryPrediction.ts:3` refuses negative and non-finite (`NaN`, `±Infinity`) predictions before evaluating contact geometry, so separated shapes can never fabricate a contact receipt via a `NaN` comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/physics/collision/AutoMoviePhysicsPhysicalGeometry.test.ts` tests unrelated capsule/box shapes across Z-axis and length rescaling (`sL = 2.7`) and verifies refusal of `NaN`, `±Infinity`, and negative prediction bounds, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
