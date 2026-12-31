# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is a session that keeps surfaces, their boxes and the last answer of each near pair. Physics owns it because penetration is a physical verdict. `prepare` calls [prepareSurfaceCrossing](../../src/internal/surface-crossing/prepareSurfaceCrossing.ts), which reads the parts, exclusions, gives and tolerance. Labels are copied, so a later edit by the caller changes no kept answer.

Render's [prepareMovedOverlaps](../../../render/src/internal/collision-inspection/prepareMovedOverlaps.ts) is the consumer. [listRigOverlaps](../../../render/src/internal/scene-assembly/listRigOverlaps.ts) stands the rigid parts of a model at both ends of each coordinate and wants the pairs that lie deeper than their fits. It opens one session for all ends of a model, and only when an end has to be read. Each input states something that this caller knows before the first end:

- The parts give the drawn triangles. Their group is the link that carries them, because parts of one link never part.
- The exclusions are the pairs that touch as built, such as a pin in its hinge, which every end exempts.
- The gives stay empty. One fit may name K parts, which would be K (K - 1) / 2 gives, so the caller tells the fit of a near pair through `ask`.

The check needs these surfaces, places and depths alone, whatever the model is. The public cases use the same operation for boxes in a row, combs, sheets and labelled regions.

Render's [observePersistentLayerCollisions](../../../render/src/internal/collision-inspection/observePersistentLayerCollisions.ts) keeps its own box tree and pairs and calls `judge`. It also asks pairs of solids, ends by the clock after any pair, and judges an owned piece of a surface alone. A session would be a second tree over the same bodies there.

Focused `listRigOverlaps` cases passed for joint order, placements, edits and reuse. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Preparation makes one slot for each part and indexes exclusions and gives. It poses nothing and tests nothing. A set of exclusions is made only where there are some.
- Physical response: Reviewed and inapplicable. Depth is read and no motion follows.
- Coupling: Reviewed and inapplicable. Each pair has its own answer.
- Collision pruning: Reviewed and applied. The session owns one [box tree](../../src/internal/surface-crossing/prepareBoxTree.ts). Partner sets are made only for parts whose boxes meet.
- Continuous clearance: Reviewed and inapplicable. A session reads moments. `AutoMoviePhysicsSurfaceGap` bounds the time between them.
- Contact and convergence: Reviewed and applied. Preparation decides no contact, and pairs without an answer are kept as such.
- Approximation: Reviewed and inapplicable. Inputs are stored as given. A pair has an exact ordinal, as a `bigint` where the square of the part count is not exact.
- Total cost: Reviewed and applied. P parts with L labels, E exclusions and G gives cost P slots, L copied labels and E plus G keys. A control that lists all pairs costs P (P - 1) / 2 more, so it exceeds this bound from two parts on.

A session needs the shape of every part. Render states the shape of a mesh once for all its parts, places and later checks. The shape of a mesh that never comes near costs one pass over its vertices and indices, which `judge` for near pairs alone would not need. Against it stand the placements, boxes and sorted lists of all parts that every end would otherwise make anew.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#skips partner Sets at cold prepare, avoids Map/Set/Float64Array churn at rest, and skips vertex reads on unbent place at N=8 and 2N=16` passed its set and array counts. It admits two sets, while the source made three until the set of exclusions became conditional. No case reaches the `bigint` ordinals. They begin at about 95 million parts, which a unit test cannot hold, so they are judged from the source alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Slots, tree, partners, laws and answers belong to the session and live as long as it does. Each input is indexed once, before the first reading. Labels, exclusions and gives are copied, so an edit of the caller's lists reaches no prepared session. Shapes may be shared by several sessions, and their form is made once. Nothing is global. `prepareMovedOverlaps` closes over its session, which ends with the check of one model, so an edited model, rig or fit always meets a new session.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#matches fresh ordered findings after in-place moves, allowance edits and undo` compares the session with fresh ones, and `#keeps its labels and refuses a bend of the wrong length before it changes anything` edits the labels of the caller after `prepare`. Render's `packages/render/src/internal/scene-assembly/listRigOverlaps.test.ts#rechecks the same model and rig identities after edits between templates` edits a range, a fit and a place between two checks and undoes them. The focused Render edit and undo case passed.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.ISession.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the ordered list of depths beyond or within what is allowed, the pairs left open, and the counts of the work. Each invalidated pair follows from a changed place, shape, bend or allowance. The law of a pair is the one that `judge` uses.

