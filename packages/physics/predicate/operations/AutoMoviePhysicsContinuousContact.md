# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.collisionFreeStepSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[collisionFreeStepSize](../../src/operations/AutoMoviePhysicsContinuousContact.ts) gives the share of a step that several candidates leave free, and names the one that limits it or the first that could not be resolved. The caller supplies the number of candidates, a cap on the share and a query that tells when one candidate is met up to a given share.

Continuous clearance belongs to Physics, so the rule for which impact ends a step does too. The [Physics calculation](../../src/internal/continuous-contact/collisionFreeStepSize.ts) turns the outcomes into a step, and [findEarliestImpact](../../src/internal/continuous-contact/findEarliestImpact.ts) holds the least time over the candidates. How a candidate moves and when it is met stay with the query. The result needs each candidate asked at most once, and none behind an impact at the begin.

Neither file knows a kind of candidate. Pairs of vertices and faces, whole solids or the ties of a body pass through the same scan. A [free flight](../../src/internal/free-flight/walkFlight.ts) uses that scan for its ties and for its solids. It counts in seconds, because shares of the step would add a rounding. The operation adds the shares and the unresolved candidate for a solver that has to stop at either.

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision. The [result contract](../../src/internal/continuous-contact/ICollisionFreeStepSizeResult.ts) separates a known impact from an unresolved candidate.

- Requested work: Reviewed and applied. An empty list or a zero cap asks nothing. An impact at zero ends the scan.
- Physical response: Reviewed and inapplicable. The solver supplies and evaluates the candidates. No simulation starts.
- Coupling: Reviewed and inapplicable. Candidates share a time cap and form no reaction group.
- Collision pruning: Reviewed and applied. Each query receives the earliest impact so far as its horizon. Broadphase and winding belong to the query.
- Continuous clearance: Reviewed and applied. A clear answer covers the whole horizon it was asked for, and every later horizon is no longer. An impact after the horizon leaves the asked part free and is ignored. One exactly at the horizon counts.
- Contact and convergence: Reviewed and applied. There are no solver rounds. An unresolved candidate states no lower bound, so the step limit is zero and its first witness is returned. A confirmed impact at zero settles the answer even then. The first of equal impacts keeps its index.
- Approximation: Reviewed and inapplicable. Nothing is fitted. An impact time below zero counts as zero.
- Total cost: Reviewed and applied by source count. N candidates cost at most N queries, two functions, two records and constant state. For impacts at 0 and 0.8 a full scan asks twice and this one once. A flight that touches a solid at the begin of a step therefore reads none behind it, where its own copy read each of them. It also no longer hears that such a later reading was uncertain. That cannot change which touch is first.

`src/internal/continuous-contact/collisionFreeStepSize.test.ts#each candidate is asked only up to the earliest impact so far` runs through the shared scan and would detect a horizon that does not shrink. Four further cases stand in the same file:

- `src/internal/continuous-contact/collisionFreeStepSize.test.ts#an impact behind the asked time leaves the step free, and one exactly at its end limits it` would detect a hit reported for a part that was not asked, and a lost touch at the end.
- `src/internal/continuous-contact/collisionFreeStepSize.test.ts#the first of equal impacts is named, inside the step and at its end` would detect a tie given to a later candidate.
- `src/internal/continuous-contact/collisionFreeStepSize.test.ts#nothing is asked behind an impact at the begin, without a step or without a candidate` would detect queries whose answer cannot matter.
- `src/internal/continuous-contact/collisionFreeStepSize.test.ts#an unresolved candidate permits no step and keeps its first witness and the known impact` would detect a step past a candidate that was not resolved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds one running minimum and drops it on return, and nothing is prepared or cached. Each candidate is asked once, so no query repeats. The answer follows from the arguments alone, so an edited list and the list restored after it get what a fresh call gives, including the index and the first unresolved witness. `src/internal/continuous-contact/collisionFreeStepSize.test.ts#an edited list and the list restored after it get the answer of a fresh call` would detect a minimum that outlives its call.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isCornerApartFromFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[isCornerApartFromFace](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/isCornerApartFromFace.ts), which proves that a moving point stays beyond a distance from a moving triangle. [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) needs the answer for the six corners of a triangle pair that no single direction parts, and [boundGapMeeting](../../src/internal/surface-gap/boundGapMeeting.ts) turns the proof into the interval in which two surfaces may meet. The corners are read from whichever two surfaces are asked about, and the distance contains their own errors. No branch knows a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision. The steps are the [fixed directions](../../src/internal/continuous-contact/isSeparatedAlongDirection.ts), their [axis test](../../src/internal/continuous-contact/separatesAlong.ts) and the [box walk](../../src/internal/continuous-contact/proveApart.ts).

