# src/physics/collision/AutoMoviePhysicsPhysicalGeometry.ts#AutoMoviePhysicsPhysicalGeometry.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` (`src/physics/collision/AutoMoviePhysicsPhysicalGeometry.ts`) returns the three queries of `src/internal/physical-geometry/createNativePhysicalGeometryQueries.ts` under the shared contract `IAutoMoviePreparePhysicalGeometry.IQueries`. Each takes colliders as the caller placed them: a sphere, a capsule, a box or a convex hull, and the pose of its link.

- `contact` gives the receipt of two colliders within a prediction, or null. Collision belongs to Physics, which decides admission and states that no impulse was solved. The signed gap, the normal, the witnesses and their midpoint are Geometry's.
- `minimumY` gives the lowest world height of one collider. That is a static query, so `src/internal/physical-geometry/readNativePhysicalGeometryMinimumY.ts` passes the shape and the pose to Geometry's `preparePhysicalShapeBoundsLowest` and returns its number.
- `project` gives the place of one collider's surface nearest to a point, also from inside. `src/internal/physical-geometry/projectNativePhysicalGeometry.ts` asks Geometry's `preparePhysicalShapeNearest` with the point as both ends of a segment and returns a copy of its place.

Physics thus keeps no formula of a static query, and one handle answers for the same placed collider. Every step is needed for its result. `contact` measures a pair only when its boxes admit it, and the other two make one reading each. The body, the link, the material and the time only label a receipt. Shape kinds are told apart in Geometry alone, and no branch knows a subject, so a film's props, its rigs and any other solids get the same answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `prepare` creates three function references and reads no collider. A rejected pair prepares no pair reader. Height and projection call only their own Geometry reader.
- Animation separation: Reviewed and applied. A geometric receipt has a null impulse. Static queries start no simulation.
- Relative-frame coupling: Reviewed and inapplicable. No reaction groups are solved.
- Clearance pruning: Reviewed and applied. `src/internal/physical-geometry/withinPhysicalBounds.ts` rejects a pair on the first axis whose faces lie farther apart than the prediction. Both boxes are rounded outward, so none of these rejections hides a contact. An exact tie reaches Geometry.
- Continuous clearance: Reviewed and inapplicable. A receipt labels one supplied pose with the same start and end second and says nothing between samples.
- Geometric refinement: Reviewed and applied. `src/internal/physical-geometry/admitPhysicalGeometryPrediction.ts` refuses a negative prediction before any box. Physics runs no correction rounds.
- Approximation: Reviewed and applied. `src/internal/physical-geometry/readPhysicalContact.ts` receives the gap g rounded down, rounded up and to nearest. For a binary64 prediction p, g ≤ p exactly when the gap rounded up is at most p. A depth −g exceeds a binary64 limit exactly when the negated gap rounded down does. Admission reads the first and every depth limit the second.
- Total cost: Reviewed and applied by source count. Without prepared values a query costs two boxes and, when admitted, one pair reader and one measurement. K pairs that stay together over F frames of rigid motion used to cost up to 2KF boxes and KF readers. They now cost one box per moved part and frame, and at most K readers. A reader for two hulls indexes all their corners and allocates its workspace. One height of a hull of n corners copies them once and scans them once. One projection reads each face of the hull at least once, and it builds the faces only for a hull that carries nothing but points.

The receipt carries the gap rounded down as `separationLower`, and `separation` stays the nearest value for display. All depth limits read the former:

- `src/internal/inspection/measureScene.ts` for the tolerance and the active allowance
- `observePersistentLayerCollisions.ts` for the first reading, and again for a kept hit when a clock change opens or closes a window

A receipt without the bound is reported as an unavailable pair and not graded by the rounded value.

At a shared translation of 2^54 m a 0.5 m overlap was lost and a 1 m gap became a 1 m overlap. A midpoint was averaged after rounding, so X + 2.25 became X instead of X + 4.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The handle holds no state and there is no module cache. It is bound to no shape, so it has no snapshot whose preparation it could keep, and a store keyed by the shape object would answer for a shape that was edited since.

`minimumY` and `project` calculate directly. They prepare the shape for one reading and drop it, so an edited shape and the shape restored after it get what a fresh handle gives. K calls on one shape prepare it K times. A caller with several poses or points holds Geometry's prepared reader instead, which prepares once and gives the same numbers, since both queries only hand that reader's answer on. The contract of each query says so. A second prepared form in Physics would add nothing to it.

`contact` has no such reader elsewhere, because the admission and the receipt are its own. A caller that asks once needs nothing more. One that asks again passes `IAutoMoviePreparePhysicalGeometry.IPrepared` with what it already holds, and the query borrows that for the call.

It keeps the shape's bounds function exactly while the shape has equal values, although each collection builds a new shape object. Only a proxy with bounds forms a pair, so two shapes of a pair always bring both boxes.
- `observePersistentLayerCollisions.ts` keeps the pair reader with the persistent pair. It is prepared when the boxes first admit the pair, and again only when one of the two bounds functions was replaced. It goes with the pair.
- The reader holds local shapes and scratch. Both poses are read in every call, and Geometry resolves the gap of two placed cores from them alone. Moving a part and moving it back therefore gives the receipt of a fresh query.
- `src/internal/inspection/measureScene.ts` serves whole scenes with its own store. It shares one bounds function per shape and one reader per repeated ordered pair, at most as many readers as parts, and drops them with the request.

- satisfied: true
