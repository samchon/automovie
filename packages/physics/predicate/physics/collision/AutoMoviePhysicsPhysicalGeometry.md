# src/physics/collision/AutoMoviePhysicsPhysicalGeometry.ts#AutoMoviePhysicsPhysicalGeometry.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` (`src/physics/collision/AutoMoviePhysicsPhysicalGeometry.ts`) returns the three queries of `src/internal/physical-geometry/createNativePhysicalGeometryQueries.ts` under the shared contract `IAutoMoviePreparePhysicalGeometry.IQueries`. Each takes colliders as the caller placed them: a sphere, a capsule, a box or a convex hull, and the pose of its link.

- `contact` gives the receipt of two colliders within a prediction, or null. Collision belongs to Physics, which decides admission and states that no impulse was solved. The signed gap, the normal, the witnesses and their midpoint are Geometry's.
- `minimumY` gives the lowest world height of one collider. That is a static query, so `src/internal/physical-geometry/readNativePhysicalGeometryMinimumY.ts` passes the shape and the pose to Geometry's `preparePhysicalShapeBoundsLowest` and returns its number.
- `project` gives the place of one collider's surface nearest to a point, also from inside. `src/internal/physical-geometry/projectNativePhysicalGeometry.ts` asks Geometry's `preparePhysicalShapeNearest` with the point as both ends of a segment and returns a copy of its place.

Physics thus keeps no formula of a static query, and one handle answers for the same placed collider. Every step is needed for its result. `contact` measures a pair only when its boxes admit it, and the other two make one reading each. The body, the link, the material and the time only label a receipt. Shape kinds are told apart in Geometry alone, and no branch knows a subject, so a film's props, its rigs and any other solids get the same answers.

`packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.ts` states its findings from the receipts of `contact`. It gets the handle from `packages/render/src/internal/production-scheduling/selectFilmSubject.ts` or from the capture subjects in `packages/archetypes/src/executable/subjects.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. `prepare` creates three function references and reads no collider. A rejected pair prepares no pair reader. Height and projection call only their own Geometry reader.
- Physical response: Reviewed and applied. A geometric receipt has a null impulse. Static queries start no simulation.
- Coupling: Reviewed and inapplicable. No reaction groups are solved.
- Collision pruning: Reviewed and applied. `src/internal/physical-geometry/withinPhysicalBounds.ts` rejects a pair on the first axis whose faces lie farther apart than the prediction. Both boxes are rounded outward, so none of these rejections hides a contact. An exact tie reaches Geometry. No winding test runs.
- Continuous clearance: Reviewed and inapplicable. A receipt labels one supplied pose with the same start and end second and says nothing between samples.
- Contact and convergence: Reviewed and applied. `src/internal/physical-geometry/admitPhysicalGeometryPrediction.ts` refuses a negative prediction before any box. Physics runs no correction rounds. When Geometry cannot certify a gap it throws, and Render reports the pair as unavailable.
- Approximation: Reviewed and applied. `src/internal/physical-geometry/readPhysicalContact.ts` receives the gap g rounded down, rounded up and to nearest. For a binary64 prediction p, g ≤ p exactly when the gap rounded up is at most p. A depth −g exceeds a binary64 limit exactly when the negated gap rounded down does. Admission reads the first and every depth limit the second.
- Total cost: Reviewed and applied by source count. Without prepared values a query costs two boxes and, when admitted, one pair reader and one measurement. Render keeps one box per placed part and one reader per pair of unchanged shapes. K pairs that stay together over F frames of rigid motion used to cost up to 2KF boxes and KF readers. They now cost one box per moved part and frame, and at most K readers. A reader for two hulls indexes all their corners and allocates its workspace. A query adds one record of three numbers, and Render one record and one callback. One height of a hull of n corners copies them once and scans them once. One projection reads each face of the hull at least once, and it builds the faces only for a hull that carries nothing but points.

The receipt carries the gap rounded down as `separationLower`, and `separation` stays the nearest value for display. All depth limits read the former:

- `src/internal/inspection/measureScene.ts` for the tolerance and the active allowance
- `observePersistentLayerCollisions.ts` for the first reading, and again for a kept hit when a clock change opens or closes a window
- `packages/render/src/internal/collision-inspection/resolveCollisionHit.ts` for the give of a jointed body, for its callers `observePersistentLayerCollisions.ts`, `observeLayer.ts` and `witnessAt.ts`

A depth of 0.125 + 2^-57 m rounds to 0.125 m, and Render used to pass it at a limit of 0.125 m while `measureScene.ts` refused it. A receipt without the bound is reported as an unavailable pair and not graded by the rounded value.

Earlier revisions failed cases that this design answers. At a shared translation of 2^54 m a 0.5 m overlap was lost and a 1 m gap became a 1 m overlap. A gap of 1 + 2^-54 m passed a prediction of 1 m. A midpoint was averaged after rounding, so X + 2.25 became X instead of X + 4. Runs of those revisions later passed the cases.

`src/internal/physical-geometry/readNativePhysicalGeometryContact.test.ts#compares the true round depth at tolerance %d` would detect a scene verdict taken from the rounded depth. `src/internal/physical-geometry/readPhysicalGeometryContactReceipt.test.ts#returns the exact receipt with the mid point and the clamped compression` compares the whole receipt without a gap, so it would detect an invented bound. `src/physics/collision/AutoMoviePhysicsPhysicalGeometry.test.ts#retains a box contact and a strict capsule cutoff below a shared translation step` would detect a lost overlap or midpoint at 2^54 m.

