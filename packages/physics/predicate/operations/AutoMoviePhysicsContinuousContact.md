# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.collisionFreeStepSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`collisionFreeStepSize` forwards the candidate count, candidate evaluator and initial maximum to `src/internal/continuous-contact/collisionFreeStepSize.ts#collisionFreeStepSize`. Each candidate reports a known impact time, a clear interval or an unresolved outcome, and the operation returns the certified step share together with the limiting candidate index or the first unresolved outcome. The inputs are entirely the caller's; no branch names a body or subject.

Physics owns the rule that turns continuous candidate outcomes into a step limit. The evaluator owns candidate motion and contact semantics, so the same scan serves vertex-face, edge-edge, loose and solid pairs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An empty candidate list or a nonpositive cap returns before querying any candidate; a confirmed impact at zero ends the scan without querying later candidates.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden, and no supplied curve, timing or attachment is mutated; the operation only reads candidate outcomes for the supplied step.
- Relative-frame coupling: Reviewed and inapplicable. Candidates share one time cap and form no reaction group; each candidate is judged independently.
- Clearance pruning: Reviewed and applied. Each later query receives the earliest known impact so far as its horizon, and no query is issued behind an impact at the step begin. Candidate-internal broadphase and winding belong to the evaluator and are not repeated here.
- Continuous clearance: Reviewed and applied. A clear outcome covers the whole horizon it was asked for; an impact after the requested horizon is ignored, and an impact exactly at the horizon limits the step. Unresolved candidates stop positive advance.
- Geometric refinement: Reviewed and inapplicable to refinement. The evaluator supplies exact impact times; no bisection or root search is performed here. An unresolved candidate returns zero step and its witness, and equal impact times keep the first index.
- Approximation: Reviewed and inapplicable. No curve or surface is fitted; times are compared directly and a negative impact time is clamped to zero.
- Total cost: Reviewed and applied. For N candidates the scan performs at most N evaluator calls and keeps constant state, allocating no arrays; an impact at zero costs one call and early termination costs one call per later candidate that is not queried.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds only its running minimum and discards it on return. No candidate is queried twice, and identical inputs or restored edits reproduce the same index and unresolved witness with no retained state or global cache.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isCornerApartFromFace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isCornerApartFromFace` forwards the begin and end corner positions, the moving face vertices, separation distance, tolerance and box allowance to `src/internal/continuous-contact/isCornerApartFromFace.ts#isCornerApartFromFace`. It proves that the moving point stays strictly beyond the separation from the moving triangle along the straight paths. The inputs are arbitrary positions and bounds; no branch names a subject.

Physics owns continuous separation of a moving point and triangle. The caller supplies the straight-way endpoint positions and any curved-path deviation included in the separation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. If no box allowance is available, the proof tries fixed separating directions first and reads no subdivision boxes; a separating direction avoids the hierarchy walk entirely.
- Animation separation: Reviewed and applied. All motion is prescribed by the supplied endpoints and no dynamics simulation, pose override or input mutation occurs on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. The proof treats the point and face as one pair and returns a Boolean; no coupling group is formed.
- Clearance pruning: Reviewed and applied. No spatial hierarchy or winding query is required for one corner and one triangle. At most thirteen fixed directions are checked before subdivision, and a child box is dropped only when an axis leaves its coordinate range entirely beyond the separation plus the rounding allowance.
- Continuous clearance: Reviewed and applied. The gap along a fixed direction is concave in time, so endpoint values bound the whole interval. In the box walk every coordinate of the difference is affine in time, u and v separately, so its eight corner values enclose the box; a box is excluded only when an axis keeps every value beyond the required separation and margin.
- Geometric refinement: Reviewed and applied. There are no iterative solver rounds; the box walk halves a box when undecided, and a box still open at the tolerance, the allowance or the floating-point spacing ends the proof as false. True means no box remains; false covers both a crossing and exhausted work.
- Approximation: Reviewed and applied. The straight paths are the supplied law; the caller adds curved-path deviation to the required separation. A direction whose projection rounds to zero or overflows proves nothing and falls through to the walk.
- Total cost: Reviewed and applied. Fixed directions read at most thirteen times eight corners; the walk visits at most B boxes, reads three coordinate ranges each and stores six numbers per open box. A corner beside a tilted face can be proven by a direction with no box allocation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The axis values and tolerances are built once per comparison after fixed directions fail, and all boxes of that comparison share them. Nothing is retained after return, so edited and restored corner or face inputs get a fresh proof. No spatial hierarchy is prepared because the pair is one feature; no global cache exists.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.isEdgeApartFromEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isEdgeApartFromEdge` forwards the begin and end endpoints of two moving edges, separation distance, tolerance and box allowance to `src/internal/continuous-contact/isEdgeApartFromEdge.ts#isEdgeApartFromEdge`. It proves the two moving straight segments keep the required separation. Inputs are arbitrary segment coordinates and bounds, and no branch names a subject.

