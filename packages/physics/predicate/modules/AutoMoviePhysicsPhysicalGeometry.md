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

`src/internal/physical-geometry/admitPhysicalGeometryPrediction.ts:3` refuses only a negative prediction. With `NaN`, both `> prediction` tests of `readPhysicalGeometryContactReceipt.ts:28-39` are false and a receipt is returned for shapes that are apart. Repair: refuse a prediction that is not finite.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/physics/collision/AutoMoviePhysicsPhysicalGeometry.test.ts` has one case. No unrelated shapes, rescaling or axes, and no refused input. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