- Requested work: Reviewed and applied. Without a box allowance no corner is read. A separating direction avoids the tolerances and the walk.
- Physical response: Reviewed and inapplicable. All paths are prescribed. No simulation starts.
- Coupling: Reviewed and inapplicable. One comparison returns a Boolean and passes no impulse.
- Collision pruning: Reviewed and applied. One corner and one face need no hierarchy and no winding test. At most thirteen fixed directions come first. A child box is dropped only when its least u and least v sum beyond one, where there is no face.
- Continuous clearance: Reviewed and applied. The gap along a fixed direction is concave in time, so both ends bound it. In the walk each coordinate is affine in the time, u and v separately, so its eight corner values enclose it. A box leaves only when an axis keeps its values beyond the distance and the rounding margin.
- Contact and convergence: Reviewed and applied. Nothing is iterated toward a response. A box still open at the tolerance, the allowance or the spacing of its bounds ends the proof. True means that no box is left. False covers a crossing and too little work alike.
- Approximation: Reviewed and applied. Straight paths are the supplied law. The caller adds the deviation of a curved path to the distance. A direction that rounds to nothing or overflows proves nothing and leaves the walk to decide.
- Total cost: Reviewed and applied by source count. The directions project at most thirteen times eight corners. The walk visits at most B boxes with three ranges each, and keeps six numbers per open box. A corner beside a tilted face is proven with no box, where the walk alone has to split its first box and visits at least three.

`src/internal/continuous-contact/proveApart.test.ts#a corner that goes through a face is not proven, one beside it is` would detect a false proof across a face. `src/internal/continuous-contact/proveApart.test.ts#a fixed separating direction proves tilted separation with a single-box budget, while a rotating clear pair still needs subdivision` would detect a lost direction or a walk that no longer decides. `src/internal/continuous-contact/proveApart.test.ts#bounds spread calls to <= 3*(2*boxes - 1), short-circuits on first separating axis, and returns false on budget exhaustion` would detect a proof given or a range read without an allowance, for a corner and for an edge. It allows more ranges than the 3B stated here, so a count between both bounds would pass it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one comparison the axis values and tolerances are built once, only after the directions fail, and all boxes share them. Nothing outlives the call, so edited and restored corners get a fresh answer.

Across a triangle pair the work used to repeat in full. [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) now asks [areTrianglesSeparated](../../src/internal/continuous-contact/areTrianglesSeparated.ts) first. One direction that parts both triangles proves the pair, and none of its fifteen feature tests runs. The question projects at most 108 corners, where proving the pair by those tests projects at least 120. A pair that fails an early feature test pays for the question besides.