[prepareMovedOverlaps](../../../render/src/internal/collision-inspection/prepareMovedOverlaps.ts) is the consumer and reads once for each end of a coordinate. It uses each part of the answer:

- `ask` names the pairs that this end needs. The caller passes over a pair that the coordinate does not part, one that a fit joins at any depth, and one that `AutoMoviePhysicsSurfaceGap.prove` shows apart. For the others it tells the depth of the fit.
- A finding that is not permitted is an overlap, with its depth.
- A pair in `left` is told as undecided and never as separate.
- For each other pair that was asked for, it asks [judgeDrawnRoom](../../../render/src/internal/collision-inspection/judgeDrawnRoom.ts) whether both bodies fill the same room, because an edge depth proves no separation. The surfaces that `ask` lends are used for that and for the proof of the gap.

These are the steps and inputs of [judgeDrawnPair](../../../render/src/internal/collision-inspection/judgeDrawnPair.ts) without named allowances, so a pair is told alike at rest and at an end. `ask` gives numbers of parts and surfaces and knows no rig, model or scene.

The focused joint-end cases passed, including both joints requesting the same placement and a pair left undecided by rounding. Independent review remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A frame at rest compares places and judges nothing. `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#judges only the pairs that a movement or a law touches` counts judged pairs and tests. A pair that `ask` passes over costs no test, and `#judges and tells only the near pairs that are asked for` counts the tests of the asked pairs, of the others and of all.
- Physical response: Reviewed and inapplicable. No motion follows from a depth.
- Coupling: Reviewed and inapplicable. Each pair has its own answer.
- Collision pruning: Reviewed and applied. Only a new box, a grown box or another group asks the tree. Closed boxes that share no more than the tolerance answer without a test. Two open rigid surfaces can also finish before placement when `src/internal/surface-crossing/readCrossingPair.ts` excludes all leaf pairs with the prepared local trees. The session and the individual judge use the same descent.
- Continuous clearance: Reviewed and inapplicable. One moment is read.
- Contact and convergence: Reviewed and applied. Pairs beyond the budget stay in `left` and are tried in a ring, so none waits for a costly one. `#lets no pair wait for one that costs more than the budget` detects a starved pair.
- Approximation: Reviewed and applied. A depth is beyond only if it is so after the errors of the vertices. Where only these decide, the pair is left open. `#leaves a pair open where the error of the vertices decides` detects a guess. The rounding of the posed vertices and of the nearest distance is charged as in `judge`. A part whose places overflow has an endless box, and its pairs are left open. The cut of an open surface is judged by the same [noteCrossedSides](../../src/internal/surface-crossing/noteCrossedSides.ts), so a pair whose side the errors choose ends in `left` with the reason `error`.
- Total cost: Reviewed and applied. The work follows the parts that moved and their partners. With A near pairs, of which M belong to a moved part or an edited law, a reading judges at most M of them besides those that the budget left before. A session without memory judges all A, which exceeds M as long as one near pair rests. A result at rest is still written out for all A kept pairs, and `ask` is called for each of them. `#judges only the pairs that a movement or a law touches` states this for 60 parts in a row: 59 pairs at first, none at rest and 2 after one part moves. For the ends of a rig with P parts a reading compares P places. It boxes, searches and poses anew only the parts that this end or the one before moved. Without a session every end boxed and sorted all P parts, and posed again each part that came near.

`#spends on a moved part what its own pairs cost, however long the row is` compares rows of 8 and 16 parts with a session without memory. `#leaves the pairs of a part whose places overflow open, and judges them once it is back` and `#leaves a depth open that only rounding tells from the limit, and decides one beside it` detect a guess where numbers end. `#leaves a body open where the rim of a sheet runs through its edges, and decides beside them` does so for a sheet, through `judge` and through a session.

The focused cases passed for near-pair selection, the rounding boundary and `#orders the pending pairs and penetrations of an ordered row after moves`. Touching boxes remain decided even with a zero test budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A move drops the answers and the posed vertices of its part alone. An edited allowance drops its pair alone. A failed box proof is remembered until one of the two parts changes. A bend of the wrong length is refused before any slot changes. A replaced part with another group asks the tree again, so partners that the old group hid are found, and those that the new one hides are dropped.