Four cases of `src/internal/physical-geometry/readNativePhysicalGeometryContact.test.ts` titled "never states the depth of … as less than it is" cover two spheres, a capsule and a sphere, a sphere and a box, and two boxes. Each expects `separationLower` on the receipt and on the scene finding for a depth of 0.125 m and for 2^-57 m more and less, in both orders. They would detect a bound rounded to nearest or upward.

Render's use of the bound has three cases in `packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.test.ts`:

- `packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.test.ts#a depth just beyond its allowance is a penetration, at first and when the window opens` would detect a first or a repeated grading by the rounded depth.
- `packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.test.ts#a depth just beyond the give of a jointed body is a penetration` would detect the same at the give.
- `packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.test.ts#a receipt without the bound of its depth leaves the pair unavailable until one has it` would detect a verdict from a receipt that cannot support one.

Focused local runs passed these Render cases, the depth cases of `readNativePhysicalGeometryContact.test.ts` and its case of prepared values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The status rests on source. No independent review or CI covers this revision. The handle holds no state and there is no module cache. It is bound to no shape, so it has no snapshot whose preparation it could keep, and a store keyed by the shape object would answer for a shape that was edited since.

`minimumY` and `project` calculate directly. They prepare the shape for one reading and drop it, so an edited shape and the shape restored after it get what a fresh handle gives. K calls on one shape prepare it K times. A caller with several poses or points holds Geometry's prepared reader instead, which prepares once and gives the same numbers, since both queries only hand that reader's answer on. The contract of each query says so. A second prepared form in Physics would add nothing to it.

`contact` has no such reader elsewhere, because the admission and the receipt are its own. A caller that asks once needs nothing more. One that asks again passes `IAutoMoviePreparePhysicalGeometry.IPrepared` with what it already holds, and the query borrows that for the call.

- `packages/render/src/internal/collision-inspection/placeCollectedProxy.ts` prepares the outward box when it places a part and replaces it with the part. It keeps the shape's bounds function exactly while the shape has equal values, although each collection builds a new shape object. Only a proxy with bounds forms a pair, so two shapes of a pair always bring both boxes.
- `observePersistentLayerCollisions.ts` keeps the pair reader with the persistent pair. It is prepared when the boxes first admit the pair, and again only when one of the two bounds functions was replaced. It goes with the pair.
- The reader holds local shapes and scratch. Both poses are read in every call, and Geometry resolves the gap of two placed cores from them alone. Moving a part and moving it back therefore gives the receipt of a fresh query.
- `src/internal/inspection/measureScene.ts` serves whole scenes with its own store. It shares one bounds function per shape and one reader per repeated ordered pair, at most as many readers as parts, and drops them with the request.

`src/physics/collision/AutoMoviePhysicsPhysicalGeometry.test.ts#keeps a prediction boundary through %i translated queries and pose edits` compares repeated queries, edits and a restored pose with fresh handles, and would detect kept poses. It also requires two frame reads per rejected query without prepared values, so it would detect a pair reader prepared too early. `src/internal/physical-geometry/readNativePhysicalGeometryContact.test.ts#prepared boxes and a kept reader give the receipt of a query without them` moves a pair apart and back with one kept reader. It would detect a receipt that depends on the preparation, and a reader asked for although the boxes already part the pair. `packages/render/src/internal/collision-inspection/observePersistentLayerCollisions.test.ts#a pair keeps one reader while its parts move and gets another when a shape changes` would detect a reader prepared for each move, one that outlives its shape and a box of a former place.

- satisfied: true