After a miss the corner tests are calculated directly. The three corners against one face then derive its directions up to three times. That repeats at most 16 cross products a face, and only from the second corner on that no coordinate axis parts from it. The two normals were also derived by the question before. Keeping the directions would need a list for each face of each missed pair, filled only in that case. Direct calculation is chosen for that reason. Its cost against such a list is unmeasured.

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision. `src/internal/continuous-contact/areTrianglesSeparated.test.ts#triangles that slide past a tilted face are proven up to their distance from its plane` would detect a lost normal of either triangle and a proof beyond the true distance. `src/internal/continuous-contact/areTrianglesSeparated.test.ts#a triangle that goes through another is not proven` would detect a false proof. That the caller then runs no feature test follows from source and has no case.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[isEdgeApartFromEdge](../../src/operations/AutoMoviePhysicsContinuousContact.ts) calls the [Physics calculation](../../src/internal/continuous-contact/isEdgeApartFromEdge.ts), which proves that two moving segments stay beyond a distance. [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) needs it for the nine edge pairs of two triangles that no single direction parts, since two triangles can cross by their edges alone. The segments come from any two surfaces, and the distance applies to all their points. No branch knows a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision. The steps are those of the corner proof, with [fixed directions](../../src/internal/continuous-contact/isSeparatedAlongDirection.ts) for two edges.

- Requested work: Reviewed and applied. A zero allowance stops before any direction. Parallel segments apart along one coordinate need one axis.
- Physical response: Reviewed and inapplicable. All four ends follow supplied paths. No simulation starts.
- Coupling: Reviewed and inapplicable. Neither segment moves by the answer.
- Collision pruning: Reviewed and applied. At most seven directions come first: three axes, the cross product of both edges and the way between their middles, the last two at each end. Both edge coordinates fill the whole unit square, so no child is dropped.
- Continuous clearance: Reviewed and applied. A direction has to part both segments in the same order at both ends. Otherwise the eight corner values of a box enclose each coordinate, and only an axis beyond the margin excludes it.
- Contact and convergence: Reviewed and applied. No force is solved. The first box that stays open ends the proof, and the allowance counts every visited box, also an excluded one.
- Approximation: Reviewed and applied. The projections carry an allowance for rounding and one for underflow. Parallel edges have no cross product, and the walk remains for them.
- Total cost: Reviewed and applied by source count. The directions project at most seven times eight corners. The walk visits at most B boxes with three ranges each. A direction proof allocates no box. The walk alone needs at least three boxes wherever its first one stays open.

`src/internal/continuous-contact/proveApart.test.ts#edges that cross are not proven, and parallel ones apart are` would detect a false proof for edges that cross halfway, and a lost proof for parallel ones 0.1 m apart at a distance of 0.02 m. The allowance case named for the corner proof asks this operation too, once without a box and once with one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One comparison builds its axis values and tolerances once for all boxes and drops them on return, so an edited or restored edge gets a fresh answer.

Across a triangle pair [proveBendingPassage](../../src/internal/surface-gap/proveBendingPassage.ts) asks [areTrianglesSeparated](../../src/internal/continuous-contact/areTrianglesSeparated.ts) first, and a direction found there settles all nine edge pairs at once. After a miss each comparison has its own four ends. Its cross products, its way between the middles and its coordinate scale belong to that pair of edges alone. Only the difference of the two ends of an edge is taken again, up to three times, and storing it would save three subtractions at each end of the time.

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision. The cases of two sliding and two crossing triangles named for the corner proof cover this direction too.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[computeVertexFaceTolerances](../../src/operations/AutoMoviePhysicsContinuousContact.ts) turns a distance into widths of the time and of both coordinates on a face, for a corner and a face that move along straight ways. A search over these three parameters may stop splitting there, because a box that small moves no point farther than the distance. The search is a proof of continuous clearance, so the widths belong to Physics, in `vertexFace` of the [Physics calculation](../../src/internal/continuous-contact/tightInclusionTolerances.ts). The [corner proof](../../src/internal/continuous-contact/isCornerApartFromFace.ts) takes its widths from the same function.