The session copies the allowances before it compares them, so an edit in place is seen. Each kept answer depends on two slots and one law, and a change of any of them drops it. After an edit and its undo a pair without an answer is judged as in a fresh session.

The depth that `ask` tells belongs to the law of its pair, so another depth drops the answer and the same one keeps it. A pair that is passed over keeps its answer until one of its parts moves. `ask` is called for a pair with a kept answer too, so a caller that needs more of a near pair than its depth never misses one. The lent surfaces are the slots of the session, so other queries of the pair pose nothing again. They follow the part and are valid until the next reading, which the declaration says and `prepareMovedOverlaps` keeps to.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#tells of a pair that moved while it was passed over what a fresh session tells` detects an answer that outlives a movement. `#admits at each moment what is told of a pair, as a session with that give does` changes, repeats and withdraws the told depth. `#lends each near pair its surfaces where they stand, posed once for all queries` compares the lent surfaces with new ones after a move, a bend and a replacement, and counts the vertex reads of the part that rests. Through the consumer, `packages/render/src/internal/scene-assembly/listRigOverlaps.test.ts#ends that are read one after another tell what each of them tells alone` compares one session over two joints with a session for each. `#two joints that bring a part to one place are both told` detects a pair that is missed because its answer was kept. All five passed in focused runs.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#matches fresh ordered findings after in-place moves, allowance edits and undo` and `#rechecks an allowance when its labels or depth change in place` detect a stale answer. `#keeps its labels and refuses a bend of the wrong length before it changes anything` refuses a bend beside a replacement in one reading and requires the kept answer afterwards. `#finds the partners again that another group hid` changes a group and restores it. All four passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.IReading.ask

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The answer tells for one near pair whether it is judged at this moment and how deep it may lie in each other. The caller supplies it, because it follows from what the parts are and not from their surfaces. Physics decides which pairs are near and how deep each lies, so [prepareSurfaceCrossing](../../src/internal/surface-crossing/prepareSurfaceCrossing.ts) calls it between the two: after all parts stand in their places and before a pair is judged. `null` keeps the pair out of `findings` and `left`. A number becomes the depth in the law of the pair, beside the `gives`, of which the greatest counts.

A caller cannot say this beforehand. The near pairs are known only inside a reading, and a second reading for the chosen ones would search and sort again. A list of gives for all pairs grows with the square of the parts that one depth covers.

The pair holds two numbers of parts and their two surfaces, so the same callback serves any reason to pass over a pair or to admit a depth. Render's [prepareMovedOverlaps](../../../render/src/internal/collision-inspection/prepareMovedOverlaps.ts) passes over pairs that a coordinate does not part, that a fit joins at any depth or that `AutoMoviePhysicsSurfaceGap.prove` shows apart, and tells the depth of the fit for the others. The public cases choose by the number of a part and by a depth that changes from reading to reading. No kind of body or scene is named in the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Pairs whose boxes stand apart, excluded pairs and pairs of one group cause no call. A pair that is passed over costs one call and no test. `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#judges and tells only the near pairs that are asked for` compares the calls with the near pairs, and the tests of the chosen pairs and of the others with those of all.
- Physical response: Reviewed and inapplicable. The callback returns a depth or a refusal, and nothing moves.
- Coupling: Reviewed and inapplicable. Each pair is asked for by itself, and its answer changes no other pair.
- Collision pruning: Reviewed and applied. The call follows the box tree and precedes the touch proof by boxes and all tests of triangles. So the caller can end a pair by a cheaper reason or proof of its own.
- Continuous clearance: Reviewed and inapplicable. One moment is read.
- Contact and convergence: Reviewed and applied. A pair that is asked for and not reached by the budget is told in `left`. One that is passed over is told nowhere, because the caller said so itself. `coverage.pairs` counts it all the same.
- Approximation: Reviewed and applied. The depth enters the law unchanged, and the errors of the pair are charged against it as against a give of the session.
- Total cost: Reviewed and applied. With A near pairs a reading makes A calls, each with one small object. The lent surface of a part is made once for each shape that it takes. A reading at rest makes these calls too, because the answer may differ from moment to moment and only the caller knows it. Without the callback a session judges all pairs that moved, which costs more tests as soon as the caller needs fewer of them. A reading without `ask` makes no call, and visits the pairs only if an earlier one told a depth.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The last told depth of each pair is kept with its law. The same depth keeps the answer of the pair, and another one drops the law and the answer of this pair alone. A pair that is passed over keeps both, and only a movement of one of its parts, or another allowance, drops the answer. A reading without `ask` withdraws the told depth of every near pair, and a pair that comes near later is asked for anew, so only the gives of the session count without it.