Physics owns continuous separation of two moving edges; the caller supplies endpoints and any curved-path deviation already folded into the separation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A nonpositive allowance returns before reading any direction; parallel edges separated along one coordinate need one axis check.
- Animation separation: Reviewed and applied. Both edges follow prescribed endpoints; no dynamics simulation starts, no pose is overridden and no input is mutated on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. One edge pair returns a Boolean and forms no reaction or relative-frame group.
- Clearance pruning: Reviewed and applied. At most seven fixed directions are tried first: three coordinate axes, the cross product of both edges and the way between their middles at each end. Both edge parameters fill the unit square, so no child box is dropped by an unproved parameter range.
- Continuous clearance: Reviewed and applied. A fixed direction parts both segments in the same order at both ends to prove the whole interval; otherwise the eight corner values of each box enclose the coordinate ranges and an axis excludes a box only beyond the required separation and rounding margin.
- Geometric refinement: Reviewed and applied. No force is solved; the first open box at the tolerance ends the proof as false, and the allowance counts every visited box including excluded ones.
- Approximation: Reviewed and applied. Projections include rounding and underflow allowances; parallel edges avoid a zero cross product and continue with the box walk.
- Total cost: Reviewed and applied. Fixed directions project at most seven times eight corners; the walk visits at most B boxes with three coordinate ranges each. A fixed-direction proof allocates no boxes; the walk alone requires at least three boxes when its first box remains open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One comparison builds its axis values and tolerances once and shares them across all its boxes, then drops them on return. Edited or restored endpoints receive a fresh result; nothing is cached globally.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`computeVertexFaceTolerances` forwards the corner and face positions at both time ends, distance tolerance and optional time/coordinate caps to `vertexFace` in `src/internal/continuous-contact/tightInclusionTolerances.ts#tightInclusionTolerances`. It returns the time width and both coordinate widths for which a box moves no point farther than the requested distance. The same function supplies widths to `isCornerApartFromFace`. Every value comes from the supplied eight places, distance and caps; no branch names a subject.

Physics owns the tolerance rule used to stop continuous-clearance subdivision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pair's three widths are calculated; a zero relative rate returns its cap without division; fixed-direction proofs ask for no widths.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is changed.
- Relative-frame coupling: Reviewed and inapplicable. One corner-face pair supplies the widths and no reaction or coupling group exists.
- Clearance pruning: Reviewed and inapplicable. No candidate pair is discarded here.
- Continuous clearance: Reviewed and applied. The rate is the greatest over the three face corners and the fourth corner of the enclosing rectangle. Each width takes a third of the distance so simultaneous changes in time and both coordinates stay within the distance; a width alone decides no separation.
- Geometric refinement: Reviewed and applied. These widths are the stopping bound for the corner-face subdivision; a box at these widths that stays open is not proven.
- Approximation: Reviewed and applied. Differences are rounded up and quotients down; edges are measured from their own ends so a distant point cannot hide local motion. A width below the least positive binary64 value is zero, and the walk then stops by allowance or spacing.
- Total cost: Reviewed and applied. A fixed number of scalar bounds produces one record and no vector allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The corner proof calculates one tolerance record per comparison and shares it across all boxes of that comparison. The public name, grouped member and proof call the same formula. Nothing survives the call, so changed endpoints produce a fresh record with no cache.

- satisfied: true

# src/operations/AutoMoviePhysicsContinuousContact.ts#AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`computeEdgeEdgeTolerances` forwards both edges' begin and end endpoints, distance tolerance and optional caps to `edgeEdge` in `src/internal/continuous-contact/tightInclusionTolerances.ts#tightInclusionTolerances`. It returns the time width and the place width along each moving edge so that a box at those widths moves no point of either edge farther against the other than the distance. `isEdgeApartFromEdge` consumes the same widths. All inputs come from the caller, with no subject branch.

Physics owns the stopping widths for continuous edge clearance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A pair at rest returns the time cap without a division; a pair separated by a fixed direction asks for no widths.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Four combinations of edge endpoints bound relative motion and form no reaction group.
- Clearance pruning: Reviewed and inapplicable. The widths remove no candidate.
- Continuous clearance: Reviewed and applied. The relative motion of two points on the edges lies between those of the four endpoint pairs, and each edge is longest at an endpoint of time; each width takes a third of the distance so simultaneous parameter changes remain within the tolerance.
- Geometric refinement: Reviewed and applied. These widths stop subdivision; a box at these widths still open cannot become a proof.
- Approximation: Reviewed and applied. Differences are rounded up, quotients down, and each edge is measured from its own ends so a remote second edge cannot hide the first.
- Total cost: Reviewed and applied. Four relative motions, four edge lengths and one record serve the call with no vector allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One tolerance record serves all boxes of an edge proof, and the public name, grouped member and proof share the formula. Nothing is kept, so changed endpoints or caps produce a new record and no global cache exists.

- satisfied: true