The rule reads only the eight places, the distance and two caps, and all of them enter a width. A large moving face and a tiny resting one use it alike. No branch knows a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. Three widths of one pair are calculated. A rate of zero returns its cap without a division. The proof asks only after every fixed direction failed.
- Physical response: Reviewed and inapplicable. A change of scale starts no simulation.
- Coupling: Reviewed and inapplicable. The widths share a tolerance and no reaction.
- Collision pruning: Reviewed and inapplicable. No pair is discarded here.
- Continuous clearance: Reviewed and applied. The rate is the greatest over the three corners of the face and the fourth corner of the rectangle that the walk encloses. Each width takes a third of the distance, so the three changes together stay within it. A width alone decides no separation.
- Contact and convergence: Reviewed and applied. The widths limit the splitting. A box that small and still open counts as not proven.
- Approximation: Reviewed and applied. Differences are rounded up and quotients down. Edges are measured from their own ends, so a remote point cannot hide their length. A width below the least positive number is zero, and the walk then stops by its allowance or the spacing of its bounds.
- Total cost: Reviewed and applied by source count. A fixed number of scalar bounds and one returned record serve the call. The former grid of pair differences allocated eight vectors besides that record.

`src/internal/continuous-contact/tightInclusionTolerances.test.ts#tightInclusionTolerances normalizes time vs spatial tolerances by 3 * maxLinf4` moves a point 20 m past a triangle of 0.01 m and expects a time of 1e-6 / 60 and coordinates of 1e-6 / 0.03. It would detect one width used for both. `src/internal/continuous-contact/tightInclusionTolerances.test.ts#a remote feature hides neither its own edges nor those of the other` would detect edges measured through a corner 2^54 m away. `src/internal/continuous-contact/tightInclusionTolerances.test.ts#only the relative motion narrows the time` would detect a common motion that counts, and a missing fourth corner of the rectangle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The corner proof calculates one record and all its boxes read it. The public name, the grouped member and the proof share one formula. The call keeps nothing, so moved and restored corners get what a fresh call gives.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[computeEdgeEdgeTolerances](../../src/operations/AutoMoviePhysicsContinuousContact.ts) turns a distance into widths of the time and of the place along each of two moving edges. Within such a box no point of either edge moves farther against the other than the distance, so a search over the three parameters may stop splitting there. Like the search, the widths belong to continuous clearance and so to Physics, in `edgeEdge` of the [Physics calculation](../../src/internal/continuous-contact/tightInclusionTolerances.ts). The [edge proof](../../src/internal/continuous-contact/isEdgeApartFromEdge.ts) takes its widths from the same function.

Its inputs are the ends of any two segments at both ends of the time, also of one that shrinks to a point. No branch knows a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

The status rests on source. Focused local runs passed the cases cited on this page. No independent review or CI covers this revision.

- Requested work: Reviewed and applied. A pair at rest returns the time cap without a division. A pair settled by a fixed direction asks for no widths.
- Physical response: Reviewed and inapplicable. The places determine the widths. No simulation starts.
- Coupling: Reviewed and inapplicable. Four combinations of ends bound the relative motion and form no group.
- Collision pruning: Reviewed and inapplicable. The widths remove no candidate.
- Continuous clearance: Reviewed and applied. The relative motion of two points on the edges lies between those of the four pairs of ends, and an edge is longest at one end of the time. Each width takes a third of the distance.
- Contact and convergence: Reviewed and applied. The widths end the splitting and cannot turn an open box into a proof.
- Approximation: Reviewed and applied. Differences are rounded up and quotients down. Each edge is measured by its own ends, so a remote second edge cannot hide the first.
- Total cost: Reviewed and applied by source count. Four relative motions, four edge lengths and one returned record serve the call. The former version also allocated eight pair vectors.

`src/internal/continuous-contact/tightInclusionTolerances.test.ts#tightInclusionTolerances normalizes time vs spatial tolerances by 3 * maxLinf4` expects the caps 0.5 and 0.25 for a resting pair without length, and would detect a division by its zero rate. The remote feature and relative motion cases named for the corner widths check two edges as well.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One record serves all boxes of an edge proof. The public name, the grouped member and the proof share one formula. Nothing is kept, so a changed end or cap gives a new record and a restored one the former record.

- satisfied: true