The callback itself is never kept or skipped. It is called for a pair with a kept answer too, so a caller that needs more of a near pair than its depth misses none. `surfaceA` and `surfaceB` are the slots of the session. Each posed part is shared with the caller until the next reading. A change of placement invalidates the posed vertices.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#admits at each moment what is told of a pair, as a session with that give does` changes, repeats, withdraws and restores the depth and compares the findings with new sessions. `#tells of a pair that moved while it was passed over what a fresh session tells` detects an answer that outlives a movement. `#lends each near pair its surfaces where they stand, posed once for all queries` compares lent surfaces with new ones and counts the vertex reads of the part that rests. All three passed in the focused run, as did the near-pair selection case.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepareShape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is a handle on the triangles of one shape. [prepareCrossingShape](../../src/internal/surface-crossing/prepareCrossingShape.ts) reads positions, indices and whether the surface is closed, and refuses incomplete triples and indices without a vertex. [prepareCrossingForm](../../src/internal/surface-crossing/prepareCrossingForm.ts) welds vertices, indexes edges and walks connected pieces. Geometry builds the triangle hierarchy from those welded indices.

Render's [readCrossingShape](../../../render/src/internal/collision-inspection/readCrossingShape.ts) is the consumer. It states any drawn mesh, rigid or posed, by the same three inputs, and `place` needs the handle.

Focused Render cases used the same topology in the rig, assembly and placed-scene paths. Full checks and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Indices are checked once and the box reads each used vertex once. The form waits for the first near pair.
- Physical response: Reviewed and inapplicable. A shape does not move.
- Coupling: Reviewed and inapplicable. One shape is prepared alone.
- Collision pruning: Reviewed and applied. The box of the used vertices lets far pairs end before the form is built.
- Continuous clearance: Reviewed and inapplicable. No time is involved.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and inapplicable. Boxes and indices are exact.
- Total cost: Reviewed and applied. I indices and U used vertices cost I checks and U reads. A dense shape keeps no list of used vertices. The form, whose sort and tree cost more, is built at most once, and never while all boxes keep apart. A control that builds it for each of K places builds it K times.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts##8332: measureCrossingExtent visits each distinct used vertex once and disjoint pairs skip posing` is written to count the reads, and `#refuses incomplete and out-of-range triangle data before building the form` detects accepted bad triangles. `#reads a body right beside an unused vertex, a collapsed triangle and a great translation` bends a surface whose unused vertex lies at the place of a used one. These cases passed in the focused run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The form is built once for each shape and serves all its places. It lists the rims too, which follow from the triangles in the same pass as the edges. It depends on the resting triangles alone, which the declaration requires to stay as they are, so moves and bends never rebuild it. Render keeps the handle with the topology of the mesh.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#works on the triangles of a shape once for all of its places` detects a repeated build and passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is a shape at a place, as it is or bent, with the error of its vertices. [placeCrossingShape](../../src/internal/surface-crossing/placeCrossingShape.ts) reads the shape, the frame, the positions and the error. `judge` and `AutoMoviePhysicsSurfaceGap` share the surface.

Render has two callers with different inputs. [placeRigidSurface](../../../render/src/internal/collision-inspection/placeRigidSurface.ts) gives a frame alone, and [poseSurface](../../../render/src/internal/collision-inspection/poseSurface.ts) gives the vertices of a deformed mesh. Neither states an error, because the rounding of the display is no error of the body, as [readCrossingSurface](../../../render/src/internal/collision-inspection/readCrossingSurface.ts) explains.

The focused Render checks exercised rigid and labelled surfaces. Full checks and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An unbent surface costs twelve numbers and a box and reads no vertex. A bent one is copied and measured in one pass.
- Physical response: Reviewed and inapplicable. The place is given.
- Coupling: Reviewed and inapplicable. One surface is placed alone.
- Collision pruning: Reviewed and applied. The world box is ready before any vertex is posed.
- Continuous clearance: Reviewed and inapplicable. One moment is placed.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and applied. [boxCrossingPart](../../src/internal/surface-crossing/boxCrossingPart.ts) adds its terms in the order in which vertices are posed. Each rounded sum is monotone, so a rounded vertex stays in the box, which the error then widens outwards. An axis along which a place overflows has no end, so it parts no pair. Before, opposite infinities could leave no number there.
- Total cost: Reviewed and applied. An unbent placement costs eighteen products whatever its U used vertices are. A control that poses the vertices reads all U of them. A bent placement reads each of them once, which its new places require.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#skips partner Sets at cold prepare, avoids Map/Set/Float64Array churn at rest, and skips vertex reads on unbent place at N=8 and 2N=16` is written to count the reads, and `#judges a bent surface by the places it is given` detects a bend that is ignored. `#reads a body right beside an unused vertex, a collapsed triangle and a great translation` cancels coordinates of a thousand kilometres, and `#leaves the pairs of a part whose places overflow open, and judges them once it is back` gives a frame whose products overflow. These cases passed in the focused run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Vertices are posed when a first pair needs them and are kept for the others. A surface copies its frame and its bent vertices, so a buffer that the caller uses again changes nothing. Another place is another surface and shares the form of the shape.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#poses shared vertices only once while partners move away and return` checks one read of each caller coordinate at placement and one of each saved coordinate across four partner placements, and `#keeps the frame and the bent places it was given when the caller uses the buffers again` overwrites both buffers after the placement. Both passed in the focused run.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result tells how deep two placed surfaces lie in each other and whether that is allowed. [judgeCrossingPair](../../src/internal/surface-crossing/judgeCrossingPair.ts) reads the two sides, the give, the allowances, the tolerance and the budget. The session and `judge` share [readCrossingPair](../../src/internal/surface-crossing/readCrossingPair.ts). Solids, sheets, regions of a surface and labelled windows take the same path.

Render's [judgeDrawnPair](../../../render/src/internal/collision-inspection/judgeDrawnPair.ts) is the consumer. It judges any drawn pair of any scene and keeps `open` and `budget` apart from a clear pair.

Render needs more than `clear` says: whether two closed bodies fill the same room although no edge of one goes into the other. That is a question of its own, which `AutoMoviePhysicsSharedRoom.judge` answers. [judgeDrawnRoom](../../../render/src/internal/collision-inspection/judgeDrawnRoom.ts) asks it with the same sides, give, allowances and tolerance for each pair that is `clear` or `admitted` here, so neither [resolveCollisionHit](../../../render/src/internal/collision-inspection/resolveCollisionHit.ts) nor [readAssemblyContacts](../../../render/src/internal/collision-inspection/readAssemblyContacts.ts) takes `clear` as a proof of separate rooms. The latter also passes on each pair that is `open`, which the model then tells as undecided.

The search over a motion needs none between its ends. It ends as clear only by a proof of `AutoMoviePhysicsSurfaceGap`, and that proves nothing of such a pair. Two displayed boxes are compared as solids and do not come here.

The focused Render cases for the drawn pair, assembly and placed scene passed. Full checks and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Empty surfaces, boxes apart and closed boxes that share no more than the tolerance need no test and no posed vertex. A pair with overflowing places is `open` without one.
- Physical response: Reviewed and inapplicable. No motion follows from a depth.
- Coupling: Reviewed and inapplicable. One pair is one question.
- Collision pruning: Reviewed and applied. [isTouchByBoxes](../../src/internal/surface-crossing/isTouchByBoxes.ts) tries world axes, then the axes of both frames. For two unbent open surfaces, [readCrossingPair](../../src/internal/surface-crossing/readCrossingPair.ts) descends local boxes first. [boxCrossingPart](../../src/internal/surface-crossing/boxCrossingPart.ts) transforms their extrema in the same order as a vertex and widens them by the stated error. No leaf pair means no triangle tests and no cut. A closed holder still needs winding for containment. A surviving pair retains world coordinates and the original order of triangle tests. Each search and winding question takes one test too.
- Continuous clearance: Reviewed and inapplicable. One moment is judged.
- Contact and convergence: Reviewed and applied. An edge is divided until each part is proven, a place beyond is found, or the part is too short to matter, which leaves the pair open. A place that only the errors keep from a proof leaves it open at once, because no smaller part could prove it. Then only places that lie deeper by more than some errors are still sought. Before, an edge along the limit was divided down to 1/64 of the tolerance, 64 million searches for 1 m at 1e-6 m. `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#does not divide an edge that runs along the limit, and finds a place beyond farther on it` admits 1000 tests for 1 m and for 64 m, and requires a deeper step on the same edge to be found. A refused test ends with `budget`. [isCrossingBoxOpen](../../src/internal/surface-crossing/isCrossingBoxOpen.ts) finds places that overflow. Their triangles would cross nothing, and the pair was told as clear before.
- Approximation: Reviewed and applied. [measureToCrossingTriangle](../../src/internal/surface-crossing/measureToCrossingTriangle.ts) bounds a distance from above. It takes suggested weights only where they are positive and sum to at most one, so any suggestion names a point of the triangle. [reachBesideTriangle](../../src/internal/surface-crossing/reachBesideTriangle.ts) rounds the reached share down and charges the interpolated place. Geometry states with each nearest distance how far rounding may put it off. [poseCrossingPart](../../src/internal/surface-crossing/poseCrossingPart.ts) bounds the rounding of the posed vertices, and of the places on their edges, by the size of the frame and the box. [noteCrossingDepth](../../src/internal/surface-crossing/noteCrossingDepth.ts) adds both to the stated errors, rounded outwards, and leaves a pair open where they decide. [measureInsideDepth](../../src/internal/surface-crossing/measureInsideDepth.ts) decides a side only at a place that is off the surface by more than they allow, and passes over a place only when it is near enough with them. Before, a depth was compared as if it were exact. For two closed surfaces the depth changes no faster than the places do, so these charges cover it. The next paragraphs treat a pair with an open surface.
- Total cost: Reviewed and applied. A budget of B whole tests admits at most B. The first descent tests only the K triangle pairs whose boxes meet. A control without boxes tests all F by G pairs, which exceeds K as soon as one pair of triangle boxes keeps apart, and boxes that touch cost no test at all. `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#proves a long edge near a finely divided surface with a search for each cell, at any tolerance` bounds the searches by the cells. An open pair costs one more descent of that kind for each surface that is measured. An open surface is not measured beside a closed one that is parted for sure, and slits are measured only where nothing is parted.

When an edge meets several triangles of a closed surface at one share, counting their signs can give different weights to entry and exit. [findCrossedEdges](../../src/internal/surface-crossing/findCrossedEdges.ts) keeps the cuts and uses the difference of the endpoint winding numbers for the net change. Outside the box the winding is zero. A point on the surface retains the triangle convention. Each winding search costs one test, shared by all such edges at that vertex for this direction alone. The focused cases `#bounds the cut in each direction when a sheet lies on the top of a box` and `#counts one entry at a shared corner and charges the inside search to the budget` passed for a return along a face and a genuine entry and exit through two corners.

With an open surface the depth can jump, because errors can choose which side of a cut counts. The number of times by which an edge changes the side can change when an endpoint passes through the other surface or the edge passes a rim. [findCrossingTouches](../../src/internal/surface-crossing/findCrossingTouches.ts) first rejects edge pairs separated on any coordinate by more than the combined error. This resolves the 1 nm gaps on either side of the slab even when a rounded closest direction loses the gap. For the remaining edges an insufficient lower bound leaves the rim passage possible.

- Without such an event the sides of a cut stay as they are. [measureCrossedSides](../../src/internal/surface-crossing/measureCrossedSides.ts) keeps, of all places that may be the farthest and of two sides that may be the nearer one, the least and the greatest allowance. Where these two verdicts differ the pair is open. For a slit it encloses the stretch in which the edge goes through and charges what that adds to the depth. A slit is also freed by the rim of the other surface, so its depth no longer jumps where that rim passes. With `only`, a cut that the errors can move between a label that is asked and one that is not leaves the pair open.
- With such an event [judgeUnsteadySides](../../src/internal/surface-crossing/judgeUnsteadySides.ts) bounds every state that the errors allow between a finest and a coarsest division of the surface. It answers only where all of them agree.
- [noteCrossedSides](../../src/internal/surface-crossing/noteCrossedSides.ts) chooses between the two surfaces. Where the errors decide which one counts, both must give one verdict.

Before, one reading was told in each of these cases. The rule leans to `open`: a pair can stay open although a closer look would decide it. Two surfaces that cross nothing are clear, because no crossing that the errors could make lies deeper than they are.

The focused cases for the wall through a floor, the wall on a rim, the box on a sheet and the slit on either side of the tolerance passed. `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#does not divide an edge that runs along the limit, and finds a place beyond farther on it` also passed for the 1 m and 64 m edges and the deeper step.

The focused depth, rim, allowance and budget cases below passed. Measurements across whole scenes remain open.

`#tells a depth of twice the tolerance and none of half of it, near and far, small and large`, `#finds bars that cross without a vertex inside, at the depth of their edges`, `#finds the depth along an edge as the distance from the ground tells it` and `#clears two bodies that touch along a face without a test, and tells a pair that sinks deeper` detect a missed depth and a false one. `#measures an open sheet through a body by the smaller side of the cut`, `#measures the same through a sheet, however it is divided`, `#measures two sheets by how far the smaller side goes through` and `#tells only the way beyond where an edge of a sheet cuts off the edge of a body` guard the open surfaces, also against a pair that is needlessly left open.

Where the errors choose the side of a cut, these cases require `open` on the edge of the choice and a verdict beside it: `#leaves a body open where the rim of a sheet runs through its edges, and decides beside them`, `#decides equally deep places only where all of their allowances agree`, for two sides, two corners and two sheets, and `#leaves a cut open that runs on the border of the region that is asked`. `#tells the way through a floor of a wall that has a row of vertices in it`, `#clears a wall that stands on the rim of a floor, and a box on a sheet of its own size` and `#frees a slit past the rim of the other sheet, at half and at twice the tolerance` detect a pair that is needlessly left open or falsely told. `#spends as much on a sheet through a body as its cells near the body cost` keeps one bound of tests for 32 and 128 triangles against all pairs.

`#leaves a depth open that only rounding tells from the limit, and decides one beside it` stands within the errors of the limit and 1e-8 m beside it, at the origin and 1000 m away, and gives an unlimited allowance for named labels. `#leaves the pairs of a part whose places overflow open, and judges them once it is back`, `#reads a body right beside an unused vertex, a collapsed triangle and a great translation` and `#ends with every budget that is too small, and tells the same with enough again` cover the ends of the numbers and of the budget.

A triangle whose squared normal overflows needs no case of its own. Its posed corners lie more than 1e76 m from each other, where the rounding of the places alone is charged with more than 1e60 m, so a depth there is left open whatever the labels admit.

By the declaration a pair lies as deep as the deepest place of an edge of one surface inside the other. Two bodies of which no edge goes into the other one, such as two equal bodies in one place, therefore have no depth and are told as `clear`, although they fill the same room. The declaration says so and calls `clear` no proof that they share none. The depth also shrinks to 0 where a body within another one grows until both are equal.

`#measures no depth where no edge goes in, although the bodies fill the same room` shows the shared room from the planes of the bodies, requires `clear`, and requires that `AutoMoviePhysicsSurfaceGap.prove` proves nothing. `#tells the depth as soon as an edge goes in, and shrinks to none where two bodies become equal` and `#clears bodies that touch along a whole face, and tells them once they sink into each other` stand on both sides of it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The posed vertices, their tree and the form of the shape are kept by the surfaces. Labels are read for this pair and are not copied. `judge` keeps nothing itself, so its answer depends on its inputs alone, and an edited give, allowance or budget needs no invalidation. The law of a pair is gathered from its few rows for each call. [visitCrossingLabels](../../src/internal/surface-crossing/visitCrossingLabels.ts) lists the labels that may count beside a place. `AutoMoviePhysicsSharedRoom.judge` uses it and the law too, so both queries read regions alike.

The preliminary open-surface walk reuses one six-number box per recursion depth. It stops at the first possible leaf pair or when projecting one more pair of extrema would cost more coordinate transformations than posing the remaining vertices. Either stop retains the ordinary world-space search. Two already posed surfaces bypass the preliminary walk. The earlier cases below do not measure this change.

`src/services/AutoMoviePhysicsSurfaceCrossing.test.ts#answers a pair as a session does` compares both paths, and `#judges changing labels without copying or relabelling posed surfaces` detects a copy. `#ends with every budget that is too small, and tells the same with enough again` lowers the budget and restores it. These cases passed in the focused run.

- satisfied: true
